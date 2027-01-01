"""Fit the Kawasaki-side junction to the existing above-grade bridge, before packing."""
from pathlib import Path
import gzip,json,sys,struct

ROOT=Path(__file__).resolve().parents[1]
R=ROOT/'work/native033r/fused'
W=ROOT/'work/native033r2/tama'
sys.path.insert(0,str(ROOT/'work/native033/vendor'))
import numpy as np
import shapely as g
from scipy.interpolate import PchipInterpolator

def read(f):return json.loads(f.read_bytes())

def grid(data):
    t=read(data/'terrain.json')
    assert (t['cell'],t['unit'])==(10,.02)
    n,m=t['nx'],t['nz']
    raw=np.frombuffer(gzip.decompress((data/'terrain.bin').read_bytes()),'<i2',n*m)
    base=(np.cumsum(raw.reshape(m,n),axis=1)*t['unit']).astype('<f4').ravel()
    grades=np.fromfile(data/'grades.bin','<f4').reshape(-1,2)
    idx=grades[:,0].astype(np.int32)
    assert len(np.unique(idx))==len(idx)
    delta=np.zeros_like(base)
    delta[idx]=grades[:,1]
    return t,base,delta,idx

def solve(t,original,p,forward):
    """Fit cross sections on an axis-oriented grid. Heights in model metres above Y=0."""
    side=forward[::-1]*[1,-1]
    n=t['nx']
    origin=np.array([t['x'],t['z']])
    key=lambda q:q[...,0]+n*q[...,1]
    def lattice(points):
        g=(points-origin)/t['cell']
        near=np.floor(g).astype(int)
        x,z=(g-near).T
        d=np.maximum(0,x+z-1)
        weights=np.stack((1-x-z+d,x-d,z-d,d),1)
        keys=key(near)[:,None]+[0,1,n,n+1]
        return weights,keys
    groups=[]
    def sample(along,across,y,weight):
        points=p+np.outer(along,forward)+np.outer(across,side)
        groups.append((points,np.broadcast_to(y,len(points)),np.broadcast_to(weight,len(points))))
    # Existing levee road. Offset from the bridge tangent follows the 0.3.3-R traffic alignment.
    u=np.arange(-96.,104.,1)
    s=np.interp(u,[-112,-77,-25,-6,6,19,60,95,130],[-21.7,-18.9,-17.3,-16.76,-16.79,-17.33,-22.56,-29.25,-35.2])
    centre=PchipInterpolator([-110,-95,-78,-63,-45,-22,0,20,40,58,75,95,110],
              [23.07,23.37,23.7,23.88,24.01,24.02,24.00,24.01,24.18,24.28,23.99,23.56,23.02])(u)
    for ds in [-8,-5.5,-3,0,3,5.5,8]:
        sample(s+ds,u,centre+ds*np.interp(u,[-76,-40,-25,0,25,50,78],[-.016,-.013,.002,.003,.002,-.015,-.019]),.7)
    # The water crossing itself is outside the work area. Join its existing approach elevation.
    s=np.arange(-81.,7.)
    centre=PchipInterpolator([-95,-82,-74,-65,-43,-30,-21,-15,-8,-4,0,6],
              [21.32,21.52,21.64,21.94,23.11,23.78,23.978,24.005,24.025,24.048,24.08,24.08])(s)
    for du in [-12,-10,-7,-3.5,0,3.5,7,10,12]:
        sample(s,du,centre-np.interp(s,[-70,-40,-23,-10,-4],[.008,.008,.004,.001,0])*abs(du),.7)
    sample(0,np.arange(-11,11.01,.35),24.08,16)
    points,y,w=map(np.concatenate,zip(*groups))
    val,ids=lattice(points)
    keys,col=np.unique(ids.ravel(),return_inverse=True)
    rows=np.zeros((len(points),len(keys)))
    rows[np.arange(len(points))[:,None],col.reshape(-1,4)]=val
    # Penalise unnecessary off-road changes more than errors on the lane axis.
    prior=original[keys]
    reg=np.diag(np.full(len(keys),.16))
    mat=np.vstack([w[:,None]*rows,reg])
    rhs=np.r_[w*(y-rows@prior),np.zeros(len(keys))]
    step=np.linalg.lstsq(mat,rhs,rcond=None)[0]
    return keys,step

def grid_cut(meta,p):
    # Recut faces against native Ground's exact triangle diagonals. Recomputing road Y
    # on this common partition prevents a crest from breaking through the pavement.
    n=meta['cell']
    x,z=(np.array([meta['x'],meta['z']])+n*np.floor((p-[meta['x'],meta['z']])/n))
    a,b=np.meshgrid(x+np.arange(-16,16)*n,z+np.arange(-16,16)*n)
    corners=np.stack([a.ravel(),b.ravel()],1)
    faces=np.array([[[0,0],[1,0],[0,1]],[[1,1],[0,1],[1,0]]])
    parts=g.polygons((corners[:,None,None,:]+n*faces).reshape(-1,3,2))
    return g.STRtree(parts)

def conform(verts,ix,mask,tree):
    # Clip only the approaches. Linearly interpolate original material/marking data.
    v=[verts]
    n=len(verts)
    faces=[ix[~mask]]
    for tri in ix[mask]:
        src=verts[tri].astype(float)
        xz=src[:,:2]
        poly=g.Polygon(xz)
        if poly.area<1e-8:continue
        inverse=np.linalg.inv(xz[1:]-xz[0])
        adjacent=tree.geometries.take(tree.query(poly))
        pieces=g.intersection(poly,adjacent)
        assert abs(g.area(pieces).sum()-poly.area)<1e-5
        for part in pieces[g.area(pieces)>1e-8]:
            xy=g.get_coordinates(part)[:-1]
            rows=src[0]+((xy-xz[0])@inverse)@(src[1:]-src[0])
            rows[:,:2]=xy
            v.append(rows)
            faces.append([[n,n+j,n+j+1] for j in range(1,len(rows)-1)])
            n+=len(rows)
    assert n<65536
    return np.concatenate(v).astype('<f4'),np.concatenate(faces).astype('<u4')

def patch(data,meta,p,u):
    v=u[::-1]*[1,-1]
    axes=np.array([u,v])
    raw=gzip.decompress((data/'network.bin').read_bytes())
    pieces=[]
    i=0
    meshes={}
    tree=grid_cut(meta,p)
    zone=g.union_all([g.box(-103,-15,2,15),g.box(-37,-97,-4,104)])
    while i<len(raw):
        j=i
        kind,n,m=struct.unpack_from('<III',raw,i)
        verts=np.frombuffer(raw,'<f4',n*11,i+12).reshape(-1,11)
        ix=np.frombuffer(raw,'<u4',m,i+12+44*n).reshape(-1,3)
        i+=12+44*n+4*m
        lo,hi=verts[:,:2].min(0),verts[:,:2].max(0)
        if not np.all((lo<p)&(hi>p)):
            pieces.append(raw[j:i])
            continue
        # Shared ground / deck cross-section in the local frame. Include sidewalk split vertices.
        xz=verts[:,:2].astype(float)
        st=(xz-p)@axes.T
        s,t=st.T
        weld=(s>-.405)&(s<.36)&(abs(t)<14)
        assert weld.sum()==(8 if kind else 19),weld.sum()
        s[weld]=.002 + (s[weld]+.405)*.012
        target=np.interp(t,[-20,-13.838,-11.4392,-.94,2.486,9.8851,12.2846,17],
                         [-20,-12.638,-10.638,-.94,2.486,10.638,11.338,17])
        ease=np.clip((s+10)/9.6,0,1)*np.clip((5-s)/4.7,0,1)
        t+=(target-t)*ease*(abs(t)<16)
        out=verts.copy()
        out[:,:2]=p+st@axes
        before=g.polygons(verts[ix,:2])
        after=g.polygons(out[ix,:2])
        flip=g.is_ccw(g.get_exterior_ring(before))!=g.is_ccw(g.get_exterior_ring(after))
        assert not np.any(flip&(g.area(before)>1e-8)&(g.area(after)>1e-8))
        close=g.intersects(after,g.Point(*p).buffer(22))
        meshes[kind]=g.union_all(after[close])
        assert g.area(after[close]).sum()-meshes[kind].area<.001
        mask=g.intersects(g.polygons(st[ix]),zone)
        out,faces=conform(out,ix,mask,tree)
        pieces.append(struct.pack('<III',kind,len(out),faces.size)+out.tobytes()+faces.tobytes())
        print('  terrain match',kind,int(mask.sum()),'triangles added',len(faces)-len(ix))
    assert meshes[0].intersection(meshes[1]).area<.001
    (data/'network.bin').write_bytes(gzip.compress(b''.join(pieces),compresslevel=3,mtime=0))

def joints(app,over):
    # A car can straddle the deck seam. Choose the floor at each wheel, never
    # nearest in 3D or by XZ proximity alone (the road below is distinct).
    over['chains'][19]['rcThresholds']=[[1939,1941],[4066]]
    (app/'data/overpasses.json').write_text(json.dumps(over,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    path=app/'cars.js'
    s=path.read_text('utf8')
    def edit(target,change):
        nonlocal s
        assert s.count(target)==1,target
        s=s.replace(target,change)
    edit('    this.lanes = [];','''    this.lanes = [];
    const thresholds=new Map();
    for(const c of overpasses.chains)for(const [end,ids] of (c.rcThresholds||[]).entries()){
      const p=c.pts.at(end?-1:0),q=c.pts.at(end?-2:1);
      const dx=q[0]-p[0],dz=q[2]-p[2],l=Math.hypot(dx,dz);
      for(const id of ids)thresholds.set(id,{x:p[0],z:p[2],u:dx/l,v:dz/l,deck:c.id});
    }''')
    edit('lane.deck = deck;', 'lane.threshold=thresholds.get(a)??thresholds.get(b); lane.deck = deck;')
    edit('export class Cars {','''export class Cars {
  rcDeck(lane,x,z){
    const cut=lane.threshold;
    if(!cut)return lane.deck;
    const s=(x-cut.x)*cut.u+(z-cut.z)*cut.v;
    return Math.abs(s)>9?lane.deck:s<0?null:cut.deck;
  }''')
    edit('const level = (p) => (lane.deck === null ? null : this.overpasses.height(lane.deck, ...p))',
         'const level = (p) => { const deck=this.rcDeck(lane,...p); return (deck === null ? null : this.overpasses.height(deck, ...p))')
    edit(' + (lane.rcApron?.(p) ?? 0), nose = level(f)', ' + (lane.rcApron?.(p) ?? 0); }, nose = level(f)')
    path.write_text(s,encoding='utf8',newline='\n')

def apply(d):
    path=Path(d)/'app/data'
    if not path.resolve().is_relative_to((ROOT/'work/native033r2').resolve()):
        raise ValueError('Tama output must be under work/native033r2')
    signal=read(path/'traffic.json')['signals'][105]
    over=read(path/'overpasses.json')
    pts=np.array(over['chains'][19]['pts']).reshape(-1,3)
    assert signal[:2]==[-93169,-76623] and np.max(abs(pts[0]-[-9328.5484,24.08,-7650.5489]))<.01
    p=pts[0,[0,2]]
    forward=pts[1,[0,2]]-p
    forward/=np.linalg.norm(forward)
    meta,base,delta,existing=grid(path)
    keys,step=solve(meta,(base+delta).astype('f8')-.6,p,forward)
    assert abs(step).max()<4.1
    patch(path,meta,p,forward)
    joints(path.parent,over)
    delta[keys]+=step
    rows=np.r_[existing,np.setdiff1d(keys,existing)]
    np.stack([rows,delta[rows]],axis=1).astype('<f4').tofile(path/'grades.bin')
    print('Tama',len(step),round(min(step),4),round(max(step),4))
if __name__=='__main__':
    import shutil
    dest=W/'sample'
    (dest/'app/data').mkdir(parents=True,exist_ok=True)
    for name in ['terrain.json','terrain.bin','traffic.json','overpasses.json','network.bin','grades.bin']:
        shutil.copy2(R/'app/data'/name,dest/'app/data'/name)
    for name in ["cars.js","overpasses.js"]:
        shutil.copy2(R/"app"/name,dest/"app"/name)
    apply(dest)
