// Run from the Kawasaki module. No network, browser or third-party test runner.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three.min.js'),Geo=require('./prepare.js'),Railway=require('../railway.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json');
require('../engine/rail03-data.js');require('../engine/rail03.js');
const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
const w=require('../integrity.js').prepare(bundle,buildings).width;
const {H}=require('../landscape.js').prepare(osm,dem,w,Geo);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),rail=Railway.create({T,scene,osm,H,w,buildings});
const original=rail.trains.map(t=>t.trucks.geometry),status=rail.status();
const detail=Rail03.attach(T,rail);
assert.equal(Rail03Data.buffers.length,24);
const root=scene.getObjectByName('Rail03');
assert(root);assert.deepEqual(rail.status(),status);
const visible=()=>root.children.filter(m=>m.visible&&m.count);
function check(full=true,enabled=true,night=false){
 const before=rail.status();
 detail.update(cam,{full,enabled,night});
 assert.deepEqual(rail.status(),before);
 for(const m of root.children){
  assert(m.count<=m.instanceMatrix.count);
  assert.equal(m.visible,m.count>0);
  if(m.visible)assert(m.instanceMatrix.array.every(Number.isFinite))
 }
}
const results=[];
for(let i=0;i<rail.trains.length;i++){
 const t=rail.trains[i];
 rail.cue(i?'yuen':'shuku');
 const move=(offset)=>{
  cam.position.copy(t.cars[0].m.position);cam.position.x+=offset;
  rail.update(0,cam,{enabled:true,full:true,night:false});
 };
 move(5);check();
 const summary=detail.stats()[i];
 assert.equal(summary.count,i?10:6);
 assert(summary.interiors>0&&summary.detailBogies);
 assert(!t.wheels.visible&&t.trucks.geometry!==original[i]);
 assert(t.cars.every(c=>!c.m.visible));
 const list=visible().filter(m=>m.name.startsWith(summary.name));
 const cabs=list.find(m=>m.name.endsWith('cab / skin'));
 assert.equal(cabs.count,2);
 const shell=cabs.geometry.boundingBox;
 const a=new T.Matrix4(),v=new T.Vector3(),u=new T.Vector3(),f=new T.Vector3();
 for(let j=0;j<2;j++){
  const car=t.cars[j?t.carCount-1:0].m;
  cabs.getMatrixAt(j,a);
  v.setFromMatrixPosition(a);
  assert(v.distanceTo(car.position)<.0002);
  u.set(0,0,1).transformDirection(a);
  f.set(0,0,-1).applyQuaternion(car.quaternion);
  assert(Math.abs(u.dot(f)-(j?-1:1))<1e-5);
  assert(Math.abs(a.determinant()- (i?1:.964))<1e-5)
 }
 const width=(shell.max.x-shell.min.x)*(i?1:.964);
 assert(width<2.96&&width>2.74);
 assert.equal(list.find(m=>m.name.includes('collector')).count,i?3:2);
 assert(list.some(m=>m.name.endsWith('display')&&m.geometry.hasAttribute('uv')));
 assert(list.some(m=>m.name.endsWith('seats')));
 for(const m of list){
  const geo=m.geometry;
  assert(geo.index.count%3===0);
  for(const index of geo.index.array)assert(index<geo.attributes.position.count)
 }
 check(true,true,true);
 const seats=list.find(m=>m.name.endsWith('seats')).material;
 assert(seats.emissive.r>.04);
 results.push({...summary,widthM:+width.toFixed(3),batches:list.length});
 move(1250);check();
 assert.equal(detail.stats()[i].count,0);
 assert(t.wheels.visible&&t.trucks.geometry===original[i]&&t.cars.every(c=>c.m.visible));
 move(5);check();check(false);
 assert(!visible().length&&t.cars.every(c=>c.m.visible));
 check(true);check(true,false);assert(!visible().length)
}
rail.cue('crossing');
let crossed=false,reopened=false,changed=0;
for(let frame=0;frame<480;frame++){
 const c=rail.crossingRoute;
 cam.position.set(60,28,-518);
 rail.update(.1,cam,{full:true,enabled:true});
 check(true,true,frame>200);
 if(rail.status().train)crossed=true;
 if(crossed&&!rail.status().closed)reopened=true;
 if(c&&detail.stats()[0].count>0)changed++
}
assert(crossed&&reopened&&changed);
detail.dispose();
assert.equal(scene.getObjectByName('Rail03'),undefined);
assert(rail.trains.every((t,i)=>t.trucks.geometry===original[i]&&t.wheels.visible));
console.log(JSON.stringify({results,crossed,reopened,frames:480,changed},null,2));
