"""Verify shipped evidence or collect it from checks18/run.py and gate3/check.cjs old."""
from pathlib import Path
import hashlib
import json
import sys

root = Path(__file__).resolve().parents[1]
trial = root/'REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html'
previous = 'b8471178b05216c36896a4cdf157ff68ea2b494de470126e61fcfaee803c5043'
suite = 'gate3 boarding transfer airwalk seats models airport gates'.split()
shots = ['gate3/'+s+'.jpg' for s in 'before front angle detail open play denied'.split()]+['boarding/confirm.jpg']
record = root/'gate3/results.json'


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def load(p):
    return json.loads(p.read_bytes())


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def collect(qa):
    checks = {}
    for k in suite:
        status = load(qa/(k+'.status'))
        require(status['code']==0 and status['sha256']==digest(trial),k)
        checks[k] = digest(qa/(k+'.log'))
    return dict(sha256=digest(trial), checks=checks,
                before=load(qa/'gate3/before.json'), after=load(qa/'gate3/check.json'),
                boarding=load(qa/'boarding.log'), transfer=load(qa/'transfer.log'),
                airport=load(qa/'airport.log'), pictures={p:digest(qa/p) for p in shots})


data = collect(Path(sys.argv[1])) if len(sys.argv)==2 else load(record)
after, before = data['after'], data['before']
require(data['sha256']==digest(trial)==after['html'] and before['html']==previous,'trial digests')
require(before['view']==after['view'] and before['edge']==after['edge'],'camera/browser mismatch')
require(set(data['checks'])==set(suite) and set(shots)==set(data['pictures']),'missing QA')
require(all(not r['issues'] for r in (before,after,data['boarding'],data['transfer'])),'browser errors')
require(len(after['lanes'])==2,'lane count')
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
samples = load(root/'gate3/bench.json')
require([s['sha256'] for s in samples]==[previous,after['html']], 'benchmark build pair')
require(all(s['edge']==after['edge'] and s['ms']>=20000 and s['frames']>0 and
            s['webgl']==0 and s['viewport']==samples[0]['viewport'] for s in samples),'benchmark')
road = load(root/'gate3/road.json')
require(road['sha256']==after['html'] and road['edge']==after['edge'] and not road['errors']
        and not road['requests'] and not road['fixed'] and len(road['runs'])==2,'road build')
for r,duration in zip(road['runs'],[300,90]):
    require(r['seconds']>=duration and r['distance']>0 and not any(
        r[k] for k in ('error','lost','missing')),'road regression')
# Compare preserved source spans, not just filenames or attribution comments.
for src,dst,prefixes in [
    ('passage','boarding',['const long = Math.hypot(b.x - a.x, b.z - a.z)',
        'inside = Math.abs(w) < lane.wide','Object.assign(lane, { used: true, end',
        'if (lane.used && lane.open && (end ?', 'if (!inside && lane.used)']),
    ('wickets','gateHardware',['const bow = (cl, ch, rl, rh, from, to, n)'])]:
    station = (root/('src/station16/'+src+'.js')).read_text('utf8')
    air = (root/('src/air18/'+dst+'.js')).read_text('utf8')
    for prefix in prefixes:
        start = station.index(prefix)
        end = station.index('\n',start) if src=='wickets' else station.index(';',start)+1
        require(station[start:end] in air,'port '+prefix)
if (root/'試遊ガイド.html').exists():
    for p,s in data['pictures'].items():
        require(digest(root/'views/gate3'/Path(p).name)==s,p)
if len(sys.argv)==2:
    record.write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
print('Verified',len(suite),'checks and',len(shots),'photo-free trial views',data['sha256'])
