"""Close five open road ends on the Kawasaki test arterial. No runtime height fallback."""
from pathlib import Path
import gzip,sys,struct,json
from build import ORIG,W

# Junction coordinates and existing lane vertex ids in the pinned 0.3.3 network.
# Use the first two as a transverse texture axis. Recheck them on source updates.
ENDS=[
 (-3328.40,-2646.59,[3293,3307,3241]),
 (-3334.50,-2844.81,[3096,3135,3337]),
 (-3342.00,-3108.00,[4589,4611,4517]),
 (-3266.11,-3824.58,[2760,2762,2750,2741]),
 (-3102.48,-3974.51,[3091,3090,3100]),
]

def close_gaps(d):
    sys.path.insert(0,str(ORIG.parent/'vendor'))
    import numpy as np,shapely as g
    path=d/'app/data/network.bin'
    raw=gzip.decompress(path.read_bytes())
    parts=[]; masks={}; roads=[]; i=0
    while i<len(raw):
        pos=i
        kind,n,m=struct.unpack_from('<III',raw,i)
        v=np.frombuffer(raw,'<f4',n*11,i+12).reshape(-1,11)
        ix=np.frombuffer(raw,'<u4',m,i+12+44*n).reshape(-1,3)
        i+=12+44*n+4*m
        lo,hi=v[:,:2].min(0),v[:,:2].max(0)
        targets=[e for e in ENDS if lo[0]<e[0]<hi[0] and lo[1]<e[1]<hi[1]]
        if targets:
            tri=g.polygons(v[ix,:2])
            for x,z,_ in targets:
                masks[x,kind]=g.union_all(tri[g.intersects(tri,g.Point(x,z).buffer(10))])
            if kind:roads.append((len(parts),v,ix,targets))
        parts.append(raw[pos:i])
    walls=json.loads((ORIG.parent/'building-rings.json').read_bytes())['list']
    audit=[]
    for offset,v,ix,targets in roads:
        vertices=[v];faces=[ix];base=len(v)
        for x,z,ids in targets:
            corners=v[ids].astype('f8')
            a,b=corners[:2]
            gap=g.Polygon(corners[:,:2])
            assert gap.is_valid and .10<gap.area<.46 and gap.distance(g.Point(x,z))<.02
            road,walk=masks[x,1],masks[x,0]
            assert gap.intersection(road).area<1.e-8 and gap.intersection(road.boundary).length>8
            for _,_,ring in walls:
                if abs(ring[0][0]-x)<150 and abs(ring[0][1]-z)<150:
                    assert gap.disjoint(g.Polygon(ring).buffer(0))
            # Clip the outer tip against the footway before conversion to single precision.
            shape=gap.difference(walk.buffer(.00025,join_style='mitre')) if gap.intersection(walk).area else gap
            pieces=g.get_parts(g.constrained_delaunay_triangles(shape))
            pts=g.get_coordinates(pieces).reshape(-1,4,2)[:,:3].reshape(-1,2)
            out=np.tile(a,(len(pts),1))
            out[:,:2]=pts
            # Preserve the existing transverse and longitudinal metres without
            # interpolating the adjacent road's reset in texture coordinates.
            perp=(a[:2]-b[:2])/(a[2]-b[2])
            assert abs(np.linalg.norm(perp)-1)<.001
            perp/=np.linalg.norm(perp)
            out[:,2]=a[2]+(pts-a[:2])@perp
            out[:,3]=a[3]+(pts-a[:2])@np.array([-perp[1],perp[0]])
            out=out.astype('<f4')
            mesh=g.union_all(g.polygons(out[:,:2].reshape(-1,3,2)))
            overlaps=[mesh.intersection(m).area for m in (road,walk)]
            assert max(overlaps)<.00005 and abs(mesh.area-shape.area)<.0005,(x,overlaps,mesh.area,shape.area)
            audit.append(dict(x=x,z=z,area=mesh.area,triangles=len(pieces),overlap=overlaps))
            vertices.append(out)
            faces.append(np.arange(base,base+len(out),dtype='<u4').reshape(-1,3))
            base+=len(out)
        assert base<=65535
        blocks=np.vstack(vertices);indices=np.vstack(faces)
        parts[offset]=struct.pack('<III',1,len(blocks),indices.size)+blocks.tobytes()+indices.tobytes()
    assert i==len(raw) and len(audit)==len(ENDS)
    path.write_bytes(gzip.compress(b''.join(parts),compresslevel=5,mtime=0))
    (W/'joins.json').write_text(json.dumps(audit,indent=2)+'\n',encoding='utf8')
    print('Repaired',len(audit),'road end gaps, area',sum(r['area'] for r in audit))
