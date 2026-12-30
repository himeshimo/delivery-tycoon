"""Install pinned build tools and check the CC0 source maps for the railway renderer."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import json,shutil,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
TOOLS=ROOT/'tools/rail'
WORK=ROOT/'work/direct'
PHOTOS=WORK/'photos'
def verify(name,expected,download=False):
    dest=PHOTOS/name
    if not dest.exists() and download:
        stem=name.removesuffix('_1k.jpg')
        base=next(stem.removesuffix('_'+suffix) for suffix in ('diff','nor_gl','arm') if stem.endswith('_'+suffix))
        url=f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{base}/{name}'
        with urlopen(url,timeout=55) as res:
            raw=res.read()
        if sha256(raw).hexdigest()!=expected:raise ValueError(name)
        dest.write_bytes(raw)
    if not dest.exists() or sha256(dest.read_bytes()).hexdigest()!=expected:
        raise ValueError(f'Missing or changed texture: {name}. Run tools/rail_setup.py or restore the cached inputs.')
    return dest
def maps():
    return json.loads((TOOLS/'surfaces.json').read_text('utf8'))
if __name__=='__main__':
    PHOTOS.mkdir(exist_ok=True,parents=True)
    for name in ['package.json','package-lock.json']:
        shutil.copyfile(TOOLS/name,WORK/name)
    offline='--offline' in sys.argv
    npm=shutil.which('npm.cmd') or shutil.which('npm')
    subprocess.run([npm,'ci','--no-audit','--no-fund','--ignore-scripts']+(['--offline'] if offline else []),cwd=WORK,check=True)
    with ThreadPoolExecutor(max_workers=4) as pool:
        tasks=[pool.submit(verify,n,s,not offline) for n,s in maps().items()]
        print('Verified textures:',len([t.result() for t in tasks]))
