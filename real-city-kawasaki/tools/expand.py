"""Merge the archived 0.2.1 core and the Shukugawara survey. Local metres, ODbL / PLATEAU CC BY 4.0 / GSI."""
from pathlib import Path
from collections import defaultdict
from hashlib import sha256
import json,math,sys
import shapely as sh
from shapely.geometry import Polygon,LineString,Point,shape,mapping
R=Path(__file__).resolve().parents[1]
def read(path):return json.loads((R/path).read_text(encoding='utf-8-sig'))
def core(n):return read('sources/base/'+n+'.json')
def east(n):return read('data/east-'+n+'.json')
def pack(v):return json.dumps(v,separators=(',',':'),ensure_ascii=False)
def save(n,v):(R/'data'/(n+'.json')).write_text(pack(v),encoding='utf8')
def pairs(p):return list(zip(p[::2],p[1::2]))
def flat(c):return [round(v,2) for xy in c for v in xy]
def part(g,t):
 if g.is_empty:return
 if g.geom_type==t:yield g
 elif hasattr(g,'geoms'):
  for p in g.geoms:yield from part(p,t)
# The north bank of the Tama, public roads to the south and the canal/rail corridor define the playable apron.
border=[[1024,-1024],[1024,-896],[1424,-840],[1736,-784],[2048,-744],[2048,296],[1920,444],[1616,508],[1328,588],[1024,716],[1024,1024]]
eastShape=Polygon(border[1:-1])
report={'rightEdge':border,'area':round(eastShape.area+2048**2,1),'addedArea':round(eastShape.area,1)}
def inside(x,y):return x>1024 and eastShape.covers(Point(x,y))
o=core('osm');e=east('osm')
md=o['meta']
md.update(baseSHA256=md['rawSHA256'],eastSource=e['meta']['source'],eastSnapshot=e['meta']['osmBase'],rightEdge=border,extent=[-1024,-1024,2048,1024])
md['rawSHA256']=sha256(pack([md['baseSHA256'],e['meta'],border]).encode()).hexdigest()
for kind in ['roads','rails','waterlines']:
 old=o[kind]
 by=defaultdict(list);seams=[]
 for i,r in enumerate(old):
  by[r['id']].append(i)
  for p in (r['p'][:2],r['p'][-2:]):
   if p[0]==1024:seams.append((i,p))
 joined=[];n=len(old)
 for r in e[kind]:
  if max(r['p'][::2])<=1024:continue
  for l in part(LineString(pairs(r['p'])).intersection(eastShape),'LineString'):
   if l.length<.016:continue
   p=flat(l.coords)
   if p[:2]==p[-2:] and len(p)<8:continue
   # Keep both directions of the source way and retain its old indices.
   for i in by[r['id']]:
    prev=old[i]['p'];ok=False
    if prev[-2]==p[0]==1024 and abs(prev[-1]-p[1])<.08:
     old[i]['p']=prev+p[2:];ok=True
    elif prev[0]==p[-2]==1024 and abs(prev[1]-p[-1])<.08:
     old[i]['p']=p[:-2]+prev;ok=True
    if ok:joined.append(i);break
   else:old.append(dict(r,p=p))
 report[kind]={'before':n,'after':len(old),'linked':len(joined),'contacts':len(seams),'outsideOrUnmatched':[[old[i]['id'],xy] for i,xy in seams if i not in joined]}
 print(kind,report[kind])
for k in ['points','intersections']:
 ids={a['id'] for a in o[k]}
 o[k].extend(a for a in e[k] if inside(a['x'],a['y']) and a['id'] not in ids)
for a in e['areas']:
 q=Polygon(pairs(a['p']),[pairs(p) for p in a.get('holes',[])]).buffer(0)
 for z in part(q.intersection(eastShape),'Polygon'):
  if z.area>1:o['areas'].append(dict(a,p=flat(list(z.exterior.coords)[:-1]),holes=[flat(list(h.coords)[:-1]) for h in z.interiors]))
extra=core('streets-extra')
extra['nodes'].extend(v for v in e['nodes'] if inside(*v[1:3]) and v[3].get('highway') in ('crossing','traffic_mirror'))
extra.update(eastSnapshot=md['eastSnapshot'],eastSource=md['eastSource'])
# The supplementary extract only has a partial via-only relation outside this footprint.
# Never assume a restriction can be applied without inspecting its geometry and roles.
report['unresolvedRelations']=e.get('restrictions',[])
assert not any({t[1] for t in r.get('roles',[])}>={'from','via','to'} for r in report['unresolvedRelations']), 'Review turn restrictions'
save('streets-extra',extra)
dem=core('dem');dem2=east('dem')
assert dem2['x0']==768 and dem2['cols']==161 and dem2['step']==8
h=[];seam=[]
for j in range(257):
 a=dem['heights'][j*257:(j+1)*257];b=dem2['heights'][j*161:(j+1)*161]
 seam.append(abs(a[-1]-b[32]))
 h+=a+b[33:]
report['peakDEMDifference']=round(max(seam),5)
dem.update(n=385,ny=257,heights=h,eastDate=dem2['date'],eastData=dem2['source'])
save('osm',o);save('dem',dem)
print('height seam',report['peakDEMDifference'])
if '--early' in sys.argv:sys.exit()
pl=core('plateau');add=east('plateau')
buildings=pl['buildings'];prior=len(buildings)
adjacent=[Polygon(pairs(b[1])).buffer(0) for b in buildings if max(b[1][::2])>=970]
index=sh.STRtree(adjacent);duplicates=0
for b in add['buildings']:
 p=Polygon(pairs(b[1])).buffer(0)
 if not p.area or p.bounds[2]<=1024 or not eastShape.covers(p.representative_point()):continue
 if any(p.intersection(adjacent[i]).area>.7*p.area for i in index.query(p)):
  duplicates+=1;continue
 buildings.append(b)
pm=pl['metadata'];pm.update(baseCount=prior,eastCount=len(buildings)-prior,baseSHA256=pm['buildingSHA256'],extent=md['extent'],eastSource=add.get('metadata',{}).get('source'),buildingSHA256=sha256(pack(buildings).encode()).hexdigest())
save('plateau',pl)
report['buildings']={'base':prior,'after':len(buildings),'duplicatesRemoved':duplicates}
tran=core('roadsource');eastTran=east('roadsource');count=len(tran['features'])
for a in eastTran['features']:
 for g in part(shape(a['geometry']).buffer(0).intersection(eastShape),'Polygon'):
  if g.area>.01:tran['features'].append(dict(a,geometry=mapping(g)))
report['tran']={'before':count,'after':len(tran['features'])}
save('roadsource',tran)
(R/'evidence').mkdir(exist_ok=True)
(R/'evidence/extent.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(report['buildings'],report['tran'])
