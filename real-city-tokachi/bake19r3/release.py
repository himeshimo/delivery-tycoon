"""Bundle the tracked module, verified offline build and generated comparison output."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

name = 'REAL-CITY-TOKACHI-0.1.9-R3'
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
# Only export validated captures of the game. Never include reference photos,
# unsanitized .blends, benchmark scratch or local file names.
qa=Path(sys.argv[2]).resolve()
report=json.loads((root/'bake19r3/results.json').read_bytes())
require(report['sha256']==digest(root/(name+'.html')),'unexpected build')
subprocess.run([sys.executable,'-B','bake19r3/verify.py'],cwd=root,check=True)
assets={}
def include(rel,source,expected):
    dest=Path(rel)
    require(not dest.is_absolute() and '..' not in dest.parts and dest not in files and dest not in assets,dest)
    require(source.resolve().is_relative_to(qa) and digest(source)==expected,source.name)
    assets[dest]=source
for mode in ('base','full','lite'):
    data=json.loads((root/('bake19r3/qa/'+mode+'.json')).read_bytes())
    for shot in data['images']:
        rel='views/r3/'+shot['id']+'-'+mode+'.jpg'
        include(rel,qa/'qa'/rel,shot['sha256'])
for leaf,expected in report['views'].items():
    include(leaf,qa/'qa'/leaf,expected)
for leaf,expected in report['blender'].items():
    include('Blender/'+leaf,qa/'masters'/leaf,expected)
require(len(assets)==41,'incomplete release')
files.update([Path(name+'.html'),*assets])
def payload(rel):
    return assets.get(rel,root/rel).read_bytes()


archive = target/(name+'.zip')
require(not any(target.iterdir()),'choose a fresh release folder')
with ZipFile(archive,'x',ZIP_DEFLATED,compresslevel=5) as z:
    for rel in sorted(files,key=Path.as_posix):
        require('..' not in rel.parts and not rel.is_absolute(),rel)
        data=payload(rel)
        entry=ZipInfo(name+'/'+rel.as_posix(),(2027,1,2,0,0,0))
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
        require(digest(restored/rel)==hashlib.sha256(payload(rel)).hexdigest(),rel)
    check(restored)
    subprocess.run([sys.executable,'-B','assemble.py','final'],cwd=restored,check=True)
    check(restored)
    subprocess.run([sys.executable,'-B','bake19r3/verify.py'],cwd=restored,check=True)
(target/'SHA256.txt').write_bytes(''.join(f'{digest(target/r)}  {r.as_posix()}\n'
                                   for r in sorted(files|{Path(archive.name)},key=Path.as_posix)).encode())
print('Restored',len(files),'files;',archive.stat().st_size,'bytes',digest(archive))
