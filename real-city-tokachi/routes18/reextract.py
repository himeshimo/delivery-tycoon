"""Verify the distributable overlay against the pinned regional PBF.
Only the 29 named OSM ways are examined. No OSM users or full input are saved.
"""
import argparse
from hashlib import file_digest
import json
from pathlib import Path

EXPECTED = "22298a262208d08ef33dcc3db88101d0239202f3df9e1c89ffe0160e935bde03"
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"


def points(f):
    return set(zip(f[::2], f[1::2]))


def source_id(i):
    return -i - 2000000000 if i < -2000000000 else abs(i)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pbf", type=Path)
    args = parser.parse_args()
    with args.pbf.open("rb") as f:
        if file_digest(f, "sha256").hexdigest() != EXPECTED:
            raise ValueError("PBF revision differs. Review alignment before updating.")
    import osmium
    layer = (SRC / "routes18/data.js").read_text("utf8").split("const ROUTES_18=", 1)[1]
    overlay = json.loads(layer.strip().removesuffix(";"))
    wanted = {source_id(row[0]): row for row in overlay["extra"]}
    existing = json.loads((SRC / "osm.json").read_bytes())["roads"]
    nodes, common = set(), {}
    for row in existing:
        coords = points(row[7])
        nodes.update(coords)
        if row[0] in wanted:
            common.setdefault(row[0], set()).update(coords)

    def snap(x, z):
        candidates = [(x+i, z+j) for i in (-1,0,1) for j in (-1,0,1) if (x+i,z+j) in nodes]
        return min(candidates, key=lambda p: (p[0]-x)**2 + (p[1]-z)**2, default=(x,z))

    class Read(osmium.SimpleHandler):
        def way(self, w):
            if w.id not in wanted:
                return
            row = wanted.pop(w.id)
            coords = [snap(round((n.lon-143.2)*816500), round((42.92-n.lat)*1110940))
                      for n in w.nodes]
            if row[0] < 0:
                join = [j for j, p in enumerate(coords) if p in common[w.id]]
                coords = coords[max(join):] if row[0] < -2000000000 else coords[:min(join)+1]
            if [v for p in coords for v in p] != row[7]:
                raise ValueError("Mismatch in way " + str(w.id))
            if w.tags.get("ref", "") != row[6]:
                raise ValueError("Route reference " + str(w.id))
            if int(w.tags.get("oneway") == "yes") != row[4]:
                raise ValueError("Direction " + str(w.id))

    Read().apply_file(str(args.pbf), locations=True, idx="sparse_mem_array")
    if wanted:
        raise ValueError("Missing ways " + str(sorted(wanted)))
    print("OSM alignment verified", len(overlay["extra"]))


if __name__ == "__main__":
    main()
