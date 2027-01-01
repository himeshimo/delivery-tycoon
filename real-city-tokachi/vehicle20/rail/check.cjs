// Exercise the actual railwater17 turnout constructor and OSM track vertices.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../../src',f),'utf8');
const OSM=JSON.parse(read('osm.json'));
const lib=read('railwater17/main.js'),base=read('rail011.js');
const heights=new Function('OSM','DEM','INFRA','GSI',[
 'const {sin,cos,atan2,abs,hypot,min,max,round,sqrt,floor}=Math;',
 'const clamp=(t,a,b)=>max(a,min(b,t)),mix=(a,b,t)=>a+t*(b-a),dst=(p,q)=>hypot(q[0]-p[0],q[1]-p[1]);',
 read('world.js').split('\n')[0],read('world.js').slice(read('world.js').indexOf('function bounds('),read('world.js').indexOf('function split(')),
 read('relief17r/data.js'),read('relief17r/main.js'),
 read('terrain.js').split('const landscapes=')[0],read('land18/banks.js'),
 base.slice(base.indexOf('const smooth=t=>'),base.indexOf('function crossing(')),
 'return railH'
].join('\n'))(OSM,JSON.parse(read('dem.json')),JSON.parse(read('infra.json')),JSON.parse(read('gsi.json')));
const j=new Function('OSM','railElevation',lib.slice(lib.indexOf('// app/turnouts.js'),lib.indexOf('// app/rails.js'))+lib.slice(lib.indexOf('function tracksOnProfile'),lib.indexOf('function waterCells'))+'return new Junctions(tracksOnProfile())')(OSM,heights);

// Exercise the shipped public Studio mesh with no GPU or external assets.
const T=require('../../src/vendor/three.min.js');
const ctx=new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
 {get:(o,k)=>o[k]||(()=>ctx)});
const document={createElement:()=>({getContext:()=>ctx})};
const make=new Function('THREE','document','window',read('../vehicle20/studio/rail.js')+'\nreturn window.TransitModels.rail')(T,document,{});
let built=0;
const world=new T.Group();
const Studio={make:(kind,lite)=>{assert.equal(kind,'rail');built++;const start=performance.now(),vehicle=make(lite);let tris=0,meshes=0;vehicle.root.traverse(o=>{if(o.isMesh){tris+=(o.geometry.index||o.geometry.attributes.position).count/3;meshes++}});console.log('built',lite?'lite':'full',meshes,tris,(performance.now()-start).toFixed(1),'ms');world.add(vehicle.root);return vehicle},sound:()=>{}};
const S={x:0,z:0,h:0,yaw:0};
const noop=()=>{},pose=(x,h,z)=>Object.assign(S,{x,h,z,pitch:0});
const rail=new Function('T','railwater17','Studio20','S','Mobility17','jump','roadElevation','pose','refresh','low',
 'let dirty=false,freeMoved=false;'+read('v20/rail.js').replace('return {choices,step','return {runningLine,diagram,cars,place,choices,step')+'\nreturn Rail20')(
 T,{rails:{junctions:j}},Studio,S,{stop:noop},noop,()=>0,pose,noop,false);
const route=rail.runningLine(j),plan=rail.diagram(route);
const diff=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
for(const s of route.joins){
 const gap=diff(route.at(s-.0001).p,route.at(s+.0001).p);
 console.log('turnout',s.toFixed(2),'gap',gap.toFixed(5));assert(gap<.001)
}
const stops=[];
let prev=plan.at(0),maxStep=0;
for(let k=0;k<plan.period*10;k++){
 const pt=plan.at(k*.1),pos=route.at(pt.s).p;
 assert(pos.every(Number.isFinite)&&pt.v>=0&&pt.v<=22.0001);
 assert(pt.doors>=0&&pt.doors<=1&&(!pt.doors||!pt.v));
 if(pt.stop!==prev.stop&&pt.stop>=0)stops.push(pt.stop);
 maxStep=Math.max(maxStep,diff(pos,route.at(prev.s).p));prev=pt;
}
assert(maxStep<=2.21);assert.deepEqual(stops,[1,2,3,2,1,0]);
assert(Math.abs(plan.at(0).s-plan.at(plan.period-.01).s)<.001);
console.log('one way / cycle / maximum displacement per 100 ms',
 (route.stations[3].s-route.stations[0].s).toFixed(2),plan.period.toFixed(2),maxStep.toFixed(4));
for(const [i,id] of ['railNishi','railHaku','rail','railSatsu'].entries()){
 rail.visit(id);const state=rail.status();
 assert.equal(state.station,route.stations[i].name);assert.equal(state.doors,1);
 const [a,b]=rail.cars.map(c=>c.model.root);
 console.log(id,state.station,a.position.distanceTo(b.position).toFixed(3),S.x.toFixed(2),S.z.toFixed(2));
 assert(Math.abs(a.position.distanceTo(b.position)-21.67)<.04);
 for(const [idx,c] of rail.cars.entries()){
   const model=c.model;
   assert(model.boards.length&&model.tail.length);
   const d=node=>model.root.getObjectByName('Door_'+node+'_1').position;
   const doorZ=model.meta.doorCentres[0];
   assert(Math.abs(d(idx?'Left':'Right').z-doorZ-.987)<1e-5);
   assert.equal(d(idx?'Right':'Left').z,doorZ);
   const forward=new T.Vector3(0,0,-1).applyQuaternion(model.root.quaternion);
   assert(idx?forward.x<0:forward.x>0)
 }
 rail.step(i===2?23:15);assert(rail.status().speed>0&&rail.status().doors===0);
}
rail.visit('railOld');assert.equal(rail.status().livery,1);
rail.visit('railSeat');assert(rail.following()&&rail.status().seated);
const seatedY=S.h;rail.action();rail.step(1);
assert(!rail.status().seated&&S.h>seatedY+.24);rail.action();rail.step(1);
assert(rail.status().seated&&Math.abs(S.h-seatedY)<.001);
rail.visit('railCab');assert(rail.following());assert.equal(rail.status().livery,0);
const origin=S.x;rail.step(60);assert(S.x>origin+200&&Number.isFinite(S.h));
rail.leave();assert(!rail.following());S.x=30000;rail.step(1);assert(!rail.status().visible);
const fast=rail.diagram(route,true),calling=[];
for(let sec=0;sec<fast.period;sec+=.25){
 const event=fast.at(sec);
 assert(event.v>=0&&event.v<=28.001&&(!event.doors||event.v===0));
 if(event.stop>=0&&calling.at(-1)!==event.stop)calling.push(event.stop)
}
assert.deepEqual(calling,[2,3,2,0]);
let maxCoupler=0,maxBogie=0;
for(let s=route.stations[0].s;s<=route.stations[3].s;s+=1){
 rail.place(route,s);
 const ends=rail.cars.map(({model:{meta,root}},i)=>{
   const offset=(.5-i)*meta.length;
   const toWorld=v=>new T.Vector3(...v).applyQuaternion(root.quaternion).add(root.position);
   for(const z of meta.bogieCentres){
     const p=route.at(s+offset+z*(i?1:-1)).p;p[1]+=.015;
     maxBogie=Math.max(maxBogie,diff(toWorld([0,0,z]).toArray(),p));
   }
   return toWorld(meta.couplers[1]);
 });
 maxCoupler=Math.max(maxCoupler,ends[0].distanceTo(ends[1]));
}
console.log('3D maximum bogie error / estimated coupler offset (m)',maxBogie.toFixed(4),maxCoupler.toFixed(4));
assert(maxBogie<.015&&maxCoupler<.46);
// Sample the emitted Hakurindai platform edge, including the west taper.
const section=read('detail.js').split('function stationSteps12(g,F){')[1].split(' F.box(0,9.95,8.41')[0];
const surfaces=[],frames=[];
new Function('g','F',section)({face:(v,c)=>{if(c===0xbebab4)surfaces.push(...v)}},
 {point:(u,v)=>[u,v],box:(u,y,v,w,h,d,c)=>{if(c===0xbebab4)frames.push([u,w,v-d*.5])}});
const edgeAt=u=>Math.min(...surfaces.filter(([x])=>x===u).map(v=>v[2]));
const a=edgeAt(-60.5),b=edgeAt(-9.5);let clearance=Infinity;
for(let ds=-60;ds<60;ds+=.25){
 const [x,,z]=route.at(route.stations[1].s+ds).p;
 const u=(x+2899)*Math.cos(-.097)+(z+986)*Math.sin(-.097);
 const v=(z+986)*Math.cos(-.097)-(x+2899)*Math.sin(-.097);
 const edge=u< -9.5?a+(b-a)*(u+60.5)/51:Math.min(...frames.filter(([x,w])=>Math.abs(u-x)<=w/2).map(v=>v[2]));
 assert(Number.isFinite(edge));
 clearance=Math.min(clearance,edge-v-rail.cars[0].model.meta.width/2);
}
console.log('Hakurindai minimum horizontal clearance at nominal width (m)',clearance.toFixed(3));
assert(clearance>.10);
assert.equal(built,2);assert.equal(world.children.length,5);assert(!world.getObjectByName('Rail20_Diaphragm').visible);
console.log('Studio meshes, side-specific doors, liveries, follow/leave, culling passed',built);
