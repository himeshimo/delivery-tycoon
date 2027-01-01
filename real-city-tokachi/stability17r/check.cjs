'use strict';
// Isolated tests for negative coordinates, deferred work cancellation and
// the r160 renderer hook. No browser or installed Three.js is required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
const T=require('../src/vendor/three.min.js');
const api=new Function(src('engine17/visibility')+'\nreturn Kawasaki17R')();
const renderer={};
api.visibility(T,renderer);
const geometry=new T.BoxGeometry(),mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),60);
for(let i=0;i<60;i++){
  mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(i<30?-35:35,0,-10));
  mesh.setColorAt(i,new T.Color().setRGB(i/60,.5,.5));
}
const matrix=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor.array.slice();
const camera=new T.PerspectiveCamera(60,1,.25,500);
function select(x,z,first,count){
 camera.position.set(x,0,z);camera.updateMatrixWorld();
 let uploads=0;
 assert.equal(renderer.rcInstances(camera,mesh,geometry,36,a=>{
  const base=a===mesh.instanceMatrix?matrix:colors;
  assert.deepEqual(a.array.slice(0,count*a.itemSize),base.slice(first*a.itemSize,(first+count)*a.itemSize));
  uploads++
 }),count);
 assert.equal(uploads,count?2:0);
 assert.deepEqual(mesh.instanceMatrix.array,matrix);
 assert.deepEqual(mesh.instanceColor.array,colors);
}
select(-35,0,0,30);select(0,0,0,0);select(35,0,30,30);select(0,100,0,60);
const csm={lights:Array.from({length:3},()=>({shadow:{}}))};
const shadow=api.shadowSchedule(T,csm,camera),update=()=>csm.lights.slice(1).map(x=>x.shadow.needsUpdate);
shadow(0,0);assert.deepEqual(update(),[true,true]);
shadow(.01,0);assert.deepEqual(update(),[false,false]);
camera.position.x=5;shadow(.02,0);assert.deepEqual(update(),[true,false]);
shadow(.03,0,true);assert.deepEqual(update(),[true,true]);

const code=src('engine17/city'),view=src('view');
const City=new Function('T',`
 const {floor,max,abs}=Math,S={drive:false,v:0},recent16=new Map();
 let seed=0,dirty=false,fullRender=false,parkingDirty13=false,t=0;
 const performance={now(){return ++t}};
 class Batch{
   p={length:0}; finish(){return new T.Group()} release17(){}
 }
 function* cellBase17(){yield;yield;yield;yield;yield}
 function dispose(o){o.removeFromParent()}
 `+code+';return City17')(T);
const map=new Function('T',`return {visit(){},ring(){return 176},park(k,e){e.mesh.removeFromParent()},build(){return new T.Group()},
 `+view.slice(view.indexOf(' detail(d,shade,prior)'),view.indexOf(' visit({x,z})'))+'}')(T);
const world=new T.Group(),city=new City(world,map),cells=new Map();
for(let x=-22;x<20;x++)for(let z=-19;z<34;z++)if((x*13+z*5)%7!==0)
  cells.set(x*2000+z,{x:(x+.5)*210,z:(z+.5)*210,b:[]});
city.load(cells,210);
for(let i=0;i<64;i++){
 const p={x:-3580+i*117,z:-1940+Math.sin(i)*1840},shade=i%2===0,reach=shade?1390:810;
 city.update(p,p,reach-157.5,shade,true,true,false);
 city.drain(1);
 if(i%4===0)continue;
 let n=0;
 while(city.jobs.length){city.drain(10);assert(++n<500)}
 let count=0;
 for(const [key,c] of cells){
  const d=Math.hypot(c.x-p.x,c.z-p.z);
  if(d<reach){count++;assert.equal(city.tiles.get(key).lod,map.detail(d,shade))}
 }
 assert.equal(city.tiles.size,count);assert.equal(world.children.length,count);
}
assert(city.stats.cancelled&&city.stats.yields);
console.log(JSON.stringify({grid:cells.size,poses:64,checked:48,visibility:renderer.rcVisibility,city:city.stats}));
