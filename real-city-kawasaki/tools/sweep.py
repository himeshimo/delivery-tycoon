"""Test the delivered 2-D pavement against the van along the actual chase routes."""
from pathlib import Path
import re,json,math
import shapely as s
from shapely.geometry import LineString,Polygon
root=Path(__file__).resolve().parents[1]
atlas=json.loads((root/'road-atlas.js').read_text(encoding='utf8').split('const RoadAtlas=')[1].strip()[:-1])
net=json.loads((root/'data/network.json').read_text(encoding='utf8'))
def shape(svg):
 rings=[]
 for ring in re.findall('M([^MZ]+)Z',svg):
  f=[float(x) for x in re.findall(r'-?\d+(?:\.\d*)?',ring)]
  if len(f)>=6:rings.append(Polygon(list(zip(f[::2],f[1::2]))).buffer(0))
 return combine(rings)
def combine(rings):
 a=Polygon()
 for r in rings:a=a.symmetric_difference(r)
 return a
out={}
for name in 'FGJK':
 p=net[name]['p']
 line=LineString(list(zip(p[::2],p[1::2])))
 corridor=line.buffer(5)
 car=s.union_all([shape(svg) for x,y,svg in atlas['pave'] if corridor.intersects(s.box(x-1,y-1,x+129,y+129))])
 if name=='J':
  osm=json.loads((root/'data/osm.json').read_text(encoding='utf8'))
  span=next(q for q in osm['roads'] if q['id']==net['bridge'])
  bridge=LineString(list(zip(span['p'][::2],span['p'][1::2])))
  car=car.union(bridge.buffer(2.4))
 s.prepare(car)
 def get(d):return line.interpolate(min(line.length,max(0,d)))
 bad=[];n=math.ceil(line.length*4)
 for i in range(n+1):
  d=line.length*i/n
  a=get(d-1.5);b=get(d+1.5);q=get(d)
  yaw=math.atan2(b.x-a.x,b.y-a.y)
  u,v=math.sin(yaw),math.cos(yaw)
  # Include both mirrors, lights and bumper with rounding to 2.10 m x 4.56 m.
  env=Polygon([(q.x+i*v+j*u,q.y-i*u+j*v) for i,j in [(-1.05,-2.28),(1.05,-2.28),(1.05,2.28),(-1.05,2.28)]])
  if not car.covers(env):bad.append([round(d,3),round(env.difference(car).area,4)])
 out[name]=dict(routeLength=line.length,stations=n+1,maxStep=.25,width=2.1,length=4.56,axisMissingM=line.difference(car).length,bodyOverruns=bad)
 print(name,n+1,len(bad),out[name]['axisMissingM'],bad[:3])
(root/'evidence/sweep.json').write_text(json.dumps(out,indent=2),encoding='utf8')
