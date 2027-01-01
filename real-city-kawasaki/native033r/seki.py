"""Seki, Kawasaki: join only the junction end of the Fuchu Kaido Bypass to native Ground."""
from pathlib import Path
import gzip, json, math, struct, sys

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT/'work/native033'
OUT = ROOT/'work/native033r/seki'
X,Z = -7089., -6389.5

def read(p):
    return json.loads(p.read_bytes())

def write(p,obj):
    p.write_bytes(json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode())

def replace(p,a,b):
    s=p.read_text('utf8')
    if s.count(a)!=1: raise ValueError('Unexpected integration point '+p.name+' '+a[:35])
    p.write_text(s.replace(a,b),encoding='utf8',newline='\n')

def mesh(data,np,g,seam):
    # The cut lies wholly inside tile (-17,-16). Preserve the remaining blocks byte for byte.
    boundary=g.box(-7119,-6413,-7065,-6365)
    path=data/'network.bin'
    raw=gzip.decompress(path.read_bytes())
    i=0
    parts=[]
    layers={}
    while i<len(raw):
        j=i
        kind,n,m=struct.unpack_from('<III',raw,i)
        v=np.frombuffer(raw,'<f4',n*11,i+12).reshape(-1,11)
        ix=np.frombuffer(raw,'<u4',m,i+12+44*n).reshape(-1,3)
        i+=12+44*n+4*m
        lo,hi=v[:,:2].min(0),v[:,:2].max(0)
        if lo[0]<X<hi[0] and lo[1]<Z<hi[1]:
            assert kind not in layers
            tri=g.polygons(v[ix,:2])
            hit=g.intersects(tri,boundary)
            layers[kind]=(len(parts),v,ix[~hit],g.union_all(tri[hit]))
        parts.append(raw[j:i])
    assert len(layers)==2
    # Extend the surface between the true road axes. The two service streets stay on the ground.
    p,unit=seam
    side=np.array([unit[1],-unit[0]])
    origin=np.array([X,Z])
    throat=g.Polygon([origin+4.8*side,p+4.8*side,p-4.8*side,origin-4.8*side])
    old=layers[1][-1]
    apron=old.union(throat)
    # Fillet concave corners. The cut window hides none of the buildings or transverse routes.
    paved=apron.buffer(2.55,quad_segs=6).buffer(-2.55,quad_segs=6).union(apron)
    walls=[]
    for _,_,ring in read(BASE/'building-rings.json')['list']:
        if math.hypot(ring[0][0]-X,ring[0][1]-Z)<120:
            walls.append(g.Polygon(ring).buffer(-.02,join_style='mitre'))
    wall=g.union_all(walls)
    # Keep the bridge pavement and the two footways free from coplanar ground strips.
    deck=g.Polygon([p+6.5214*side,p+11*unit+6.5214*side,p+11*unit-6.5214*side,p-6.5214*side])
    add=paved.difference(apron).intersection(g.Point(X,Z).buffer(11))
    road=apron.union(add).difference(deck).difference(wall)
    walk=layers[0][-1].union(road.buffer(1.7,quad_segs=4).intersection(g.Point(X,Z).buffer(17)))
    walk=walk.union(throat.buffer(1.45,cap_style='flat',join_style='mitre')).difference(road).difference(deck).difference(wall)
    # Avoid changing anything beyond the footprint of the local correction.
    road=road.intersection(boundary).union(old.difference(boundary))
    walk=walk.intersection(boundary).union(layers[0][-1].difference(boundary))
    road=g.set_precision(road,1/2048)
    walk=g.set_precision(walk,1/2048).difference(road)
    assert walk.intersection(road).area<.001
    assert road.intersection(wall).area<.01
    assert road.covers(g.LineString([[X,Z],p-.01*unit]))
    stats=dict(netAddedM2=round(road.area-old.area,3),walkOverlapM2=round(walk.intersection(road).area,6),
               buildingOverlapM2=round(road.intersection(wall).area,6),signals=4)
    # Re-triangulate only touched triangles, with metre UVs along each arm. The DEM also
    # interpolates linearly inside these 10 m cells. Short local sections limit height drift.
    for kind,area in [(0,walk),(1,road)]:
        at,v,ix,_=layers[kind]
        xmin,zmin,xmax,zmax=area.bounds
        boxes=np.mgrid[math.floor(xmin/4)*4:xmax:4, math.floor(zmin/4)*4:zmax:4].reshape(2,-1)
        pieces=g.get_parts(g.intersection(g.box(*boxes,*(boxes+4)),area,grid_size=1/2048))
        triangles=g.get_parts(g.constrained_delaunay_triangles(pieces))
        assert abs(g.area(triangles).sum()-area.area)<.03
        pts=g.get_coordinates(triangles).reshape(-1,4,2)[:,:3]
        pts=pts[g.area(triangles)>1.e-7]
        # Each leg has its own lateral coordinate, lane offset and trim. On the inside
        # of the junction the native road material continues without centre or edge lines.
        arms=np.array([[-.596,-.803],[.606,.795],[.950,-.312],unit,[-.948,.318],[-.948,.318]])
        arms/=np.linalg.norm(arms,axis=1)[:,None]
        org=np.array([[X,Z],[X,Z],[X,Z],[X,Z],[-7096.2,-6397.1],[-7082.4,-6381.4]])
        normal=np.stack([arms[:,1],-arms[:,0]],axis=1)
        h=pts.mean(1)[:,None,:]-org
        long=(h*arms).sum(2)
        cross=np.abs((h*normal).sum(2))
        aid=(cross+np.maximum(-long,0)).argmin(1)
        along=((pts-org[aid,None])*arms[aid,None]).sum(2)
        across=((pts-org[aid,None])*normal[aid,None]).sum(2)
        half=np.take([3.7,3.7,3.7,4.8,2.5,2.5],aid)
        trim=np.take([24.,20.,18.,17.,10.,10.],aid)
        buf=np.zeros((len(pts),3,11),'<f4')
        buf[:,:,:2]=pts
        buf[:,:,2]=across
        buf[:,:,3]=along
        buf[:,:,4]=half[:,None]
        if kind:
            buf[:,:,5]=np.where(aid<4,2,1)[:,None]
            buf[:,:,6]=np.take([.45,.45,.45,1.3,.7,.7],aid)[:,None]
            buf[:,:,8]=200
            buf[:,:,9]=trim[:,None]
        # Keep one shared vertex per position/attribute combination.
        allv=np.vstack([v,buf.reshape(-1,11)])
        indices=np.r_[ix.ravel(),len(v)+np.arange(3*len(pts))]
        values,idx=np.unique(allv[indices],axis=0,return_inverse=True)
        assert len(values)<65536 and np.isfinite(values).all()
        parts[at]=struct.pack('<III',kind,len(values),idx.size)+values.tobytes()+idx.astype('<u4').tobytes()
        if kind: stats['localTriangles']=len(pts)
    path.write_bytes(gzip.compress(b''.join(parts),compresslevel=3,mtime=0))
    return stats,road

def tie(data,np,pts,unit):
    # Ease the transverse fall out at the asphalt joint. Keep the surveyed source
    # DEM and previously fitted grades outside this approach.
    src=data/'grades.bin'
    delta=np.fromfile(src,'<f4').reshape(-1,2)
    changes=dict(zip(delta[:,0].astype(int),delta[:,1]))
    info=read(data/'terrain.json')
    terrain=gzip.decompress((data/'terrain.bin').read_bytes())
    nx,nz=info['nx'],info['nz']
    dem=np.frombuffer(terrain,'<i2',nx*nz).reshape(-1,nx)
    x,z=pts[0,0],pts[0,2]
    maxError=0
    for j in range(int((z-info['z'])/10)-3,int((z-info['z'])/10)+5):
        heights=dem[j].cumsum()*info['unit']
        for i in range(int((x-info['x'])/10)-3,int((x-info['x'])/10)+5):
            dx=info['x']+10*i-x
            dz=info['z']+10*j-z
            distance=math.hypot(dx,dz)
            w=np.clip((30-distance)/12,0,1)
            if w==0: continue
            k=j*nx+i
            before=changes.get(k,0)
            target=17.12+.006*(dx*unit[0]+dz*unit[1])+.6-heights[i]
            new=before+w*w*(3-2*w)*(target-before)
            maxError=max(maxError,abs(new-before))
            changes[k]=new
    assert maxError<.7,maxError
    np.asarray(sorted(changes.items()),'<f4').tofile(src)
    return round(float(maxError),4)

def code(app):
    f=app/'ground.js'
    # All four records point outwards. Render just the incoming stop bar.
    replace(f,'for (const [x, z, turn, w, oneway] of zebras) {',
            'for (const [x, z, turn, w, oneway, rcIncoming] of zebras) {')
    replace(f,'marks.add([at(-4.2, middle)', 'if (!rcIncoming) marks.add([at(-4.2, middle)')
    # Two short OSM links have another junction before the centre. Put the queue
    # on the outer leg instead of in the zebra or inside the box.
    replace(app/'cars.js','    this.findGates();',"""    for (const {from,to,signal,group,hold} of (terrain.rcStops || [])) {
      const leg=this.lanes.find(l=>l.from===from&&l.to===to);
      if (!leg || leg.length<=hold) throw new Error("Road stop mismatch");
      leg.light={signal,group};
      leg.line_=leg.length-hold;
    }
    this.findGates();""")
    replace(app/'route.js','  installGrade(terrain,rcGrade,rcNet);',
            '  installGrade(terrain,rcGrade,rcNet);\n  terrain.rcStops=traffic.rcStops;')
    # Narrow the approach to leave the actual street-level service lanes clear.
    # Use the same scale for the collision geometry, UVs and parapets.
    f=app/'overpasses.js'
    replace(f,'      if (c.rcFlare) d+=','''      if (c.rcScale) d*=c.rcScale[i];
      if (c.rcFlare) d+=''')
    replace(f,'      const w = half + (c.rcFlare?.[i] || 0);','''      if (c.rcScale) return [left*c.rcScale[i],right*c.rcScale[i],half*c.rcScale[i]];
      const w = half + (c.rcFlare?.[i] || 0);''')
    replace(f,'      if (wall && pts[i][1] - floor','''      if (i === 0 && c.rcScale) continue; // joint already sewn into the ground
      if (wall && pts[i][1] - floor''')
    replace(f,'        section(i-1,half,-half), section(i,half,-half), inset, c.lanes,',
            '        section(i-1,half,-half), section(i,half,-half), c.rcScale ? (half * (c.rcScale[i-1]+c.rcScale[i])/2 - 3.5) : inset, c.lanes,')

def apply(d):
    sys.path.insert(0,str(BASE/'vendor'))
    import numpy as np,shapely as g
    OUT.mkdir(exist_ok=True,parents=True)
    app=Path(d)/'app'
    if app.resolve()==(BASE/'fused/app').resolve(): raise RuntimeError('Preserve 0.3.3')
    data=app/'data'
    bridges=read(data/'overpasses.json')
    t=read(data/'traffic.json')
    raw=read(data/'roads.json')
    c=bridges['chains'][8]
    assert c['name']=='府中街道バイパス' and c['pts'][:3]==[X,17.13,Z]
    assert c['width']==14.5 and c['walk']==2.6 and c['lanes']==2 and not c['oneway']
    pts=np.array(c['pts']).reshape(-1,3)[3:].copy()
    start=pts[0,[0,2]]
    unit=pts[1,[0,2]]-start
    unit/=np.linalg.norm(unit)
    stats,road=mesh(data,np,g,(start,unit))
    stats['terrainMaxM']=tie(data,np,pts,unit)
    # Join the existing surveyed centre line. Retain the elevated railway span,
    # the original body of the deck and the opposite end.
    pts[:11,1]=[17.12,17.39,17.88,18.50,19.15,19.80,20.45,21.10,21.75,22.39,23.00]
    pts[11:14,1]=[23.54,24.02,24.40]
    stats['approachGradeMaxPct']=round(float(max(abs(np.diff(pts[:16,1]))/np.linalg.norm(np.diff(pts[:16,[0,2]],axis=0),axis=1))*100),3)
    c['pts']=pts.ravel().tolist()
    c['solid']=c['solid'][3:]
    c['rcScale']=[round(4.8/7.25 + (1-4.8/7.25)*max(0,min(1,(n-6)/9)),7) for n in range(len(pts))]
    # New at-grade link for site occupancy, navigation and the minimap.
    # Geometry was already sewn into network.bin, not drawn again from roads.json.
    raw['roads'].append([2,96,2,0,145,0,-70890,-63895,-153,47,-77,25])
    signal=t['signals'][57]
    assert signal[5][0]=='堰' and t['nodes'][415]==[-70890,-63895,57]
    assert t['edges'][530][:6]==[415,479,2,74,2,0] and t['edges'][636][:6]==[562,563,2,74,2,0]
    old_link=bridges['edges'].pop('530')
    assert old_link==[8,0]
    a,b=t['nodes'][479][:2],t['nodes'][562][:2]
    # No native edge links the two terminals. Both end tangents align with the deck.
    assert a==[-71093,-63832] and b==[-73352,-63080]
    assert all(not ({e[0],e[1]}=={479,562}) for e in t['edges'])
    nodes=[a]+np.rint(pts[:30,[0,2]]*10).astype(int).tolist()+[b]
    points=np.array(nodes)/10
    lengths=np.linalg.norm(np.diff(points,axis=0),axis=1)
    assert min(lengths)>1.5 and max(lengths)<8.25
    stats['deckTurnLengthM']=round(float(lengths.sum()),3)
    bridges['edges'][str(len(t['edges']))]=[8,0]
    t['edges'].append([479,562,2,74,2,0,0,*a,*np.diff(nodes,axis=0).ravel().tolist()])
    # Move supports onto sidewalks. Preserve two native lamp phases and the intersection nameplate.
    signals=[]
    stops=[]
    zebras=raw['zebras']
    keep=[r for r in zebras if math.hypot(r[0]/10-X,r[1]/10-Z)>29]
    assert len(zebras)-len(keep)==4
    # Centre and outward azimuth at the crossing, traffic phase, width, approach IDs.
    for x,z,angle,phase,width,src,dest in [
        (-7101.5,-6404.7,-2.534,0,74,413,414),
        (-7078.6,-6376.3,.641,0,74,1253,448),
        (-7075.6,-6393.9,1.888,1,74,478,415),
        (-7102.8,-6385.3,-1.273,1,96,479,415)]:
        keep.append([round(10*x),round(10*z),round(1000*angle),width,0,1])
        u=np.array([math.sin(angle),math.cos(angle)])
        v=np.array([u[1],-u[0]])
        hold=math.dist((x,z),np.array(t['nodes'][dest][:2])/10)+4
        stops.append({'to':dest,'signal':57,'group':phase,'hold':round(hold,3),'from':src})
        # Native mast is on the left of the outbound continuation and looks back.
        foot=np.array([x,z])+v*(width/20+1.)+u*(4.2 if width==96 else 2.5)
        assert not road.buffer(.15).contains(g.Point(foot)),(x,z,foot)
        signals.append([round(10*foot[0]),round(10*foot[1]),round(1000*angle),phase,width])
    signal[4]=signals
    raw['zebras']=keep
    t.setdefault('rcStops',[]).extend(stops)
    write(data/'overpasses.json',bridges)
    write(data/'traffic.json',t)
    write(data/'roads.json',raw)
    code(app)
    write(OUT/'report.json',stats)
    print('Seki',stats)
    return stats

if __name__=='__main__':
    import shutil,subprocess
    target=OUT/'test'
    for path in ['app/route.js','app/overpasses.js','app/cars.js','app/ground.js',
                 *['app/data/'+name for name in ['traffic.json','overpasses.json','roads.json',
                                                  'terrain.json','terrain.bin','grades.bin','network.bin']]]:
        dst=target/path
        dst.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(BASE/'fused'/path,dst)
    apply(target)
    for f in (target/'app').glob('*.js'):
        subprocess.run(['node','--input-type=module','--check'],input=f.read_bytes(),check=True)
