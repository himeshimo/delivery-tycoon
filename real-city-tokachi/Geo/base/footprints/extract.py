from gsi import *
import shapely as S, json
from collections import Counter,defaultdict
count=Counter()
f=open('tmp.ndjson','w')
def ll(x,y):
    u=268435456
    return round(x*360/u-180,7), round(math.degrees(math.atan(math.sinh(math.pi*(1-2*y/u)))),7)
def write(code,ring,holes=[]):
    ring=[ll(x,y) for x,y in ring]
    x,y=(sum(v[i] for v in ring[:-1])/(len(ring)-1) for i in (0,1))
    for region,(w,s,e,n) in enumerate([city,airport]):
        if w<=x<=e and s<=y<=n:
            count[(region,code)]+=1
            row={'coords':ring,'height':None,'code':code}
            if holes: row['holes']=[[ll(x,y) for x,y in h] for h in holes]
            f.write(json.dumps(row,separators=(',',':'))+'\n')
def shapeout(code,p):
    if p.is_empty:return
    if p.geom_type=='Polygon':
        if p.area<25:return
        q=p.simplify(1.15)
        write(code,q.exterior.coords,[r.coords for r in q.interiors if S.Polygon(r).area>100])
    elif hasattr(p,'geoms'):
        for g in p.geoms:shapeout(code,g)
edge=defaultdict(list)
for k,((i,j),bts) in enumerate(gettiles([city,airport])):
    if k%100==0:print(k,count,flush=True)
    for feat in decode(bts).get('BldA',{}).get('features',[]):
        code=feat['properties']['vt_code']
        g=feat['geometry']
        for rings in [g['coordinates']] if g['type']=='Polygon' else g['coordinates']:
            over=any(x<=0 or x>=4096 or y<=0 or y>=4096 for x,y in rings[0])
            if over and any(max(p[a] for p in rings[0])<=0 or min(p[a] for p in rings[0])>=4096 for a in (0,1)):
                continue
            pts=[[(i*4096+x,j*4096+y) for x,y in rr] for rr in rings]
            if not over:
                write(code,pts[0],pts[1:])
                continue
            p=S.Polygon(pts[0],pts[1:])
            if not p.is_valid:p=p.buffer(0)
            if p.area>0:edge[code].append(((i,j),p))
for code,items in edge.items():
    print('Merging',code,len(items),flush=True)
    tree=S.STRtree([p for cell,p in items])
    roots=list(range(len(items)))
    def find(k):
        while roots[k]!=k:
            roots[k]=roots[roots[k]]
            k=roots[k]
        return k
    for k,(cell,p) in enumerate(items):
        for r in tree.query(p):
            if r<=k or items[r][0]==cell: continue
            q=items[r][1]
            if p.intersection(q).area>max(0.001,min(30,.02*min(p.area,q.area))):
                roots[find(k)]=find(r)
    buckets=defaultdict(list)
    for k,(cell,p) in enumerate(items):buckets[find(k)].append(p)
    for bucket in buckets.values():
        p=S.unary_union(bucket,grid_size=1) if len(bucket)>1 else bucket[0]
        shapeout(code,p)
print(count)
f.close()
Path('tmp.ndjson').replace('b.ndjson')
