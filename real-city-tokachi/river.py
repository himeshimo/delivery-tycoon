from common import *
import shapely as sh
G=json.loads(Path('src/gsi.json').read_text('utf8'))
P=[sh.Polygon([(i/10,j/10) for i,j in zip(f[::2],f[1::2])]).buffer(0) for f in G['water']]
U=sh.union_all(P)
data=[]
for p in sh.get_parts(U):
 if p.area<35000:continue
 for r in [p.exterior]+[v for v in p.interiors if v.length>100]:
  pts=[]
  for d in range(0,int(r.length)-1,12):
   q=r.interpolate(d);v=r.interpolate(d+4)
   a=math.atan2(v.y-q.y,v.x-q.x)+math.pi/2
   if U.contains(sh.Point(q.x+2*math.cos(a),q.y+2*math.sin(a))):a+=math.pi
   if U.distance(sh.Point(q.x+5*math.cos(a),q.y+5*math.sin(a)))>2:pts.append([round(q.x,1),round(q.y,1),round(a,2)])
  data.extend(pts)
print(len(data))
save('src/banks.json',data)
