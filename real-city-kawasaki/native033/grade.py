"""Fit shared terrain samples to road sections without modifying source DEM or railway alignment."""
import json,gzip
from weave import np,WORK,HERE
from scipy.spatial import cKDTree
from scipy import sparse
from scipy.sparse.linalg import spsolve

DATA=HERE.parent/'work/native032u/fused/app/data'
def read(name):return json.loads((DATA/(name+'.json')).read_text('utf8'))
pieces=json.loads((WORK/'pieces.json').read_text('utf8'))
x,z,cell,nx,nz,unit=pieces['meta']
t=gzip.decompress((DATA/'terrain.bin').read_bytes())
base=np.cumsum(np.frombuffer(t,dtype='<i2',count=nx*nz).reshape(nz,nx),axis=1).ravel()*unit
rows=np.fromfile(WORK/'segments.bin','<f8').reshape(-1,18)
a=rows[(rows[:,17]>0)&(rows[:,11]>0)&(rows[:,9]-rows[:,8]>.2)]
v=a[:,:8].reshape(-1,4,2)
c0=(v[:,0]+v[:,1])/2
c1=(v[:,2]+v[:,3])/2
p=(c0+c1)/2
unitvec=(c1-c0)/np.maximum(.01,np.linalg.norm(c1-c0,axis=1))[:,None]
side=unitvec[:,::-1]*[1,-1]
w=a[:,10:11]
def sample(q):
    q=(q-[x,z])/cell
    off=np.floor(q).astype(int)
    s,h=(q-off).T
    i=np.clip(off[:,1],0,nz-2)*nx+np.clip(off[:,0],0,nx-2)
    k=np.maximum(0,s+h-1)
    return sparse.csr_matrix((np.stack([1-s-h+k,s-k,h-k,k],1).ravel(),(i[:,None]+[0,1,nx,nx+1]).ravel(),np.arange(0,4*len(q)+1,4)),shape=(len(q),len(base)))
def diff(offset):return sample(p+offset)-sample(p-offset)
cross=diff(side*w); delta=diff(unitvec*4)
# Constant grade gives a zero second difference. Penalize local kinks, never the slope itself.
curve=sample(p+unitvec*7)+sample(p-unitvec*7)-sample(p)*2
mat=sparse.vstack([cross,curve],format='csr')
mat.eliminate_zeros()
idx=np.unique(mat.indices)
coords=np.column_stack([x+cell*(idx%nx),z+cell*(idx//nx)])
# Protect rail alignments, station entrances, plaza elevations and abutments.
route=read('route')
rails=[np.column_stack([route['x'],route['z']])]+[np.reshape(v,(-1,3))[:,::2] for v in read('lines')['tracks']]
ends=[np.array([[-11306.9-2.9*i/12,-6606.4-67.74*i/12] for i in range(13)])]+[np.array(c['pts']).reshape(-1,3)[[0,-1],::2] for c in read('overpasses')['chains']]
def far(a,r):return cKDTree(a).query(coords)[0]>r
mask=far(np.concatenate(rails),26)&far(pieces['centers'],98)&far(np.concatenate(ends),32)
idx=idx[mask]
original=cross@base
target=np.r_[np.clip(original,-.024*w[:,0]*2,.024*w[:,0]*2)-original,-.82*(curve@base)]
# Weight the main carriageway more than an adjoining alley. Don't let short arcs dominate.
weight=np.sqrt(np.clip((a[:,9]-a[:,8])/4,.06,1))*np.clip(w[:,0]/2.6,.45,1.5)
weights=np.r_[weight*1.85,weight*.49]
A=mat[:,idx].multiply(weights[:,None]).tocsr()
A.eliminate_zeros()
deltaY=spsolve(A.T@A+sparse.eye(len(idx),format='csc')*.42,A.T@(target*weights))
deltaY=np.clip(deltaY,-.68,.68)
new=base.copy()
new[idx]+=deltaY
out=np.stack([idx,deltaY],1).astype('<f4')
assert np.max(abs(out[:,0]-idx))==0
out=out[abs(out[:,1])>.0001]
(WORK/'grades.bin').write_bytes(out.tobytes())
new=base.copy();new[out[:,0].astype(int)]+=out[:,1]
stats={'gridEdits':len(out),'protected':int((~mask).sum()),'sampleCount':len(p),'limitM':.68}
for name,h in [('u',base),('v',new)]:
    d=abs(cross@h)*50/w[:,0]; k=abs(curve@h)*100/7
    stats[name]={'crossP95':np.percentile(d,95),'over5':int((d>5).sum()),'over10':int((d>10).sum()),'kinkP95':np.percentile(k,95),'kinkOver6':int((k>6).sum()),'longP95':np.percentile(abs(delta@h)*100/8,95)}
sel=(p[:,0]<-8100)&(p[:,0]>-11000)&(p[:,1]<-5700)&(p[:,1]>-8100)&(w[:,0]>=2.1)
old=abs(original)*50/w[:,0]; after=abs(cross@new)*50/w[:,0]
stats['examples']=[]
for i in np.argsort(-(old-after)):
    if not sel[i] or old[i]>18 or after[i]>4:continue
    if any(np.linalg.norm(p[i]-e['xz'])<75 for e in stats['examples']):continue
    stats['examples'].append(dict(xz=p[i].tolist(),heading=np.arctan2(*unitvec[i]),width=w[i,0]*2,before=old[i],after=after[i],longitudinal=100*(delta.getrow(i)@new)[0]/8))
    if len(stats['examples'])==8:break
print(str(stats)[:820])
(WORK/'grade.json').write_text(json.dumps(stats,indent=2)+'\n')
