// Exercise the engine in isolation. Node built-ins only, no clock-dependent assertions.
'use strict';
const assert=require('node:assert/strict');
const {UrbanStream}=require('../engine/stream03.js');
const wait=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 const points=[0,1,-1,2,-2,10].map(id=>({id,x:100*id,y:0})),loads=[],drops=[],views=new Map();
 const tiles=UrbanStream.create({places:points,size:100,retain:60,maxBuild:4,clock:()=>0,
  build:p=>{loads.push(p.id);return {id:p.id}},
  drop:mesh=>{views.delete(mesh.id);drops.push(mesh.id)},
  show:(mesh,s)=>views.set(mesh.id,s.visible)
 });
 const drive=(x,radius=80)=>tiles.update({x,y:0,radius,dt:.1});
 drive(0);assert.deepEqual(loads,[0]);
 drive(1);assert.deepEqual(loads,[0,1]);assert.equal(views.get(1),false);
 drive(25);assert.equal(views.get(1),true);assert.equal(tiles.stats().prefetched,1);
 drive(90);assert.equal(views.get(0),false);assert(!drops.length);
 drive(150);assert.deepEqual(drops,[0]);
 drive(1000);assert.equal(tiles.stats().lead,0);assert(views.get(10));assert.equal(tiles.stats().resident,1);
 tiles.update({enabled:false});assert.equal(tiles.stats().resident,0);assert.equal(views.size,0);
 assert.deepEqual(loads.slice().sort(),drops.slice().sort());
 // Synthetic timings make sure a single large tile is split, not just multiple tiles.
 let clock=0,interrupted=false;
 const sliced=UrbanStream.create({size:100,places:points,pace:1.1,clock:()=>clock,
  *build(place){
   try{
    for(let stage=0;stage<5;stage++){clock+=.6;yield}
    return {id:place.id}
   }finally{if(place.id===10)interrupted=true}
  }
 });
 const play=x=>sliced.update({x,y:0,radius:45});
 assert.deepEqual(play(0),[0]);assert.equal(sliced.stats().steps,2);
 assert.deepEqual(play(0),[0]);assert.deepEqual(play(0),[]);
 assert.equal(sliced.stats().built,1);assert.equal(sliced.stats().steps,6);
 play(1000);sliced.dispose();assert(interrupted&&sliced.stats().cancelled===1);
 // Loading cap, stale responses, recovery at the same ID and cleanup.
 const complete=[],pending=[];
 const queue=UrbanStream.create({size:100,places:points,concurrency:2,maxBuild:5,clock:()=>0,
  read:(p,signal)=>new Promise(resolve=>pending.push({id:p.id,resolve,signal})),
  build:(p,data)=>{complete.push(data);return {id:p.id}}
 });
 const next=(x,radius)=>queue.update({x,y:0,radius});
 next(0,250);await wait();
 assert.equal(pending.length,2);assert.equal(pending[0].id,0);
 assert.equal(queue.stats().busy,2);
 next(1000,45);assert(pending.every(a=>a.signal.aborted));
 pending[0].resolve('old');pending[1].resolve('old');await wait();
 assert.equal(pending.length,3);assert.equal(pending[2].id,10);
 pending[2].resolve('current');await wait();next(1000,45);assert.deepEqual(complete,['current']);
 next(0,45);await wait();pending[3].resolve('revisited');await wait();next(0,45);
 assert.deepEqual(complete,['current','revisited']);assert.equal(queue.stats().busy,0);queue.dispose();
 let failure;
 const bad=UrbanStream.create({size:100,places:points,read:async()=>{throw Error('missing')},onError:e=>failure=e.message,
  build:()=>{throw Error('unexpected call')}
 });
 bad.update({x:0,y:0,radius:45});await wait();assert.equal(failure,'missing');assert.equal(bad.stats().errors,1);
 bad.dispose();
 let count;
 const mesh={geometry:{setDrawRange:(start,n)=>{assert.equal(start,0);count=n}},userData:{drawBins:{sizes:[10,3,1],ends:[51,93,120]}}};
 for(const [edge,expected] of [[0,120],[1400,93],[3500,51],[12000,0]]){UrbanStream.trim(mesh,edge);assert.equal(count,expected)}
 // Integration contract for 512 m core sectors including original disposal ownership.
 const built=new Map(),renderer={shadowMap:{}},garbage=[];
 const core=UrbanStream.core({bundle:{chunks:[[],[],[],[]]},cols:4,built,renderer,scene:{remove(){}},
  construct(id){
   const mesh={geometry:{dispose:()=>garbage.push(id)},userData:{extras:{traverse(){}}}};
   built.set(id,mesh);return mesh
  }
 });
 const pos={x:-768,y:-768,mode:1,full:true,height:2,enabled:true,dt:.02};
 for(let i=0;i<3&&core.update(pos).length;i++){}
 assert.equal(built.size,3);assert(renderer.shadowMap.needsUpdate);
 assert(built.get(0).userData.extras.visible);assert(!built.get(2).userData.extras.visible);
 core.update({...pos,full:false});assert(!built.get(0).userData.extras.visible);
 core.update({...pos,enabled:false});assert.equal(built.size,0);assert.equal(garbage.length,3);
 if(process.argv.includes('--city'))console.log(JSON.stringify(cityVerification()));
 console.log(JSON.stringify({order:loads,slices:sliced.stats().steps,committed:complete,lodCuts:4,released:garbage.length}))
})().catch(e=>{console.error(e);process.exitCode=1});
// Optional independent build of real-world meshes. No renderer or user state.
function cityVerification(){
 const fs=require('node:fs'),vm=require('node:vm'),THREE=require('../vendor/three.min.js');
 const Geo=require('./prepare.js'),osm=require('../data/osm.json'),dem=require('../data/dem.json');
 const pl=require('../data/plateau.json'),bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
 const {width:w}=require('../integrity.js').prepare(bundle,buildings);
 const land=require('../landscape.js').prepare(osm,dem,w,Geo);
 const context={THREE,performance,window:{},Storefronts:{skip:new Set([1605,1966,1194,2149,942,851,5880,6975,5631,3549,3237,9766,7009,7051].map(i=>buildings[i][1]))}};
 const load=(path,name)=>vm.runInNewContext(fs.readFileSync(path,'utf8')+'\n;'+name,context);
 const Architecture=load('architecture.js','Architecture'),Streets=load('streets.js','Streets');
 const Stations=load('stations.js','window.Stations');
 const custom=new Set([...Stations.ids,3228].map(i=>buildings[i])),scene=new THREE.Scene();
 const built=new Map(),renderer={shadowMap:{}},wall=new THREE.MeshLambertMaterial();
 let fronts=0;
 const blocks={register(){fronts++}};
 function* construct(id){
  const extras=Streets.batch();
  const {g,items,cpuMs}=yield* Architecture.compose(bundle.chunks[id],land,custom,extras,{osm,w,blocks});
  assert(Number.isFinite(cpuMs)&&cpuMs>=0);
  const mesh=new THREE.Mesh(g,wall);
  mesh.userData.extras=extras.finish(mesh,false);mesh.userData.items=items;
  scene.add(mesh);built.set(id,mesh);return mesh
 }
 const stream=UrbanStream.core({bundle,cols:bundle.cols||4,built,construct,renderer,scene});
 const view={mode:0,full:true,range:3400,height:3000,enabled:true,dt:1/60,x:0,y:0};
 let steps=0;
 while(stream.update(view).length){assert(++steps<5000)}
 let count=0,vertices=0;
 for(const mesh of built.values()){
  count+=mesh.userData.items.length;
  vertices+=mesh.geometry.attributes.position.count
 }
 assert.equal(built.size,bundle.chunks.length);
 assert.equal(vertices,712526);assert.equal(count,11838);assert.equal(fronts,9859);
 const rendered=stream.stats();
 stream.update({...view,mode:1,x:11000,y:9000});
 assert.equal(built.size,0);assert.equal(scene.children.length,0);
 stream.dispose();wall.dispose();
 return {chunks:rendered.built,count,vertices,fronts,steps:rendered.steps,evictions:stream.stats().evictions}
}
