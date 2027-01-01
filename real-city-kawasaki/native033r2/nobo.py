"""Kawasaki adapter for the south-west foot of the Noborito road bridge."""
from pathlib import Path
import sys,json,gzip,math,struct,shutil
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
B=ROOT/'work/native033'
OUT=ROOT/'work/native033r2/nobo'
ORIG=ROOT/'work/native033r/fused'
X,Z=-9793.8,-7261.2
U,V=.757,-.653
M=math.hypot(U,V)
U,V=U/M,V/M
END=126
def xy(s,r):return (X+U*s-V*r,Z+V*s+U*r)
def read(f):return json.loads(f.read_bytes())
def write(f,obj):f.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def edit(f,old,new):
    text=f.read_text('utf8')
    if text.count(old)!=1:raise ValueError('Unexpected patch anchor '+old)
    f.write_text(text.replace(old,new),encoding='utf8',newline='\n')

def bridge(data,over,np):
    c=over['chains'][19]
    assert len(c['pts'])==411 and c['width']==7.4
    pts=np.array(c['pts']).reshape(-1,3)[:END+1].copy()
    # Longitudinal profile through the last 68 m, joining the existing deck
    # at knot 108 with matching slope. The railway span is farther north.
    p=pts[-1,[0,2]]
    u=pts[-2,[0,2]]-p
    u/=np.linalg.norm(u)
    n=np.array([-u[1],u[0]])
    dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts[::-1][:,[0,2]],axis=0),axis=1))]
    end=END-108
    length=dist[end]
    h0=23.47
    h1=pts[108,1]
    # Equal end slopes with a short vertical curve at both ends.
    a,b=.04,.053
    ramp=12.
    mid=(h1-h0-ramp*(a+b)*.5)/(length-ramp)
    for i,d in enumerate(dist[:end]):
        height=h0+mid*d+(a-mid)*ramp/2
        if d<ramp:height=h0+a*d+(mid-a)*d*d/(2*ramp)
        if length-d<ramp:height=h1-b*(length-d)-(mid-b)*(length-d)**2/(2*ramp)
        pts[END-i,1]=round(height,5)
    assert .06<mid<.082
    c['pts']=pts.flatten().tolist()
    c['rcFlare']=c['rcFlare'][:END+1]
    c['rcFence']=c['rcFence'][:END]
    c['solid']=c['solid'][:END]
    c['rcLanding']=True
    half=c['width']/2+c['rcFlare'][-1]
    # Fit elevation on the actual terrain grid. Keep the two outer side roads
    # down at grade and return to the original DEM beneath the upper span.
    path=data/'grades.bin'
    changes=dict((int(i),float(v)) for i,v in np.fromfile(path,'<f4').reshape(-1,2))
    head=read(data/'terrain.json')
    nx,nz=head['nx'],head['nz']
    assert head['cell']==10
    dem=np.frombuffer(gzip.decompress((data/'terrain.bin').read_bytes()),'<i2',nx*nz).reshape(-1,nx)
    smooth=lambda t:max(0,min(1,t))**2*(3-2*max(0,min(1,t)))
    largest=0
    for j in range(int((p[1]-head['z'])/10)-7,int((p[1]-head['z'])/10)+8):
        orig=dem[j].cumsum()*head['unit']-.6
        for i in range(int((p[0]-head['x'])/10)-7,int((p[0]-head['x'])/10)+8):
            diff=np.array([head['x']+10*i,head['z']+10*j])-p
            d=diff@u
            r=diff@n
            # A flat transverse joint. The grid uses two triangles per 10m cell.
            weight=smooth((44-d)/34)*smooth((49+d)/23)*smooth((40-abs(r))/28)
            if not weight:continue
            idx=j*nx+i
            prior=changes.get(idx,0.)
            target=h0+a*min(d,9)+.00045*max(-36,min(d+10,0))**2
            delta=weight*(target-orig[i]-prior)
            changes[idx]=prior+delta
            largest=max(largest,abs(delta))
    np.asarray(sorted(changes.items()),'<f4').tofile(path)
    return p,u,n,half,dict(approach=round(float(length),3),maxPercent=round(float(mid)*100,3),
                          maxGridChange=round(float(largest),4),newFoot=pts[-1].tolist())

def patch_surface(data,seam,np,g):
    p,u,n,half,_=seam
    # x/z are metres in the local engineering projection.
    A=p-half*n; B1=p+half*n
    def strip(side0,side1,cap0,cap1):
        return g.Polygon([*(xy(*s) for s in side0),cap0,cap1,*(xy(*s) for s in reversed(side1))])
    left=[(58,-4.35),(60.5,-4.34),(73,-3.62),(90,-2.6)]
    right=[(58,12.52),(60.6,12.55),(74,10.56),(86,8.97),(95,7.85)]
    ribbon=strip(left,right,A,B1)
    flange=strip([(s,r-2) for s,r in left],[(s,r+1.6) for s,r in right],A-2*n,B1+.7*n)
    raw=gzip.decompress((data/'network.bin').read_bytes())
    parts=[];layers={};i=0
    # Node 49 on the parallel side street has a narrow wedge between
    # adjacent strips. Sew the actual lane footprint to close the query gap.
    x49,z49=read(data/'traffic.json')['nodes'][49][:2]
    weld=g.Point(x49/10,z49/10).buffer(2.98,quad_segs=10)
    pad=flange.buffer(3).union(weld.buffer(.5))
    while i<len(raw):
        off=i
        kind,count,m=struct.unpack_from('<III',raw,i)
        v=np.frombuffer(raw,'<f4',count*11,i+12).reshape(-1,11)
        ix=np.frombuffer(raw,'<u4',m,i+12+44*count).reshape(-1,3)
        i+=12+count*44+4*m
        if g.box(*v[:,:2].min(0),*v[:,:2].max(0)).intersects(pad):
            tr=g.polygons(v[ix,:2])
            hit=g.intersects(tr,pad)
            if np.any(hit):
                assert kind not in layers
                layers[kind]=len(parts),v,ix,hit,g.union_all(tr[hit])
        parts.append(raw[off:i])
    assert len(layers)==2
    walk,road=[layers[k][-1] for k in range(2)]
    buildings=g.union_all([g.Polygon(a).buffer(0) for _,_,a in read(B/'building-rings.json')['list']
                           if -9880<a[0][0]<-9560 and -7440<a[0][1]<-7150])
    # Round the inside corners of the two-way eastern side-road junction.
    full=road.union(ribbon).union(weld)
    inside=full.buffer(2.,quad_segs=6).buffer(-2.,quad_segs=6)
    full=full.union(inside.difference(full).intersection(g.Point(xy(91.6,7.)).buffer(7)))
    change=full.difference(road)
    assert change.intersection(buildings).area<.01
    new_walk=walk.union(flange.difference(buildings)).difference(full)
    overlap=new_walk.intersection(full).area
    assert overlap<.001
    assert change.area>400
    for k,surface in [(0,new_walk),(1,change)]:
        at,v,ix,hit,before=layers[k]
        # Retain all old road faces and untouched pavement triangles. Intersect
        # only new faces with the original metre grid before triangulation.
        if k==0:
            ix=ix[~hit]
        xmin,zmin,xmax,zmax=surface.bounds
        boxes=np.mgrid[math.floor(xmin/3)*3:xmax:3,math.floor(zmin/3)*3:zmax:3].reshape(2,-1)
        pieces=g.get_parts(g.intersection(g.box(*boxes,*(boxes+3)),surface))
        tris=g.get_parts(g.constrained_delaunay_triangles(pieces))
        assert abs(g.area(tris).sum()-surface.area)<.01
        pts=g.get_coordinates(tris).reshape(-1,4,2)[:,:3][g.area(tris)>1e-6]
        buf=np.zeros((*pts.shape[:2],11),'<f4')
        buf[:,:,:2]=pts
        buf[:,:,2]=(pts-p)@n
        buf[:,:,3]=280+(pts-p)@u
        buf[:,:,4]=half
        if k:
            buf[:,:,5]=2
            buf[:,:,6]=.45
            buf[:,:,8]=400
            buf[:,:,9:11]=450
        values=np.vstack([v,buf.reshape(-1,11)])
        indices=np.r_[ix.ravel(),len(v)+np.arange(3*len(pts))]
        values,inv=np.unique(values[indices],axis=0,return_inverse=True)
        assert len(values)<65536 and np.isfinite(values).all()
        parts[at]=struct.pack('<III',k,len(values),inv.size)+values.tobytes()+inv.astype('<u4').tobytes()
    (data/'network.bin').write_bytes(gzip.compress(b''.join(parts),compresslevel=4,mtime=0))
    return dict(newRoadM2=round(float(change.area),4),pavementOverlap=overlap)

def connect(app,over,foot):
    data=app/'data'
    t=read(data/'traffic.json')
    n,e=t['nodes'],t['edges']
    apex=len(n)
    assert apex==4066 and len(e)==5200
    n.append([round((foot[0]-.78*U)*10),round((foot[1]-.78*V)*10),-1])
    def segment(a,b,width=43,count=1,oneway=1):
        x,z=n[a][:2]
        return [a,b,2,width,count,oneway,0,x,z,n[b][0]-x,n[b][1]-z]
    assert [e[i][:2] for i in (97,105,109)]==[[87,88],[88,17],[17,63]]
    # Meet at a shared deck tip; the only legal transitions there continue
    # in the original travel direction. 17 is a ground-level T junction.
    e[97]=segment(apex,88,74,2,0)
    e[105]=segment(apex,17)
    e.append(segment(87,apex))
    for i in (105,109):
        assert over['edges'].pop(str(i))==[19,0]
    roads=read(data/'roads.json')
    for j,k in ((10460,-1),(10469,105)):
        roads['roads'][j][6:]=e[k][7:]
    write(data/'roads.json',roads)
    edit(app/'route.js','10460, 10466, 10469, 10511, 10806','10466, 10806')
    # 110-go and the Inari approach are already one way in the source.
    assert all(e[i][5] for i in [17,18,66])
    t['rcNobo']={
        'tip':apex,
        'bans':[[87,apex,17],[64,65,91,33],[93,91,65,103]],
        'hours':[[72,29,7*3600,9*3600]],
        'straight':[[92,93],[93,91],[63,18],[18,64],[64,65]],
        'stops':[[93,91,0,-17.5],[64,65,0,18.5],[41,89,1,-14.5],[99,65,1,21]],
        'axis':[X,Z,U,V]
    }
    write(data/'traffic.json',t)
    edit(app/'main.js','const streetcars = await stage','import { junction } from "./nobo-route.mjs";\nconst streetcars = await stage')
    edit(app/'main.js','const site = await stage','junction(streetcars,streets.rcNobo);\nconst site = await stage')
    edit(app/'main.js','streetcars.update(at.ahead(60)','streetcars.rcTime=time;\n  streetcars.update(at.ahead(60)')
    edit(app/'cars.js','&& !this.lanes[id].dead);','&& !this.lanes[id].dead && (!this.rcAllow || this.rcAllow(car.source,lane,this.lanes[id])));')
    edit(app/'cars.js','const { at, line } = lane;','const { at, line } = lane;\n      const shift=lane.rcOffset, side=shift?shift[0]+(shift[1]-shift[0])*s/lane.length:lane.offset;')
    edit(app/'cars.js',') * lane.offset,',') * side,')
    edit(app/'cars.js',') * lane.offset];',') * side];')
    edit(app/'cars.js','put(id, s) {','put(id, s) {\n    if(this.rcClosed?.(this.lanes[id]))return;')
    edit(app/'cars.js','if (this.rcRear) room =','''if (next?.rcApproach && !clearing) {
          const rest=lane.length + next.line_ - nose;
          const color=this.state(next.light.signal,next.light.group);
          if(rest>-.8 && (color===2 || (color===1 && rest>car.v*car.v/5))) room=Math.min(room,rest);
        }
        if (this.rcRear) room =''')
    edit(app/'cars.js','car.lane = car.next;','car.source=lane.from;\n        car.lane = car.next;')
    shutil.copyfile(HERE/'nobo-route.mjs',app/'nobo-route.mjs')

def apply(d):
    sys.path.insert(0,str(B/'vendor'))
    import numpy as np,shapely as g
    if not d.resolve().is_relative_to(OUT.parent.resolve()):
        raise ValueError('Noborito output must be under work/native033r2')
    app=d/'app'
    data=app/'data'
    over=read(data/'overpasses.json')
    seam=bridge(data,over,np)
    changes=patch_surface(data,seam,np,g)
    connect(app,over,seam[0])
    write(data/'overpasses.json',over)
    edit(app/'overpasses.js','+GROUND+.025;','+GROUND+(c.rcLanding?0:.025);')
    edit(app/'overpasses.js','if (i === 0 && c.rcScale)','if ((i === 0 && c.rcScale)||c.rcLanding)')
    OUT.mkdir(parents=True,exist_ok=True)
    write(OUT/'geometry.json',{**seam[-1],**changes})
    print('Noborito',seam[-1],changes)

if __name__=='__main__':
    app=OUT/'sample/app'
    (app/'data').mkdir(parents=True,exist_ok=True)
    for name in ('data/traffic.json','data/overpasses.json','data/roads.json','data/terrain.bin',
                 'data/terrain.json','data/grades.bin','data/network.bin','cars.js','main.js','overpasses.js','route.js'):
        shutil.copyfile(ORIG/'app'/name,app/name)
    apply(app.parent)
