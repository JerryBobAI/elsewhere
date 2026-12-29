"""Offline cartographic labels, not administrative boundaries or land cover.
Pass Natural Earth's 10m geography_regions_polys and geography_marine_polys ZIPs.
https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-physical-labels/
"""
import base64
import json
import struct
import sys
from pathlib import Path
from zipfile import ZipFile


def areas(path):
    with ZipFile(path) as z:
        dbf = z.read(next(n for n in z.namelist() if n.endswith('.dbf')))
        shp = z.read(next(n for n in z.namelist() if n.endswith('.shp')))
    count, head, size = struct.unpack_from('<IHH', dbf, 4)
    fields = {}
    start = 1
    for off in range(32, head - 1, 32):
        key = dbf[off:off + 11].split(b'\0')[0].decode().upper()
        end = start + dbf[off + 16]
        fields[key] = slice(start, end)
        start = end
    offset = 100
    for i in range(count):
        row = dbf[head + i * size:head + (i + 1) * size]
        length = struct.unpack_from('>i', shp, offset + 4)[0] * 2
        record = shp[offset + 8:offset + 8 + length]
        offset += 8 + length
        if row[:1] == b'*' or len(record) < 44:
            continue
        kind = row[fields['FEATURECLA']].strip().decode()
        name = row[fields['NAME_ZH']].strip().decode()
        if not name or kind == 'Dragons-be-here':
            continue
        rings, n = struct.unpack_from('<ii', record, 36)
        points = list(struct.iter_unpack('<dd', record[44 + 4 * rings:44 + 4 * rings + 16 * n]))
        idx = (*struct.unpack_from(f'<{rings}i', record, 44), n)
        yield kind, name, [points[a:b] for a, b in zip(idx, idx[1:])]


def simplify(points):
    # Douglas-Peucker in degrees. Keep small islands if the ring collapses.
    keep = {0, len(points) - 1}
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        x, y = points[a]
        dx, dy = points[b][0] - x, points[b][1] - y
        length = dx * dx + dy * dy or 1
        farthest, split = .035 ** 2, None
        for i in range(a + 1, b):
            u, v = points[i][0] - x, points[i][1] - y
            t = min(1, max(0, (u * dx + v * dy) / length))
            distance = (u - t * dx) ** 2 + (v - t * dy) ** 2
            if distance > farthest:
                farthest, split = distance, i
        if split is not None:
            keep.add(split)
            stack.extend([(a, split), (split, b)])
    if len(keep) < 4:
        return points
    return [points[i] for i in sorted(keep)]


def build(paths):
    rows = []
    for path in paths:
        for kind, name, rings in areas(path):
            area = abs(sum(x * v - y * u for ring in rings
                           for (x, y), (u, v) in zip(ring, ring[1:])))
            data = bytearray()
            xs, ys = [], []
            for ring in rings:
                nodes = simplify(ring)
                data.extend(struct.pack('<H', len(nodes)))
                for lon, lat in nodes:
                    x, y = round(lon * 100), round(lat * 100)
                    data.extend(struct.pack('<hh', x, y))
                    xs.append(x)
                    ys.append(y)
            name = name.translate(str.maketrans('亞極灣峽島嶼脈嶺', '亚极湾峡岛屿脉岭'))
            # The same Cordillera Oriental/Occidental names recur across
            # borders. The source Chinese country prefixes can be swapped.
            if name in ('秘魯東部山脉','哥倫比亚東部山脉','秘魯西部山脉'):
                name = '安第斯山脉' + ('西支' if '西部' in name else '东支')
            priority = 2 if kind == 'Continent' else int(kind in ('ocean', 'Island group'))
            rows.append((priority, area, [name, min(xs), min(ys), max(xs), max(ys),
                                          base64.b64encode(data).decode()]))
    lines = [json.dumps(row, ensure_ascii=False, separators=(',', ':')) for _, _, row in sorted(rows)]
    target = Path(__file__).resolve().parents[1] / 'src/scenes/regions.js'
    target.write_text('// Natural Earth · public domain · scripts/build_regions.py\n'
                      'const pointRegions=[\n' + ',\n'.join(lines) + '\n]\n', encoding='utf-8')


if __name__ == '__main__':
    build(sys.argv[1:])
