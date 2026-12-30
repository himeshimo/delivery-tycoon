"""Build a shared elevation graph from the released roads and source OSM tags.
Run in work/t011. Paths retain OSM metre-space geometry from the prototype.
"""
from osm_audit import *
import heapq,numpy as np
from collections import Counter,defaultdict
report=Counter()
R38={177735249,463809942,557687879,557687880}
special_side={557687879,557687880}
def hm(x,z):
 i=max(0,min(H.shape[1]-1,(x+7150)*.1))
 j=max(0,min(H.shape[0]-1,(z+3850)*.1))
 h=int(i);v=int(j);I=min(h+1,H.shape[1]-1);J=min(v+1,H.shape[0]-1)
 return float((H[v,h]*(1-i+h)+H[v,I]*(i-h))*(1-j+v)+(H[J,h]*(1-i+h)+H[J,I]*(i-h))*(j-v))
dem=Path('dem/sm.npy')
H=np.load(dem if dem.is_file() else Path('dem/raw.npy'))
print(H.shape,flush=True)
spans=defaultdict(list)
spans_source=defaultdict(list)
crosses=[];railcross=[];linkcheck=[];pending=[];XL=[]
def span(i,u,v,cap,reason):
 if v<u:u,v=v,u
 spans[i].append((u,v,cap))
 spans_source[i].append([round(u,2),round(v,2),reason])
def collect_water(ix,row):
 i,k,w,q,L=row
 t=tag(i)
 a=overlaps(L)
 rw=raw_cross(L)
 if a:report['road_ways_on_gsi_water']+=1
 if rw:report['road_ways_on_osm_waterlines']+=1
 if br(t):
  span(ix,0,L.length,1,'bridge')
  report['osm_bridge_ways']+=1
 else:
  if a:report['no_bridge_tag_gsi']+=1
  if rw and not a:report['no_bridge_tag_waterway_only']+=1
  for u,v in a:span(ix,u-3.5,v+3.5,1,'gsi')
  for u,j in rw:
   if all(not (m-4<=u<=n+4) for m,n in a):
    r=7 if tag(j).get('waterway')=='river' else 4
    span(ix,u-r,u+r,1,'waterway')
 for u,v in a:linkcheck.append((ix,u,v))
for ix,row in enumerate(allr):
 i,k,w,q,L=row
 collect_water(ix,row)
 if not i:continue
 t=tag(i)
 if not br(t) and not tun(t):continue
 if tun(t):report['osm_underpasses']+=1
 for j,p,u,v in cross(L,i):
  h,r,d,Q,R=allr[j];T=tag(h)
  if j<=ix and (br(T) or tun(T)):continue
  if (br(t) and br(T)) or (tun(t) and tun(T)):continue
  if not k and not r:continue
  if br(t) or tun(T):
   high,low,U,V,width=ix,j,u,v,d
  else:
   high,low,U,V,width=j,ix,v,u,w
  if high==low or not allr[high][0]:continue
  upper=allr[high][0]
  if not br(tag(upper)) and not allr[high][1]:continue
  span(high,U-width/2-4,U+width/2+4,2,'grade')
  crosses.append((high,low,U,V))
  report['road_grade_crossings']+=1
protected=defaultdict(list)
for i,k,w,q,L in rail_paths:
 a=overlaps(L);rw=raw_cross(L)
 report['rail_gsi_intervals']+=len(a)
 report['rail_osm_waterline_points']+=len(rw)
 for u,v in a:
  if not br(tag(i)):raise ValueError(('rail crossing',i,u,v))
 for j,p,u,v in cross(L):
  h,r,d,Q,R=allr[j];t=tag(h)
  x,z=p.coords[0]
  if p.distance(known)<.5:
   railcross.append((round(x,2),round(z,2),h,d,r,j,v,i))
   report['crossing_points']+=1
   continue
  if br(t):
   span(j,v-7,v+7,3,'over rail')
   report['road_over_rail']+=1
   kind='road'
  else:
   report['rail_over_road']+=1
   kind='rail'
  XL.append([i,h,round(x,1),round(z,1),kind])
# Merge contiguous grade records and index each path. Use a maximum 4 m sample
# spacing on raised paths including ramps. Unaffected routes retain original vertices.
def combine(rec,L):
 ans=[]
 for a,b,t in sorted(rec):
  a=max(a,0);b=min(b,L.length)
  if b-a<.001:continue
  if ans and ans[-1][1]+4>=a:
   r=ans[-1];r[1]=max(b,r[1]);r[2]=max(t,r[2])
  else:ans.append([a,b,t])
 return ans
spec={}
for ix,constraints in spans.items():
 i,k,w,q,L=allr[ix]
 spec[ix]=combine(constraints,L)
 for u,v,t in spec[ix]:
  report['span_groups']+=1
  report['walkway_span_groups' if k==0 else 'road_span_groups']+=1
  report['roads_upper_decks' if t>1 else 'water_or_tagged_spans']+=1
print('spans',report,flush=True)
# Include entire incident edges within the longest possible run-out slope.
targets=set(spec)
for ix in spec:
 L=allr[ix][-1]
 for u,v,t in spec[ix]:
  for j in rt.query(L,predicate='dwithin',distance=370 if t>1 or v-u>120 else 165):targets.add(j)
# Node indexing preserves original shared vertices and avoids phony nodes where
# an underpass crosses overhead. Edges of untouched roads are not serialized.
graph=defaultdict(list);heights={};H0={};P={};segments={};R={};basis=0
def sid(x,z):
 return (round(x*10),round(z*10))
spl=[]
for ix in sorted(targets):
 i,k,w,q,L=allr[ix]
 S=spec.get(ix,[])
 parts0=[];u=0
 for a,b in zip(q,q[1:]):
  D=math.dist(a,b)
  if D<.02:continue
  M=math.ceil(D/5)
  vals=[u+D*j/M for j in range(M+1)]
  for m,n,typ in S:
   for v in [m,n]:
    if u+.06<v<u+D-.06 and min(abs(h-v) for h in vals)>.06:vals.append(v)
  vals.sort()
  chain=[]
  for su in vals:
   f=(su-u)/D
   x=a[0]+f*(b[0]-a[0]);z=a[1]+f*(b[1]-a[1])
   if f<.00001 or f>.99999:node=sid(x,z)
   else:basis+=1;node=basis
   if node not in P:
    P[node]=(x,z);H0[node]=hm(x,z);heights[node]=0.
   if chain:
    prv=chain[-1][1];l=su-chain[-1][0]
    cap=l*(.075 if k>=2 else .105 if k==1 else .23)
    graph[prv].append((node,cap));graph[node].append((prv,cap))
   chain.append((su,node))
  parts0.append((a,b,chain))
  u+=D
 segments[ix]=parts0
 R[ix]=[(p,n) for a,b,chain in parts0 for p,n in chain[:-1]]+[(u,parts0[-1][-1][-1][1])] if parts0 else []
# Base levels are restrained by terrain and relative elevation. For R38 use
# one shared design grade across the four OSM ways for a straight twin deck.
def r38(x,z):
 return 42.12+(x-2386)*(-.00053)
for ix,S in spec.items():
 i,k,w,q,L=allr[ix]
 for a,b,t in S:
  mid=(a+b)/2;l=b-a
  ht=7.5 if t==3 else 6.85 if t==2 else min(4.35,.84+.024*l)
  pts=[(u,node) for u,node in R[ix] if a-.1<=u<=b+.1]
  if not pts:continue
  h1,h2=H0[pts[0][1]],H0[pts[-1][1]]
  design=max([H0[node]-(h1+(h2-h1)*(u-a)/l) for u,node in pts]+[0])
  # Short uplifts for streams and rural brooks, taller overpasses for roads.
  for u,node in pts:
   x,z=P[node];base=H0[node]
   fit=h1+(h2-h1)*(u-a)/l+ht+min(1.7,design*.7)
   delta=max(ht*.79,fit-base)
   if i in R38:delta=max(.53,r38(x,z)-base)
   if i in [177181750,177181858,558327793,558327794,558327796]:delta=6.65
   heights[node]=max(heights[node],delta)
def nearby(ix,u):
 return min(R[ix],key=lambda p:abs(p[0]-u))[1]
for turn in range(3):
 for ix,j,u,v in crosses:
  if ix not in R or j not in R:continue
  lo=nearby(j,v);hi=nearby(ix,u)
  req=6.45+heights[lo]
  if allr[ix][0] in R38:req=max(5.92+heights[lo],r38(*P[hi])-H0[hi])
  for w,node in R[ix]:
   if abs(w-u)<allr[j][2]/2+4:heights[node]=max(heights[node],req)
 queue=[];serial=0
 for v,h in heights.items():
  if h>.0001:serial+=1;queue.append((-h,serial,v))
 heapq.heapify(queue)
 while queue:
  nh,_,v=heapq.heappop(queue)
  if -nh+1e-4<heights[v]:continue
  for w,dh in graph[v]:
   # Cap rate of change of the offset, also damp rapid DEM variation on decks.
   a=-nh-dh
   b=min(-nh+.18*dh,-nh+H0[v]-H0[w]-dh) if -nh>1 else a
   h=max(a,b)
   if h>heights[w]+.001:
    heights[w]=h;serial+=1;heapq.heappush(queue,(-h,serial,w))
# Store elevation as (relative decimetre fractions, absolute) for reprojection
# against the current smoothed runtime grid. All geometry remains at original x,z.
rows=[];poses=[];grade=[]
for ix,v in segments.items():
 i,k,w,q,L=allr[ix]
 S=spec.get(ix,[])
 for a,b,chain in v:
  if not any(heights[n]>.0001 for u,n in chain):continue
  rec=[]
  for j,(u,n) in enumerate(chain):
   mid=(u+chain[min(j+1,len(chain)-1)][0])/2
   typ=0
   for m,N,t in S:
    if m-.04<=mid<=N+.04:typ=t;break
   rec.extend([round((u-chain[0][0])*100),round(heights[n]*100),round((H0[n]+heights[n])*100),typ])
  rows.append([i,*a,*b,k,w,rec])
 for m,N,t in S:
  # Pier positions are specified in distance along the original map path.
  count=16 if i in R38 else max(1,round((N-m)/(29 if t>1 else 23)))
  if i in special_side:continue
  for j in range(count+1):
   u=m+(N-m)*j/count
   p=L.interpolate(u)
   if any(abs(u-U)<=allr[lo][2]/2+3 for hi,lo,U,V in crosses if hi==ix):continue
   if any(abs(x-p.x)<6 and abs(z-p.y)<6 for _,h,x,z,ty in XL if h==i and ty=='road'):continue
   if i in [177181750,177181858,558327793,558327794,558327796]:continue
   poses.append([i,round(p.x,2),round(p.y,2),int(j==0 or j==count),round(N-m,1)])
for u,v,k,w,r,j,dist,i in railcross:
 if any(math.dist((u,v),p[:2])<14 for p in grade):continue
 L=allr[j][-1];a=L.interpolate(max(0,dist-9));b=L.interpolate(min(L.length,dist+9))
 group=[(x,y) for x,y,h,*_ in railcross if math.dist((u,v),(x,y))<14]
 x=sum(p[0] for p in group)/len(group);z=sum(p[1] for p in group)/len(group)
 grade.append([round(x,2),round(z,2),round(math.atan2(b.y-a.y,b.x-a.x),6),w,round(3.6+max(math.dist((x,z),p) for p in group),1),i])
for ix,u,v in linkcheck:
 assert any(a<=u+.11 and b+.1>=v for a,b,t in spec[ix]),(ix,u,v)
report.update(gsi_polygons=len(wc),road_records=len(allr),osm_rails=len(rail_paths),grade_crossings=len(grade),piers_and_abutments=len(poses),processed_road_edges=len(rows),water_intervals=len(linkcheck))
# Verify graph continuity between station mainlines via shared OSM vertices.
G=nx.Graph()
for i,k,w,q,L in rail_paths:
 if tag(i).get('service')=='yard':continue
 for a,b in zip(q,q[1:]):G.add_edge(a,b,weight=math.dist(a,b),i=i)
main=[];lengths=[]
for st in ['西帯広','柏林台','帯広','札内']:
 a=next(a for a,b,c in stations if c.get('name')==st)
 p=min(G,key=lambda v:math.dist(a,v))
 # Project to nearest track segment rather than rail station POI.
 _,_,_,q,L=min([r for r in rail_paths if tag(r[0]).get('usage')=='main'],key=lambda r:r[-1].distance(s.Point(a)))
 p=L.interpolate(L.project(s.Point(a))).coords[0]
 A,B=min(zip(q,q[1:]),key=lambda ab:s.LineString(ab).distance(s.Point(a)))
 for point in [A,B]:G.add_edge(p,point,weight=math.dist(p,point))
 main.append(p)
for a,b in zip(main,main[1:]):
 p=nx.shortest_path(G,a,b,weight='weight')
 lengths.append(round(nx.path_weight(G,p,'weight'),2))
report['rail_station_path_m']=round(sum(lengths),2)
def write(name,data):
 Path(name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
write('src/infra.json',dict(rows=rows,piers=poses,cross=grade,yards=[i for i,_ in rails.items() if tag(i).get('service')=='yard']))
write('rail/audit.json',dict(stats=dict(report),tracks=lengths,water=[[allr[ix][0],round(u,1),round(v,1)] for ix,u,v in linkcheck],overpasses=[[allr[i][0],allr[j][0],round(u,1),round(v,1)] for i,j,u,v in crosses],railroad=XL,level=grade,span_sources=[[allr[i][0],S] for i,S in spans_source.items()]))
print('Results',report,grade,lengths,flush=True)
print('R38',[(i,a,b,c,d,R[1::max(4,len(R)//12//4*4)][:13]) for i,a,b,c,d,k,w,R in rows if i in R38])
