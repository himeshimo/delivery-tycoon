"""Collect the offline acceptance evidence. Raw console logs stay local."""
from pathlib import Path
from hashlib import sha256
import json
import sys

folder = Path(sys.argv[1])
release = Path('REAL-CITY-TOKACHI-0.1.9.html')
hash_of = lambda f: sha256(Path(f).read_bytes()).hexdigest()
digest = hash_of(release)
photos = ['信号比較.jpg','街区俯瞰.jpg','橋詰検証.jpg','沿道比較.jpg','商店比較.jpg',
          '住宅と街路.jpg','徒歩検証.jpg','景観比較.html','実景照合.html','views/start.jpg','views/poses.json']
photos.extend('views/maps/'+name+'.jpg' for name in
              ('airport','city','corridor','hokuei','mobile','mobile-detail','station'))
steps = """signal19 shops19 home19 street19 land levels pavement plain junctions bridges cuts roads free trips lite airport airwalk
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


report = dict(version='0.1.9',sha256=digest,tests={k:fresh(k) for k in steps},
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
report['urban']={k:load(content(k)) for k in ('signal19','home19','street19')}
report['urban']['shops19']=load((folder/'shops/audit.json').read_bytes())
assert len(report['urban']['shops19'])==12
report['stairs'] = load(content('stairs'))
report['walk'] = load((folder/'walk/walk.json').read_bytes())
report['rail'] = load(content('rail'))
for key in ['lamps','address','map','gates','hall']:
    report[key] = [s.strip() for s in lines(key)]
report['atlas'] = load(content('labels'))
report['reference'] = load(content('reference'))
report['visit'] = lines('visit')[-1]
assert load(Path('evidence/revisit19.json').read_bytes())['sha256']==digest
report['measurements']={}
for name in ('normal','fast','load','revisit','retention'):
    f=Path('evidence')/(name+'19.json')
    data=load(f.read_bytes())
    if name in ('fast','normal'):
        assert not data['errors'] and not data['requests'] and data['runs'][0]['sha256']==digest
    elif name!='load':
        assert data['sha256']==digest
    report['measurements'][f.as_posix()]=hash_of(f)
for group,prefix in [('paired','segment'),('reverse','reverse')]:
    paired=Path('evidence')/(group+'19.json')
    report['measurements'][paired.as_posix()]=hash_of(paired)
    samples=load(paired.read_bytes())
    for version in ('pre','post'):
        f=Path('evidence')/(prefix+'19-'+version+'.json')
        r=load(f.read_bytes())
        assert r['sha256']==poses['sha256'][version] and r['from']==720
        assert hash_of(f)==samples[version]['sha256']
        report['measurements'][f.as_posix()]=hash_of(f)
Path('evidence/regression19.json').write_bytes((json.dumps(
    report,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode('utf8'))
print('PASS',len(steps),'tests and',len(photos),'deliverables',digest)
