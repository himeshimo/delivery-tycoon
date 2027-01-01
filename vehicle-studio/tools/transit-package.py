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
def digest(data):
    return hashlib.sha256(data).hexdigest()

base = "VEHICLE-STUDIO-0.5/"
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
