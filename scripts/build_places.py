"""Rebuild the offline name index from Natural Earth 5.1.2 (public domain).
python3 scripts/build_places.py path/to/ne_10m_populated_places.zip
https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_populated_places.zip
"""
import json
import struct
import sys
import zipfile
from pathlib import Path


def cities(archive):
    with zipfile.ZipFile(archive) as source:
        data = source.read("ne_10m_populated_places.dbf")
    count, header, size = struct.unpack_from("<IHH", data, 4)
    fields = {}
    start = 1
    for offset in range(32, header - 1, 32):
        name = data[offset:offset + 11].split(b"\0")[0].decode()
        end = start + data[offset + 16]
        fields[name] = slice(start, end)
        start = end
    for offset in range(header, header + count * size, size):
        row = data[offset:offset + size]
        if row[:1] == b"*" or int(row[fields["SCALERANK"]]) > 5:
            continue
        name = row[fields["NAME_ZH"]].strip().decode()
        if name:
            yield [name, *(round(float(row[fields[k]]), 4) for k in ("LATITUDE", "LONGITUDE"))]


if __name__ == "__main__":
    target = Path(__file__).resolve().parents[1] / "src/scenes/places.js"
    lines = [json.dumps(city, ensure_ascii=False, separators=(",", ":")) for city in cities(sys.argv[1])]
    target.write_text("// Natural Earth · public domain · scripts/build_places.py\n"
                      "const pointCities=[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")
