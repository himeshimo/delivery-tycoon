"""Build the ODbL road atlas and directional graph (Shapely 2.2, node).
Run from project directory. The browser never needs Python or Shapely.
"""
import json,math,subprocess,re,sys,time
from collections import defaultdict,Counter
from pathlib import Path
import shapely as s
from shapely.geometry import shape,box,Point,LineString,Polygon
from integrity import STATION
STATION=STATION|{3406,3801,3867,4146,8773}
root=Path(__file__).resolve().parents[1]
def read(name):return json.loads((root/name).read_text(encoding='utf-8-sig'))
def dump(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def pairs(p):return list(zip(p[::2],p[1::2]))
start=time.time()
def stage(name):print(round(time.time()-start,2),name,flush=True)
edits=json.loads(re.search('const edits=(.*);',(root/'integrity.js').read_text(encoding='utf8'))[1])
data=read('data/osm.json');rs=data['roads'];ex=read('data/streets-extra.json')
net=read('work/network.json') if '--cached' in sys.argv else json.loads(subprocess.check_output(['node',str(root/'tools/network.cjs')]))
roads=net.pop('roads');assert len(rs)==len(roads)
g=[i for i,r in enumerate(roads) if r['main']]
line=[LineString(pairs(r['p'])) for r in rs]
bounds=Polygon([(-1024,-1024)]+[tuple(p) for p in data['meta']['rightEdge']]+[(-1024,1024)])
def union(obj):return s.union_all(list(obj))
def pad(p,d,n=3):return p.buffer(d,quad_segs=n)
foot=[]
for i,(_,p,*_) in enumerate(read('data/plateau.json')['buildings']):
 p=edits.get(str(i),p)
 if p and i not in STATION:foot.append(Polygon(pairs(p)).buffer(0))
ft=s.STRtree(foot)
t=[shape(f['geometry']).buffer(0) for f in read('data/roadsource.json')['features'] if f['properties']['sectionType'] in ('1','9')]
tran=union(t).buffer(0)
stage('tran')
def width(i):return roads[i]['width']
raw=[pad(line[i],width(i)/2,5) for i in g]
base=union(raw)
vt=s.STRtree(list(s.get_parts(tran)))
def cover(q):
 ix=vt.query(q)
 return sum(q.intersection(vt.geometries[j]).length for j in ix)
coverage=[cover(line[i])/line[i].length for i in g]
# Reliable outside boundary with 0.35 m registration tolerance. Preserve the
# through corridor even at a cadastral offset. Absences use the previous estimate.
guards=[];unmapped=[];warnings=[];ways=[];edges=defaultdict(set)
for ix,i in enumerate(g):
 r=rs[i];p=line[i];w=width(i)
 for a,b in zip(p.coords,list(p.coords)[1:]):
  if a!=b:edges[a].add(b);edges[b].add(a)
 trusted=r.get('widthTag') or r['id']=='w46149284'
 guards.append(raw[ix] if trusted or coverage[ix]<.5 else pad(p,min(w/2,max(1.62,w*.32))))
 if not trusted and .5<=coverage[ix]<.99995:
  for j in s.get_parts(p.difference(tran)):
   if j.length>1:unmapped.append(pad(j,w/2))
 ways.append(dict(i=i,id=r['id'],nominal=w,widthSource='OSM' if r.get('widthTag') else 'estimate',tranFraction=round(coverage[ix],4),length=round(p.length,2),method='locked' if trusted else 'axis' if coverage[ix]<.5 else 'hybrid',lanes=r.get('lanes'),oneway=r.get('oneway'),access=r.get('access'),motor_vehicle=r.get('motor_vehicle'),maxspeed=r.get('maxspeed')))
stage('masks')
core=union(guards+unmapped)
mask=pad(tran,.35)
car=union([base.intersection(mask),core])
# Round reentrant corners only at graph junctions. Never turn a cycle path into a main road.
junctions=[(x,y) for (x,y),v in edges.items() if len(v)>=3]
radii=defaultdict(float)
for i in g:
 for pos in line[i].coords:radii[pos]=max(radii[pos],width(i)*.5)
junction=union(pad(Point(p),radii[p]+2,7) for p in junctions)
rounded=pad(pad(car,1.55,4),-1.55,5)
car=union([car,rounded.intersection(junction).intersection(pad(mask,.3))])
stage('junctions')
margin=pad(base,2.45)
near=[ft.geometries[j] for j in ft.query(margin,predicate='intersects')]
walls=union(near)
over=base.intersection(walls)
car=car.difference(pad(walls,.13)).intersection(pad(bounds,.12)).simplify(.035)
# Features are reported by source ID, never repair a gap by moving a building.
stage('clearance')
parts=s.STRtree(list(s.get_parts(car)))
def miss(q,a):
 for j in a.query(q):q=q.difference(a.geometries[j])
 return q
# Batch fast linear referencing by clipping each diagnostic to one local region.
def metrics(a):
 return dict(length=round(a.length,3),area=round(a.area,3))
audit={'ways':len(g),'junctions':len(junctions),'baselineArea':round(base.area,2),'baselineWallOverlap':round(over.area,3),'afterWallOverlap':round(car.intersection(walls).area,3),'hybridArea':round(car.area,2),'polyArea':round(tran.area,2),'polyWallOverlap':round(tran.intersection(walls).area,2),'junctionAdded':round(car.difference(base).area,2),'clipped':round(base.difference(car).area,2)}
bridge=union(pad(line[i],r['width']/2,5) for i,r in enumerate(roads) if r['deck'])
driveSurface=car.union(bridge)
for name in 'FGJK':
 trip=net[name];q=LineString(pairs(trip['p']))
 audit[name]=dict(invalid=trip['invalid'],length=round(q.length,3),axisMissing=round(q.difference(driveSurface).length,4),bodyOutside=round(pad(q,.95).difference(driveSurface).area,4))
 assert not trip['invalid'] and not audit[name]['axisMissing'],(name,audit[name])
# Split large unions into spatial buckets for diagnostics as well as rendering.
def tiles(obj,size=128):
 for i in range(-1024,2048,size):
  for j in range(-1024,1024,size):
   z=s.clip_by_rect(obj,i-.08,j-.08,i+size+.08,j+size+.08)
   if not z.is_empty:yield i,j,z
ca=s.STRtree([z.buffer(0) for i,j,z in tiles(car)])
for entry in ways:
 i=entry['i'];q=line[i];loss=miss(q,ca)
 entry['axisMissing']=round(loss.length,3)
 if loss.length>.01:warnings.append([rs[i]['id'],loss.wkt])
audit['axisMissing']=round(sum(e['axisMissing'] for e in ways),3)
audit['fallbacks']=dict(Counter(e['method'] for e in ways))
stage('tests')
# Preserve the carriageway hierarchy. A cycleway or a stair is never a centre marking.
walk=margin.intersection(tran).difference(walls).simplify(.07)
minor=[i for i,r in enumerate(rs) if not roads[i]['main'] and not r['tunnel'] and not r['bridge']]
idx=s.STRtree([line[i] for i in g])
zebras=[];omit=[];mirrors=[];noStripe=[];block=[]
for id,x,y,a in sorted(ex['nodes'],key=lambda n:n[3].get('crossing:markings') not in ('yes','zebra')):
 if a.get('highway')=='traffic_mirror':mirrors.append([x,y]);continue
 def reject(reason):omit.append([id,reason])
 if a.get('crossing')=='unmarked' or a.get('crossing:markings')=='no':reject('unmarked');continue
 if not a.get('crossing') and not a.get('crossing:markings'):reject('unknown');continue
 p=Point(x,y);k=idx.nearest(p);i=g[k];q=line[i];d=q.project(p)
 if q.distance(p)>.85:reject('axis mismatch');continue
 if any(math.hypot(X-x,Y-y)<3 for X,Y,*_ in zebras):reject('near duplicate');continue
 a0=q.interpolate(max(0,d-2));a1=q.interpolate(min(q.length,d+2));yaw=math.atan2(a1.x-a0.x,a1.y-a0.y)
 # Stop bars face approaching traffic, inferred from signals and the nearest branch.
 candidates=[(math.hypot(X-x,Y-y),(X-x)*math.sin(yaw)+(Y-y)*math.cos(yaw)) for X,Y in junctions]
 dist,side=min(candidates)
 sign=(1 if side>0 else -1) if dist<18 and abs(side)>1.6 and (a.get('crossing')=='traffic_signals' or width(i)>6.3) else 0
 if rs[i]['oneway']=='yes' and sign<0:sign=0
 zebras.append([x,y,round(yaw,5),width(i),sign,rs[i]['oneway']=='yes',a.get('tactile_paving')=='yes',id])
 block.append(pad(p,2.8,6))
audit.update(zebras=len(zebras),stopBars=sum(bool(z[4]) for z in zebras),omitted=dict(Counter(y for x,y in omit)))
for p in data['points']:
 if p['kind']=='crossing':block.append(pad(Point(p['x'],p['y']),8))
avoid=union([junction,*block])
arrows=[];stripes=[]
def parts(a,kind):
 if a.geom_type==kind:yield a
 elif hasattr(a,'geoms'):
  for b in a.geoms:yield from parts(b,kind)
for i in g:
 r=rs[i];w=width(i);one=r.get('oneway')=='yes'
 if w<6.25 and not one:continue
 for piece in parts(line[i].difference(avoid),'LineString'):
  if piece.length<3:continue
  if one and piece.length>=13:
   a=piece.interpolate(4);b=piece.interpolate(6)
   arrows.append([round(a.x,2),round(a.y,2),round(math.atan2(b.x-a.x,b.y-a.y),4),round(-w*.24 if w>=6.25 else 0,2)])
  if w>=6.25:
   lanes=int(r['lanes']) if str(r.get('lanes')).isdigit() else 2
   if lanes<2:continue
   # If a two-way three-lane section lacks directional counts, infer 2+1
   # in way order. Mark this explicitly in the per-way report.
   for j in range(1,lanes):
    f=.5-j/lanes
    mid=not one and j==(lanes+1)//2
    for z in parts(piece if not f else piece.offset_curve(f*w),'LineString'):
     stripes.append([int(mid and w>=7.7),[round(v,2) for p in z.coords for v in p]])
stage('markings')
# Paths in world metres. Region outlines are computed BEFORE tile cuts.
def xy(seq):
 return 'M'+' '.join(f'{x:.2f} {y:.2f}' for x,y in seq).replace('.00 ',' ').replace(' -','-')
def cellpaths(obj,fill):
 arr=[]
 for i,j,z in tiles(obj):
  if fill:
   path=''.join(xy(list(r.coords)[:-1])+'Z' for p in parts(z,'Polygon') for r in [p.exterior,*p.interiors] if len(r.coords)>=4)
  else:path=''.join(xy(r.coords) for r in parts(z,'LineString') if r.length>.02)
  if path:arr.append([i,j,path])
 return arr
curbs=car.boundary
inset=pad(car,-.43,4).boundary.intersection(union(pad(line[i],width(i)/2+1) for i in g if width(i)>=4.55))
audit.update(arrows=len(arrows),graphVertices=len(net['vertices']),directedEdges=len(net['edges']),sourceDate=ex['snapshot'],eastDate=ex['eastSnapshot'])
atlas=dict(sides=cellpaths(walk,True),pave=cellpaths(car,True),curb=cellpaths(curbs,False),edge=cellpaths(inset,False),zebra=zebras,stripes=stripes,arrows=arrows,mirrors=mirrors,stats=audit)
(root/'road-atlas.js').write_text('// ODbL 1.0 © OpenStreetMap contributors / PLATEAU 川崎市 2022 加工 / tools/roads021.py 0.2.2\nconst RoadAtlas='+dump(atlas)+';\n',encoding='utf8')
review={x['i'] for x in ways if x['axisMissing']>.01}
for x in ways:
 x['laneSplit']='estimated 2+1' if x['lanes']=='3' and x['oneway']!='yes' else 'tag' if x['lanes'] else 'estimated'
 x['reviewBeforeRouting']=x['i'] in review
net['usableEdges']=[i for i,e in enumerate(net['edges']) if e[2] not in review]
data['tours']={name:net[name]['p'] for name in 'JK'}
(root/'data/osm.json').write_text(dump(data),encoding='utf8')
net.update(ways=ways,credit='© OpenStreetMap contributors ODbL 1.0 / 地理院 標高タイル 加工 / PLATEAU 川崎市 2022 加工',restrictions=ex['restrictions'])
(root/'data/network.json').write_text(dump(net),encoding='utf8')
(root/'evidence').mkdir(exist_ok=True)
(root/'evidence/road-audit.json').write_text(json.dumps(dict(summary=audit,missing=warnings,crossingsOmitted=omit),ensure_ascii=False,indent=2),encoding='utf8')
print(audit);stage('complete')
