"""Build quarterly-degree monthly cues from two public grids (NumPy, SciPy).

python3 scripts/build_climate.py PATH
Unpack https://www2.mmm.ucar.edu/wrf/src/wps_files/greenfrac_fpar_modis_5m.tar.bz2
and put https://downloads.psl.noaa.gov/Datasets/ghcncams/Derived/air.mon.ltm.1991-2020.nc
in PATH. GHCN_CAMS Gridded 2m Temperature (Land) provided by NOAA PSL,
Boulder, Colorado, USA, https://psl.noaa.gov. See docs/TECH.md.
"""
import base64
from pathlib import Path
import sys
import numpy as np
from scipy.io import netcdf_file
from scipy.ndimage import uniform_filter

MARKER = 'const climateRows=['


def surroundings(values):
    # Local box, not a global nearest-neighbour search across ocean.
    valid = np.isfinite(values)
    def mean(a):
        return uniform_filter(a, (1, 3, 3), mode=('nearest', 'nearest', 'wrap'))
    weight = mean(valid.astype('f8'))
    total = mean(np.where(valid, values, 0.).astype('f8'))
    return np.divide(total, weight, out=np.full_like(total, np.nan), where=weight > .05)


def foliage(root):
    # South first, Greenwich in column 720. Discard WPS halos and padded tiles.
    files = sorted((root / 'greenfrac_fpar_modis_5m').glob('?????-?????.?????-?????'))
    assert len(files) == 32
    grid = np.full((12, 720, 1440), np.nan, 'f4')
    for path in files:
        x, y = [(int(part[:5])-1)//3 for part in path.name.split('.')]
        data = np.fromfile(path, 'u1').reshape(12, 606, 606)[:, 3:-3, 3:-3]
        valid = (data.max(axis=0) <= 100) & (data.max(axis=0) >= 5)
        def pool(a):
            return a.reshape(-1, 200, 3, 200, 3).sum(axis=(2, 4))
        count = pool(valid)
        cells = pool(data*valid)/np.maximum(1, count)
        cells[:, count[0] < 2] = np.nan
        target = grid[:, y:y+200, x:x+200]
        target[:] = cells[:, :target.shape[1], :target.shape[2]]
    # Dense urban cores and coastal pixels can have very little usable signal.
    return np.where(np.isfinite(grid), grid, surroundings(grid))


def temperature(root):
    with netcdf_file(root / 'air.mon.ltm.1991-2020.nc', mmap=False) as ds:
        assert ds.variables['lat'][0] == 89.75 and ds.variables['lon'][0] == .25
        assert ds.variables['air'].units == b'degK'
        air = np.roll(ds.variables['air'].data[:, ::-1], 360, axis=2)-273.15
    air[air < -100] = np.nan
    air = np.where(np.isfinite(air), air, surroundings(air))
    return air.repeat(2, axis=1).repeat(2, axis=2)


def classify(temp, green):
    # Display thresholds, not a botanical or weather forecast. Cold alone
    # never strips an evergreen tree. A dry summer is not a leafless winter.
    peak = green.max(axis=0)
    dormant = (temp <= 10) & (peak-green >= 13) & (green <= peak*.71)
    summer = (temp >= 21) & (green >= 12)
    # Two bits per month: mild, cool green, dormant, active summer.
    signal = np.select([dormant, temp <= 12, summer], [2, 1, 3], default=0)
    words = np.zeros(temp.shape[1:], 'u4')
    for index, layer in enumerate(signal):
        words |= layer.astype('u4') << (2*index)
    # Missing data uses a zero run length marker followed by the real length.
    return np.where(np.isfinite(temp).all(axis=0), words.astype('i4'), -1)


def encode(row):
    result = bytearray()
    start = 0
    for end in np.r_[np.nonzero(np.diff(row))[0]+1, row.size]:
        val = int(row[start])
        while start < end:
            length = min(255, int(end)-start)
            if val == -1:
                result.extend((0, length))
            else:
                result.append(length)
                result.extend(val.to_bytes(3, 'little'))
            start += length
    return base64.b64encode(result).decode()


if __name__ == '__main__':
    root = Path(sys.argv[1])
    cells = classify(temperature(root), foliage(root))
    out = Path(__file__).resolve().parents[1] / 'src/scenes/cover.js'
    base = out.read_text().split(MARKER)[0]
    block = MARKER+'\n'+''.join(f'"{encode(row)}",\n' for row in cells)+']\n'
    out.write_text(base+block)
    print(len(block), 'bytes')
