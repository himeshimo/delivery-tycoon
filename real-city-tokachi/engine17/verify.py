"""Audit the active code paths and intact extracts against the creator's Git tree."""
import hashlib
import re
import subprocess
import sys
from pathlib import Path

root=Path(__file__).resolve().parents[1]
commit='f55cace443171e3b6fa390d719c99397c9f08187'
def read(name):
    return (root/'src'/name).read_text('utf8')
def check(name, target, fragments):
    raw=subprocess.check_output(['git','-C',sys.argv[1],'show',commit+':app/'+name+'.js'])
    lines=raw.decode('utf8').splitlines()
    print(name,hashlib.sha256(raw).hexdigest())
    for a,b in fragments:
        piece=[s.strip() for s in lines[a-1:b] if s.strip()]
        text=[s.strip() for s in read(target).splitlines() if s.strip()]
        if not piece or '\n'.join(piece) not in '\n'.join(text):
            raise ValueError((name,a,b))
def require(value, msg):
    if not value:
        raise ValueError(msg)

if len(sys.argv)>1:
    check('main','engine17/main.js',[(104,107),(114,115),(278,289),
          (1501,1526),(1610,1612),(1687,1691),(1699,1700)])
    check('ground','engine17/roads.js',[(108,131),(133,168)])
    check('city','engine17/city.js',[(282,285)])
    check('loading','engine16/loading.js',[(4,10)])

# Since 0.1.8 main.js:1693-96 has been replaced by Kawasaki render-prep
# to compile representative materials. Check the active call and its target.
require('preparePrograms(renderer, scene, camera, post.color, THREE.REVISION)' in read('engine17/main.js'),'render prep')
require('renderer.compileAsync(group,camera,scene)' in read('engine17/programs18.js'),'compile')
html=(root/'REAL-CITY-TOKACHI-0.1.9-R3.html').read_text('utf8')
for name in ['seats19r2','air18/library','air18/radiance','air18/baked','air18/boarding','air18/boardingAudio','air18/gateHardware','air18/gateHall','air18/design','homes19','shops19','edge19','junction','traffic14','street16','objects','station16/walk','lift18r/main','air18/pier','air18/finishes','land18/pavement','air18/link', 'air18/main', 'cuts18/main', 'engine17/programs18', 'land18/banks', 'land18/joints', 'land18/seiryu', 'routes18/data', 'routes18/main',
             'engine17/entry','engine17/visibility','relief17r/data','relief17r/main','address17/atlas','engine17/city','engine17/main','engine17/roads','engine16/post',
             'engine16/light','engine16/loading','address17/main','address17/data',
             'mobility17/motion','railwater17/main','ui','world','view']:
    require(read(name+'.js').replace('</script','<\\/script') in html,name)
require(html.count('renderer.setAnimationLoop(frame)')==1,'frame owner')
require(not re.search(r'createEngine16|engine16\.run\(|function stream\(x,z,force=',html),'previous host')
require(html.count('startNambu17(Tokachi17)')==1,'city binding')
print('Active modules, host and entry OK')
