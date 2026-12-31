"""Offline extraction. Run from real-city-tokachi after producing dem/raw.npy. No downloads."""
import sys
import base64
import json
import math
import hashlib
from pathlib import Path
from collections import defaultdict
import numpy as np


def read(name):
    return json.loads((Path('src') / (name+'.json')).read_bytes())


dem, osm, infra = map(read, ('dem','osm','infra'))
roads = {r[0]:r for r in osm['roads']}
x0,z0,nx,nz,cell = [dem[k] for k in ('x','z','nx','nz','step')]
q = np.frombuffer(base64.b64decode(dem['d']), 'i1').astype('i4')
for i,d in dem['extra']:
    q[i] = d
base = (np.cumsum(np.column_stack((dem['first'], q.reshape(nz,nx-1))),axis=1)*dem['unit']).astype('f4')
source = Path(sys.argv[1] if len(sys.argv)>1 else 'dem/raw.npy')
raw = np.load(source,allow_pickle=False)
if raw.shape!=base.shape or not np.isfinite(raw).all():
    raise ValueError('DEM coverage')
meta = {'sourceGridSha256':hashlib.sha256(raw.astype('<f8').tobytes()).hexdigest(),
        'dem':hashlib.sha256(Path('src/dem.json').read_bytes()).hexdigest(),
        'infra':hashlib.sha256(Path('src/infra.json').read_bytes()).hexdigest()}


def strip(field,xy,core,fade,effect=None):
    """Union of tapered survey windows. The control points only select a band;
    the heights themselves come from the sampled DEM rather than the centreline."""
    for (x,z),(X,Z) in zip(xy,xy[1:]):
        w = core+fade
        a,b=max(0,math.floor((min(z,Z)-z0-w)/cell)),min(nz,1+math.ceil((max(z,Z)-z0+w)/cell))
        c,d=max(0,math.floor((min(x,X)-x0-w)/cell)),min(nx,1+math.ceil((max(x,X)-x0+w)/cell))
        if a>=b or c>=d:
            continue
        j,i=np.ogrid[a:b,c:d]
        dx,dz=i*cell+x0-x,j*cell+z0-z
        t=np.clip((dx*(X-x)+dz*(Z-z))/max(.01,(X-x)**2+(Z-z)**2),0,1)
        m=np.clip((w-np.hypot(dx-t*(X-x),dz-t*(Z-z)))/fade,0,1)
        block=field[a:b,c:d]
        if effect is None:
            np.maximum(block,m*m*(3-2*m),out=block)
        else:
            np.minimum(block,np.maximum(effect,1-m),out=block)


# Windows traced on hillshade of the pre-filter GSI grid. Left and right banks
# remain independent even around the junction with the Satsunai.
banks=np.zeros_like(base)
for band in [
    [(-3890,-2250),(-2390,-2320),(-1300,-2510),(-870,-2480),(-290,-1830),(0,-1690),
     (125,-1640),(655,-1650),(1350,-1505),(3140,-1415)],
    [(-1150,-3040),(-675,-2390),(-310,-2170),(485,-2150),(709,-2420),(860,-2770)],
    [(980,-2490),(1030,-2170),(1830,-2180),(2110,-2170),(2410,-2200),(2860,-2145),(3480,-2340)],
    [(2850,-1170),(2320,-654),(2120,-341),(2040,-76),(2015,285),(2080,600),
     (2000,915),(1840,1240),(1400,1720),(1180,1880),(705,2460),(530,3090),(30,4090)],
    [(3660,-853),(3160,-695),(2910,-345),(2820,-86),(2700,720),(2640,880),
     (2470,1010),(2250,1620),(1830,2020),(1390,2740),(1230,3340),(1080,4330)]
]:
    strip(banks,band,67,95)
regional=np.zeros_like(base)
tour=set(osm['tour']['ways'])
e60={i for i,r in roads.items() if 'E60' in r[6]}
for i in tour|e60:
    if i in roads:
        f=roads[i][7]
        strip(regional,[(x/10,z/10) for x,z in zip(f[::2],f[1::2])],31,28)
regional[:(5400-z0)//cell,:]=0
regional[(19900-z0)//cell:,:]=0

# Preserve each footprint plus all base triangles touching its bounding rectangle.
# Keep the rail/road heights independent of the new river cross-sections.
free=np.ones_like(base)
count=0
for f in [f for _,f in read('gsi')['b']]+osm['farms']:
    x,z=f[::2],f[1::2]
    a,b=(min(z)//10-z0)//cell,(max(z)//10-z0)//cell
    c,d=(min(x)//10-x0)//cell,(max(x)//10-x0)//cell
    if a>=nz or c>=nx or b<0 or d<0:
        continue
    free[max(0,a-1):b+3,max(0,c-1):d+3]=0
    count+=1
meta['protectedBoxes']=count
# Roads on natural ground and transitions retain an unmodified common datum.
# A raised deck can cross the new embankment. Preserve a one-cell buffer at toes.
for i,r in roads.items():
    k,f=r[1],r[7]
    if k<1 or i in tour or i in e60:
        continue
    if min(f[1::2])>202000:
        continue
    # Avoid processing blocks far from the river corridor.
    if min(f[1::2])>-11000 and max(f[1::2])<48000 and max(f[::2])<-1200:
        continue
    if k==5 and r[5]:
        continue
    a,b=max(0,(min(f[1::2])//10-z0)//cell-3),max(0,(max(f[1::2])//10-z0)//cell+4)
    c,d=max(0,(min(f[::2])//10-x0)//cell-3),max(0,(max(f[::2])//10-x0)//cell+4)
    if banks[a:b,c:d].any() or regional[a:b,c:d].any():
        strip(free,[(x/10,z/10) for x,z in zip(f[::2],f[1::2])],9+r[2]/2,18,.15 if k<2 else 0.)
for _,_,f in osm['rails']:
    strip(free,[(x/10,z/10) for x,z in zip(f[::2],f[1::2])],15,9,0.)
for i,x,z,X,Z,k,w,s in infra['rows']:
    if max(z,Z)<4800 and i not in tour and i not in e60:
        continue
    strip(free,[(x,z),(X,Z)],13,17,0.)
# Taper to the original grade at site edges, avoiding artificial cut faces.
for _ in range(3):
    for axis in [0,1]:
        for dist in [-1,1]:
            np.minimum(free,np.roll(free,dist,axis)+.35,out=free)
residue=raw-base
def blurred(h,offset=1):
    for axis in [0,1]:
        h=(np.roll(h,-offset,axis)+np.roll(h,offset,axis)+2*h)*.25
    return h

# Rural strips use a low-pass band of the original terrain. Limit the recovered
# road ripple and crossfall; bridges retain their separate construction heights.
rural=blurred(np.clip(blurred(residue),-.19,.19))*.76*regional
river=np.clip(residue,-1.8,3.9)*banks*.93
delta=np.rint((rural+river)*free*50).astype('i2')
after=base+delta*.02
where=np.union1d(np.flatnonzero(delta),np.arange(0,delta.size,63000))
step=np.diff(where,prepend=0)
if max(step)>=2**16:
    raise ValueError('increase index stride')
packed=np.column_stack((step,delta.flat[where])).astype('<i2').tobytes()
meta['riverNodes']=int(np.count_nonzero(delta*banks))
meta['ruralNodes']=int(np.count_nonzero(delta*regional))
meta['changeRange_m']=[float(delta.min())*.02,float(delta.max())*.02]
for label,mask in [('bank',banks),('rural',regional)]:
    take=(delta!=0)&(mask>0)
    meta[label+'MeanDifferenceToRaw_m']=[round(float(np.mean(np.abs(surface[take]-raw[take]))),4)
                                          for surface in [base,after]]

# Build a construction-height graph. Rows are directed but shared intersections
# refer to exactly one node. At-grade boundaries and bridge soffits are pinned.
tok={177181804,177181808,902244335,1044504830}
sat={177735249,463809942,557687879,557687880}
report=defaultdict(int)
knots={}
links=defaultdict(set)
pins=set()
selected={}
for rid,(i,x,z,X,Z,k,w,s) in enumerate(infra['rows']):
    group='E60' if i in e60 else 'airport' if i in tour and min(z,Z)>5300 else (
        'tokachi' if math.hypot(x-165,z+1907)<470 else
        'satsunai' if math.hypot(x-2640,z+505)<515 else None)
    endnodes=[(round(x*10),round(z*10)),(round(X*10),round(Z*10))]
    if not group or i in tok|sat or k<1:
        pins.update(endnodes)
        continue
    chain=[]
    for p in range(0,len(s),4):
        tag=endnodes[0] if not p else endnodes[1] if p+4==len(s) else (rid,p,-1)
        if (s[p+1]<5 and (p==0 or p+4==len(s))) or (group!='E60' and (s[p+3] or (p and s[p-1]))):
            pins.add(tag)
        if p:
            d=max(.025,(s[p]-s[p-4])*.01)
            links[chain[-1]].add((tag,d))
            links[tag].add((chain[-1],d))
        knots[tag]=(s[p+2]*.01,s[p+1]*.01,group,bool(s[p+3] or (p and s[p-1]) or (tag in knots and knots[tag][3])))
        chain.append(tag)
    selected[rid]=chain

# Diffuse changes along the actual adjoining roads, using inverse-length
# weights and fixed bridge controls and minimum headroom. At joins to unchecked surfaces
# and below existing viaducts, retain the original reference heights.
h={tag:q[0] for tag,q in knots.items()}
movable={tag for tag in knots if tag not in pins and len(links[tag])>=2}
for _ in range(62):
    nxt=h.copy()
    for tag in movable:
        y,raised,label,deck=knots[tag]
        total=weighted=0.
        for n,d in links[tag]:
            weighted+=h[n]/d
            total+=1/d
        high=2.95 if label=='E60' else .58
        low=0 if deck else .75 if label=='E60' else .56
        if raised<.05:
            high=.47
        n=.3*h[tag]+.7*weighted/total
        nxt[tag]=min(y+high,max(y-min(raised*.7,low),n))
    h=nxt

# Suppress isolated spikes while keeping constrained overhead crossings at or above
# their previous construction datum. The resulting slope is checked independently.
for _ in range(35):
    nxt=h.copy()
    for tag in movable:
        y,raised,label,deck=knots[tag]
        reach=.064 if label=='E60' else .072
        min_y=max(h[t]-d*reach for t,d in links[tag])
        max_y=min(h[t]+d*reach for t,d in links[tag])
        if min_y>max_y:
            min_y=max_y=(min_y+max_y)*.5
        n=max(min_y,min(max_y,h[tag]))
        floor=y if deck else y-min(raised*.7,.74)
        nxt[tag]=min(y+(.47 if raised<.05 else 2.95 if label=='E60' else .61),max(floor,n))
    h=nxt

profiles=[]
for rid,chain in selected.items():
    t=[round((h[n]-knots[n][0])*100) for n in chain]
    if any(t):
        profiles.append([rid,t])
        report[knots[chain[0]][2]]+=1
meta['changedProfiles']=dict(report)
meta['profileDelta_cm']=[min(min(p) for _,p in profiles),max(max(p) for _,p in profiles)]
meta['encodedRows']=len(where)
Path('relief17r/source.json').write_bytes((json.dumps(meta,ensure_ascii=False,indent=2)+'\n').encode())
data={'nodes':base64.b64encode(packed).decode(),'profiles':profiles}
Path('src/relief17r/data.js').write_bytes(('// GSI DEM5A/10B derivatives and road-grade corrections. See relief17r/README.md\n'+
    'const LOCAL_RELIEF_17R='+json.dumps(data,separators=(',',':'))+';\n').encode())
print(json.dumps(meta,ensure_ascii=False,indent=2))
