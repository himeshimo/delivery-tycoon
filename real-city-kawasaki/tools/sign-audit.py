"""Audit extra store POIs and head/pole plan clearances. Python 3.13, Shapely 2.2."""
import math,json,re
from pathlib import Path
import shapely as s
from shapely.geometry import LineString,Point,Polygon
base=Path(__file__).resolve().parents[1]
def read(name):return json.loads((base/'data'/name).read_text(encoding='utf8'))
def poly(p):return list(zip(p[::2],p[1::2]))
osm=read('osm.json')
extra=read('east-osm.json')['facilities']
raw=read('plateau.json')['buildings']
walls=[Polygon(poly(p)).buffer(0) for h,p,*t in raw]
road={r['id']:LineString(poly(r['p'])) for r in osm['roads'] if r['kind'] in ('residential','unclassified','tertiary','primary','service','footway','pedestrian') and not r.get('bridge') and not r.get('tunnel')}
src=(base/'road-atlas.js').read_text(encoding='utf8')
atlas=json.loads(src.split('const RoadAtlas=')[1].strip()[:-1])
def pose(i,j):
 p=poly(raw[i][1])
 a,b=p[j],p[(j+1)%len(p)];w=math.dist(a,b)
 u,v=(a[0]-b[0])/w,(a[1]-b[1])/w
 return w,lambda d,z:(b[0]+u*d+v*z,b[1]+v*d-u*z)
def pavement(pt):
 cells=[]
 for x,y,svg in atlas['pave']:
  if x-18<pt.x<x+146 and y-18<pt.y<y+146:
   geom=Polygon()
   for ring in re.findall('M([^MZ]+)Z',svg):
    f=[float(k) for k in re.findall(r'-?\d+(?:\.\d*)?',ring)]
    if len(f)>=6:geom=geom.symmetric_difference(Polygon(poly(f)).buffer(0))
   cells.append(geom)
 assert cells
 return s.union_all(cells)
def coords(p):return [round(p.x,2),round(p.y,2)]
rows=[]
for n,i,j in [('n13901537671',3549,0),('n588411733',3237,3),('n6185238354',9766,3)]:
 r=next(a for a in extra if a['id']==n)
 assert walls[i].covers(Point(r['x'],r['y']))
 w,xy=pose(i,j);front=Point(xy(w/2,0));ray=LineString([xy(w/2,0),xy(w/2,30)])
 dist,id=min((front.distance(geom.intersection(ray)),name) for name,geom in road.items() if ray.intersects(geom))
 path=LineString([xy(w/2,.02),xy(w/2,dist)])
 assert not any(t.intersects(path) for k,t in enumerate(walls) if k!=i)
 rows.append(dict(node=n,building=i,wall=j,centre=coords(front),street=id,axisDistance=round(dist,3),noOtherFootprint=True))
# Coordinates match the programmatic furniture in storefronts.js.
parts=[]
for i,j,x,size,z,offset,effective in [(1966,2,-3.34,.83,0,0,None),(1194,2,6.92,1.09,0,0,None),
 (942,15,-1.07,1.08,0,0,None),(6975,6,6.25,.94,1.33,1.35,16.37),
 (5631,7,7.08,1.39,1.45,0,None),(3549,0,-5.97,.43,0,0,13.93),
 (3237,3,-6.58,.94,1.37,0,None),(9766,3,-6.17,1.23,2.32,0,None)]:
 w,xy=pose(i,j);w=min(w-offset,effective or w)
 d=x+(w if i==942 else w/2)+offset
 mid=z or (.115 if i==3549 else .18)+size/2
 centre=Point(xy(d,mid))
 geom=Polygon([xy(d+dx,mid+dy*(size+.026)/2) for dx,dy in ((-.086,-1),(.086,-1),(.086,1),(-.086,1))])
 pave=pavement(centre)
 overlap=any(b.intersects(geom) for k,b in enumerate(walls) if k!=i)
 parts.append(dict(building=i,wall=j,centre=coords(centre),mount='pole' if z else 'blade',roadMargin=round(geom.distance(pave),3),poleMargin=round(centre.distance(pave)-.15,3) if z else None,otherFootprint=overlap))
print(json.dumps(dict(stores=rows,parts=parts),ensure_ascii=False,indent=2))
assert all(not p['otherFootprint'] and p['roadMargin']>0.0 for p in parts)
