"""Check shipped QA evidence, model intake hashes and binding to this trial."""
from pathlib import Path
import json,hashlib,re,sys
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from vehicle20.pack import source

v=root/'vehicle20'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def data(f):return json.loads((v/'results'/f).read_bytes())
def check(ok,label):
    if not ok:raise ValueError(label)

html=root/'REAL-CITY-TOKACHI-0.2.1.html'
tests=data('checks.json')
speed=data('speeds.json')
check(sha(html)==speed['sha256'] and speed['baseline']==tests['versions'][2],'updated release')
check([r['id'] for r in speed['cases']]==['van','pcx','gyro','stock'],'road coverage')
for row,limit in zip(speed['cases'],[140,98,60,60]):
    for mode,kmh in [('full',limit),('slow',30),('reverse',-14.4)]:
        sample=row[mode]
        check(sample['kmh']==kmh and abs(sample['metres']-abs(kmh)/3.6)<.02,row['id']+mode)
        check(sample['hud']==f'{round(kmh)} km/h' and (row['id']=='stock' or sample['studio']==kmh),'instruments')
check(len(tests['tests'])==15 and not any(r['code'] for r in tests['tests'].values()),'suite')
a=tests['transfer']
check(a['cancelledAndReentered'] and not a['issues'] and a['remote']==0 and a['result']['station']=='京急川崎','transfer')
check(all(tests['boarding'][k] for k in ('cancel','escape','holdSuppressed','offlineHelp')),'offline')
check(not tests['stairs']['failures'] and tests['airport']['returnTrips']==2,'indoor')
check(len(tests['routes'])==2,'routes')
check(len(json.loads((v/'exchange.json').read_bytes()))==14,'exchange')
check(len(list(source()))==8,'admission')
page=html.read_text('utf8')
check('VehicleCabin20' in page and 'TransitBusRide' in page and 'Rail20.prime()' in page and 'Boarding_L1' in page,'modules')
check(len(re.findall('renderer.setAnimationLoop\\(frame\\)',page))==1,'single engine')
shotlist=(v/'preview.sha256').read_text('utf8').splitlines()
check(len(shotlist)==29,'photos')
for row in shotlist:
    h,name=row.split('  ')
    check(sha(v/'previews'/name)==h,name)
for label,i in [('pilot',1),('release',2)]:
    for kind in ['off','on']:
        p=data(label+'-'+kind+'.json')
        check(tests['versions'][i]==p['sha256'] and p['vehicles']==kind and p['errors']==p['requests']==0,'perf')
        check(len(p['runs'])==(1 if kind=='off' else 2),'count')
        for n,r in enumerate(p['runs']):
            check(r['seconds']>=(300 if n else 65) and r['cab'] and not r['low'] and not r['lost'] and not r['error'] and not r['missing'],'drive')
            check(bool(r['fleet'])==(kind=='on'),'fleet')
for kind in ['on','off']:
    p=data('probe-'+kind+'.json')
    check(p['sha256']==tests['versions'][2] and p['fixed'] and p['fromMetres']==2250 and p['vehicles']==kind,'probe config')
    check(p['runs'][0]['grades']==[0] and p['runs'][0]['seconds']>=38 and not p['requests'] and not p['errors'],'probe drive')
ride={r['name']:r['s'] for r in data('ride.json')}
check(ride['door']['bus']['near'] and ride['aboard']['bus']['passenger']=='seated','middle door')
check(ride['aisle']['bus']['standing'] and not ride['reseat']['bus']['standing'],'aisle')
check(ride['rolling']['bus']['speed']>3 and ride['rolling']['bus']['requested']==1,'bell')
check(ride['exit']['bus']['front']>.96 and ride['frontDoor']['bus']['passenger']=='alighting','exit')
check(ride['outside']['bus']['passenger']=='outside' and ride['outside']['audio']['bell']==2,'outside')
check(ride['railSeat']['rail']['seated'] and not ride['railAisle']['rail']['seated'],'seat 7B')
check(ride['railMoving']['rail']['speed']>1 and not ride['railMoving']['rail']['doors'],'rail')
for k in ('pcx','van','gyro'):
    check(ride[k+'-park']['road']['stopped'] and ride[k+'-drive']['road']['active'] and ride[k+'-move']['road']['speed']>.3,k)
check(ride['garage']['road']['parked']==3,'parking')
p=ride['airDoor']['air']
check(p['stand'] and max(abs(a-b) for a,b in zip(p['anchor'],[24.53,2.825,-74]))<.001,'737-700')
e=root/'experience21'
tour=dict(json.loads((e/'tour.json').read_bytes()))
check(tour['board']['station']=='帯広' and tour['entry']['following'] and tour['seat']['seated'],'Obihiro ride')
check(tour['locked']['speed']>0 and not tour['locked']['leaving'] and not tour['exit']['following'] and tour['exit']['station']=='札内','alight')
check(tour['fast']['express'] and tour['airLounge']['phase']=='着陸滑走' and tour['airDeck']['phase']=='上昇','modes')
for key,operator in [('airJal','JAL'),('airAna','ANA'),('air','AIRDO')]:
    s=tour[key]
    check(s['operator']==operator and s['stand'] and s['flight'] and max(abs(a-b) for a,b in zip(s['anchor'],[24.53,2.825,-74]))<.001,key)
check((e/'k31.ao').stat().st_size==128*128,'platform AO')
print('Verified 0.2.1 vehicle source hashes and road limits. Archived 0.2.0 evidence: 29 views, six profiles, 15 regressions, passenger trips')
