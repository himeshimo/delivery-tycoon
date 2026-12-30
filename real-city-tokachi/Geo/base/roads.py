from common import *
import shapely as s,networkx as nx
from collections import Counter
from itertools import chain
D=nx.DiGraph()
data={'attribution':'© OpenStreetMap contributors | https://www.openstreetmap.org/copyright | ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ | Geofabrik Hokkaido 2026-12-29','origin':[143.2,42.92],'scale':[81650,-111094]}
classes={'motorway':5,'trunk':5,'primary':4,'secondary':4,'tertiary':3,'unclassified':2,'residential':2,'living_street':2,'service':1,'track':0,'path':0,'footway':0,'pedestrian':0,'cycleway':0,'steps':0}
roads=[];rail=[];areas=[];sig=[];poi=[];elev=[];rural=[];shop=[];tags={};inter=Counter()
for i,t,q,o in chain(read(),read('osm/areas.ndjson')):
 x,z=center(q);n=t.get('name','');h=t.get('highway','');r=t.get('railway');ref=t.get('ref','');b=t.get('building')
 if b and ('height'in t or 'building:levels'in t):
  try:elev.append([x,z,float(t.get('height',0)),float(t.get('building:levels',0))])
  except:pass
 if i==57007960:data['airport']=flat(q)
 if n and (t.get('shop') or t.get('amenity') in ('bank','restaurant','cafe','fast_food') or t.get('tourism')=='hotel' or r=='station') and len(n)<22:poi.append([x,z,n])
 if len(q)==1:
  if h=='traffic_signals':sig.append(q[0])
  continue
 if b and z>5900 and len(q)>2:rural.append(q)
 if h and t.get('area')!='yes' and not t.get('construction'):
  k=classes.get(h,2 if h.endswith('_link') else -1)
  if k<0:continue
  one=t.get('oneway') in ['yes','1','true','-1']
  if t.get('oneway')=='-1':q=q[::-1]
  try:lanes=int(t.get('lanes',0))
  except:lanes=0
  if not lanes:lanes=(2 if k>=4 and (one or z>5800) else 4 if k>=4 else 2 if k>=3 else 1)
  w=([2.2,4.8 if one else 5.4,5.5,7.5,7.6,8.0][k] if k<3 or lanes==2 else max(4.5,lanes*3.2+.8))
  if k>=4 and z>5800 and not one and lanes==2:w=7.6
  if k>1 and one and lanes==1:w=4.3
  try:w=float(t['width'].split('m')[0])
  except:pass
  w=round(min(24,max(1.3,w)),1)
  tag=1 if t.get('bridge')=='yes' else 0
  if k>0:
   factor={1:1.6,2:1.35,3:1.13,4:1,5:1}[k]
   if z>2200 and ref in ('109','236','1157'):factor=.74
   if t.get('access') in ['private','no']:factor=20
   for a,b in zip(q,q[1:]):
    if a==b:continue
    inter[a]+=1;inter[b]+=1
    if not (-8000<a[0]<6800 and -4200<a[1]<22500):continue
    dist=math.dist(a,b)
    for A,B in ([(a,b)] if one else [(a,b),(b,a)]):D.add_edge(A,B,weight=factor*dist,i=i,dist=dist)
  roads.append((i,k,w,lanes,int(one),tag,q))
  tags[i]=[ref,n or h]
 elif r=='rail' and t.get('usage')!='industrial':
  rail.append([i,int(t.get('bridge')=='yes'),flat(q)])
 elif len(q)>3 and q[0]==q[-1]:
  kind=0
  if t.get('leisure') in ('park','garden','playground','pitch'):kind=1
  elif t.get('landuse') in ('forest','grass','meadow','recreation_ground','village_green','cemetery') or t.get('natural') in ('wood','scrub','grassland'):kind=2
  elif t.get('amenity')=='parking' and t.get('parking') not in ['multi-storey','underground']:kind=3
  elif t.get('landuse') in ('industrial','commercial','retail','residential'):kind=4
  elif t.get('landuse') in ('farmland','farmyard','orchard'):kind=5
  if kind:areas.append((kind,q))
def node(x,z):return min(D,key=lambda p:math.dist(p,(x,z)))
def route(*pts):
 Q=[];length=0;log=[];ids=[]
 for start,end in zip(pts,pts[1:]):
  path=nx.shortest_path(D,node(*start),node(*end),weight='weight')
  Q.extend(path[:-1])
  for a,b in zip(path,path[1:]):
   e=D[a][b];i=e['i']
   if not ids or ids[-1]!=i:ids.append(i)
   ref,n=tags[i]
   if not log or [ref,n]!=log[-1][1:3]:log.append([round(length),ref,n,a])
   length+=e['dist']
 Q.append(path[-1])
 print('ROUTE',len(Q),len(set(Q)),round(length,2),len(ids),len([p for p in Q if inter[p]>2]))
 for row in log:print(*row)
 return dict(points=flat(Q),length=round(length,2),sections=log,ways=ids,junctions=len([p for p in Q if inter[p]>2]))
rt=route((205.2,191.1),(995.5,20836.6))
data['tour']=rt
P=list(zip(rt['points'][::2],rt['points'][1::2]));line=s.LineString([(x/10,z/10) for x,z in P])
if 'test' in sys.argv:quit()
mask=s.unary_union([s.box(-6900,-3600,5350,5900),line.buffer(1150),s.box(-50,19000,2700,22500)])
s.prepare(mask)
def intersects(q):
 return s.intersects_xy(mask,*center(q)) or mask.intersects(s.LineString(q))
R=[]
for i,k,w,l,o,b,q in roads:
 if not intersects(q):continue
 chunks=[];q1=[]
 for a in q:
  if s.intersects_xy(mask,*a):
   q1.append(a)
  else:
   if len(q1)>1:chunks.append(q1)
   q1=[]
 if len(q1)>1:chunks.append(q1)
 for p in chunks:
  R.append([i,k,w,l,o,b,tags[i][0],flat(p)])
data['roads']=R
data['rails']=[r for r in rail if abs(r[2][1])<48000]
data['signals']=flat([p for p in sig if s.intersects_xy(mask,*p)])
data['poi']=[a for a in poi if s.intersects_xy(mask,*a[:2])]
data['areas']=[[k,flat(q[:-1])] for k,q in areas if intersects(q) and s.Polygon(q).area<7000000]
data['farms']=[flat(q[:-1]) for q in rural if s.intersects_xy(mask,*center(q)) and not s.Polygon(list(zip([x/10 for x in data['airport'][::2]],[z/10 for z in data['airport'][1::2]]))).contains(s.Point(center(q)))]
data['heights']=elev
data['names']={i:tags[i][1] for i in set(r[0] for r in R) if tags[i][1] not in classes and not tags[i][1].endswith('_link')}
print({k:len(v) for k,v in data.items()})
used={(a,b) for r in R for a,b in zip(list(zip(r[-1][::2],r[-1][1::2])),list(zip(r[-1][::2],r[-1][1::2]))[1:])}
assert all((a,b) in used or (b,a) in used for a,b in zip(P,P[1:]))
save('src/osm.json',data)
