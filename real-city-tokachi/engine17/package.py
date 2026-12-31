"""Bundle the tracked module, verified offline build and generated comparison output."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

name = 'REAL-CITY-TOKACHI-0.1.8-R'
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
gallery = json.loads((root/'views/poses.json').read_bytes())
require(len(gallery['list'])==120 and gallery['sha256']['post']==digest(root/(name+'.html')),'comparison')
files.update(Path('views')/(row['name']+'.jpg') for row in gallery['list'])
files.update(Path(x) for x in [name+'.html','景観比較.html','実景照合.html','views/start.jpg','地形比較.jpg','地形俯瞰.jpg','道路比較.jpg','空港比較.jpg','帯広駅比較.jpg','橋詰検証.jpg','徒歩検証.jpg','views/poses.json'])
files.update(Path('views/maps')/(x+'.jpg') for x in ['airport','city','corridor','hokuei','mobile','mobile-detail','station'])
report=json.loads((root/'evidence/regression18r.json').read_bytes())
for rel,expected in report['measurements'].items():
    require(Path(rel) in files and digest(root/rel)==expected,'unexpected measurement '+rel)
for rel,expected in report['pictures'].items():
    require(Path(rel) in files and digest(root/rel)==expected,'unexpected screenshot '+rel)
require(report['sha256']==digest(root/(name+'.html')),'wrong regression build')
archive = target/(name+'.zip')
require(not archive.exists(),'choose a fresh release folder')
with ZipFile(archive,'x',ZIP_DEFLATED,compresslevel=5) as z:
    for rel in sorted(files,key=Path.as_posix):
        require('..' not in rel.parts and not rel.is_absolute() and (root/rel).is_file(),rel)
        data=(root/rel).read_bytes()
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
        require(digest(restored/rel)==digest(root/rel),rel)
    check(restored)
    subprocess.run([sys.executable,'assemble.py','final'],cwd=restored,check=True)
    check(restored)
(target/'SHA256.txt').write_bytes(''.join(f'{digest(target/r)}  {r.as_posix()}\n'
                                   for r in sorted(files|{Path(archive.name)},key=Path.as_posix)).encode())
print('Restored',len(files),'files;',archive.stat().st_size,'bytes',digest(archive))
