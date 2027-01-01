'use strict';
// Exercise the exact public Studio generators, no preview or private inputs.
const {root,fs,assert,path,T,lib,document,RoadLOD}=require('./library.cjs')(true);
for(const name of ['van','pcx','gyro']){
 const v=lib.build(name,true,true),stat={meshes:0,triangles:0};
 const start=Object.values(v.axles).map(a=>a.node.quaternion.clone());
 v.root.traverse(o=>{if(o.isMesh){
  stat.meshes++;
  stat.triangles+=(o.geometry.index||o.geometry.attributes.position).count/3;
  assert(!o.name.startsWith('Registration'));
 }});
 v.apply({speed:21,lean:5,steer:13,head:true,signal:'left',brake:true},.163);
 const changed=Object.entries(v.axles).filter(([k,a],j)=>a.node.quaternion.angleTo(start[j])>.01).map(([k,a])=>k);
 console.log(name,stat,v.contacts(),changed);
 assert(changed.some(k=>k.includes('Wheel'))&&changed.some(k=>k.includes('Steer')));
 assert(v.root.getObjectByName('CockpitEye'));
 assert(v.contacts().every(h=>Math.abs(h||0)<.015));
}

const world=new T.Group(),cam=new T.PerspectiveCamera(),flat=()=>2;
const S={x:0,z:0,yaw:0,look:0,pitch:0};
let sounds=0;
const Studio20={enabled:true,sound(){sounds++}};
const api={RoadLOD,RoadFactory:lib,world,cam,T,S,Studio20,document,window:{},ground:flat,roadElevation:flat,
 requestIdleCallback:f=>f(),notify(){},Seats19R2:{reset(){}},Hall16:{active:false},Air18:{inside:()=>false},
 Mobility17:{stop:()=>S.v=0,steering:()=>({bend:.17,lean:.11,braking:false}),canStand:()=>true},
 mode12:b=>S.cab=b,beginTour:()=>{S.x=S.z=0},leaveTour(){},jump(){},refresh(){},
 pose:(x,y,z)=>Object.assign(S,{x,z,h:y})};
const road=new Function(...Object.keys(api),"'use strict';let fullRender,dirty,freeMoved;\n"+
 fs.readFileSync(path.join(root,'src/v20/road.js'),'utf8')+'\nreturn Road20')(...Object.values(api));
const tick=()=>road.step(1/60,0);
road.visit('garage');tick();tick();tick();
console.log('garage',road.status());
assert.equal(road.status().parked,3);
for(const k of ['van','pcx','gyro']){
 const {position}=world.getObjectByName('ROAD20 bay '+k);
 assert(road.pushParked(position.clone(),.27)>0);
}
assert(!road.camera(cam));
const dummy=new T.Object3D(),car={half:2,v:3};
road.beginTraffic();
assert(!road.traffic(car,dummy,71,.016));
assert(road.traffic(car,dummy,12,.016));
assert(!road.traffic(car,dummy,12,.016));
const traffic=world.getObjectByName('ROAD20 traffic');
assert(traffic.getObjectByName('WheelRL'));
assert(traffic.getObjectByName('brake'));
assert(Number.isFinite(traffic.getObjectByName('WheelRL').rotation.x));
tick();
for(const id of ['van','pcx','gyro']){
 road.visit(id);S.v=11;tick();
 assert.equal(road.status().id,id);
 assert(road.active());
 assert.equal(road.status().parked,0);
 assert(road.camera(cam));
 assert.equal(road.status().signal,'left');
 assert(road.dimensions().base>1);
 const start=cam.position.clone(),dir=cam.getWorldDirection(new T.Vector3());
 console.log(id,'eye',start.toArray(),'gaze',dir.toArray());
 assert(dir.x>.86);
 road.visit('outside');tick();
 assert(road.camera(cam));assert(cam.position.distanceTo(start)>1);
 dummy.position.set(-3,2,0);dummy.rotation.y=Math.PI*.5;
 assert(road.obstructs(car,dummy));
 dummy.position.z=3.3;assert(!road.obstructs(car,dummy));
 dummy.position.set(-3,9,0);assert(!road.obstructs(car,dummy));
 assert.equal(road.switchCab(false),false);
 S.v=0;api.Mobility17.canStand=()=>false;
 assert.equal(road.switchCab(false),false);
 api.Mobility17.canStand=()=>true;
 assert(road.switchCab(false));S.cab=false;tick();assert(road.status().stopped);
 const x=S.x;S.x+=6;assert(!road.switchCab(true));S.x=x;
 assert(road.switchCab(true));S.cab=true;tick();
 assert(!road.status().stopped);assert.equal(S.x,0);assert.equal(S.z,0);
 S.cab=false;tick();assert(!road.camera(cam));
}
assert(sounds>=6);
road.visit('stock');tick();assert(!road.active());
console.log('ok',road.status());
