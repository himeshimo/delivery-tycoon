"""Run the 0.1.9-R2-Gate3 regression suite in sequence. From the module root on Windows
with Playwright, Edge, Node.js and sharp available. Keep local log files outside Git.
"""
import hashlib
from pathlib import Path
import os
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
os.chdir(root)
out = 'REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html'
before = Path(sys.argv[1]).resolve()
logs = Path(sys.argv[2]).resolve()
logs.mkdir(parents=True,exist_ok=True)
(logs/'gates').mkdir(exist_ok=True)
(logs/'maps').mkdir(exist_ok=True)
assert hashlib.sha256(before.read_bytes()).hexdigest() == 'b8471178b05216c36896a4cdf157ff68ea2b494de470126e61fcfaee803c5043'
subprocess.run([sys.executable,'verify.py'],check=True)
env = dict(os.environ,BEFORE=str(before),OUT=out)
for option in ('LITE','SKIPUI','PREVIEW','CURRENT_ONLY'):
    env.pop(option,None)
tests = {
    'gate3':['gate3/check.cjs',out,str(logs/'gate3')],
    'seats':['seats19r2/check.cjs',out,str(logs/'seats')],
    'models':['air19r/test.cjs',out,str(logs)],
    'signal19':['signals19/verify.cjs',out],
    'shops19':['shops19/check.cjs',out,str(logs/'shops')],
    'home19':['homes19/check.cjs',out],
    'street19':['checks18/street19.cjs',out],
    'pavement':['land18/pavement.cjs'],
    'plain':['checks18/intersections.cjs'],
    'levels':['land18r/check.cjs'],
    'stairs':['station18r/geometry.cjs',str(logs/'stairs')],
    'walk':['station18r/walk.cjs',str(logs/'walk')],
    'boarding':['checks18/boarding.cjs',out,str(logs/'boarding')],
    'transfer':['connect18/check.cjs','--html',out,'--city',os.environ.get('KAWASAKI_CITY','../../../outputs/REAL-CITY-0.3.2-R/REAL-CITY-0.3.2-R/city')],
    'visit':['checks18/revisit.cjs',out,str(logs/'revisit.json')],
    'retain':['checks18/retention.cjs',out,str(logs/'retention.json')],
    'free':['checks18/free.cjs',out],
    'land':['land18/check.cjs'],
    'junctions':['checks18/junctions.cjs'],
    'trips':['checks18/trips.cjs',out],
    'airwalk':['air18/edge.cjs',out,str(logs/'air')],
    'cuts':['cuts18/check.cjs'],
    'roads':['routes18/check.cjs'],
    'airport':['air18/check.cjs'],
    'map':['address17r/check.cjs',out,str(logs/'maps')],
    'capture':['captures.cjs'],
    'gallery':[sys.executable,'gallery.py'],
    'sheets':['checks18/photos.cjs'],
    'viewer':['gallerytest.cjs'],
    'reference':['checks18/reference.cjs'],
    'validation':['check.cjs'],
    'normal':['through.cjs'],
    'lite':['through.cjs'],
    'bridges':['bridges/test.cjs'],
    'rail':['railwater17/check.cjs',out,str(logs/'rail')],
    'movement':['mobility17/check.cjs',out],
    'hall':['station/interior15.cjs'],
    'gates':['station/gates16.cjs',str(logs/'gates')],
    'station':['station/validate.cjs'],
    'address':['address17/edge.cjs',out,str(logs/'hud.json')],
    'mouse':['mouse.cjs'],
    'lamps':['quality14.cjs'],
    'labels':['engine16/atlas.cjs'],
}
# Older fixture builders can emit other historical filenames. Keep opt-in.
selected=sys.argv[3:] or [k for k in tests if k not in ('models','transfer','visit','validation','normal','mouse','lamps','labels','capture','gallery','sheets','viewer','reference','lite')]
assert set(selected)<=set(tests)
failures=[]
for key in selected:
    hash_before=hashlib.sha256(Path(out).read_bytes()).hexdigest()
    args=tests[key]
    with (logs/(key+'.log')).open('wb') as stream:
        result=subprocess.run(args if key=='gallery' else ['node',*args],stdout=stream,stderr=subprocess.STDOUT,
                              env=dict(env,LITE='1') if key=='lite' else env)
    assert hashlib.sha256(Path(out).read_bytes()).hexdigest()==hash_before,'build changed during '+key
    code=result.returncode
    print(key,code,flush=True)
    if code:
        failures.append(key)
        print((logs/(key+'.log')).read_text('utf8',errors='replace')[-600:],flush=True)
    (logs/(key+'.status')).write_text(json.dumps(dict(code=code,sha256=hash_before)),encoding='utf8')
if failures:
    raise SystemExit('failed '+','.join(failures))
