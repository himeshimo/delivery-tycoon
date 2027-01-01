"""Build a single planar subdivision from the native at-grade ribbons only."""
from pathlib import Path
import gzip,sys,json
HERE=Path(__file__).resolve().parent
WORK=HERE.parent/'work/native033'
sys.path.insert(0,str(WORK/'vendor'))
import numpy as np,shapely as g

def generate():
    from walls import mask
    walls=(lambda polys:polys) if '--unclipped' in sys.argv else mask()
    a=np.fromfile(WORK/'segments.bin','<f8').reshape(-1,18)
    p=a[:,:8].reshape(-1,4,2).round(3)
    # Noding on a millimetre grid makes coincident lane edges and crossing arms share vertices.
    shapes=g.polygons(p)
    valid=g.is_valid(shapes)
    shapes[~valid]=g.buffer(shapes[~valid],0)
    shapes=g.set_precision(shapes,.001)
    tree=g.STRtree(shapes)
    widths=np.linalg.norm(p[:,0]-p[:,1],axis=1)
    # Sidewalk UV uses the native nominal width, not the length of the miter.
    lookup=json.loads((WORK/'corrected.json').read_text('utf8'))['pieces']
    nominal=np.array([q[1]/10+(4.8 if q[0]==2 else 0) for q in lookup])
    widths=nominal[np.abs(a[:,17]).astype(int)-1]
    rank=np.where(a[:,17]<0,0,np.where(a[:,11]>0,200,100))+a[:,10]
    # Rank ties by stable centreline ID then section, never by traversal order.
    order=np.lexsort((np.arange(len(a)),abs(a[:,17]),-rank))
    priority=order.argsort()
    total=0
    result=[]
    report={'input':len(a),'folds':int((~valid).sum()),'fills':int(((a[:,17]>0)&(a[:,11]==0)).sum())}
    sizes=np.zeros(5)
    bounds=g.total_bounds(shapes)
    tile=420
    for x in range(int(np.floor(bounds[0]/tile))*tile,int(bounds[2])+tile,tile):
        for z in range(int(np.floor(bounds[1]/tile))*tile,int(bounds[3])+tile,tile):
            box=g.set_precision(g.box(x,z,x+tile,z+tile),.001)
            sel=tree.query(box)
            if not len(sel):continue
            lines=g.boundary(shapes[sel])
            edges=g.union_all(np.append(lines,box.boundary),grid_size=.001)
            faces=g.get_parts(g.polygonize(g.get_parts(edges)))
            loc=g.point_on_surface(faces)
            inside=g.contains(box,loc)&(g.area(faces)>1e-6)
            faces=faces[inside]
            if not len(faces):continue
            j,k=tree.query(loc[inside],predicate='within')
            best=np.full(len(faces),len(a))
            np.minimum.at(best,j,priority[k])
            keep=best<len(a)
            ids=np.bincount(j[a[k,17]>0],minlength=len(faces))
            foot=np.bincount(j[a[k,17]<0],minlength=len(faces))
            area=g.area(faces)
            sizes += [area[ids>0].sum(),area[(ids==0)&(foot>0)].sum(),area[ids>1].sum(),area[(foot>0)&(ids>0)].sum(),area[foot>1].sum()]
            chosen=order[best[keep]]
            assert np.array_equal(priority[chosen],best[keep])
            assert np.array_equal(a[chosen,17]>0,ids[keep]>0)
            polys=faces[keep]
            polys=walls(polys)
            tri,idx=g.get_parts(g.constrained_delaunay_triangles(polys),return_index=True)
            if not len(tri):continue
            assert abs(g.area(tri).sum()-g.area(polys).sum())<.0001
            coords=g.get_coordinates(tri).reshape(-1,4,2)[:,:3]
            src=chosen[idx]
            # Reproject native attributes in each cut section, preserving the painted cross-section at bends.
            left,right,tail,end=p[src].transpose(1,0,2)
            c=(left+right)/2; d=(tail+end)/2-c
            scale=np.maximum(1.e-9,np.sum(d*d,axis=1))
            t=np.clip(((coords-c[:,None])*d[:,None]).sum(axis=2)/scale[:,None],0,1)
            for _ in range(2):
                v=(right-left)[:,None]+(tail-end-right+left)[:,None]*t[:,:,None]
                pt=left[:,None]+(end-left)[:,None]*t[:,:,None]
                side=np.clip(((coords-pt)*v).sum(axis=2)/np.maximum((v*v).sum(axis=2),1.e-9),0,1)
                vec=(end-left)[:,None]+(tail-right-end+left)[:,None]*side[:,:,None]
                t=np.clip(((coords-left[:,None]-(right-left)[:,None]*side[:,:,None])*vec).sum(axis=2)/np.maximum((vec*vec).sum(axis=2),1.e-9),0,1)
            across=(1-2*side)*np.where(a[src,17]>0,a[src,10],widths[src]/2)[:,None]
            along=a[src,8,None]+t*(a[src,9]-a[src,8])[:,None]
            for kind in (0,1):
                pick=(a[src,17]>0)==kind
                if not pick.any():continue
                # One vertex per position and native strip within the block, shared across triangles.
                keys=np.column_stack((np.repeat(abs(a[src[pick],17]),3),coords[pick].reshape(-1,2),np.round(along[pick].reshape(-1),4)))
                _,first,ix=np.unique(keys,axis=0,return_index=True,return_inverse=True)
                sid=src[pick][first//3]
                data=np.column_stack([keys[first,1:3],across[pick].reshape(-1)[first],keys[first,3],a[sid,10:17]]).astype('<f4')
                assert np.isfinite(data).all()
                result.extend([np.array([kind,len(data),ix.size],dtype='<u4').tobytes(),data.tobytes(),ix.astype('<u4').tobytes()])
                total+=ix.size//3
    raw=b''.join(result)
    (WORK/'network.bin').write_bytes(gzip.compress(raw,compresslevel=3,mtime=0))
    report.update(tiles=len(result)//3,triangles=total,bytes=len(raw),areas=dict(zip(['road','walk','multiRoad','roadWalk','multiWalk'],np.round(sizes,3).tolist())))
    print(report,flush=True)
    (WORK/'weave.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':generate()
