// REAL CITY 0.3 · Node / bundled THREE; no network or browser required.
'use strict';
const assert = require('node:assert/strict');
const T = require('../vendor/three.min.js');
global.window = {};
require('../passage.js');
const originalBegin = T.ShaderChunk.begin_vertex;
const originalUV = T.ShaderChunk.uv_pars_vertex;
require('../engine/escalator03.js');
const {Escalator03, NoboritoPassage:passage} = window;
const near = (a,b,e=1e-6) => assert.ok(Math.abs(a-b) < e, a + ' != ' + b);
const scene = new T.Scene();
const e = Escalator03({T,scene,passage});
const u = -6.186, lower = 21.91, upper = 28.94;
const local = (x,d) => {
  const p = e.group.localToWorld(new T.Vector3(x,0,-d));
  return passage.to(p.x,-p.z);
};
// Check world registration (including handedness) against the 0.2.3 store layout.
near(local(0,1.378)[0],u);
near(local(0,1.378)[1],19.45);
near(local(0,18.918)[1],1.91);
near(local(.35,1.378)[0],u-.35);
near(e.group.position.y,20.27);
assert.equal(e.stats().steps,52);
const treads = e.group.getObjectByName('tread');
const shader = {uniforms:{}, vertexShader:T.ShaderLib.standard.vertexShader};
treads.material.onBeforeCompile(shader);
assert.match(shader.vertexShader,/transformed \+= move \* moved/);
assert.equal(T.ShaderChunk.begin_vertex,originalBegin);
assert.equal(T.ShaderChunk.uv_pars_vertex,originalUV);
for (const mesh of e.group.children) {
  const a = mesh.geometry.attributes;
  for (const attr of Object.values(a)) {
    assert.ok(attr.array.every(Number.isFinite));
    assert.equal(attr.count,a.position.count);
  }
  assert.ok(mesh.material.isMeshStandardMaterial);
}
assert.equal(treads.geometry.attributes.move.count,52*36);
const down = Escalator03.create(T,{up:false, glass:true});
assert.ok(down.group.getObjectByName('pane').material.transparent);
down.update(.21);
near(down.stats().phase,.2625);
near(e.stats().phase,0);
const t0 = down.under({x:0,y:3.5,z:1-down.length});
assert.ok(t0.z>0);
down.update(.8);
const t1 = down.follow(t0);
assert.ok(t1.d<t0.d && t1.y<=t0.y);
assert.equal(t1.index,t0.index-1);
assert.throws(()=>Escalator03.create(T,{rise:10,run:2}),RangeError);
down.dispose();
assert.equal(down.group.children.length,0);
assert.equal(down.follow(t1),null);
function check(u0,v0,eye,dt=1/60) {
  const [x,y] = passage.from(u0,v0);
  return e.ride(x,y,eye,dt);
}
assert.equal(check(u,9.8,lower),null,'street under the run');
assert.equal(check(-7.826,19.45,lower),null,'adjacent staircase');
assert.equal(check(u,21.4,lower),null,'shop walk');
assert.equal(check(u,.9,upper),null,'top landing alone must not initiate a ride');
e.update(.1,{enabled:false});
assert.equal(check(u,19.6,lower),null,'buildings disabled');
e.update(.1,{x:1000,y:500});
assert.equal(e.stats().visible,false);
assert.equal(check(u,19.6,lower),null,'distance culling');
e.update(.1,{});
assert.ok(check(u,19.6,lower));
assert.equal(check(u-.74,19.3,lower),null,'step off');
assert.equal(e.stats().riding,false);
const start = e.stats().arrivals;
let worst = 0, lowTime=Infinity, highTime=0;
// Sample different boarding phases and frame rates, including seam between moving steps.
for (const fps of [10,30,60,120]) for (let phase=0; phase<24; phase++) {
  const [x,y]=passage.from(u,20.04);
  let p={x,y,eye:lower}, elapsed=0;
  e.update(.057);
  while (elapsed < 45) {
    const dt = 1/fps;
    e.update(dt,p);
    const q=e.ride(p.x,p.y,p.eye,dt);
    if (!q) break;
    const dy=q.eye-p.eye;
    worst=Math.max(worst,Math.abs(dy));
    assert.ok(dy>-.016 && dy<Math.max(.017,dt*.21),'step discontinuity '+dy);
    const distance=Math.hypot(q.x-p.x,q.y-p.y);
    assert.ok(distance>=.44*dt && distance<=.501*dt);
    p=q;
    elapsed+=dt;
  }
  assert.ok(elapsed>41 && elapsed<42);
  lowTime=Math.min(lowTime,elapsed);
  highTime=Math.max(highTime,elapsed);
  near(p.eye,upper);
  near(passage.to(p.x,p.y)[0],u);
  near(passage.to(p.x,p.y)[1],.688,.051);
  assert.equal(e.stats().riding,false);
  near(shader.uniforms.moved.value,e.stats().phase);
}
assert.equal(e.stats().arrivals-start,96);
console.log('Odakyu / 96 rides at 10,30,60,120 FPS. Range (s)',lowTime.toFixed(3),highTime.toFixed(3),'max height change per frame (m)',worst.toFixed(4));

// The central stair and both sides of the Ikuta-ryokuchi Exit, anchored by OSM.
const len = Math.hypot(16.7,8.57), ax=-16.7/len, ay=8.57/len;
const from = (side,d) => [147.77+ay*side+ax*d, 507.21-ax*side+ay*d];
assert.equal(e.stats().runs.length,3);
for (const side of [-1.84,1.84]) {
  const up=side<0, id=up?'jrUp':'jrDown';
  const run=()=>e.stats().runs.find(r=>r.id===id);
  const [x,y]=from(side,up?.83:len-.75);
  let p={x,y,eye:up?22.32:28.925}, steps=0;
  assert.equal(run().up,up);
  assert.equal(run().steps,48);
  do {
    e.update(1/60,p);
    const q=e.ride(p.x,p.y,p.eye,1/60);
    assert.ok(q && Math.abs(q.eye-p.eye)<.04);
    p=q;
    steps++;
  } while (run().riding && steps<2500);
  assert.equal(run().arrivals,1);
  near(p.eye,up?28.94:22.32);
  const end=from(side,up?len:0);
  near(p.x,end[0],.01); near(p.y,end[1],.01);
  assert.ok(e.ride(p.x,p.y,p.eye,1/60),'landing missing');
  assert.equal(e.ride(...from(side,9.8),22.35,1/60),null,'underpass separation');
  console.log(id,'ride (s)',(steps/60).toFixed(3));
}
let floor=22.32;
for (let i=0;i<=100;i++) {
  const q=e.ride(...from(0,len*i/100),floor,1/60);
  assert.ok(q && Math.abs(q.eye-floor)<.35);
  floor=q.eye;
}
near(floor,28.94);
const [odX,odY]=passage.from(u,19.9);
assert.ok(e.ride(odX,odY,lower,.01));
assert.equal(e.ride(NaN,NaN,NaN,0),null);
assert.equal(e.stats().riding,false);

// Build the station meshes and check the centre of all three rides, from shins to head.
const osm=require('../data/osm.json'), plateau=require('../data/plateau.json'), dem=require('../data/dem.json');
const Geo=require('./prepare.js'), Landscape=require('../landscape.js');
const {width:w}=require('../integrity.js').prepare(Geo.prepare(osm,dem,plateau),plateau.buildings);
const {H}=Landscape.prepare(osm,dem,w,Geo);
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
require('../underpass-light.js');require('../station-art.js');require('../stations.js');
window.StationSystems03=true;
window.Stations.create({T,scene,osm,H,w,buildings:plateau.buildings,rail:{trains:[]}});
scene.updateMatrixWorld(true);
const meshes=[], ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),.02,1.55);
scene.traverse(m=>{if(m.isMesh&&!m.material.transparent)meshes.push(m)});
let checks=0;
for(const run of e.stats().runs){
  const g=scene.getObjectByName('Noborito / '+run.id);
  for(let i=0;i<55;i++){
    const d=run.length*i/54;
    const y=Math.max(0,Math.min(run.rise,(d-1.378)*run.rise/run.run))+.43;
    ray.ray.origin.copy(g.localToWorld(new T.Vector3(0,y,-d)));
    assert.equal(ray.intersectObjects(meshes,false).length,0,run.id+' blocked at '+d+'m');
    checks++;
  }
}
console.log('Station mesh, centre-line clearance samples',checks);

// The 0.2.3 automated walk turns around in front of the lower handrail.
// Test station triangles too, so moving the path out of the rail cannot put it into a wall.
const [cx,cy]=passage.from(u,21.1);
const area=new T.Box3(new T.Vector3(cx-5,20.62,-cy-5),new T.Vector3(cx+5,22.4,-cy+5));
const tri=new T.Triangle(), triangles=[];
for (const mesh of meshes) {
  const geo=mesh.geometry, pos=geo.attributes.position, n=geo.index?.count || pos.count;
  const read=(p,i)=>p.fromBufferAttribute(pos,geo.index?geo.index.getX(i):i).applyMatrix4(mesh.matrixWorld);
  for(let i=0;i<n;i+=3) {
    read(tri.a,i); read(tri.b,i+1); read(tri.c,i+2);
    if(area.intersectsTriangle(tri)) triangles.push(tri.clone());
  }
}
const body=new T.Box3(), size=new T.Vector3(.54,1.60,.54), mid=new T.Vector3();
let samples=0;
for (let i=14;i<=23;i++) {
  const [x,y,z]=passage.walk[i], [a,b,c]=passage.walk[i-1];
  for(let k=0;k<16;k++) {
    const t=k/16;
    mid.set(a+(x-a)*t,c+(z-c)*t-.47,-b-(y-b)*t);
    body.setFromCenterAndSize(mid,size);
    assert.ok(!triangles.some(f=>body.intersectsTriangle(f)),'shop walk blocked on segment '+i+' at '+t);
    samples++;
  }
}
console.log('Automated shop-walk turn, 0.54m clearance samples',samples);
e.dispose();
e.dispose();
assert.equal(e.group.parent,null);
assert.equal(e.group.children.length,0);
assert.ok(e.stats().disposed);
