"""Rebuild the personal edition from a verified local engine checkout. Never vendored in git."""
import sys, shutil, re, subprocess, tarfile, argparse, json, hashlib
from pathlib import Path
base=Path(__file__).resolve().parent
module=base.parent
work=module/'work/native031'
manifest=json.loads((module/'verification/rail-direct/source.json').read_text(encoding='utf8'))
pin=manifest['commit']
SKY=dict(zip(['1k','2k','4k'],['fd94c84997b8a3c353b62c2125a9b44e19509956986a126e472684432a02d798','5244534e9cf5b606f2ff513aa00ddb161b0a4826ffd88a0d3bd03ac29247d198','3061c00a16ecae748e84fd6c44c04804f539c118bb66325db858bad87b11bf88']))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return p.read_text(encoding='utf-8-sig')
def write(p,s):p.write_text(s,encoding='utf8',newline='\n')
def patch(s,x,y):
    if s.count(x)!=1: raise ValueError('unexpected source: '+x)
    return s.replace(x,y)
def archive(repo):
    """Use archived files only; never execute the original build scripts."""
    src=work/'ref'
    src.mkdir(exist_ok=True,parents=True)
    p=subprocess.Popen(['git','-C',str(repo),'archive','--format=tar',pin,'--','app','models/ningen-web.vrm','*.glb','index.html','favicon.svg'],stdout=subprocess.PIPE)
    with tarfile.open(fileobj=p.stdout,mode='r|') as t:t.extractall(src,filter='data')
    if p.wait():raise RuntimeError(pin)
def build(baseline=False, core=False):
    src=work/'ref'
    d=work/('baseline' if baseline else 'engine' if core else 'fused')
    d.mkdir(exist_ok=True,parents=True)
    for sub in ['app','models']:
        def copychanged(a,b):
            f,p=Path(a),Path(b)
            if not p.exists() or p.stat().st_size!=f.stat().st_size or p.stat().st_mtime_ns!=f.stat().st_mtime_ns:
                shutil.copy2(a,b)
        shutil.copytree(src/sub,d/sub,dirs_exist_ok=True,copy_function=copychanged)
    for f in [*src.glob('*.glb'),src/'favicon.svg']:shutil.copyfile(f,d/f.name)
    dep=work/'node_modules/three'
    if json.loads(read(dep/'package.json'))['version']!='0.170.0': raise ValueError('Three r170 required')
    for name in ['controls/OrbitControls.js','csm/CSM.js','csm/CSMFrustum.js','csm/CSMShader.js','loaders/GLTFLoader.js','postprocessing/Pass.js','utils/BufferGeometryUtils.js']:
        dest=d/'vendor/jsm'/name
        dest.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(dep/'examples/jsm'/name,dest)
    shutil.copyfile(dep/'build/three.module.js',d/'vendor/three.module.js')
    shutil.copyfile(dep/'LICENSE',d/'vendor/LICENSE.txt')
    page=re.sub('<link [^>]*href="https://fonts\\.[^>]+>','',read(src/'index.html'))
    page=patch(page,'https://cdn.jsdelivr.net/npm/three@0.170.0/build/','./vendor/')
    page=patch(page,'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/','./vendor/jsm/')
    tex=d/'photos'
    tex.mkdir(exist_ok=True)
    for f,h in manifest['photos'].items():
        path=module/'work/direct/photos'/f
        if digest(path)!=h:raise ValueError(f)
        shutil.copyfile(path,tex/f)
    for k,h in SKY.items():
        name=f'kloofendal_48d_partly_cloudy_puresky_{k}.hdr'
        if digest(work/'sky'/name)!=h:raise ValueError(k)
        shutil.copyfile(work/'sky'/name,tex/name)
    photos=read(src/'app/photos.js')
    photos=re.sub('^const FROM = .*$', 'const FROM = new URL("../photos", import.meta.url).href;',photos,flags=re.M)
    photos=photos.replace('/Textures/jpg/1k/$'+'{name}/','/').replace('/HDRIs/hdr/$'+'{detail}/','/')
    write(d/'app/photos.js',photos)
    sound=re.sub('^const MELODIES = .*$', 'const MELODIES = { odakyu:null, keikyu:null, nambu:null, yokosuka:null };',read(src/'app/sound.js'),flags=re.M)
    write(d/'app/sound.js',sound)
    main=read(src/'app/main.js')+'\n'+read(base/'bridge.js')+'\n'
    if not baseline:
        main=patch(main,'  watchPace(now);','  if (!pace.fixed) watchPace(now);')
        main+='\npace.fixed=true; setGrade(0);\n'
        page=patch(page,'<title>鉄道シミュレーター</title>','<title>REAL CITY 0.3.1 · 川崎</title>')
        if not core:
            from fusion import integrate
            main,page=integrate(main,page,d)
    write(d/'app/main.js',main)
    write(d/'index.html',page)
    print('built',d,flush=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--repo',type=Path)
    parser.add_argument('--baseline',action='store_true')
    parser.add_argument('--core',action='store_true')
    opt=parser.parse_args()
    if opt.repo:archive(opt.repo)
    build(opt.baseline, opt.core)
