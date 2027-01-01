"""R2 Seki. Run the native vehicle checks, then intersect those paths with actual ink polygons."""
from pathlib import Path
import json
import subprocess
import sys

from seki import ROOT, ARMS, load, patterns
import numpy as np
import shapely as g
from shapely.affinity import affine_transform
from paint import raster, rect

BASE = ROOT/'work/native033r/fused'
OUT = ROOT/'work/native033r2/seki'


def check_paths(d):
    # Reuse the previous 12-turn regression suite, redirecting only its output,
    # Node's stdin imports and its unrelated check for a *different* bridge.
    src = (ROOT/'native033r/seki-check.mjs').read_text('utf8')
    assert src.count("work/native033r/seki")==2 and src.count("if(id!==8)")==1
    src = src.replace('work/native033r/seki','work/native033r2/seki')
    src = src.replace("'../native033/","'./native033/")
    src = src.replace('if(id!==8)','if(id!==8 && id!==19)')
    src += '''
// Two smaller at-grade junctions flank the bridge. Exercise entry and exit
// at those nodes separately. These are geometry probes, not legal rulings.
const sideResults = [];
for (const [a,b,c] of [[438,414,413],[438,414,415],[449,448,415],[449,448,1253]]) {
  for(const [src,dst] of [[a,c],[c,a]]) {
    const l=lane(src,b), next=lane(b,dst)
    const id=[src,b,dst]
    if (!l || !next) { sideResults.push({id,missingLane:true}); continue;}
    const turn={lane:cars.lanes.indexOf(l),next:cars.lanes.indexOf(next)}
    const s=Math.min(7,l.length*.45,next.length*.45)
    let gap=0,miss=0,maxStep=0,last=null,prev=null
    for(let j=0;j<=100;j++){
      const [x,z]=cars.point(turn,l.length-s+2*s*j/100)
      const h=terrain.roadAt(x,z)
      if(h===null)miss++
      if(prev)gap=Math.max(gap,Math.hypot(prev[0]-x,prev[1]-z))
      if(last!==null&&h!==null)maxStep=Math.max(maxStep, Math.abs(h-last))
      prev=[x,z];last=h
    }
    sideResults.push({id,gap,miss,maxStep,dead:l.dead||next.dead,gates:l.gates.length+next.gates.length})
  }
}
console.log(JSON.stringify(sideResults))
'''
    result = subprocess.run(['node','--input-type=module','-',str(d)],input=src.encode(),
                            cwd=ROOT,stdout=subprocess.PIPE,check=True)
    main,side=map(json.loads,result.stdout.splitlines())
    assert len(side)==8
    assert all(not t.get('missingLane') and not t['dead'] and not t['gates'] and not t['miss']
               and t['maxStep']<.04 and t['gap']<.25 for t in side)
    return main,side,json.loads((OUT/'paths.json').read_bytes())


def coverage(geo):
    errors=[]
    for layer,zone,ink in geo:
        zone=g.buffer(zone,0)
        ink=g.buffer(ink,0).intersection(zone)
        for scale in (24,22,20,18,16):
            w,h,axes,center,_ = rect((layer,zone,ink),scale)
            xf=[*(axes*scale).ravel(),*(np.array([w,h])/2-axes@center*scale)]
            mask=raster(affine_transform(zone,xf),w,h)
            pixels=raster(affine_transform(ink,xf),w,h)
            assert np.all(pixels<=mask)
            errors.append(abs(pixels.sum()/255/scale**2/ink.area-1))
    assert max(errors)<.01
    return round(float(max(errors)*100),4)


def main(d):
    lanes,side_results,paths = check_paths(d)
    geo,(zebras,stops,arrows,tapers) = patterns(d)
    (_,area,white),(_,deck,marks) = geo
    assert all(p.is_valid and p.area>0 and p.geom_type in ('Polygon','MultiPolygon')
               for p in [area,white,deck,marks])
    assert len(paths)==12 and len(arrows)==2 and len(stops)==len(zebras)==4
    for p in [*zebras,*stops,*arrows]:
        assert p.difference(white).area<1e-5
    assert sum(len(z.geoms) for z in zebras)==34
    assert all(g.disjoint(a,b) for a in zebras for b in stops)
    assert all(not a.intersects(tapers) for a in stops)
    assert all(not a.intersects(tapers) for a in arrows)
    # Test the swept area of a 2 m wide vehicle on the 12 native lane paths.
    codes = ['nw','se','e','w']
    margin = float('inf')
    for key,points in paths.items():
        begin,end = map(codes.index,key.split('-'))
        line = g.LineString(points)
        cuts = [line.intersection(s).length for s in stops]
        assert all(abs(value-(.44 if i==begin else 0))<.02 for i,value in enumerate(cuts))
        assert line.intersects(zebras[begin].convex_hull)
        assert line.intersects(zebras[end].convex_hull)
        margin = min(margin,line.distance(tapers)-1)
    assert margin>0
    # Verify line continuity across both materials at the actual bridge joint.
    ch = load(d,'overpasses')['chains'][8]
    assert ch==load(BASE,'overpasses')['chains'][8]
    p,q = np.array(ch['pts']).reshape(-1,3)[:2,[0,2]]
    u=(q-p)/np.linalg.norm(q-p)
    side=np.array([u[1],-u[0]])
    for offset in (0,-3.5,3.5):
        x=p+side*offset
        assert white.contains(g.LineString([x-u*.5,x]))
        assert marks.contains(g.LineString([x,x+u*.5]))
    guards=(d/'app/ground.js').read_text('utf8')
    for _,x,z,_ in ARMS:
        assert f'(x==={x} && z==={z})' in guards
    t,r=load(d,'traffic'),load(BASE,'traffic')
    assert r['rcStops']==t['rcStops'] and t['signals'][57]==r['signals'][57]
    assert all(t['edges'][i]==r['edges'][i] for i,e in enumerate(r['edges']) if 415 in e[:2])
    stats=dict(lanes=lanes,turns=len(paths),trafficPathSamples=sum(map(len,paths.values())),
               marginAtTaperM=round(margin,4),zebraBars=[len(z.geoms) for z in zebras],
               stops=len(stops),arrows=len(arrows),seamLines=3,maxCoverageErrorPct=coverage(geo),
               sideTurns=side_results)
    print(json.dumps(stats,indent=2))
    (OUT/'result.json').write_text(json.dumps(stats,indent=2)+'\n',encoding='utf8')


if __name__=='__main__':
    main(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'work/native033r2/fused')
