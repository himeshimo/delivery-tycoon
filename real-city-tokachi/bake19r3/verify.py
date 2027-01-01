# Offline evidence checks. Collect with path to the fresh QA root as argument.
from pathlib import Path
import hashlib, json, struct, sys, base64

root=Path(__file__).resolve().parents[1]
pkg=root/'bake19r3'
sys.path.insert(0,str(root))
from bake19r3.packet import collect as packet
from bake19r3.qa.report import validate

trial=root/'REAL-CITY-TOKACHI-0.1.9-R3.html'
suite='gate3 boarding transfer airwalk seats models airport gates stairs walk free movement'.split()
archive=pkg/'results.json'
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def load(path):
    return json.loads(path.read_bytes())
def require(ok,message):
    if not ok:raise ValueError(message)

def collect(qa):
    logs=qa/'checked'
    bench=validate(qa/'qa')
    for k,record in bench.items():
        require(load(pkg/'qa'/(k+'.json'))==record,'measurements '+k)
    checks={}
    for key in suite:
        s=load(logs/(key+'.status'))
        require(s['code']==0 and s['sha256']==digest(trial),key)
        checks[key]=digest(logs/(key+'.log'))
    return dict(sha256=digest(trial),checks=checks,after=load(logs/'gate3/check.json'),
        boarding=load(logs/'boarding.log'),transfer=load(logs/'transfer.log'),
        airport=load(logs/'airport.log'),roads=[json.loads(t) for t in (logs/'free.log').read_text('utf8').splitlines() if t.startswith('{')],
        blender={n:digest(qa/'masters'/n) for n in ('fittings.blend','terminal.blend','palette.blend')},
        views={k:digest(qa/'qa'/k) for k in ['ベイク比較.html','比較結果.md']})

bundle=packet()
binary=(pkg/'form/fittings.glb').read_bytes()
gl=json.loads(binary[20:20+struct.unpack_from('<I',binary,12)[0]])
require(len(gl['meshes'])==len(bundle['uv'])==11,'fittings count')
for m in gl['meshes']:
    name=m['name']
    original,v,ix=bundle['uv'][name]
    n=gl['accessors'][m['primitives'][0]['attributes']['POSITION']]['count']
    indices=list(struct.iter_unpack('<H',base64.b64decode(ix)))
    vertices=list(struct.iter_unpack('<3H',base64.b64decode(v)))
    require(max(indices)[0]<len(vertices)==n and len(indices)%3==0,name)
    require(max(p[0] for p in vertices)<original and len({p[1:] for p in vertices})>20,name+' uv')
data=collect(Path(sys.argv[1])) if len(sys.argv)==2 else load(archive)
after=data['after']
require(digest(trial)==data['sha256']==after['html'] and not after['issues'],'HTML or browser')
require(set(data['checks'])==set(suite) and len(after['lanes'])==2,'suite')
require(len(data['roads'])==3 and all(leg['arrived'] and not leg['stuck'] and leg['cab'] for leg in data['roads']),'drive')
for i,lane in enumerate(after['lanes']):
    require(not any(g['open'] for g in lane['closed']['g']),'initial position')
    require(lane['opened']['g'][i]['open'] and not lane['opened']['g'][1-i]['open'],'independence')
    p = lane['passed']
    require(p['armed'] and not p['prompt'] and not any(g['turn'] for g in p['g']),'passage')
    require(p['events'][-3:]==['ok','open','close'],'audio sequence')
require([a[0] for a in after['audio']]==[.36,.19,.42,.42,.19,.42,.42],'sound duration')
require(all(state=='running' and .01<peak<1 for _,state,peak in after['audio']),'silent or clipped')
b,t = data['boarding'],data['transfer']
require(all(b[k] for k in ['cancel','escape','holdSuppressed','offlineHelp']),'cancel')
require(all(m['at'][-1]==(m.get('name')=='door') for m in b['marks']),'early prompt')
require(t['remote']==0 and t['cancelledAndReentered'] and t['result']['station']=='京急川崎','connection')

base=load(pkg/'qa/base.json')
require(base['sha256']=='4209826ab087765e45faf0edd5e4ce9c14843436b69dcb82ef45dcd129016995','old build')
for mode in ('base','full','lite'):
    test=load(pkg/'qa'/(mode+'.json'))
    require(test['edge']==after['edge'] and test['mode']==mode and not test['issues'] and not test['scout'],mode)
    require(len(test['images'])==12 and len(test['pans'])==2,mode)
    require(all(p['frames']>0 and not p['gl'] and not p['grade'] for p in test['pans']),mode)
    if mode!='base':
        require(test['sha256']==data['sha256'],mode+' hash')
    for ref,shot in zip(base['images'],test['images']):
        require(ref['id']==shot['id'] and ref['camera']==shot['camera'] and ref['local']==shot['local'],mode+' camera')
        if mode!='base':
            s=shot['bake']
            require(s['loaded']==5 and s['parts']==11 and s['ready'],mode+' loaded')
            for key in ('bytes','gpu'):
                require(s['gpuBytes' if key=='gpu' else key]==sum(f[key] for f in bundle['maps'][mode].values()),key)
        if (root/'ベイク比較.html').exists():
            require(digest(root/'views/r3'/(shot['id']+'-'+mode+'.jpg'))==shot['sha256'],shot['id'])
if (root/'ベイク比較.html').exists():
    for k,v in data['views'].items():require(digest(root/k)==v,k)
    for k,v in data['blender'].items():require(digest(root/'Blender'/k)==v,k)
if len(sys.argv)==2:
    archive.write_bytes((json.dumps(data,ensure_ascii=False,indent=1)+'\n').encode())
print('OK: two WebP packs, 11 fitted meshes, 3 editions, 36 captures,',len(suite),'regressions')
