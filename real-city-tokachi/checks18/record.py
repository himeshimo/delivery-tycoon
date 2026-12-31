"""Collect the offline acceptance evidence. Raw console logs stay local."""
from pathlib import Path
from hashlib import sha256
import json
import sys

folder = Path(sys.argv[1])
release = Path('REAL-CITY-TOKACHI-0.1.8-R.html')
hash_of = lambda f: sha256(Path(f).read_bytes()).hexdigest()
digest = hash_of(release)
photos = ['地形比較.jpg','地形俯瞰.jpg','橋詰検証.jpg','道路比較.jpg','空港比較.jpg',
          '帯広駅比較.jpg','徒歩検証.jpg','景観比較.html','実景照合.html','views/start.jpg','views/poses.json']
photos.extend('views/maps/'+name+'.jpg' for name in
              ('airport','city','corridor','hokuei','mobile','mobile-detail','station'))
steps = """land levels pavement plain junctions bridges cuts roads free trips lite airport airwalk
           stairs walk boarding transfer rail movement hall gates station address map mouse lamps
           labels capture gallery sheets viewer reference visit""".split()


def content(k):
    return (folder / (k+'.log')).read_text('utf8').strip()


def lines(k):
    return content(k).splitlines()


def load(line):
    return json.loads(line)


def fresh(k):
    status = load((folder / (k+'.status')).read_bytes())
    assert status == {'sha256':digest,'code':0}, k
    if k not in ('sheets','gallery'):
        assert content(k), k
    return 'PASS'


report = dict(version='0.1.8-R',sha256=digest,tests={k:fresh(k) for k in steps},
              pictures={p:hash_of(p) for p in photos})
poses = load(Path('views/poses.json').read_bytes())
assert poses['sha256']['post']==digest and len(poses['list'])==120
assert all(hash_of(Path('views',p['name']+'.jpg'))==p['sha256'] for p in poses['list'])
report['pairs'] = len(poses['list'])//2
report['deck'] = [load(line) for line in lines('pavement')]
report['planAngles'] = load(content('plain'))
report['bridges'] = load(lines('bridges')[0])
report['land'] = load(content('land'))
report['cuts'] = load(content('cuts')[content('cuts').index('[\n'):])
report['access'] = load(content('roads'))
report['freeDrive'] = [load(line) for line in lines('free')]
report['trips'] = load(lines('trips')[-1])
report['lightMode'] = load(content('lite'))
report['air'] = load(lines('airwalk')[-1])
report['boarding'] = load(content('boarding'))
report['transfer'] = load(content('transfer'))
transfer = report['transfer']
assert transfer['result']['station']=='京急川崎' and transfer['result']['walk']
assert not transfer['issues'] and not transfer['remote'] and not any(transfer['trip'].values())
assert not report['boarding']['issues'] and report['boarding']['marks'][-1]['at'][-1]
report['stairs'] = load(content('stairs'))
report['walk'] = load((folder/'walk/walk.json').read_bytes())
report['rail'] = load(content('rail'))
for key in ['lamps','address','map','gates','hall']:
    report[key] = [s.strip() for s in lines(key)]
report['atlas'] = load(content('labels'))
report['reference'] = load(content('reference'))
report['visit'] = lines('visit')[-1]
assert load(Path('evidence/revisit18r.json').read_bytes())['sha256']==digest
report['measurements']={}
for suffix in ('-rc',''):
    evidence=Path('evidence')
    candidate=load((evidence/('normal18r'+suffix+'.json')).read_bytes())['runs'][0]['sha256']
    if suffix:
        report['diagnosticBuild']=candidate
    else:
        assert candidate==digest
    for name in ('normal','fast','load','firstkm','firstload','repeat')+(() if suffix else ('revisit','retention')):
        f=evidence/(name+'18r'+suffix+'.json')
        data=load(f.read_bytes())
        if name in ('fast','normal'):
            assert not data['errors'] and not data['requests'] and data['runs'][0]['sha256']==candidate
        elif name not in ('load','firstload'):
            assert data['sha256']==candidate
        report['measurements'][f.as_posix()]=hash_of(f)
Path('evidence/regression18r.json').write_bytes((json.dumps(
    report,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode('utf8'))
print('PASS',len(steps),'tests and',len(photos),'deliverables',digest)
