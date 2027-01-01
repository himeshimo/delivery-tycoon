"""Only used for a clean, licensed development checkout. No downloads on play."""
import shutil, sys, subprocess
from urllib.request import urlopen
from hashlib import sha256
from build import work, module, base, manifest
from build import SKY
sys.path.insert(0,str(module/'tools'))
import rail_setup
def prepare():
    (work/'sky').mkdir(exist_ok=True,parents=True)
    for name in ['package.json','package-lock.json']:
        shutil.copyfile(base/name,work/name)
    npm=shutil.which('npm.cmd') or shutil.which('npm')
    if not npm:raise RuntimeError('npm required')
    subprocess.run([npm,'ci','--ignore-scripts','--no-audit','--no-fund'],cwd=work,check=True)
    rail_setup.PHOTOS.mkdir(exist_ok=True,parents=True)
    for name,expected in manifest['photos'].items():
        rail_setup.verify(name,expected,True)
    for size,digest in SKY.items():
        name=f'kloofendal_48d_partly_cloudy_puresky_{size}.hdr'
        p=work/'sky'/name
        if not p.exists():
            with urlopen('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/'+size+'/'+name,timeout=100) as res:
                data=res.read()
            if sha256(data).hexdigest()!=digest:raise ValueError(name)
            p.write_bytes(data)
        if sha256(p.read_bytes()).hexdigest()!=digest:raise ValueError(name)
if __name__=='__main__':
    prepare()
