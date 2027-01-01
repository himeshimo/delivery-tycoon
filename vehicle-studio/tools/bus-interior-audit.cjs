'use strict';
// node tools/bus-interior-audit.cjs [module-directory] [evidence-file]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const output=path.resolve(process.argv[3]||path.join(root,'evidence','bus-interior-audit.json'));

function measure({low,id}){
  const T=THREE,m=TransitModels.bus(low,id),r=m.root,L=m.meta.layout;
  const V=(x,y,z)=>new T.Vector3(x,y,z),round=x=>Math.round(x*10000)/10000;
  r.updateMatrixWorld(true);
  const all=[];r.traverse(o=>{if(o.isMesh)all.push(o)});
  function triangles(mesh,visit){
    const g=mesh.geometry,p=g.attributes.position,ix=g.index,t=new T.Triangle();
    for(let i=0;i<(ix?ix.count:p.count);i+=3){
      for(const [v,offset] of [[t.a,0],[t.b,1],[t.c,2]])
        v.fromBufferAttribute(p,ix?ix.getX(i+offset):i+offset).applyMatrix4(mesh.matrixWorld);
      visit(t);
    }
  }
  const ray=new T.Raycaster();
  function surface(meshes,origin,up,range){
    ray.set(origin,V(0,up?1:-1,0));ray.near=0;ray.far=range;
    const hits=ray.intersectObjects(meshes,false);
    if(!hits.length)throw Error('Support probe missed at '+origin.toArray()+'; '+meshes[0]?.name);
    return hits[0].point.y;
  }
  const floor=all.filter(n=>n.material.name==='Flooring'||n.parent.name.startsWith('Wheelhouse_'));
  const feet=[],groups=new Set();
  function bearing(what,x,z,base,foot){
    // Away from the bolts and tube center, both faces of each footplate are exposed to a probe.
    const bottom=surface(foot,V(x,base-.047,z),true,.106);
    const top=surface(floor,V(x,base+.04,z),false,.098);
    feet.push({what,gapMm:round((bottom-top)*1000)});
  }
  for(const s of L.seats){
    const [x,,z]=s.position,sign=Math.sign(x);
    if(s.folded||s.kind==='bench')continue;
    const parent=s.id===L.boardingSeat?'SeatInspection_'+s.id:'Passenger_Saloon';
    const metal=all.filter(m=>m.parent.name===parent&&m.material.name==='Brushed_Alloy');
    if(s.kind==='double'){
      if(groups.has(s.group))continue;groups.add(s.group);
      for(const dz of [-.105,.149])bearing(s.group,sign*.708+.045,z+dz+.030,s.floorY,metal);
    }else for(const dz of [-.123,.145])bearing(s.id,x+sign*s.width*.29+.034,z+dz+.027,s.floorY,metal);
  }
  const bench=all.filter(n=>n.parent.name==='Bench_base'&&n.material.name==='Step_riser_graphite');
  const zMap=id==='odakyu'?TransitFleet.shortZ:id?TransitFleet.longZ:z=>z;
  for(const x of [-.85,.85])bearing('rearBench',x,zMap(5.04),1.115,bench);
  // Compare upholstery against conservative rectangular envelopes containing both front wheels/housings.
  const frontBoxes=L.wheelhouses.filter(w=>w.axleZ<0).map(w=>
    new T.Box3(V(w.center[0]-w.size[0]/2,.35,w.axleZ-w.size[2]/2),V(w.center[0]+w.size[0]/2,1.0925,w.axleZ+w.size[2]/2)));
  let frontHousingHits=0,upholsteryTriangles=0;
  const fabric=all.filter(n=>['Moquette_Blue','Priority_weave_cobalt','Blue_Head_Cover','Moulded_seat_back'].includes(n.material.name));
  let strapSeatHits=0;
  const rearStraps=[];
  for(const x of [-.223,.223])for(const z of [2.32,3.15,4.09].map(zMap))
    rearStraps.push(new T.Box3(V(x-.018,2.092,z-.095),V(x+.018,2.303,z+.095)));
  for(const n of fabric)triangles(n,t=>{
    upholsteryTriangles++;
    if(frontBoxes.some(b=>b.intersectsTriangle(t)))frontHousingHits++;
    if(rearStraps.some(b=>b.intersectsTriangle(t)))strapSeatHits++;
  });
  function routeClearance(pathNodes,doorState){
    m.update(doorState);r.updateMatrixWorld(true);
    const segments=pathNodes.slice(1).map((p,i)=>{
      const a=V(...pathNodes[i]),b=V(...p),len=b.distanceTo(a),dir=b.clone().sub(a).normalize();
      return {a,b,len,ray:new T.Ray(a,dir),box:new T.Box3().setFromPoints([a,b]).expandByScalar(.40)};
    });
    const triBox=new T.Box3(),q=V(0,0,0),edgeRay=V(0,0,0),edgePoint=V(0,0,0);
    let minimum=.40,closest='beyond search radius';
    const hit=(d,n)=>{if(d<minimum){minimum=d;closest=n}};
    for(const n of all)triangles(n,t=>{
      triBox.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c);
      for(const s of segments){
        if(!s.box.intersectsBox(triBox))continue;
        if(s.ray.intersectTriangle(t.a,t.b,t.c,false,q)&&q.distanceTo(s.a)<=s.len){hit(0,n.name);continue}
        hit(t.closestPointToPoint(s.a,q).distanceTo(s.a),n.name);
        hit(t.closestPointToPoint(s.b,q).distanceTo(s.b),n.name);
        for(const [v,w] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]]){
          const d2=s.ray.distanceSqToSegment(v,w,edgeRay,edgePoint);
          if(edgeRay.distanceToSquared(s.a)<=s.len*s.len)hit(Math.sqrt(Math.max(0,d2)),n.name);
        }
      }
    });
    return {segments:segments.length,minimumCenterToSurfaceM:round(minimum),closest};
  }
  const board=routeClearance(L.boardPath,{frontDoor:+L.frontEntry,middleDoor:+!L.frontEntry});
  const exit=routeClearance(L.exitPath,{frontDoor:+!L.frontEntry,middleDoor:+L.frontEntry});
  const seat=L.seats.find(x=>x.id===L.boardingSeat),eye=V(...seat.eye),qSeat=V(0,0,0);let seatClearance=10,nearest='';
  for(const n of all)triangles(n,t=>{const d=t.closestPointToPoint(eye,qSeat).distanceTo(eye);if(d<seatClearance){seatClearance=d;nearest=n.name}});
  function same(a,b){return a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<1e-8)}
  const cameraMatches=same(m.meta.cameras.passenger,seat.eye)&&same(m.meta.passengerLook,L.views.seated.look)
    &&same(m.meta.cameras.aisle,L.views.aisle.eye)&&m.meta.aisleFov===L.views.aisle.fov
    &&same(L.boardPath.at(-1),seat.eye)&&same(L.exitPath[0],seat.eye);
  return {lod:low?'game':'high',supportProbes:feet.length,minGapMm:Math.min(...feet.map(x=>x.gapMm)),maxGapMm:Math.max(...feet.map(x=>x.gapMm)),
    feet,frontHousingHits,strapSeatHits,upholsteryTriangles,boarding:board,alighting:exit,
    seated:{clearanceM:round(seatClearance),nearest,seat:seat.id},cameraMatches};
}
async function main(){
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
    await p.goto(pathToFileURL(path.join(root,'Library.html')).href);
    await p.waitForFunction(()=>!!window.TransitStudio);
    const rows=[];for(const id of (process.argv.includes('--fleet')?['kawasaki','tokyu','odakyu','takushoku']:['']))for(const low of [false,true])rows.push({id,...await p.evaluate(measure,{low,id})});
    const result={platform:'Windows / Microsoft Edge',browser:browser.version(),offline:true,rows,
      method:'Fresh procedural geometry with neutral orientation in metres, both levels. Actual underside-to-floor ray hits at 28 fixed seat feet plus two bearing points of the rear bench. Negative gap means a small assembly overlap. Folded wall-hinged positions are excluded from floor supports. Conservative front-wheel boxes and six rear strap boxes tested against upholstered seat triangles. Exact closest segment-to-triangle distance for the full eye polyline with the applicable door open. Eye clearance is not a whole-body collision or wheelchair manoeuvring test.'};
    fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
    for(const r of rows){
      console.log(r.lod,r.minGapMm,r.maxGapMm,r.frontHousingHits,r.strapSeatHits,r.boarding,r.alighting,r.seated);
      assert(r.id?r.supportProbes>=24:r.supportProbes===30);assert(r.minGapMm>=-3&&r.maxGapMm<=3);assert.equal(r.frontHousingHits,0);
      assert.equal(r.strapSeatHits,0);assert(r.boarding.minimumCenterToSurfaceM>=.09&&r.alighting.minimumCenterToSurfaceM>=.09);
      assert(r.seated.clearanceM>=.10);assert(r.cameraMatches);
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
