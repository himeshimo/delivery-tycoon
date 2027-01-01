"""Explicit online update. Cache only private inputs under ignored work/native032u."""
from pathlib import Path
import base64, concurrent.futures, hashlib, json, subprocess, time, urllib.request
from urllib.parse import quote

HERE=Path(__file__).resolve().parent
WORK=HERE.parent/'work/native032u'
REPO=WORK/'upstream'
BASE='f55cace443171e3b6fa390d719c99397c9f08187'
PIN='af340cc3f68aa757d06a76080041c7ba3a898880'
PROJECT='Himeyama/nambu-simulator'
RAW=f'https://raw.githubusercontent.com/{PROJECT}/{PIN}/'
def git(*args):
    return subprocess.check_output(['git','-C',REPO,*args],encoding='utf8').splitlines()
def oid(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()
def changes():
    return {row.split('\t')[1]:row.split()[3] for row in git('diff','--no-abbrev','--raw',BASE,PIN)}
def fetch(item):
    path,digest=item
    if '..' in Path(path).parts or Path(path).is_absolute():raise ValueError(path)
    if path.startswith('photos/'):
        name=Path(path).name
        texture=name.split('_diff_')[0].split('_arm_')[0].split('_nor_gl_')[0]
        urls=[f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{texture}/{name}']*3
        match=lambda b:b.startswith(b'\xff\xd8') and (digest is None or hashlib.sha256(b).hexdigest()==digest)
    else:
        urls=[RAW+quote(path)]*2+[f'https://api.github.com/repos/{PROJECT}/git/blobs/{digest}']
        match=lambda b:oid(b)==digest
    f=WORK/'input'/path
    f.parent.mkdir(exist_ok=True,parents=True)
    if f.exists() and match(f.read_bytes()):return
    for url in urls:
        try:
            with urllib.request.urlopen(url,timeout=40) as res:data=res.read()
            if url.startswith('https://api.'):data=base64.b64decode(json.loads(data)['content'])
            if not match(data):raise ValueError('content mismatch')
            f.write_bytes(data)
            return
        except Exception as e:
            err=e
            time.sleep(.6)
    raise ValueError((path,str(err)))
def main():
    if not REPO.exists():
        subprocess.run(['git','clone','--no-checkout','--depth','12','--filter=blob:none','--single-branch',f'https://github.com/{PROJECT}.git',REPO],check=True)
    # A new clone can be more than 12 commits past the version tested here.
    for sha in (PIN,BASE):
        key=sha+'^{commit}'
        if subprocess.run(['git','-C',REPO,'rev-parse','--verify','--quiet',key],stdout=subprocess.DEVNULL).returncode:
            git('fetch','--no-tags','--depth=1','--filter=blob:none','origin',sha)
        if git('rev-parse','--verify',key)!=[sha]:raise ValueError('Missing pin '+sha)
    changeset=changes()
    if len(changeset)!=192:raise ValueError('Unexpected change set')
    items=sorted(changeset.items(),key=lambda p:(not p[0].endswith(('.js','.py','.md','.html')),p[0]))
    manifest=HERE/'photos.json'
    photos=json.loads(manifest.read_text('utf8')) if manifest.exists() else {}
    for tex in ('red_brick_03','oak_veneer_01'):
        for kind in ('diff','arm','nor_gl'):
            p=f'photos/{tex}_{kind}_1k.jpg'
            items.append((p,photos.get(p)))
    with concurrent.futures.ThreadPoolExecutor(10) as pool:
        for i,_ in enumerate(pool.map(fetch,items)):
            if (i+1)%40==0:print('verified',i+1,flush=True)
    result={p:hashlib.sha256((WORK/'input'/p).read_bytes()).hexdigest() for p,_ in items if p.startswith('photos/')}
    (WORK/'photos.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
    for local,(url,sha) in json.loads((HERE/'fonts.json').read_text('utf8')).items():
        f=WORK/'fonts'/local
        f.parent.mkdir(exist_ok=True)
        if f.exists() and hashlib.sha256(f.read_bytes()).hexdigest()==sha:continue
        with urllib.request.urlopen(url,timeout=100) as res:data=res.read()
        if hashlib.sha256(data).hexdigest()!=sha:raise ValueError(local)
        f.write_bytes(data)
    print('Received and verified',len(items),'objects',PIN)
if __name__=='__main__':main()
