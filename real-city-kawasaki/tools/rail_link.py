"""Link the locally supplied, pinned railway dependency. Never edit its checkout."""
from pathlib import Path
import base64, hashlib, json, os, re, subprocess, sys
from rail_setup import maps, verify
from stock_direct import bridge
from track_direct import bridge as track_bridge
ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'work'/'direct'
SRC=WORK/'src'
SHA='f55cace443171e3b6fa390d719c99397c9f08187'
EXPORTS={
 'scenery':'Builder, MATERIALS, stationSign, odakyuSign, pave',
 'motion':'Journey','trains':'Formation, consist, endLamps, destination, shadow, Traffic',
 'e233':'E233','gates':'doorways, Gates','bake':'hallPass, markCars, wear, wears, cabinLight',
 'light':'tuneTrain, skyMaterial','stock':'JR, ODAKYU','stock-adapter':'bindStock',
 'signals':'Signals','crossings':'Crossings','clear':'Clearance','sound':'Sound',
 'catenary':'Catenary, mast, gantry, beam','stations':'buildStation','stations-data':'STATIONS',
 'led':'drawBoard','lines':'Lines','route':'Route','rides':'Ride, SPECS',
 'terrain':'Terrain','passage':'Turnstiles','escalators':'Escalators, escalator','wickets':'wickets, LEAVES, LEAF',
 'photos':'surfaces','roomlight':'moved, shades','kawasaki':'lampMaterials','sellers':'sellers','track-adapter':'bindTrack'
}
def put(path,data):
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_bytes(data.encode() if isinstance(data,str) else data)

def link(repo):
    repo=Path(repo).resolve()
    env=dict(os.environ,GIT_NO_LAZY_FETCH='1',GIT_OPTIONAL_LOCKS='0')
    def git(*args):
        return subprocess.check_output(['git','-C',str(repo),*args],env=env)
    if git('rev-parse',SHA+'^{commit}').decode().strip()!=SHA:raise ValueError('Missing revision')
    index={row.split('\t')[1]:row.split()[2] for row in git('ls-tree','-r',SHA).decode().splitlines()}
    def content(name):
        data=git('cat-file','blob',index[name])
        assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==index[name]
        return data
    modules=[p for p in index if re.fullmatch('app/[a-z0-9-]+[.]js',p)]
    # Materialise a read-only input mirror, then stage separate import adapters.
    for p in modules:
        f=SRC/p
        if f.exists():
            data=f.read_bytes()
            if hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==index[p]:continue
        put(f,content(p))
    put(SRC/'app/stock-adapter.js',bridge((SRC/'app/main.js').read_text('utf8')))
    put(SRC/'app/track-adapter.js',track_bridge((SRC/'app/rails.js').read_text('utf8')))
    entry='\n'.join(f'export {{ {symbols} }} from "./app/{name}.js";' for name,symbols in EXPORTS.items())
    put(SRC/'entry.js',entry+"""
export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const bytes = name => RCFiles.bytes(name);
export const url = name => RCFiles.url(name);
export const geo = name => RCFiles.geo(name);
""")
    subprocess.run(['node',str(ROOT/'tools/rail-link.cjs')],cwd=WORK,check=True)
    used=json.loads((WORK/'modules.json').read_text('utf8'))
    items=['app/data/terrain.bin','e233-nambu-6cars.glb','odakyu-4000.glb','app/photo-worker.js']
    items+=['app/textures/'+n+'.jpg' for n in
        'train train-odakyu track track-normal ballast ballast-normal concrete concrete-normal contact crossing-shade fixture-dim fixture-shade vending-shade signal-foot'.split()]
    items+=['app/textures/'+n+'.webp' for n in 'cabin cabin-odakyu room3 room4'.split()]
    items+=['app/data/'+n+'-shade.bin' for n in ['crossing','gate','signal']]
    items+=['app/data/'+n+'.json' for n in ['route','lines','terrain']]
    files={}
    def add(key,raw):
        mime={'.js':'text/javascript','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'}.get(Path(key).suffix,'application/octet-stream')
        files[key]=[mime,base64.b64encode(raw).decode()]
    for p in items:
        if p not in index:raise KeyError(p)
        dst=WORK/'files'/p
        if not dst.exists():put(dst,content(p))
        raw=dst.read_bytes()
        assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==index[p]
        add(p.removeprefix('app/'),raw)
    photos={}
    for name,checksum in maps().items():
        p=verify(name,checksum)
        add(p.name,p.read_bytes())
        photos[p.name]=hashlib.sha256(p.read_bytes()).hexdigest()
    ledger={'commit':SHA,'modules':{p:index[p] for p in sorted(set(used)|{'app/main.js','app/rails.js'}) if p in index},'assets':{p:index[p] for p in items},'photos':photos}
    lock=ROOT/'verification/rail-direct/source.json'
    if lock.exists() and json.loads(lock.read_text('utf8'))!=ledger:raise ValueError('Unexpected input manifest. Review the sources.')
    put(WORK/'manifest.json',json.dumps(ledger,ensure_ascii=False,indent=2)+'\n')
    code=(ROOT/'engine/direct-files.js').read_text('utf8').replace('/*PAYLOAD*/{}',json.dumps(files,separators=(',',':')))
    code+='\n'+(WORK/'link.js').read_text('utf8')+'\nwindow.NambuRail=RailDependency; THREE.ShaderChunk.fog_fragment=originalFog03;\n'
    assert '</script' not in code.lower()
    put(WORK/'bundle.js',code)
    print('Linked',len(ledger['modules']),'railway modules,',len(items),'local assets,',len(photos),'CC0 maps')
if __name__=='__main__':
    link(sys.argv[1] if len(sys.argv)>1 else os.environ['NAMBU_SOURCE'])
