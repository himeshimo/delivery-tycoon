"""Package tracked module files and distribution review renders. Verify CRC and each payload."""
import argparse
import hashlib
import subprocess
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("zip", type=Path)
parser.add_argument("--gallery", type=Path)
parser.add_argument("--shots", type=Path)
parser.add_argument("--exterior-review", type=Path)
parser.add_argument("--cab-review",type=Path)
args = parser.parse_args()
paths = subprocess.check_output(["git", "ls-files", "-z", "--", "."], cwd=root).decode().split("\0")
members = {s: root / s for s in paths if s and not s.startswith(".") and s != "AGENTS.md"}
assert all((root / name).is_file() and name in members for name in ("Library.html","transit/rail.md","assets/transit/rail.blend"))
if args.gallery:
    gallery = args.gallery / "compare.html"
    if '<meta name="vehicle-studio-review" content="public">' not in gallery.read_text(encoding="utf-8"):
        raise ValueError("Select the distribution gallery generated without reference photos")
    members["review/compare.html"] = gallery
    for name in ("floor-plan-r2.svg", "floor-plan-r3.svg", "boarding.webm"):
        members["review/" + name] = args.gallery / name
if args.shots:
    for f in args.shots.iterdir():
        if f.name in ("results.json", "fleet.webm", "index.html") or f.suffix.lower() == ".jpg":
            members["review/edge/" + f.name] = f
if args.exterior_review:
    review = args.exterior_review
    index = (review / "index.html").read_text(encoding="utf8")
    if "<title>外装比較 0.5 / 0.5-R</title>" not in index or "../" in index or "data:image/" in index:
        raise ValueError("Select the self-contained public model-only gallery")
    members["review/exterior/index.html"] = review / "index.html"
    members["review/exterior/exterior.webm"] = review / "exterior.webm"
    for version in ("before","after"):
        shots = list((review / version).glob("*.jpg"))
        assert len(shots) == 56
        for shot in shots:
            members[f"review/exterior/{version}/{shot.name}"] = shot
if args.cab_review:
    folder=args.cab_review
    if "<title>運転席と機体表記　0.5-R / 0.5-R2</title>" not in (folder/"index.html").read_text(encoding="utf8"):
        raise ValueError("Select the public cockpit review without third-party material")
    members["review/cab/index.html"]=folder/"index.html"
    for version in ("before","after","jal-before","jal-after"):
        for shot in (folder/version).glob("*.jpg"):
            members["review/cab/"+version+"/"+shot.name]=shot
def digest(data):
    return hashlib.sha256(data).hexdigest()

base = "VEHICLE-STUDIO-0.5-R2/" if args.cab_review else "VEHICLE-STUDIO-0.5-R/"
manifest = []
args.zip.parent.mkdir(parents=True, exist_ok=True)
target = args.zip.with_suffix(".partial")
with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
    for name, source in sorted(members.items()):
        data = source.read_bytes()
        if data.startswith(b"version https://git-lfs.github.com/spec/v1"):
            raise ValueError("Missing LFS content: " + name)
        manifest.append(digest(data) + "  " + name)
        z.writestr(base + name, data)
    z.writestr(base + "SHA256.txt", "\n".join(manifest) + "\n")
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    for row in manifest:
        expected, name = row.split("  ", 1)
        assert digest(z.read(base + name)) == expected
target.replace(args.zip)
args.zip.with_suffix(".sha256").write_text(digest(args.zip.read_bytes()) + "  " + args.zip.name + "\n",encoding="ascii")
print(len(manifest), "files verified", args.zip.stat().st_size, "bytes")
