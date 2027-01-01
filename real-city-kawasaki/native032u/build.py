"""Reconcile two pinned upstream trees and two licensed local builds, with no network at build time."""
from pathlib import Path
import argparse,hashlib,json,re,shutil,subprocess,tempfile
from acquire import HERE,WORK,BASE,PIN,git,changes,oid

M=HERE.parent
OLD=M/'work/native031/ref'
INPUT=WORK/'input'
R=M/'work/native032r/fused'
REF=M/'work/native031/baseline'
FONTS=''.join('@font-face{font-family:"Noto Sans '+k.upper()+'";src:url("./fonts/'+k+'.ttf") format("truetype");font-weight:100 900;font-display:swap}\n' for k in ('jp','kr','sc'))
text=lambda f:f.read_text(encoding='utf-8-sig')
def write(f,s):f.write_text(s,encoding='utf8',newline='\n')
def once(s,a,b):
    if s.count(a)!=1:raise ValueError(a[:95])
    return s.replace(a,b)
def merge(name,ours,old,new):
    # Do not rebase the local deployment or replace the licensed reference.
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        for k,t in [('old',old),('new',new),('rc',ours)]:write(Path(tmp)/k,t.rstrip('\n')+'\n')
        m=subprocess.run(['git','merge-file','--diff3','-p','rc','old','new'],cwd=tmp,stdout=subprocess.PIPE)
    if m.returncode>2:raise ValueError('Unsupported merge '+name)
    def decide(match):
        a,b,c=match.groups()
        if name=='app/main.js' and 'shops.inlay(' in c and 'const rcRetail' in a:
            return c+a[a.index('const rcRetail'):]
        if name=='app/scenery.js' and 'land.chains.fronts.on' in c and 'rcFacade' in a:
            return a.splitlines(True)[0]+c.splitlines(True)[1]
        raise ValueError('Unresolved adaptation '+name+' '+a[:70])
    s=re.sub(r'^<<<<<<< rc\n(.*?)^\|\|\|\|\|\|\| old\n(.*?)^=======\n(.*?)^>>>>>>> new\n',decide,m.stdout.decode().replace('\r\n','\n'),flags=re.M|re.S)
    if '<<<<<<<' in s:raise ValueError(name)
    if name=='app/scenery.js':
        # A parcel may yield zero or several rings. The R facade flag and the
        # roof ID belong to the original building, never to a flattened index.
        s=once(s,'for (const [index, [code, size, ...steps]] of carve(list).entries()) {',
               'for (const [index, source] of list.entries()) for (const [code, size, ...steps] of carve([source])) {')
        s=once(s,'front: list[index].rcFacade','front: source.rcFacade')
    return s
def shuku(s):
    # Keep R's name artwork, with the brown edge now modelled around it.
    s=once(s,'{ wide: W, high: H, shoulder: S } = GABLE, low = CEIL - 0.08','W = 8.47, H = W*448/2560, S = H*.25, low = 3.01')
    s=once(s,'sign(nameBoard(), W, H, FRONT - 1.02, low + H / 2, mid, [-1, 0]);',
        'sign("rc:jrGableBase", W,H, FRONT-1.035, low + H/2, mid, [-1,0], true);')
    start=s.index('  sign(signboard("familymart.svg"')
    return s[:start]+s[s.index('\n',start)+1:]
def validate():
    delta=changes()
    if len(delta)!=192:raise ValueError('Unrecognised pin')
    for n,h in delta.items():
        if oid((INPUT/n).read_bytes())!=h:raise ValueError(n)
    # Verify the old runtime inputs even when the remote was cloned without blobs.
    for row in git('ls-tree','-r',BASE,'--','app','index.html'):
        meta,n=row.split('\t',1)
        if n not in delta:continue
        b=(OLD/n).read_bytes()
        if oid(b)!=meta.split()[2]:
            if not n.endswith(('.js','.html')) or oid(b.replace(b'\r\n',b'\n'))!=meta.split()[2]:
                raise ValueError('Old file mismatch '+n)
    return delta
def build(baseline=False,stage=False):
    delta=validate()
    origin=REF if baseline else R
    d=WORK/('baseline' if baseline else 'trial' if stage else 'fused')
    if not (origin/'app/main.js').is_file():raise FileNotFoundError(origin)
    def copy(a,b):
        f,p=Path(a),Path(b)
        if f.suffix in ('.js','.mjs','.html','.css','.json') or not p.is_file() or p.stat().st_size!=f.stat().st_size or p.stat().st_mtime_ns!=f.stat().st_mtime_ns:shutil.copy2(a,b)
    shutil.copytree(origin,d,dirs_exist_ok=True,copy_function=copy)
    counts={}
    for n in delta:
        if not n.startswith('app/') or n=='app/logos/mybasket.png':continue
        f=d/n
        f.parent.mkdir(exist_ok=True,parents=True)
        if not n.endswith('.js') or not (OLD/n).exists():
            shutil.copy2(INPUT/n,f)
            counts[n]='direct'
            continue
        old=text(OLD/n).replace('?v=84','?v=90')
        new=text(INPUT/n)
        local=text(origin/n).replace('?v=84','?v=90')
        if local==old:
            shutil.copy2(INPUT/n,f)
            counts[n]='direct'
        elif new==old:
            write(f,local)
            counts[n]='revision'
        elif not baseline and n=='app/shukugawara.js':
            write(f,shuku(new))
            counts[n]='station'
        else:
            write(f,merge(n,local,old,new))
            counts[n]='merge'
    for f in [*(d/'app').glob('*.js'),*(d/'app').glob('*.mjs')]:
        data=text(f)
        if '?v=84' in data:write(f,data.replace('?v=84','?v=90'))
    # The upstream HTML changes only module versions and requested Google fonts.
    def plain(page):return re.sub(r'<link [^>]*href="https://fonts\.[^>]+>','',page).replace('?v=84','?v=90')
    if plain(text(OLD/'index.html'))!=plain(text(INPUT/'index.html')):raise ValueError('Check new shell')
    html=once(plain(text(origin/'index.html')),'</head>','<style>'+FONTS+'</style>\n</head>')
    if not baseline:
        if not stage:
            import shops_u
            shops_u.integrate(d)
        main=d/'app/main.js'
        write(main,text(main).replace('0.3.2-R','0.3.2-U'))
        html=html.replace('0.3.2-R','0.3.2-U')
    write(d/'index.html',html)
    for manifest in ('photos','fonts'):
        for name,v in json.loads(text(HERE/(manifest+'.json'))).items():
            src,sha=(INPUT/name,v) if manifest=='photos' else (WORK/'fonts'/name,v[1])
            if hashlib.sha256(src.read_bytes()).hexdigest()!=sha:raise ValueError(name)
            (d/manifest).mkdir(exist_ok=True)
            shutil.copy2(src,d/manifest/src.name)
    for n in counts:
        if counts[n]=='direct' and oid((d/n).read_bytes())!=delta[n]:raise ValueError('unexpected changed input '+n)
    write(WORK/(d.name+'-audit.json'),json.dumps(counts,indent=2)+'\n')
    print(d.name,{k:list(counts.values()).count(k) for k in set(counts.values())})
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--baseline',action='store_true')
    p.add_argument('--stage',action='store_true')
    opts=p.parse_args()
    build(opts.baseline,opts.stage)
