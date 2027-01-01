"""Review the 25 building pairs and 24 railway crossings against the road meshes in 0.3.3.
Machine-readable tables contain local geometry. Keep them in the licensed work area."""
import sys
import json
import subprocess
import gzip
from terrain import BASE,DATA,OUT,read,sha
sys.path.insert(0,str(BASE/'vendor'))
import numpy as np
import shapely as g


def axes():
    """Re-use the same curves and de-duplication rules as the 0.3.3 bridge audit."""
    js = (BASE.parents[1] / 'native033/bridge-check.mjs').read_text('utf8')
    script = js[:js.index('const {Rows}')] + js[js.index('// Geometric screening'):js.index('for(const c of previous.o')]
    script += js[js.index('const elevated='):js.index('for(const axis of axes)')]
    script = script.replace("import * as bridgePaint from './bridge-deck.mjs'", "import {writeFileSync} from 'node:fs'")
    script = script.replace('if(label&&index===17474)', 'if(false)').replace('if(label&&index===10100)', 'if(false)')
    script = script.replace('hits.push({label,', 'hits.push({dx, dz, ex, ez, label,')
    script += """\nwriteFileSync('work/native033r/terrain/rail.json', JSON.stringify(
        hits.filter(h=>h.label.startsWith('new-') && Math.abs(h.gap)<3.5 && h.gate>12)))"""
    (OUT / 'survey.mjs').write_text(script,encoding='utf8',newline='\n')
    subprocess.run(['node',str(OUT / 'survey.mjs')],check=True,cwd=BASE.parents[1])
    return read(OUT / 'rail.json')


def loaded_samples(samples):
    """Use a block at a time. Test plan coverage and do not load or alter the full scene."""
    offset=0
    cover=[set() for _ in samples]
    b = gzip.decompress((DATA/'network.bin').read_bytes())
    while offset<len(b):
        layer,n,m=map(int,np.frombuffer(b,'<u4',count=3,offset=offset))
        offset+=12
        v=np.frombuffer(b,'<f4',count=n*11,offset=offset).reshape(n,11)[:,:2]
        offset+=n*44
        ix=np.frombuffer(b,'<u4',count=m,offset=offset).reshape(-1,3)
        offset+=4*m
        ids=np.where(np.all((samples>=v.min(0)) & (samples<=v.max(0)),axis=1))[0]
        if len(ids):
            ix=ix[np.abs((v[ix[:,1],0]-v[ix[:,0],0])*(v[ix[:,2],1]-v[ix[:,0],1])-
                         (v[ix[:,2],0]-v[ix[:,0],0])*(v[ix[:,1],1]-v[ix[:,0],1]))>1e-8]
            tr=g.STRtree(g.polygons(v[ix]))
            for i in tr.query(g.points(samples[ids]),predicate='intersects')[0]:
                cover[ids[i]].add('C' if layer else 'P')
    return [''.join(sorted(v)) or '-' for v in cover]


from collections import Counter


# The host's point and arc evaluations are used without renderer or JS duplication.
def one_way(patch):
    import shapely as g
    js = r"""
const fs=require('node:fs')
const file=fs.readFileSync('cars.js','utf8').replaceAll('\r\n','\n')
const {nodes,edges}=JSON.parse(fs.readFileSync('data/traffic.json','utf8'))
edges[93]=JSON.parse(process.argv[1])
const klass='return class Geometry { constructor(){'+file.slice(file.indexOf('this.nodes = nodes.map'),file.indexOf('this.signals = signals.map')).replace('this.lanes.push(each)','each.index=id;this.lanes.push(each)')+'}\n'+file.slice(file.indexOf('  spot(lane, s) {'),file.indexOf('  /** sight'))+'}'
const Car=Function('nodes','edges','overpasses',klass)(nodes,edges,{edges:new Map()})
const model=new Car()
const lane=model.lanes.findIndex(x=>x.index===93),at=model.lanes[lane]
for(const l of model.lanes){
  const a=l.line[0],b=l.line[1],p=l.line.at(-2),q=l.line.at(-1)
  l.start=Math.atan2(b[0]-a[0],b[1]-a[1]);l.end=Math.atan2(q[0]-p[0],q[1]-p[1])
}
const incoming=model.lanes.filter(x=>x.to===at.from)
const outgoing=model.lanes.filter(x=>x.from===at.to)
const tests=[]
for(const prev of incoming) for(const after of outgoing){
 const next=model.lanes.indexOf(after)
 const pose=[]
 for (let i=0; i<=Math.ceil(at.length*5);i++){
  const s=Math.min(i/5,at.length)
  const car={lane,prev,next}
  pose.push([model.point(car,s-1.44),model.point(car,s+1.44)])
 }
 tests.push([prev.index,after.index,pose])
}
console.log(JSON.stringify(tests))"""
    tests=json.loads(subprocess.check_output(['node','-e',js,json.dumps(patch)],cwd=DATA.parent))
    shapes=[]
    for _,_,pts in read(BASE/'building-rings.json')['list']:
        a,b=pts[0]
        if -9730<a<-9570 and -7220<b<-7080:
            polygon=g.Polygon(pts)
            shapes.append(polygon if polygon.is_valid else polygon.buffer(0))
    tree=g.STRtree(shapes)
    assert len(tests)==4
    result=[]
    points=[]
    for i,j,pose in tests:
        rear,front=np.array(pose).transpose(1,0,2)
        mid=(rear+front)/2
        f=front-rear
        f/=np.linalg.norm(f,axis=1)[:,None]
        r=f[:,::-1]*[1,-1]
        bodies=g.polygons(np.stack([mid+a*f+b*r for a,b in [(2.4,.91),(2.4,-.91),(-2.4,-.91),(-2.4,.91)]],axis=1))
        ix,dist=tree.query_nearest(bodies,return_distance=True)
        result.append([i,j,round(min(dist),3),len(set(ix[0,dist<.001]))])
        for axle in (front,rear):
            for offset in (+.76,-.76):
                points.extend(axle+offset*r)
    flags=loaded_samples(np.array(points))
    return result,Counter(flags)


def audit():
    from terrain import alley
    OUT.mkdir(parents=True, exist_ok=True)
    old=read(BASE/'building-audit.json')
    hit=old['regions']['all']['lines']
    assert len(hit)==25 and old['source']==sha(DATA/'network.bin')
    rail=axes()
    assert len(rail)==24
    lines=read(BASE/'corrected.json')
    polys={(u,v):g.Polygon(pts) for u,v,pts in read(BASE/'building-rings.json')['list']
           if (u,v) in {(r[1],r[2]) for r in hit}}
    traffic=read(DATA/'traffic.json')
    deck={int(k):v[0] for k,v in read(DATA/'overpasses.json')['edges'].items()}
    edges=[g.LineString(np.array(e[7:]).reshape(-1,2).cumsum(axis=0)/10) for e in traffic['edges']]
    tree=g.STRtree(edges)
    samples=[]
    buildings=[]
    for i,u,v,inside,end,w in hit:
        shape=polys[(u,v)]
        path=g.LineString(lines['pieces'][i][-1])
        cut=path.intersection(shape)
        assert abs(cut.length-inside)<.001
        s=cut.interpolate(.5,normalized=True)
        row=dict(road=i,shape=[u,v],width=w,inside=inside,end=end,
                 offset=round(min(path.project(s),path.length-path.project(s)),3),
                 xz=[s.x,s.y],lanes=[])
        samples.append([s.x,s.y])
        # Compare the actual left-hand lane centre positions, not the road-centre proxy.
        for k in tree.query(s,predicate='dwithin',distance=.25):
            geom=edges[k]
            a,b,kind,width,count,one=traffic['edges'][k][:6]
            offset=(width/40 if kind==2 and count>1 else 0) if one else (width/40 if kind==2 else max(.95,width/40))
            for way in ([1] if one else [1,-1]):
                lane=g.offset_curve(geom,-way*offset,join_style='bevel')
                row['lanes'].append(dict(edge=int(k),way=way,deck=deck.get(k),
                    gap=round(lane.distance(shape),3),hit=round(lane.intersection(shape).length,3)))
        buildings.append(row)
    for h in rail:
        source=h['source']
        p=g.Point(h['x'],h['z'])
        a=np.array([h['dx'],h['dz']]);a=a/np.linalg.norm(a)
        b=np.array([h['ex'],h['ez']]);b=b/np.linalg.norm(b)
        mid=[h['x'],h['z']]
        samples.extend([mid-a*2,mid,mid+a*2])
        h['edges']=[int(k) for k in tree.query(p,predicate='dwithin',distance=.25)]
        h['decks']=[deck[k] for k in h['edges'] if k in deck]
        h['station']=round(float(np.min(np.linalg.norm(np.asarray(lines['centers'])-mid,axis=1))),1)
        h['angle']=round(float(np.degrees(np.arccos(abs(a@b)))),1)
    coverage=loaded_samples(np.asarray(samples))
    for i,h in enumerate(buildings):
        h['road']=int(h['road'])
        h['surface']=coverage[i]
        print('B',h['road'],h['shape'],h['surface'],h['offset'],[(k['edge'],k['way'],k['gap'],k['hit']) for k in h['lanes']])
    for i,h in enumerate(rail):
        h['surface']=coverage[len(hit)+i*3:len(hit)+i*3+3]
        print('R',h['source'],h['station'],h['surface'],h['edges'],h['decks'],h['angle'])
    old=traffic['edges'][93]
    before=one_way(old)
    after=one_way(alley(old))
    print('One-way manoeuvres',before,after)
    assert sum(t[3] for t in before[0])>0 and min(t[2] for t in after[0])>.20
    assert after[1]['-'] < before[1]['-']
    assert not any(x['edges'] for x in rail)
    assert sum(bool(x['lanes']) for x in buildings)==7
    output={'buildings':buildings,'railway':rail,'manoeuvre':[before,after]}
    (OUT/'review.json').write_text(json.dumps(output,indent=2)+'\n',encoding='utf8')
    print(Counter(h['surface'][1] for h in rail))


if __name__=='__main__':
    audit()
