import sys, json, math, collections, itertools
from pathlib import Path
old=Path('.')
sys.path.insert(0,str(old/'lib'))
import shapely as s,networkx as nx
d=json.loads(Path('src/osm.json').read_text(encoding='utf8'))
gs=json.loads(Path('src/gsi.json').read_text(encoding='utf8'))
def unpack(p):return list(zip([x/10 for x in p[::2]],[y/10 for y in p[1::2]]))
def xy(p):return (round((p[0]-143.2)*81650,1),round((42.92-p[1])*111094,1))
def pts(p):return [xy(a) for a in p]
raw={};levelX=[];stations=[];platform=[]
for l in (old/'osm/region.ndjson').open(encoding='utf8'):
    if '"highway"' not in l and '"railway"' not in l and '"waterway"' not in l:continue
    obj=json.loads(l);k=obj['id'];t=obj['tags'];co=pts(obj['coords'])
    if t.get('railway') in ('crossing','level_crossing'):levelX.append((co[0],k,t))
    if t.get('railway')=='station':stations.append((co[0],k,t))
    if t.get('railway')=='platform':platform.append((co,k,t))
    if obj['type']=='way':raw[k]=(t,co)
roads={r[0]:r for r in d['roads']}
rails={i:(e,unpack(p)) for i,e,p in d['rails']}
wc=[s.make_valid(s.Polygon(unpack(p))) for p in gs['water'] if len(p)>=6]
wx=s.STRtree(wc)
def short(t):return '/'.join(str(t[k]) for k in ('name','bridge','layer','service','usage','railway','tunnel','tracks','operator','oneway','gauge') if k in t)
def pr(p):return str(tuple(round(x) for x in p))

allr=[(i,k,w,unpack(f),s.LineString(unpack(f))) for i,k,w,n,o,b,ref,f in d['roads']]
allr += [(0,0,1.8,unpack(f),s.LineString(unpack(f))) for f in gs['paths']]
rail_paths=[(i,-1,3.1,q,s.LineString(q)) for i,(_,q) in rails.items()]

def flag(t,k):return t.get(k,'no') not in ('false','0','no')
def br(t):return flag(t,'bridge')
def tun(t):return flag(t,'tunnel')
def parts(x):
 if x.geom_type.startswith('Multi') or x.geom_type=='GeometryCollection':
  for y in x.geoms:yield from parts(y)
 elif not x.is_empty:yield x
def tag(i):return raw.get(i,({},))[0]
def source(i):return tag(i).get('bridge:name',tag(i).get('name',''))
wt=[(i,s.LineString(q)) for i,(t,q) in raw.items() if t.get('waterway') in ('river','stream','canal') and not tun(t) and not flag(t,'covered') and len(q)>=2]
widx=s.STRtree([l for i,l in wt])
rt=s.STRtree([r[-1] for r in allr])
known=s.MultiPoint([a for a,b,c in levelX])
def overlaps(L):
 out=[]
 for j in wx.query(L,predicate='intersects'):
  for I in parts(L.intersection(wc[j])):
   q=I.coords
   if len(q):out.append((min(L.project(s.Point(q[0])),L.project(s.Point(q[-1]))),max(L.project(s.Point(q[0])),L.project(s.Point(q[-1])))))
 return out
def raw_cross(L):
 out=[]
 for j in widx.query(L,predicate='intersects'):
  i,W=wt[j]
  for I in parts(L.intersection(W)):
   if I.geom_type=='Point':out.append((L.project(I),i))
 return out
def cross(L,skiproad=None):
 for j in rt.query(L,predicate='intersects'):
  h,r,d,p,l=allr[j]
  if skiproad==h:continue
  for I in parts(l.intersection(L)):
   if I.geom_type!='Point':continue
   if skiproad and any(I.distance(s.Point(a))<.15 for a in p if a in set(roads_cache[skiproad])):continue
   yield j,I,L.project(I),l.project(I)
roads_cache={i:q for i,k,w,q,L in allr}
if __name__=='__main__':
 D=collections.Counter();pairs=[]
 for ix,(i,k,w,q,L) in enumerate(allr):
  t=tag(i)
  if not i:continue
  if br(t):D['osm']+=1
  if tun(t):D['tunnel']+=1
  I=overlaps(L);W=raw_cross(L)
  if I:D['water']+=1
  if not br(t) and I:D['new_gsi']+=1
  if not br(t) and not I and W:D['new_waterways']+=1
  if not (br(t) or tun(t)):continue
  for j,p,u,v in cross(L,i):
   h,r,d,Q,R=allr[j]; T=tag(h)
   if j<=ix and (br(T) or tun(T)):continue
   if r<1 or k<1:continue
   if br(t) and br(T) and t.get('layer')==T.get('layer'):continue
   pairs.append((i,h,pr(p.coords[0]),br(t),br(T),tun(t),tun(T)))
 print(D,len(pairs));print(*pairs,sep='\n')
 for i,k,w,q,L in rail_paths:
  I=overlaps(L);W=raw_cross(L)
  if I or W:print(i,pr(q[0]),pr(q[-1]),I,W)
 for i in [177735249,463809942,545661686,24372673,177863428,174716899,1556533395,554562075,174726801,261061630]:
  q=rails[i][1] if i in rails else unpack(roads[i][-1])
  print(i,q)
