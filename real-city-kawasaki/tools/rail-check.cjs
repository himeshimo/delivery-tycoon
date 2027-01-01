// Run with "node tools/rail-check.cjs". No renderer, network or third-party
// testing packages. Loads the same local Three.js, rail and terrain definitions.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three.min.js'),Geo=require('./prepare.js'),Railway=require('../railway.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json');
const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
const w=require('../integrity.js').prepare(bundle,buildings).width;
const {H}=require('../landscape.js').prepare(osm,dem,w,Geo);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),rail=Railway.create({T,scene,osm,H,w,buildings});
const {abs,hypot,max,min}=Math,dec=n=>Number(n.toFixed(6));
assert.equal(rail.trains.length,2);assert.equal(rail.crossings.length,10);
const points=rail.crossings.flatMap(c=>c.group);
const out={ways:osm.rails.length,points:points.length,facilities:rail.crossings.length};
assert.equal(new Set(points.map(p=>p.id)).size,28);assert.equal(points.length,28);
out.maxRoadNodeError=max(...points.map(p=>Geo.nearest(osm.roads,p.x,p.y,r=>!r.bridge&&!r.tunnel).d));
out.maxTrackNodeError=max(...points.map(p=>Geo.nearest(osm.rails,p.x,p.y,r=>!r.bridge&&!r.tunnel).d));
assert.equal(out.maxRoadNodeError,0);assert.equal(out.maxTrackNodeError,0);
// Use a bounding circle wider than the rectangular plinth diagonal. Test
// the *whole road envelope*, not only the nearest centreline.
const drivable=r=>Geo.drivable(r)||r.kind==='service';
function margin(x,y,radius,filter){
 let clearance=Infinity;
 for(const r of osm.roads){
  if(!filter(r)||r.tunnel||r.bridge)continue;
  const d=Geo.nearest([r],x,y).d-w(r)/2-radius;
  clearance=min(clearance,d)
 }
 return clearance
}
const fittings=rail.crossings.flatMap(c=>c.fittings.map(f=>({
  name:c.name,type:f.type,road:margin(f.x,f.y,f.radius,r=>Geo.drivable(r)||r===c.road),
  track:Geo.nearest(osm.rails,f.x,f.y).d-f.radius-1.63
})));
out.fittings=fittings.length;assert.equal(fittings.length,60);
out.equipmentMinRoadClearance=dec(min(...fittings.map(f=>f.road)));
out.equipmentMinTrackClearance=dec(min(...fittings.map(f=>f.track)));
assert(out.equipmentMinRoadClearance>0);assert(out.equipmentMinTrackClearance>0);
out.viaductPiers=rail.columns.length;
out.pierRoadClearance=dec(min(...rail.columns.map(p=>margin(p.x,p.y,p.size/Math.SQRT2,drivable))));
assert(out.pierRoadClearance>0);
const high=rail.trains[1].path.v.filter(p=>p.y>312);
out.highRailElevationRange=[dec(min(...high.map(p=>p.h))),dec(max(...high.map(p=>p.h)))];
out.aboveJunctionAndRiver=high.filter(p=>p.y>410).every(p=>p.h===34.5);
assert(out.aboveJunctionAndRiver);
const spaces=[];
for(const p of high){
 const q=Geo.nearest(osm.roads,p.x,p.y,Geo.drivable);
 if(q.d<w(osm.roads[q.id])*.5+1.64)spaces.push(p.h-(p.y>683?3.24:2.04)-H(q.x,q.y))
}
out.viaductClearances={samples:spaces.length,min:dec(min(...spaces))};
assert(out.viaductClearances.min>4);
const trackNumbers=rail.trains.map(t=>{
 let peak=0;
 for(let i=1;i<t.path.v.length;i++){
  const a=t.path.v[i-1],b=t.path.v[i];
  peak=max(peak,abs((b.h-a.h)/(b.d-a.d)))
 }
 return {name:t.spec.name,length:dec(t.path.distance),cars:t.carCount,maxGradePercent:dec(peak*100),
   samples:0,peakCenterError:0,peakWheelError:0,peakElevationError:0,peakYawStepDeg:0,passes:0}
});
const routeWays=rail.trains.map(t=>osm.rails.filter(r=>t.spec.route.some(n=>r.id==='w'+n)));
const states=rail.crossings.map(()=>[]),stations=new Set(),axes=new T.Matrix4();
const dt=.05;
for(let step=0;step<7800;step++){
 // Follow a different train every 10 s. LOD changes must not reset the model.
 const focus=rail.trains[Math.floor(step/200)%2].front;
 cam.position.set(focus.x,focus.h+9,-focus.y);
 rail.update(dt,cam,{full:step%120<60});
 for(const [i,c] of rail.crossings.entries()){
  const log=states[i];if(log.at(-1)!==c.state)log.push(c.state);
  if(c.train)assert(c.closed&&c.signal&&c.gate===1,c.name);
  if(c.gate>0)assert(c.closed&&c.signal,c.name)
 }
 for(const [j,t] of rail.trains.entries()){
  const s=trackNumbers[j];
  if(t.station){stations.add(t.station);assert.equal(t.v,0)}
  if(t.front.d>2&&t.front.d<t.path.distance-2&&t.prior!=null){
   const yaw=t.front.yaw-t.prior;
   s.peakYawStepDeg=max(s.peakYawStepDeg,abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))*180/Math.PI)
  }
  t.prior=t.front.yaw;s.passes=t.cycles;
  let wheelIndex=0;
  for(const [i,{m,wnd}] of t.cars.entries()){
   const d=t.d-i*20-10,p=m.position;
   if(d>=0&&d<=t.path.distance){
    assert(m.visible,'範囲内で車両が消失');
    const q=Geo.nearest(routeWays[j],p.x,-p.z);
    s.samples++;
    s.peakCenterError=max(s.peakCenterError,q.d);
    s.peakElevationError=max(s.peakElevationError,abs(t.path.at(d).h-p.y));
   }
   if(!m.visible||!wnd.visible)continue;
   for(const delta of [-7.74,-6.02,6.02,7.74]){
    const q=t.path.at(d+delta);
    for(const offset of [-.5725,.5725]){
     t.wheels.getMatrixAt(wheelIndex++,axes);
     const [x,h,z]=axes.elements.slice(12);
     // Instance positions are Float32. Beyond x=2048 one ULP is 0.244 mm.
     const X=q.x+offset*Math.cos(q.yaw),Y=q.y-offset*Math.sin(q.yaw),Z=q.h+.387;
     assert(x===Math.fround(X)&&z===Math.fround(-Y)&&h===Math.fround(Z),'wheel transform differs from expected Float32 value');
     const error=hypot(X-x,Y+z,Z-h);
     s.peakWheelError=max(s.peakWheelError,error)
    }
   }
  }
  assert.equal(wheelIndex,t.wheels.count)
 }
}
for(const t of trackNumbers){
 assert(t.samples>1000&&t.passes>0);assert(t.maxGradePercent<4.01);
 assert(t.peakYawStepDeg<1);assert(t.peakCenterError<1e-5);assert(t.peakElevationError<1e-5);assert(t.peakWheelError<.00013);
 for(const k in t)if(typeof t[k]==='number')t[k]=dec(t[k])
}
out.trains=trackNumbers;out.stations=[...stations];assert.equal(stations.size,4);
const order=['開放','接近','警報','下降','遮断','通過','上昇','開放'];
out.crossingCycles=states.map((log,i)=>{
 let k=0;
 for(const state of log)if(order[k]===state)k++;
 assert.equal(k,order.length,rail.crossings[i].name+' '+log.join(' '));
 return {name:rail.crossings[i].name,passages:log.filter(s=>s==='通過').length}
});
out.stationCues={};
for(const id of ['station','odakyu','yuen','shuku']){
 rail.cue(id);
 const t=rail.trains[(id==='station'||id==='shuku')?0:1];
 for(let i=1;i<=100;i++){
  const before=t.v;
  rail.update(dt,cam,{full:true});
  assert(t.v<=before);
  if(t.station){
   out.stationCues[id]={station:t.station,stopAt:dec(i*dt),dwell:t.wait};break
  }
 }
 assert(out.stationCues[id]);
 rail.update(13,cam,{full:true});assert(t.v>0&&t.station===null)
}
cam.position.set(419.5,22,-262.9);rail.cue('crossing');
const events=[],r=rail.crossingRoute;
let d=0,began=Infinity,restart=0,prior=false,audible=false;
for(let i=1;i<=530;i++){
 const volume=i===205?0:.6;
 rail.update(dt,cam,{volume,full:true});
 d=min(d+dt*9,rail.driveLimit(d));
 const q=rail.status();
 if(q.state!==events.at(-1)?.state)events.push({seconds:dec(i*dt),state:q.state});
 if(q.audible>0)audible=true;
 if(volume===0)assert.equal(q.audible,0);
 if(q.closed)assert(d<=r.stop);
 if(q.waiting)began=min(began,i*dt);
 if(prior&&!q.waiting)restart=i*dt;
 prior=q.waiting
}
assert(audible&&d>r.center&&restart>began);
out.crossingDemo={road:r.road,distance:dec(r.distance),stopAt:dec(r.stop),center:dec(r.center),
  events,waitFrom:dec(began),restart:dec(restart),waitSeconds:dec(restart-began)};
console.log(JSON.stringify(out,null,2));
