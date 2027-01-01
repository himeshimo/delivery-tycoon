'use strict';
// Exercise the real r160 classes, stream and renderer hook without a GL driver.
// node perfengine19r/check.cjs [Kawasaki module root] [Nambu app folder]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8');
const T=require('../src/vendor/three.min.js'),result={};
assert.equal(T.REVISION,'160');
if(process.argv[2]){
 const lines=(file,a,b)=>fs.readFileSync(file,'utf8').split(/\r?\n/).slice(a-1,b).map(s=>s.trim()).join('\n');
 const local=file=>src(file).split(/\r?\n/).map(s=>s.trim()).join('\n');
 const from=path.join(process.argv[2],'engine','stream03.js');
 for(const [a,b] of [[106,111],[112,113],[114,115]]){
  assert(local('engine17/city').includes(lines(from,a,b)),'stream03 '+a+'-'+b)
 }
 if(process.argv[3])assert(local('engine17/city').includes(lines(path.join(process.argv[3],'city.js'),282,285)));
}

{
 const host=new T.EventDispatcher(),renderer={domElement:host};
 const api=new Function(src('engine17/visibility')+';return Kawasaki17R')();
 api.visibility(T,renderer);
 const geometry=new T.BoxGeometry(),mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),120);
 const camera=new T.PerspectiveCamera(60,1,.25,500),uploads=new Map();
 for(let i=0;i<120;i++){
  mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(i%2?-35:35,0,-10));
  mesh.setColorAt(i,new T.Color().setRGB(i/120,.2,.5))
 }
 const take=(x,z,count,tx)=>{
   camera.position.set(x,0,z);camera.updateMatrixWorld();
   const expect=[];
   for(let i=0;i<mesh.count;i++)if(z===100||x===(i%2?-35:35))expect.push(i);
   let calls=0;
   assert.equal(renderer.rcInstances(camera,mesh,geometry,36,a=>{
    const range=a.updateRanges[0];
    assert.equal(range.start,0);assert.equal(range.count,count*a.itemSize);
    uploads.set(a,a.array.slice(0,range.count));calls++;
   }),count);
   assert.equal(calls,tx);assert.equal(count,expect.length);
   for(const a of [mesh.instanceMatrix,mesh.instanceColor])for(let i=0;i<count;i++)for(let j=0;j<a.itemSize;j++)
     assert.equal(uploads.get(a)[i*a.itemSize+j],a.array[expect[i]*a.itemSize+j]);
 };
 take(-35,0,60,2);
 for(let i=0;i<120;i++)take(-35,0,60,0);
 take(35,0,60,2);
 mesh.setColorAt(0,new T.Color('red'));mesh.instanceColor.needsUpdate=true;
 take(35,0,60,1);
 mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(35,.5,-10));mesh.instanceMatrix.needsUpdate=true;
 take(35,0,60,1);
 take(0,0,0,0);
 host.dispatchEvent({type:'webglcontextrestored'});
 take(35,0,60,2);
 mesh.count=20;take(0,100,20,2);
 mesh.count=120;take(0,100,120,2);
 take(-35,0,60,2);mesh.dispose();take(-35,0,60,2);
 result.visibility=renderer.rcVisibility;
}

{
 const geo=src('geometry');
 const make=new Function('THREE',geo.split('function materials()')[0]+
   'const ground=(x,z)=>.006*z+.05*x,mat=new THREE.MeshStandardMaterial();\n'+
   geo.slice(geo.indexOf('const coal='))+';return Batch')(T);
 function run(tile,overflow){
  const g=new make(true,tile);
  for(let i=0;i<450;i++){
   g.box(i*3,.7,-21,1.6,1.4,.94,i*.17,(i*141421)&0xffffff,12);
   g.pole(i*3,-21,.19,2.7,.06,0x346589,8)
  }
  if(overflow)g.c.buf[2]=1.25;
  return g.finish().children[0].geometry
 }
 const a=run(false),b=run(true);
 assert.deepEqual(a.index.array,b.index.array);
 for(const key of ['position','normal','uv','level12'])assert.deepEqual(a.attributes[key].array,b.attributes[key].array);
 const left=a.attributes.color,right=b.attributes.color;
 assert(right.normalized&&right.array instanceof Uint16Array);
 let delta=0;
 for(let i=0;i<left.array.length;i++)delta=Math.max(delta,Math.abs(left.array[i]-right.array[i]/65535));
 assert(delta<=.5/65535+1e-10);
 assert.deepEqual(run(true,true).attributes.color.array,run(false,true).attributes.color.array);
 const bytes=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength);
 result.tile={vertices:left.count,baselineBytes:bytes(a),packedBytes:bytes(b),maxLinearChannelDelta:delta};
}

{
 const world=new T.Group(),queue=[];
 const code=src('world').split('function buildArea16(')[0].split('function dispose(a){')[1];
 const api=new Function('world','requestIdleCallback','const max=Math.max;function dispose(a){'+code+
   ';return {park16,recent16,cache16,retiring19}')(world,f=>queue.push(f));
 const {park16,recent16,cache16,retiring19}=api;
 let shared=0,disposed=0,removed=0;
 const master=new T.BoxGeometry();
 master.userData.shared13=true;master.addEventListener('dispose',()=>shared++);
 const material=new T.MeshBasicMaterial();
 function put(i,lod){
  const mesh=new T.Group(),g=new T.BoxGeometry(),inst=new T.InstancedMesh(master,material,2);
  inst.addEventListener('dispose',()=>removed++);g.addEventListener('dispose',()=>disposed++);
  mesh.add(inst,new T.Mesh(g,material));world.add(mesh);park16(i,{mesh,lod});
  assert.equal(mesh.parent,null);assert(retiring19.length<=12&&recent16.size<=48);
  assert(cache16.bytes+cache16.retiring<=cache16.limit)
 }
 for(let i=0;i<30;i++)put(i,2);
 assert.equal(disposed,18);
 assert.equal(queue.length,1);
 queue.shift()({didTimeout:true});assert.equal(disposed,19);
 for(let i=0;i<100;i++)put(i,0);
 cache16.limit=4700;
 for(let i=0;i<9;i++)put(500+i,1);
 while(queue.length)queue.shift()({didTimeout:false,timeRemaining:()=>3});
 assert.equal(disposed+recent16.size,139);assert.equal(removed,disposed);
 assert.equal(cache16.retiring,0);assert.equal(shared,0);
 result.retirement={disposed,remaining:recent16.size,pressure:cache16.pressure,sharedDisposed:shared};
}
{
 const source=src('engine17/city'),world=new T.Group(),cells=new Map();
 let time=0;
 const clock={now:()=>time};
 const City=new Function('T','performance',`
  const {floor,max,abs}=Math,S={drive:true,run:true,rate:1,v:60},recent16=new Map();
  let seed=0,dirty=false,fullRender=false,parkingDirty13=false;
  class Batch {p={length:0};finish(){return new T.Group()}release17(){}}
  function* cellBase17(){yield}
  function dispose(o){o.removeFromParent()}
 `+source+';return City17')(T,clock);
 const map={visit(){},park(k,e){world.remove(e.mesh)},build(){return new T.Group()},
            detail(d){return d<160?0:1},ring(){return 160}};
 for(const x of [-178,105,283])cells.set(Math.floor(x/210)*2000,{x,z:0,b:[]});
 const city=new City(world,map);
 city.load(cells,210);
 function move(x,reach,force=false){
   const p={x,z:0};time+=200;city.update(p,p,reach,true,force,false,false);
 }
 move(0,20,true);
 for(const x of [12,24,36,48])move(x,350);
 assert(city.lead>40&&city.stats.projected===1);
 const order=city.jobs.map(j=>j.c.x);
 assert.deepEqual(order,[-178]);
 assert(world.children.every(o=>!o.matrixAutoUpdate));
 move(48,350,true);
 const settled=Array.from(city.tiles.keys()).sort();
 assert.deepEqual(settled,[...cells.keys()].sort());
 move(-3000,350,true);assert.equal(city.lead,0);assert.equal(city.tiles.size,0);
 result.dispatch={projected:city.stats.projected,priorityLast:order[0],settled:settled.length};
}
console.log(JSON.stringify(result));
