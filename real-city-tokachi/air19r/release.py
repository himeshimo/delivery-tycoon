"""Bundle the tracked module, verified offline build and generated comparison output."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

name = 'REAL-CITY-TOKACHI-0.1.9-R'
root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]).resolve()
target.mkdir(exist_ok=True, parents=True)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(value, msg):
    if not value:
        raise ValueError(msg)


def check(base):
    subprocess.run([sys.executable,'verify.py'],cwd=base,check=True)
    subprocess.run([sys.executable,'-B','engine17/verify.py'],cwd=base,check=True)


check(root)
tracked = subprocess.check_output(['git','ls-files','-z','--','.'],cwd=root)
files = {Path(path.decode()) for path in tracked.split(b'\0') if path}
require(Path('src/mobility17/contact.jpg') in files and Path('src/railwater17/track.jpg') in files,'asset list')
blend_rel=Path('air19r/studio/interior.blend')
editor=Path(sys.argv[2]).resolve()
require(editor.read_bytes().startswith(b'BLENDER') and not b'Users' in editor.read_bytes(),'Use sanitized editor data')
files.update([Path(name+'.html'),Path('空港内装比較.html'),blend_rel])
files.update(p.relative_to(root) for p in (root/'views/airport19r').glob('*.jpg'))
def source(rel):
    return editor if rel==blend_rel else root/rel

report=json.loads((root/'evidence/regression19r.json').read_bytes())
for rel,expected in report['measurements'].items():
    require(Path(rel) in files and digest(source(rel))==expected,'unexpected measurement '+rel)
for rel,expected in report['pictures'].items():
    require(Path(rel) in files and digest(source(rel))==expected,'unexpected screenshot '+rel)
require(report['sha256']==digest(root/(name+'.html')),'wrong regression build')
archive = target/(name+'.zip')
require(not any(target.iterdir()),'choose a fresh release folder')
with ZipFile(archive,'x',ZIP_DEFLATED,compresslevel=5) as z:
    for rel in sorted(files,key=Path.as_posix):
        require('..' not in rel.parts and not rel.is_absolute() and source(rel).is_file(),rel)
        data=source(rel).read_bytes()
        entry=ZipInfo(name+'/'+rel.as_posix(),(2027,1,1,0,0,0))
        z.writestr(entry,data,compress_type=ZIP_DEFLATED,compresslevel=5)
        dest=target/rel
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_bytes(data)
with TemporaryDirectory(dir=target.parent) as work:
    with ZipFile(archive) as z:
        require(z.testzip() is None,'bad ZIP')
        z.extractall(work)
    restored=Path(work)/name
    for rel in files:
        require(digest(restored/rel)==digest(source(rel)),rel)
    check(restored)
    subprocess.run([sys.executable,'assemble.py','final'],cwd=restored,check=True)
    check(restored)
    subprocess.run([sys.executable,'-B','air19r/audit.py','--images'],cwd=restored,check=True)
(target/'SHA256.txt').write_bytes(''.join(f'{digest(target/r)}  {r.as_posix()}\n'
                                   for r in sorted(files|{Path(archive.name)},key=Path.as_posix)).encode())
print('Restored',len(files),'files;',archive.stat().st_size,'bytes',digest(archive))
