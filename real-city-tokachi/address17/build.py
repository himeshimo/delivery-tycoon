"""Build standalone Places input and exact boundary rings from e-Stat, with stdlib only."""
import argparse
import hashlib
import itertools
import json
import math
import struct
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "src/address17/data.js"
SOURCE = ("https://www.e-stat.go.jp/gis/statmap-search/data?dlserveyId=A002005532021"
          "&code=01&coordSys=1&format=shape&downloadType=5&datum=2011")
SHA256 = "8fdab94d9818e19a6fe13e509796cab314db79acdbbbbb5025ce2a83e78c344c"
# Tokachi's map + camera margins, metres. No displacement of map features.
X, Z, END_X, END_Z = -7424, -3968, 5888, 23296
CELL = 64
NX, NZ = (END_X - X) // CELL, (END_Z - Z) // CELL


def read_shapes(path):
    if hashlib.sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError(f"Expected {SHA256} from {SOURCE}. Review revisions before updating.")
    with zipfile.ZipFile(path) as archive:
        assert b"GCS_JGD_2011" in archive.read("r3ca01.prj")
        shp, db = (archive.read("r3ca01." + ext) for ext in ("shp", "dbf"))
    # DBF rows parallel the polygon shapefile. Keep only names and polygon coordinates.
    n, head, width = struct.unpack_from("<IHH", db, 4)
    fields = {}
    off = 1
    for i in range(32, head - 1, 32):
        end = off + db[i + 16]
        fields[db[i:i + 11].split(b"\0")[0].decode()] = slice(off, end)
        off = end
    assert off == width
    osm = json.loads((ROOT / "src/osm.json").read_text("utf8"))
    lon, lat = osm["origin"]
    dx, dz = osm["scale"]
    ptr = 100
    for i in range(n):
        number, length = struct.unpack_from(">ii", shp, ptr)
        assert number == i + 1
        start = ptr + 8
        ptr = start + length * 2
        row = db[head + i * width:head + (i + 1) * width]
        if row[0] == 42 or struct.unpack_from("<i", shp, start)[0] == 0:
            continue
        kind, left, south, right, north, count, size = struct.unpack_from("<i4dii", shp, start)
        assert kind == 5
        if ((left - lon) * dx > END_X or (right - lon) * dx < X
                or (north - lat) * dz > END_Z or (south - lat) * dz < Z):
            continue
        city, area = (row[fields[f]].strip().decode("cp932") for f in ("CITY_NAME", "S_NAME"))
        # Preserve actual town names and suffixes. Strip only the county here in Hokkaido.
        city = city.rsplit("郡", 1)[-1]
        area = area.translate(str.maketrans("０１２３４５６７８９", "0123456789"))
        parts = struct.unpack_from(f"<{count}i", shp, start + 44) + (size,)
        offset = start + 44 + count * 4
        rings = []
        for a, b in zip(parts, parts[1:]):
            vertices = struct.iter_unpack("<dd", shp[offset + a * 16:offset + b * 16])
            p = [(round((u - lon) * dx * 100), round((v - lat) * dz * 100)) for u, v in vertices]
            assert p[0] == p[-1]
            rings.append(p)
        yield city + " " + (area or "（町字未確認）"), rings
    assert ptr == len(shp)


def grid_cells(rings):
    """Return all interior cells and a conservative superset of cells touching any edge."""
    x0, z0, pitch = X * 100, Z * 100, CELL * 100
    interior, edge = set(), set()
    scan = {}
    for ring in rings:
        for (ax, az), (bx, bz) in zip(ring, ring[1:]):
            xlo = max(0, (min(ax, bx) - x0) // pitch)
            xhi = min(NX - 1, (max(ax, bx) - x0) // pitch)
            zlo = max(0, (min(az, bz) - z0) // pitch)
            zhi = min(NZ - 1, (max(az, bz) - z0) // pitch)
            for j in range(zlo, zhi + 1):
                edge.update(range(NX * j + xlo, NX * j + xhi + 1))
                z = z0 + (j + .5) * pitch
                if (az > z) != (bz > z):
                    cross = ax + (bx - ax) * (z - az) / (bz - az)
                    scan.setdefault(j, []).append((cross - x0) / pitch)
    for j, xs in scan.items():
        assert len(xs) % 2 == 0
        xs.sort()
        for a, b in zip(xs[::2], xs[1::2]):
            left, right = max(0, math.floor(a)), min(NX, math.ceil(b))
            interior.update(range(j * NX + left, j * NX + right))
    return interior - edge, edge


def build(path):
    polygons = []
    cells = [[] for _ in range(NX * NZ)]
    border = set()
    for name, rings in read_shapes(path):
        inside, edge = grid_cells(rings)
        if not inside and not edge:
            continue
        for cell in inside | edge:
            cells[cell].append(len(polygons))
        border.update(edge)
        polygons.append([name, [[v for xy in ring for v in xy] for ring in rings]])
    # Places.at returns a string for unambiguous interior cells; arrays denote border candidates.
    keys = {"": 0}
    indices = []
    for idx, ids in enumerate(cells):
        if not ids:
            key = ""
        elif len(ids) == 1 and idx not in border:
            key = polygons[ids[0]][0]
        else:
            key = tuple(ids)
        indices.append(keys.setdefault(key, len(keys)))
    assert len(keys) <= 65536
    rows = []
    for key, run in itertools.groupby(indices):
        rows.extend([key, sum(1 for _ in run)])
    payload = dict(cell=CELL, x=X, z=Z, nx=NX, names=list(keys), rows=rows, polygons=polygons)
    print(f"{len(polygons)} records, {len(set(r[0] for r in polygons))} labels, "
          f"{len(indices)} cells, {len(border)} edge candidates, {len(keys)} keys")
    return ('// 総務省・経済産業省 令和3年経済センサス－活動調査 町丁・大字境界データ（e-Stat）を加工。address17/build.py\n'
            'const AddressAreas17=' + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ';\n')


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("zip", type=Path, help=SOURCE)
    cli.add_argument("--check", action="store_true", help="compare to tracked data without writing")
    args = cli.parse_args()
    js = build(args.zip)
    if args.check:
        if js != DEST.read_text("utf8"):
            raise SystemExit("Address payload does not match")
    else:
        DEST.write_text(js, encoding="utf8", newline="\n")
    print("data.js (LF) SHA-256", hashlib.sha256(js.encode()).hexdigest())
