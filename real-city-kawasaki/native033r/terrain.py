"""Rerun the shared, bounded road fit on the actual 0.3.3 grade model. Build-time only."""
from pathlib import Path
import gzip
import hashlib
import json
import shutil
import sys

BASE = Path(__file__).resolve().parents[1] / 'work' / 'native033'
OUT = BASE.parent / 'native033r' / 'terrain'
DATA = BASE / 'fused' / 'app' / 'data'


def read(p):
    return json.loads(p.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def alley(edge):
    """Offset the one-way AI centre locally. Endpoints, lane count and flow are preserved."""
    assert edge == [6,10,1,50,1,1,0,-96335,-71381,-205,-162,-93,-68,-39,-29]
    bends = [-47,-53,-23,-20,-34,-21,-68,-44,-33,-24]
    assert [sum(bends[k::2]) for k in [0,1]] == edge[9:11]
    return edge[:9]+bends+edge[11:]


def apply(d):
    result = read(OUT / 'report.json')
    dest = Path(d) / 'app' / 'data'
    if dest.resolve() == DATA.resolve():
        raise ValueError('Cannot overwrite 0.3.3')
    for name, digest in result['source'].items():
        if sha(dest / name) != digest:
            raise ValueError('Unexpected terrain input: ' + name)
    if sha(OUT / 'grades.bin') != result['output']:
        raise ValueError('Regenerate grades with terrain.py')
    network = dest / 'traffic.json'
    traffic = read(network)
    traffic['edges'][93] = alley(traffic['edges'][93])
    network.write_text(json.dumps(traffic,ensure_ascii=False,separators=(',',':')),encoding='utf8')
    shutil.copy2(OUT / 'grades.bin', dest / 'grades.bin')


def solve(grid, h, rows, exclusions, max_step=.32, evaluate=False):
    """Use metre coordinates and preserve the data provider's planar DEM interpolation."""
    import numpy as np
    from scipy import sparse
    from scipy.spatial import cKDTree
    from scipy.sparse.linalg import spsolve

    x,z,cell,nx,nz,_ = grid
    def sample(p):
        f = (p - [x,z]) / cell
        ij = np.floor(f).astype(int)
        assert np.all(ij >= 0) and np.all(ij < [nx-1,nz-1])
        s,t = (f-ij).T
        k = np.maximum(0,s+t-1)
        value = np.stack([1-s-t+k,s-k,t-k,k],1).ravel()
        at = (ij[:,1]*nx + ij[:,0])[:,None] + [0,1,nx,nx+1]
        return sparse.csr_matrix((value, at.ravel(), np.arange(0,len(value)+1,4)),shape=(len(p),len(h)))

    corners = rows[:,:8].reshape(-1,4,2)
    a,b = corners[:,:2].mean(1), corners[:,2:].mean(1)
    p = (a+b)/2
    t = (b-a)/np.maximum(.01,np.linalg.norm(b-a,axis=1))[:,None]
    width = rows[:,10]*2
    side = t[:,::-1]*[1,-1]*width[:,None]/2
    cross = sample(p+side)-sample(p-side)
    curve = sample(p+7*t)+sample(p-7*t)-2*sample(p)
    long = sample(p+4*t)-sample(p-4*t)
    for m in [cross,curve,long]:
        m.eliminate_zeros()
    if evaluate:
        return cross,curve,long,width
    k = np.unique(np.r_[cross.indices,curve.indices])
    points = np.column_stack([x+cell*(k%nx),z+cell*(k//nx)])
    free = np.ones(len(k),dtype=bool)
    for coords,radius in exclusions:
        free &= cKDTree(coords).query(points,distance_upper_bound=radius+.001)[0] == np.inf
    # Keep shallow crossfall and constant grades. Deviations cost more when the old
    # fit has large residuals. Anchor positions outside their support to the old DEM.
    original = cross @ h
    bend = curve @ h
    stress = np.maximum(abs(original)/width, abs(bend)/7)
    hot = stress > .042
    active = np.unique(np.r_[cross[hot].indices,curve[hot].indices])
    k = k[free & np.isin(k,active)]
    weight = np.sqrt(np.clip((rows[:,9]-rows[:,8])/4,.06,1))*np.clip(width/5.2,.45,1.5)
    def equation(m, target, scale):
        a = m[:,k].multiply(scale[:,None]).tocsr()
        return a.T@a, a.T@(target*scale)

    A,y = equation(cross, np.clip(original,-.026*width,.026*width)-original,weight*1.75)
    B,q = equation(curve, np.clip(bend,-.014*7,.014*7)-bend,weight*.65)
    # Constrain longitudinal change independently; don't erase actual hills.
    C,_ = equation(long,np.zeros(len(p)),weight*.43)
    d = spsolve(A+B+C+sparse.eye(len(k),format='csc')*.47,y+q)
    d = np.clip(d,-max_step,max_step)
    assert np.isfinite(d).all()
    return k,d,(cross,curve,long,width,p,t,free)


def kawasaki(verify=None):
    sys.path.insert(0,str(BASE/'vendor'))
    import numpy as np
    def dense(v):
        a = np.array(v)
        return np.vstack([a[-1:], *[p+(q-p)*np.arange(n)[:,None]/n
            for p,q in zip(a,a[1:]) if (n:=int(np.ceil(np.linalg.norm(q-p)/6)))]])

    plan = read(BASE/'corrected.json')
    grid = plan['meta']
    x,z,cell,nx,nz,unit = grid
    # In addition to stations and rails protect the whole bridge axis and the Seki junction.
    lines = read(DATA/'lines.json')
    route = read(DATA/'route.json')
    rails = [np.column_stack([route['x'],route['z']])]
    rails += [dense(np.reshape(v,(-1,3))[:,::2]) for v in lines['tracks']+[lines['tail']] if v]
    decks = [dense(np.reshape(c['pts'],(-1,3))[:,::2]) for c in read(DATA/'overpasses.json')['chains']]
    keep = [(np.vstack(rails),26), (np.vstack(decks),32), (plan['centers'],98), ([[-7089,-6389.5]],100)]
    raw = gzip.decompress((DATA/'terrain.bin').read_bytes())
    dem = np.cumsum(np.frombuffer(raw,dtype='<i2',count=nx*nz).reshape(nz,nx),axis=1).ravel()*unit
    old = np.fromfile(DATA/'grades.bin','<f4').reshape(-1,2)
    h = dem.copy()
    h[old[:,0].astype(int)] += old[:,1]
    rows = np.fromfile(BASE/'segments.bin','<f8').reshape(-1,18)
    rows = rows[(rows[:,17]>0)&(rows[:,11]>0)&(rows[:,9]-rows[:,8]>.2)]
    assert len(rows) == 183907
    def stats(y):
        a = abs(cross@y)*100/w
        b = abs(curve@y)*100/7
        c = abs(long@y)*100/8
        return dict(crossP95=np.percentile(a,95), over5=int(sum(a>5)), over10=int(sum(a>10)),
                    kinkP95=np.percentile(b,95), kinkOver6=int(sum(b>6)),longP95=np.percentile(c,95))

    if verify:
        cross,curve,long,w = solve(grid,h,rows,keep,evaluate=True)
        new = np.fromfile(Path(verify)/'app/data/grades.bin','<f4').reshape(-1,2)
        out = dem.copy()
        out[new[:,0].astype(int)] += new[:,1]
        print('From',stats(h),'to',stats(out))
        assert read(Path(verify)/'app/data/traffic.json')['edges'][93] == alley(read(DATA/'traffic.json')['edges'][93])
        return
    ids,change,(cross,curve,long,w,p,t,free) = solve(grid,h,rows,keep)
    change = np.clip(change+ (h[ids]-dem[ids]),-.98,.98) - (h[ids]-dem[ids])
    out = h.copy()
    sel = abs(change)>.0001
    out[ids[sel]] += change[sel]
    idx = np.flatnonzero(out!=dem)
    buf = np.stack([idx,out[idx]-dem[idx]],1).astype('<f4')
    assert np.array_equal(buf[:,0],idx)
    out = dem.copy()
    out[idx] += buf[:,1]
    assert np.max(abs(out-h))<=.320001 and np.max(abs(out-dem))<=.980001
    protected = np.unique(np.r_[cross.indices,curve.indices])[~free]
    assert np.array_equal(out[protected],h[protected])

    before,after = stats(h),stats(out)
    assert before['over10']==6002 and after['over10']<before['over10'] and after['kinkP95']<before['kinkP95']
    print('Before',before,'After',after)
    prev,new = abs(cross@h)*100/w,abs(cross@out)*100/w
    examples=[]
    for i in np.argsort(-(prev-new)):
        if not (-11500<p[i,0]<-6700 and -8050<p[i,1]<-5500 and w[i]>=4.5 and new[i]<6 and prev[i]<22):continue
        if any(np.linalg.norm(p[i]-e['xz'])<80 for e in examples):continue
        examples.append(dict(xz=p[i].tolist(),direction=t[i].tolist(),width=w[i],before=prev[i],after=new[i],longGrade=(long@out)[i]*12.5))
        if len(examples)>=8:break
    OUT.mkdir(parents=True, exist_ok=True)
    target = OUT / 'grades.bin'
    target.write_bytes(buf.tobytes())
    info=dict(source={name:sha(DATA/name) for name in ('terrain.bin','grades.bin')},output=sha(target),
              samples=len(rows),protected=len(protected),edited=int(sum(sel)),before=before,after=after,
              resolved=int(sum((prev>10)&(new<=10))),newOver=int(sum((prev<=10)&(new>10))),
              examples=examples)
    (OUT/'report.json').write_text(json.dumps(info,indent=2)+'\n',encoding='utf8')
    print('Changed',info['edited'],'new',info['newOver'],'resolved',info['resolved'])


if __name__=='__main__':
    kawasaki(sys.argv[1] if len(sys.argv)>1 else None)
