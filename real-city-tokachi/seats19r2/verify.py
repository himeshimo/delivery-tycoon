"""Record only whitelisted local trial results, or check the packaged evidence."""
from pathlib import Path
from hashlib import sha256
import json
import sys

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'air19r'))
from audit import check_glb

trial=root/'REAL-CITY-TOKACHI-0.1.9-R2.html'
ledger=root/'evidence/regression19r2.json'


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def capture(qa):
    summary={}
    for path in sorted(qa.glob('*.status')):
        row=read(path)
        assert row['sha256']==digest(trial) and row['code']==0,path.name
        log=qa/(path.stem+'.log')
        assert log.exists()
        summary[path.stem]=dict(exit=row['code'],logHash=digest(log))
    pictures={}
    for folder,names in [('boarding',['gate','fixed','pier','sill','confirm']),
                         ('seats',[site+'-'+state for site in ('platform','opposite','lounge','apron','lobby')
                                   for state in ('stand','sit')])]:
        for name in names:
            path=qa/folder/(name+'.jpg')
            pictures[path.relative_to(qa).as_posix()]=digest(path)
    perf=root/'perf19r2'
    result={'sha256':digest(trial),'checks':summary,
            'seats':read(qa/'seats/seats.json'),'survey':read(qa/'survey.json'),
            'boarding':read(qa/'boarding.log'),'transfer':read(qa/'transfer.log'),
            'measurements':{f.relative_to(root).as_posix():digest(f) for f in sorted(perf.glob('*.json'))},
            'pictures':pictures}
    return result


def verify(info):
    check_glb()
    pier=(root/'src/air18/pier.js').read_text('utf8')
    draw=pier[pier.index(' function draw('):pier.index(' return {floor,height,along')]
    assert sha256(draw.encode()).hexdigest()=='6312e0bee3f973ddea60d3b9482e2706ca3597e312d80f335e99158f0befeb80'
    assert digest(root/'air19r/studio/interior.glb')=='fd91c30c5e44e392a4dafd5c7e45ae683bdee856d38915fc6a5c27f6e69f032b'
    assert info['sha256']==digest(trial)
    for name,key in info['measurements'].items():
        assert digest(root/name)==key,name
    for name,key in info['pictures'].items():
        if (root/'試遊ガイド.html').exists():
            assert digest(root/'views/interaction19r2'/Path(name).name)==key,name
    tests=info['checks']
    assert {'seats','boarding','transfer','free','stairs','airwalk','trips','gates','models'}<=tests.keys()
    assert all(row['exit']==0 for row in tests.values())
    survey=info['survey']
    assert survey['sha256']==info['sha256'] and not survey['errors'] and not survey['blocked']
    assert len(survey['expected'])==40 and sum(survey['expected'].values())==264
    assert survey['expected']==survey['passed']
    seats=info['seats']
    assert not seats['errors'] and seats['final']['seats']==246 and not seats['final']['active']
    assert len(seats['results'])==5
    for row in seats['results']:
        assert row['safe'] and row['seat']['progress']==1 and not row['standing']['active']
        assert row['seat']['cameraY']<row['standing']['cameraY']
    off=info['boarding']
    assert not off['issues'] and all(off[k] for k in ('cancel','escape','holdSuppressed','offlineHelp'))
    connected=info['transfer']
    assert connected['cancelledAndReentered'] and not connected['remote'] and not connected['issues']
    assert connected['result']['station']=='京急川崎' and connected['result']['walk']
    pixels=read(root/'perf19r2/pixels.json')
    assert pixels['sha256']==digest(trial) and not pixels['errors']
    assert len(pixels['points'])==9
    assert all(r['peak']==0 and not r['err'] for r in pixels['points'])
    print('R2 verified',len(tests),'checks,',len(info['pictures']),'images,',len(info['measurements']),'measurements')


if __name__=='__main__':
    if len(sys.argv)==2:
        data=capture(Path(sys.argv[1]))
        verify(data)
        ledger.write_bytes((json.dumps(data,ensure_ascii=False,indent=1)+'\n').encode())
    else:
        verify(read(ledger))
