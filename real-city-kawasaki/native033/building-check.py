"""Plan audit. Output contains licensed coordinates. Keep under ignored work/."""
from pathlib import Path
import json, gzip, subprocess, sys, hashlib
W=Path(__file__).resolve().parent.parent/'work/native033'
U=W.parent/'native032u/fused/app'
sys.path.insert(0,str(W/'vendor'))
import numpy as np, shapely as g

# Evaluate the loaded reference's own coordinate, station and rail exclusion rules.
PROGRAM=r"""
const fs=require('node:fs'),zlib=require('node:zlib')
const read=name=>fs.readFileSync(name+'.js','utf8').replaceAll('\r\n','\n')
const data=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'))
function use(src,names,deps={}){
  return Function(...Object.keys(deps),src.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn {'+names+'}')( ...Object.values(deps))
}
const curve=use(read('curve'),'curve,neighbors,follower,hermite')
const {Route}=use(read('route').split('export async function loadRoute')[0],'Route',curve)
const {Terrain}=use(read('terrain'),'Terrain',curve)
const {Clearance}=use(read('clear'),'Clearance')
const {Lines}=use(read('lines'),'Lines',{...curve,...use(read('stations-data'),'STATIONS'),...use(read('stock'),'JR'),...use(read('turnouts'),'lead,REACH')})
const {restoreBuilding}=use(read('rc-plaza-data'),'restoreBuilding')
const {Gone}=use(read('shops').split('const CELL = 256')[1].split('class Fronts')[0].replace(/^,/,'const CELL=256,'),'Gone')
const raw=data('buildings'),head=data('terrain'),terrain=new Terrain(head,new Uint8Array(zlib.gunzipSync(fs.readFileSync('data/terrain.bin'))).buffer)
const delta = new Float32Array(new Uint8Array(fs.readFileSync(process.argv[1])).buffer)
for(let i=0;i<delta.length;i+=2) terrain.heights[delta[i]]+=delta[i+1]
const route=new Route({...data('route'),g:head.g}), layout=terrain.raise(data('lines'))
const lines=new Lines(layout,route.stations.map(([name,middle])=>({name,middle,at:middle+60})))
const clear=new Clearance(route,lines,[...layout.tracks,layout.tail])
const land={chains:{gone:new Gone(data('shops').gone)}}
const cut=data('storefronts-cut').cut,sc=read('scenery')
const {carve}=use(read('cut').slice(read('cut').indexOf('export const carve')),'carve',{cut})
const list=[],stats={raw:0,above:0,footprints:0,station:0,shrine:0,track:0}
let partial=sc.slice(sc.indexOf('const onTrack ='),sc.indexOf('    if (drop > 0.03 && !low)'))
partial=partial.replace(/    const look = low[^]*?ring = notch\(ring, wells\);/,'    if (low) {stats.above++;continue;}')
 .replace('const type = code % 100','stats.footprints++;const type = code % 100')
 .replace(/(if \(cleared.some.*) continue;/,'$1 {stats.station++;continue;}')
 .replace(/(if \(land.chains.gone.*) continue;/,'$1 {stats.shrine++;continue;}')
 .replace(/(if \(onTrack.*) continue;/,'$1 {stats.track++;continue;}')
const {realBuildings}=use(partial+'output.push([start/50,index,ring.map(([x,z])=>[x+origin.x,z+origin.z])])\n} }','realBuildings',{GROUND:-.6,carve,stats,output:list})
for(const [id,k,i] of [[7009,23,24],[7051,23,25],[5880,22,12]])restoreBuilding(raw,route,id,k,i)
for(const [k,rows] of Object.entries(raw)){
 if(!rows)continue
 stats.raw+=rows.length
 realBuildings(null,null,rows,{clear,terrain,land,route,stations:lines.stations},route.at(Math.max(0,k*50)),null,k*50)
}
if(stats.footprints!==list.length+stats.above+stats.station+stats.shrine+stats.track)throw Error('exclusion counts')
fs.writeFileSync(process.argv[2],JSON.stringify({stats,list}))
"""
def audit():
    f=W/'building-rings.json'
    subprocess.run(['node','-e',PROGRAM,str(W/'grades.bin'),str(f)],cwd=U,check=True)
    data=json.loads(f.read_bytes())
    print(data['stats'],flush=True)
    rings=data['list']
    pts=np.concatenate([r[2] for r in rings])
    ids=np.repeat(np.arange(len(rings)),[len(r[2]) for r in rings])
    shapes=g.polygons(g.linearrings(pts,indices=ids))
    invalid=~g.is_valid(shapes)
    shapes[invalid]=g.buffer(shapes[invalid],0)
    tree=g.STRtree(shapes)
    src=(W/'network.bin').read_bytes()
    road=gzip.decompress(src)
    offset=0
    areas=np.zeros((2,len(shapes)))
    wide=np.zeros(len(shapes))
    while offset<len(road):
        layer,n,m=map(int,np.frombuffer(road,'<u4',count=3,offset=offset));offset+=12
        v=np.frombuffer(road,'<f4',count=n*11,offset=offset).reshape(n,11);offset+=n*44
        idx=np.frombuffer(road,'<u4',count=m,offset=offset).reshape(-1,3);offset+=4*m
        p=v[idx,:2].astype('f8')
        delta=p[:,1:]-p[:,:1]
        valid=np.abs(delta[:,0,0]*delta[:,1,1]-delta[:,1,0]*delta[:,0,1])>=1e-8
        triangles=g.polygons(p[valid])
        i,j=tree.query(triangles,predicate='intersects')
        if not len(i):continue
        overlap=g.area(g.intersection(triangles[i],shapes[j]))
        np.add.at(areas[layer],j,overlap)
        if layer:np.add.at(wide,j,overlap*(v[idx[valid][i,0],4]>=3))
    plan=json.loads((W/'corrected.json').read_bytes())
    centers,pieces=plan['centers'],plan['pieces']
    # Second, independent check of unrounded centre lines prior to rendering.
    coords=[q[-1] for q in pieces]
    roads=g.linestrings(np.concatenate(coords),indices=np.repeat(np.arange(len(coords)),[len(r) for r in coords]))
    kind=np.array([q[0] for q in pieces])
    width=np.array([q[1] for q in pieces])
    i,j=tree.query(roads,predicate='intersects')
    lengths=g.length(g.intersection(roads[i],shapes[j]))
    touched=g.intersects(g.get_point(roads[i],0),shapes[j])|g.intersects(g.get_point(roads[i],-1),shapes[j])
    pos=g.get_coordinates(g.centroid(shapes))
    assert len(pos)==len(shapes)
    full=g.area(shapes)
    info={'source':hashlib.sha256(src).hexdigest(),'native':data['stats'],'invalid':int(invalid.sum()),'regions':{}}
    for label,k in [('noborito',0),('yuen',19),('shuku',1),('wide',None),('all',None)]:
        mask=np.ones(len(pos),bool) if k is None else np.linalg.norm(pos-centers[k],axis=1)<350
        a=wide if label=='wide' else areas[1]
        best=np.argsort(-a*mask)[:10]
        group=dict(n=int(mask.sum()),over=[int((mask&(a>t)).sum()) for t in [.01,1,5,20]],walk=int((mask&(areas[0]>5)).sum()),area=round(a[mask].sum(),1),top=[[*rings[i][:2],*pos[i].round(2),round(a[i],2),round(full[i],2),round(wide[i],2)] for i in best if a[i]>0 and mask[i]])
        hit=mask[j]&(kind[i]>0)&(lengths>.01)
        if label=='wide':hit&=width[i]>=60
        group.update(center=int(hit.sum()),ends=int((hit&touched).sum()),lines=[
            [int(i[q]),*rings[j[q]][:2],round(float(lengths[q]),3),bool(touched[q]),int(width[i[q]])/10]
            for q in np.argsort(-lengths*hit) if hit[q]])
        print(label,{k:v for k,v in group.items() if k not in ('top','lines')},group['lines'][:2])
        info['regions'][label]=group
    (W/'building-audit.json').write_text(json.dumps(info,indent=2),encoding='utf8')
if __name__=='__main__':audit()
