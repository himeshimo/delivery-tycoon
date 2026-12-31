"""Collect release evidence after run.py and the optional local inter-city test."""
import json
import hashlib
from pathlib import Path
import sys

logs = Path(sys.argv[1])
def sha(f):
    return hashlib.sha256(Path(f).read_bytes()).hexdigest()

def emit(f,obj):
    Path(f).write_bytes((json.dumps(obj, indent=2, ensure_ascii=False)+'\n').encode())

aux = Path(sys.argv[2]) if len(sys.argv)>2 else logs
def lines(f):
    return ((aux if f=='kaw' else logs)/(f+'.log')).read_text('utf-8-sig').splitlines()

digest=sha('REAL-CITY-TOKACHI-0.1.8.html')
report={'sha256':digest,'checks':{},'pictures':{},'earlierChecks':{}}
diagnostic=json.loads(Path('evidence/normal18-rc.json').read_bytes())['runs'][0]['sha256']
report['diagnosticBuild']=diagnostic
for test in ('free trips airwalk cuts roads land junctions airport map capture gallery sheets viewer '
             'reference bridges rail gates address hall station movement lite').split():
    block='checks'
    path=logs/(test+'.status')
    if not path.exists() and test in ('rail','gates','address','hall','station','movement','lite'):
        block='earlierChecks'
        path=aux/path.name
    status=json.loads(path.read_bytes())
    assert status==dict(code=0,sha256=digest if block=='checks' else diagnostic), (test,status)
    report[block][test]=status['code']
for src in ('segment18','repeat18'):
    segment=json.loads(Path('evidence/'+src+'.json').read_bytes())
    assert segment['sha256']==diagnostic
    report[src]=sha('evidence/'+src+'.json')
assert json.loads(Path('evidence/firstkm18.json').read_bytes())['sha256']==digest
for src in ('gpu18','load18','firstkm18','firstload18','fast18-rc','normal18-rc'):
    report[src]=sha('evidence/'+src+'.json')
for f in ('fast18','normal18'):
    data=json.loads(Path('evidence/'+f+'.json').read_bytes())
    assert not data['errors'] and not data['requests'] and data['runs'][0]['sha256']==digest
    report[f]=sha('evidence/'+f+'.json')
report['free']=[json.loads(line) for line in lines('free')]
report['routes']=json.loads(lines('trips')[-1])
report['walk']=json.loads(lines('airwalk')[-1])
report['reference']=json.loads(lines('reference')[-1])
connection=json.loads(lines('kaw')[-1])
assert connection['result']['station']=='京急川崎' and connection['result']['walk']
assert not connection['issues'] and not connection['remote']
report['transferBuild']=diagnostic if aux!=logs else digest
report['transfer']=connection
poses=json.loads(Path('views/poses.json').read_bytes())
assert poses['sha256']['post']==digest and len(poses['list'])==120
for shot in poses['list']:
    assert sha('views/'+shot['name']+'.jpg')==shot['sha256']
report['pairs']=len(poses['list'])//2
for name in ['views/poses.json','views/start.jpg','地形比較.jpg','地形俯瞰.jpg','道路比較.jpg','空港比較.jpg','橋詰検証.jpg',
             '景観比較.html','実景照合.html',*['views/maps/'+f+'.jpg' for f in
             ('airport','city','corridor','hokuei','mobile','mobile-detail','station')]]:
    report['pictures'][name]=sha(name)
emit('evidence/regression18.json',report)
print(len(report['checks']),'passed,',report['pairs'],'pairs,',digest)
