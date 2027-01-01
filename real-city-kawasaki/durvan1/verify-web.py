"""Verify public checksums against staged Git objects and package scope."""
import json,subprocess,hashlib,re,sys
from pathlib import Path
from build import webbase,glbhash
repo=Path(sys.argv[1])
web=repo/'kawasaki-web'
def git(*args):
    return subprocess.check_output(['git','-C',str(repo),*args])
def hashes(raw):
    return {n:h for h,n in (row.split('  ',1) for row in raw.decode().splitlines())}
manifest='docs/SHA256SUMS.txt'
source=hashes(git('show',webbase+':kawasaki-web/'+manifest))
current=hashes((web/manifest).read_bytes())
assert len(source)==2557 and len(current)==2564
assert source.keys()<=current.keys()
assert current['app/vehicle/DURVAN.glb']==glbhash
assert source['app/vehicle/PCX-125.glb']==current['app/vehicle/PCX-125.glb']
assert current.keys()-source.keys()=={'app/vehicle/'+n for n in 'DURVAN.glb camera-bank.js cockpit.js fleet.js selector.js van-drive.module.js van.js'.split()}
actual={p.relative_to(web).as_posix() for p in web.rglob('*') if p.is_file()}
assert actual==set(current)|{manifest,'.gitattributes'}
assert not any(p.is_symlink() for p in web.rglob('*'))
staged={k.split('\t',1)[1][len('kawasaki-web/'):]:k.split()[1] for k in git('ls-files','--stage','--','kawasaki-web').decode().splitlines()}
assert actual==staged.keys()
for n,h in current.items():
    data=(web/n).read_bytes()
    assert hashlib.sha256(data).hexdigest()==h,n
    if h==source.get(n):continue
    assert n.startswith(('app/vehicle/','app/boards/','app/signs/','app/logos/','docs/')) or n in 'app/main.js app/plaza-vehicles.js app/rc-shops.js app/views.js app/walker.js course.html index.html'.split(),n
    assert data==git('show',':kawasaki-web/'+n),n
    if not n.endswith('.glb'):
        assert not re.search(r'git'+r'hub_pat|ghp_|[A-Za-z]:[\\/](?:Users|Documents)|127\.0\.0\.1|localhost|BEGIN PRIVATE|password\s*[:=]|authorization\s*[:=]|\.mjs|file://',data.decode('utf8'),re.I),n
assert (web/manifest).read_bytes()==git('show',':kawasaki-web/'+manifest)
print('verified',len(current),hashlib.sha256((web/manifest).read_bytes()).hexdigest())
