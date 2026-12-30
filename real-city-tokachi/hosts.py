from common import *
import shapely as sh
def shape(f):return sh.Polygon([(x/10,z/10) for x,z in zip(f[::2],f[1::2])])
P=[shape(f) for c,f in json.loads(Path('src/gsi.json').read_text('utf8'))['b']]
tree=sh.STRtree(P)
O=json.loads(Path('src/osm.json').read_text('utf8'))
rd=[sh.LineString([(x/10,z/10) for x,z in zip(r[-1][::2],r[-1][1::2])]) for r in O['roads'] if r[1]>=2]
rt=sh.STRtree(rd)
out=[]
for j,m in enumerate(json.loads(Path('src/shops.json').read_text('utf8'))):
 x,z=m['x'],m['z'];a=m.get('angle');q=sh.Point(x,z)
 if a==None:
  r=rd[int(rt.nearest(q))];v=r.interpolate(r.project(q));a=math.atan2(v.y-z,v.x-x)-math.pi*.5
 ids=tree.query(q.buffer(25))
 ids=[int(i) for i in ids if 55<P[i].area]
 if not ids:ids=[int(tree.nearest(q))]
 i=min(ids,key=lambda i:P[i].distance(q)*3+P[i].centroid.distance(q)*.35+(P[i].area<90)*5)
 b=P[i];s=math.sin(a);c=math.cos(a)
 def frame(x,z):return c*x+s*z,-s*x+c*z
 l,r=zip(*[frame(X-x,Z-z) for X,Z in b.exterior.coords]);w=max(l)-min(l);d=max(r)-min(r)
 u=(max(l)+min(l))*.5;v=(max(r)+min(r))*.5
 X=x+u*c-v*s;Z=z+u*s+v*c
 if 'バーガーキング'in m['name']:w,d,X,Z,i=12.55,19.8,x,z,-1
 if 'スターバックス'in m['name'] and '稲田'in m['name']:w,d,X,Z=18.5,9.9,x,z
 if not m.get('host'):print(j,m['name'],i,'xz',round(X),round(Z),'wd',round(w),round(d),'dist',round(b.distance(q),1),round(a,2))
 out.append([i,*[round(k,3) for k in (X,Z,w,d,a)]])
save('src/hosts.json',out)
