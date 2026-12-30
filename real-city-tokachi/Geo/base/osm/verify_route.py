"""Cross-check rendered 0.1 m route coordinates against original OSM directed edges."""
from pathlib import Path
import json,math,sys
sys.path.insert(0,'../lib')
from pyproj import Geod
data=json.loads(Path('../src/osm.json').read_text(encoding='utf8'))
tour=data['tour']; W=set(tour['ways']); geod=Geod(ellps='WGS84')
points=list(zip(tour['points'][::2],tour['points'][1::2]))
source={}
def xy(p):return ((p[0]-143.2)*81650,(42.92-p[1])*111094)
def stage(p):return tuple(round(round(a,2)*10) for a in xy(p))
for line in open('region.ndjson',encoding='utf8'):
    obj=json.loads(line)
    if obj['type']!='way' or obj['id'] not in W:continue
    t=obj['tags']; q=obj['coords']; one=t.get('oneway','no')
    if one=='-1':q=q[::-1]
    for a,b in zip(q,q[1:]):
        u,v=stage(a),stage(b)
        source[u,v]=(obj['id'],a,b,one,t.get('access','none'),t.get('highway'))
        if one not in ('1','-1','yes','true'):source[v,u]=(obj['id'],b,a,one,t.get('access','none'),t.get('highway'))
length=0; l2=0; err=0; one=0; Q=[]
for u,v in zip(points,points[1:]):
    i,a,b,dir,access,h=source[u,v]
    assert not Q or Q[-1]==a
    if not Q:Q.append(a)
    Q.append(b)
    length+=geod.inv(*a,*b)[2]
    l2+=math.dist(u,v)/10
    err=max(err,math.dist((u[0]/10,u[1]/10),xy(a)))
    one+=int(dir in ('1','-1','yes','true'))
    if access in ('private','no'):print('access error',i)
report=dict(vertices=len(Q),unique_vertices=len(set(map(tuple,Q))),directed_edges=len(Q)-1,way_count=len(W),oneway_edges=one,geodesic_m=length,rendered_m=l2,relative_difference_percent=100*(l2/length-1),max_rounding_m=err,start=Q[0],end=Q[-1])
Path('route_check.json').write_text(json.dumps(report,indent=2))
print(report)
