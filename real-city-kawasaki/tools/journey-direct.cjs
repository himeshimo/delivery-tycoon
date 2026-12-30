// Node 24. Direct imports of the exact local upstream Journey and Traffic.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto'),{registerHooks}=require('node:module');
const app=path.resolve(__dirname,'../work/direct/src/app');
const checkTrack=process.argv.includes('--track');
const hashes=[['motion.js','c16a2691f625b7e1dea29537dbb4f9f7078ca09a'],
 ['stations-data.js','44690ff602d88dd598487ba1eeadee6bac930233'],
 ['trains.js','13e38d92f11c0eb4cfe6961d49f342aeec12b7ad']];
if(checkTrack)hashes.push(['rails.js','e915065e4bbad2e8b443739ddc712f5a3d8160d1'],
 ['turnouts.js','d6f6e30c4c88df760df0797062574883ebed091d'],
 ['catenary.js','a3b0b50d2d99a15e1c806e5e896f508273b966ff'],
 ['clear.js','149dd06adebf14d00a8ed11f433ed828a5caf71e']);
for(const [file,hash] of hashes){
 const buf=fs.readFileSync(path.join(app,file));
 assert.equal(createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex'),hash,file)
}
// This headless test does not create train meshes. Skip the two render-only
// imports that would start a photo worker and require a browser DOM in Node.
const trainFile=path.join(app,'trains.js'),rideFile=path.join(app,'rides.js');
const hooks=registerHooks({load(url,ctx,next){
 const result=next(url,ctx);
 if(checkTrack&&url===pathToFileURL(path.join(app,'rails.js')).href){
  const source=require('node:child_process').execFileSync('python',['-B','-X','utf8','-c',
   'from tools.track_direct import bridge; import sys; print(bridge(sys.stdin.read()))'],
   {input:result.source,cwd:path.resolve(__dirname,'..'),encoding:'utf8'});
  return {...result,source}
 }
 if(checkTrack&&url===pathToFileURL(path.join(app,'scenery.js')).href){
  // Test geometry and transforms in Node. The browser loads the actual shaders.
  const code=result.source.toString();
  return {...result,source:'import * as THREE from "three"; const MATERIALS={};\n'+
   code.slice(code.indexOf('const BOX ='),code.indexOf('const HOUSE_WALLS ='))
    .replace('const group = new THREE.Group();','const group = new THREE.Group(); for(const kind in this.parts) MATERIALS[kind]??=new THREE.MeshStandardMaterial({name:kind});')}
 }
 if(checkTrack&&url===pathToFileURL(path.join(app,'water.js')).href){
  return {...result,source:result.source.toString().match(/export const DEEP = [^;]+;/)[0]}
 }
 if(url===pathToFileURL(rideFile).href){
  // Only the station table is needed in Node. Sign renderers have no DOM here.
  const text=result.source.toString(),spec=text.slice(text.indexOf('const G = 1.6'),text.indexOf('export const READINGS'));
  return {...result,source:'import {E235,ODAKYU,KEIKYU} from "./stock.js";\n'+
   'const keikyuSign=null,keikyuTrack=null,odakyuSign=null;\n'+spec.replace('export const SPECS','const SPECS')+'\nexport { SPECS };'}
 }
 if(url!==pathToFileURL(trainFile).href)return result;
 return {...result,source:result.source.toString().replace(/^import .* from "\.\/(?:e233|gates)\.js\?v=84";$/gm,'')}
}});
let junctions;
try{
 global.NambuRail={Journey:require(path.join(app,'motion.js')).Journey,Traffic:require(trainFile).Traffic,
  STATIONS:require(path.join(app,'stations-data.js')).STATIONS,SPECS:require(rideFile).SPECS}
 if(checkTrack){
  const {bindTrack}=require(path.join(app,'rails.js'));
  NambuRail.bindTrack=(...args)=>{
   const result=bindTrack(...args);junctions=result.rails.junctions;return result
  };
  require('../engine/track-direct.js')
 }
}finally{hooks.deregister()}
require('../engine/journey-direct.js');
const T=require('../vendor/three.min.js'),Geo=require('./prepare.js'),Railway=require('../railway.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json');
const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
const w=require('../integrity.js').prepare(bundle,buildings).width;
const {H}=require('../landscape.js').prepare(osm,dem,w,Geo);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),rail=Railway.create({T,scene,osm,H,w,buildings});
const led=require('../engine/led03.js')(T,rail);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const tick=dt=>{rail.update(dt,cam,{enabled:true,full:true,volume:0});led.update(dt)};
assert.equal(rail.trains.length,2);
assert.ok(rail.trains.every(t=>t.journey.plan instanceof NambuRail.Journey));
assert.ok(rail.trains.every(t=>t.journey.traffic instanceof NambuRail.Traffic));
assert.throws(()=>JourneyDirect(rail.trains[0],{}),/motion\.js/);
const records={};
for(const [cue,i,j,side] of [['shuku',0,0,1],['station',0,1,1],['yuen',1,0,-1],['odakyu',1,1,-1]]){
 const t=rail.trains[i],stop=t.stops[j],name=stop.name;
 const eta=()=>led.stats().stations[name];
 rail.cue(cue);tick(0);
 const initial=eta();
 assert.equal(initial.state,'接近');near(initial.etaSeconds,38.4);
 near(initial.nextSeconds-initial.etaSeconds,t.journey.plan.end);
 assert.ok(t.v>0&&t.d<stop.d);
 tick(4.5);assert.equal(eta().state,'停車中');
 near(t.d,stop.d);near(t.v,0);near(t.wait,33.9);near(t.doors.open,0);
 tick(1.9);near(t.doors.open,.5);assert.equal(t.doors.side,side);
 assert.ok(t.doorOpenings.get(name.replace(/^(JR|小田急)/,'')+' down'));
 tick(1.1);near(t.doors.open,1);
 tick(26.9);near(t.doors.open,.5);
 tick(1.3);near(t.doors.open,0);assert.equal(t.doorOpenings.size,0);
 assert.equal(eta().state,'発車間近');
 tick(2.9);assert.equal(eta().state,'発車');assert.ok(t.v>0&&t.d>stop.d);
 near(eta().etaSeconds+38.6,initial.nextSeconds);
 tick(initial.nextSeconds-38.6-1);near(eta().etaSeconds,1);
 records[name]={door:side,period:+t.journey.plan.end.toFixed(3)}
}
rail.cue('crossing');
const passed=new Set(),stopped=new Set();
const route=rail.crossingRoute;
let d=0,held=false,resumed=false;
for(let frame=0;frame<960;frame++){
 tick(.5);
 for(const c of rail.crossings)if(c.train){
  assert.ok(c.signal&&c.closed&&c.gate===1,c.name);passed.add(c.id)
 }
 d=Math.min(d+4.5,rail.driveLimit(d));
 if(rail.status().waiting)held=true;
 if(held&&d>route.center)resumed=true;
 for(const t of rail.trains){
  const {plan,time}=t.journey;
  const state=plan.at(time);
  near(t.d,state.s+t.len/2);near(t.v,state.v);
  const list=t.journey.traffic.list;
  assert.equal(list.length,1);near(list[0].center,-state.s);near(list[0].speed,state.v);
  if(t.station){stopped.add(t.station);near(t.wait,state.left);near(t.v,0)}
 }
}
assert.equal(passed.size,10);assert.equal(stopped.size,4);assert.ok(held&&resumed);
console.log('Journey / Traffic.update / Traffic.add',records,'crossings',passed.size,'drive resumed',resumed);
if(checkTrack){
 const track=rail.status().directTrack;
 assert.equal(track.ways,osm.rails.length);
 for(const key of ['toes','masts','paths','spans','arms','active'])assert.ok(track[key]>0,key);
 let count=0;
 scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),a.name);
  if(o.instanceMatrix)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  count+=o.geometry.attributes.position.count
 });
 for(const t of rail.trains)for(const s of t.stops){
  const p=t.path.at(s.center);cam.position.set(p.x,p.h+8,-p.y);tick(0);
  assert.ok(rail.status().directTrack.active>0,s.name)
 }
 for(const t of rail.trains){
  let points=0,missing=0,maxOffset=0,maxHeight=0;
  for(let d=0;d<t.path.distance;d+=2){
   points++;
   const p=t.path.at(d);
   const [q]=junctions.near(-1,[p.x,p.h,-p.y],[0,1],1.5,1.6).sort((a,b)=>a.far-b.far);
   if(!q){missing++;continue}
   maxOffset=Math.max(maxOffset,q.far);
   maxHeight=Math.max(maxHeight,Math.abs(junctions.at(q.n,q.t).p[1]-p.h))
  }
  console.log(t.spec.name,{points,missing,maxOffset,maxHeight});
  assert.equal(missing,0);assert.ok(maxOffset<.001&&maxHeight<.001);
 }
 cam.position.set(8000,10,8000);tick(0);assert.equal(rail.status().directTrack.active,0);
 console.log('Rails / Junctions / Catenary',track,'finite mesh vertices',count)
}
