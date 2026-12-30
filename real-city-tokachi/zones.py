from common import *
from PIL import Image,ImageDraw
from collections import Counter,defaultdict
import shapely as shp,numpy as np,base64,io,random
random.seed(44)
O=json.loads(Path('src/osm.json').read_text('utf8'));G=json.loads(Path('src/gsi.json').read_text('utf8'))
q=lambda f:list(zip(np.array(f[::2])*.1,np.array(f[1::2])*.1))
P=[shp.Polygon(q(f)) for c,f in G['b']];tree=shp.STRtree(P)
M=defaultdict(list)
def attr(t):
 b=t.get('building','');a=t.get('amenity','');s=t.get('shop','')
 if a in ('school','college','kindergarten','university','childcare') or b in ('school','kindergarten','university'):return 'edu'
 if a in ('clinic','hospital','doctors','dentist') or b=='hospital' or 'healthcare' in t:return 'med'
 if a in ('police','townhall','community_centre','library','fire_station','post_office','place_of_worship') or b in ('civic','public','government','temple','shrine','church'):return 'public'
 if a in ('restaurant','cafe','fast_food','bar','pub','food_court'):return 'drive' if t.get('drive_through')=='yes' else 'fast' if a=='fast_food' else 'food'
 if s=='convenience':return 'cvs'
 if s=='mall':return 'mall'
 if s or b in ('retail','supermarket','kiosk'):return 'store'
 if b in ('industrial','warehouse','barn','farm_auxiliary','factory','hangar') or 'industrial' in t:return 'shed'
 if b in ('commercial','office','hotel') or 'office'in t or a=='bank' or t.get('tourism')=='hotel':return 'office'
 if b in ('apartments','terrace','dormitory'):return 'apt'
 if b in ('house','detached','bungalow','semidetached_house'):return 'home'
 if b in ('garage','garages','carport','hut','shed'):return 'aux'
 return ''
out={};rank={}
for sub in ['region','areas']:
 for oid,t,pt,rec in read(Path(sys.argv[1])/(sub+'.ndjson')):
  if not pt:continue
  a=t.get('amenity');land=t.get('landuse');cat=attr(t)
  h=t.get('height','');l=t.get('building:levels','')
  if len(pt)>3 and pt[0]==pt[-1]:
   if land in ('farmland','industrial','forest','meadow','residential','grass','retail','railway','commercial'):M[land].append(pt)
   if a in ('school','college','hospital','university','kindergarten') or t.get('leisure')=='pitch':M['campus'].append(pt)
   if t.get('waterway') in ('riverbank',) or t.get('natural')=='water':M['water'].append(pt)
  if not (cat or ('building'in t and (h or l))):continue
  if len(pt)>2:
   p=shp.Polygon(pt)
   if p.area>45000 or 'building' not in t and p.area>3500:continue
   loc=p.representative_point()
  else:loc=shp.Point(pt[0])
  i=int(tree.nearest(loc));d=P[i].distance(loc)
  if d>4:continue
  try:h=float(str(h).replace('m','').strip())
  except:h=0
  try:l=float(l)
  except:l=0
  r=(8 if h or l else 0)+(2 if cat not in ['home','aux',''] else 0)+(1 if d==0 else 0)
  if rank.get(i,-1)>r:continue
  rank[i]=r
  out[i]=[cat or out.get(i,[''])[0],l,h,oid]
print(Counter(p[0] for p in out.values()), len(out),{k:len(v) for k,v in M.items()},flush=True)
save('src/use.json',out)
def terrain(urban):
 size=(4096,3072) if urban else (2048,3072)
 im=Image.new('RGB',size,'#abb789' if urban else '#b4bd88')
 dx,dz=7150,3850 if urban else -5750
 sx=size[0]/12750;sz=size[1]/(9600 if urban else 17050)
 d=ImageDraw.Draw(im)
 def at(p):return ((p[0]+dx)*sx,(p[1]+dz)*sz)
 def poly(coords,c):d.polygon(list(map(at,coords)),fill=c)
 def rect(x,z,w,h,c,a=-.097):
  co,si=math.cos(a),math.sin(a)
  poly([(x+u*w*co-v*h*si,z+v*h*co+u*w*si) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]],c)
 field=['#b7c17c','#c3bd85','#99ac67','#d0b878','#b5ac75','#8f9e67','#96af70']
 if urban:
  poly([(-7040,-880),(-2670,-1780),(-610,-1590),(1353,-1086),(1860,1910),(500,2750),(500,4470),(-2240,4830),(-4075,4520),(-5110,1910),(-6820,1830)],'#b7b8a7')
  poly([(2660,-140),(4470,-100),(5230,400),(5370,2170),(3860,1780),(3250,820),(2710,673)],'#b6b9a6')
  rect(-4520,-900,1620,455,'#aaa9a4')
  rect(209,-41,534,644,'#b7b5b1');rect(3022,340,325,303,'#acb79c')
  for x,z,w,h in [(-95,3400,252,380),(174,3290,115,414),(-3031,-1045,185,114),(3460,172,160,155),(-2930,-921,165,50)]:rect(x,z,w,h,'#a8aaad')
 else:
  for i in range(78):
   for j in range(-30,60):
    x=j*260-i*70;z=5750+i*224
    poly([(x,z),(x+258,z),(x+188,z+222),(x-70,z+222)],random.choice(field))
 for k,c in [('farmland',None),('grass','#9eae72'),('forest','#758858'),('industrial','#a8a59d'),('campus','#c6ba9e'),('railway','#938d7c')]:
  for pt in M[k]:poly(pt,c or random.choice(field))
 if urban:
  for i,(code,f) in enumerate(G['b']):
   x,z,Px,Pz=P[i].bounds
   if Px-x<5 or Pz-z<4:continue
   X,Z=(Px+x)*.5,(Pz+z)*.5
   k=out.get(i,[''])[0];a=P[i].area
   c=random.choice(['#9daa83','#acb088','#bdbaa4','#b4bb91','#bec1a8']) if k in ('home','apt','') and a<240 and not (-320<X<740 and -720<Z<510) else random.choice(['#adaead','#b9b8b3','#b5b3ab','#c2c0b6'])
   poly([(u+(u-X)*6/(Px-x),v+(v-Z)*6/(Pz-z)) for u,v in q(f)],c)
 for id,h,f in O['rails']:d.line(list(map(at,q(f))),fill='#8b867e',width=3)
 for t in [5,4,2,1,3]:
  for n,f in O['areas']:
   if n==t:poly(q(f),{1:'#91b36b',2:'#80a262',3:'#999c9e',4:'#b7b8a5',5:'#adb875'}[t])
 if not urban:
  for pt in M['water']:poly(pt,'#66a3b6')
 for f in G['water']:
  poly(q(f),'#629fb5')
 if not urban:poly(q(O['airport']),'#96ad70')
 im=im.quantize(64,dither=0)
 b=io.BytesIO();im.save(b,format='PNG');return base64.b64encode(b.getvalue()).decode()
save('src/soil.json',[terrain(True),terrain(False)])
