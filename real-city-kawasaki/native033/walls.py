"""Clip only the ground-paving subdivision against the surviving street-level footprints.
The building and route data stay unaltered. Use the exact retained native exclusion pass.
"""
from weave import np,g,WORK,HERE
import runpy,json,subprocess
def mask():
    program=runpy.run_path(str(HERE/'building-check.py'))
    f=WORK/'building-rings.json'
    subprocess.run(['node','-e',program['PROGRAM'],str(WORK/'grades.bin'),str(f)],cwd=program['U'],check=True)
    rings=json.loads(f.read_bytes())['list']
    pts=np.concatenate([r[2] for r in rings])
    ids=np.repeat(np.arange(len(rings)),[len(r[2]) for r in rings])
    shapes=g.polygons(g.linearrings(pts,indices=ids))
    # Leave a 2 cm seam under the wall to cover mesh/float precision differences.
    shapes=g.set_precision(g.buffer(shapes,-.02,join_style='mitre'),.001)
    tree=g.STRtree(shapes)
    def clip(polys):
        i,j=tree.query(polys,predicate='intersects')
        if not len(i):return polys
        # Use each intersecting footprint exactly once also on lots sharing a party wall.
        order=np.lexsort((j,i));i=i[order];j=j[order]
        k=np.arange(len(i))
        slot=k-np.maximum.accumulate(np.where(np.r_[True,i[1:]!=i[:-1]],k,0))
        for n in range(slot.max()+1):
            row=slot==n
            polys[i[row]]=g.difference(polys[i[row]],shapes[j[row]],grid_size=.001)
        return polys
    return clip
