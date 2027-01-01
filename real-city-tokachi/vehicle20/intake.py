"""Inspect interchange models out-of-tree. Never copy a Studio edition wholesale."""
from pathlib import Path
import sys,json,hashlib,struct

here=Path(__file__).resolve().parent
studio=Path(sys.argv[1])
data=json.loads((here/'studio/source.json').read_bytes())
def original(name,key):
    raw=(studio/name).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=key:
        raise ValueError('Source revision differs: '+name)
    return raw

# Original GLB exchange inventory and road/bus code stay at the previous pin.
# The aircraft and railway factories have their own, newer source pin.
aviation=data['aviationRail']
shared=Path(sys.argv[2]) if len(sys.argv)>2 and sys.argv[2]!='--record' else studio
for file,entry in data['code'].items():
    if Path(file).name in aviation['files']:
        if hashlib.sha256((shared/file).read_bytes()).hexdigest()!=entry['source']:
            raise ValueError('Check second Studio checkout '+aviation['commit']+': '+file)
    else:
        original(file,entry['source'])
for line in (here/'road/SOURCES.sha256').read_text('utf8').splitlines():
    key,_,name=line.split()
    original(name,key)
inventory={}
for file,key in data['exchange'].items():
    if not file.startswith('assets/transit/') and not file.startswith(('assets/PCX-125','assets/GYRO-CANOPY','assets/DURVAN')):
        continue
    b=original(file,key)
    sig,ver,n,length,kind=struct.unpack_from('<4sIII4s',b)
    if (sig,ver,n,kind)!=(b'glTF',2,len(b),b'JSON'):
        raise ValueError(file)
    doc=json.loads(b[20:20+length])
    if any('uri' in e for e in doc['buffers']+doc.get('images',[])):
        raise ValueError('Review external resources in '+file)
    roles=[m.get('name','') for m in doc['nodes'] if any(s in m.get('name','') for s in
              ['Boarding_L1','Boarding_Middle','Camera_Passenger','Camera_passenger','Door_Middle','Stop_Request_01','Camera_driver'])]
    inventory[file]=dict(bytes=n,nodes=len(doc['nodes']),meshes=len(doc['meshes']),textures=len(doc.get('images',[])),
                         animations=len(doc.get('animations',[])),anchors=roles[:6])
if len(inventory)!=14:raise ValueError('Studio GLB set')
f=here/'exchange.json'
result=json.dumps(inventory,indent=2,ensure_ascii=False)+'\n'
if '--record' in sys.argv:f.write_bytes(result.encode())
if f.read_text('utf8')!=result:raise ValueError('Unexpected exchange set')
print(len(data['code'])+8,'source scripts,',len(inventory),'GLB files match Studio',data['version'],aviation['version'])
