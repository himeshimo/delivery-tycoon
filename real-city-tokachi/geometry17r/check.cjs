'use strict';
// This is a CPU-only A/B probe. Supply an independent 0.1.7 source tree.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const T=require('../src/vendor/three.min.js');
assert.equal(T.REVISION,'160');
assert.ok(process.argv[2],'node --expose-gc geometry17r/check.cjs <0.1.7 module root>');
const read=(root,name)=>fs.readFileSync(path.resolve(root,'src',name),'utf8');
const old=name=>read(process.argv[2],name);
const baseline=old('geometry.js'),candidate=read(path.resolve(__dirname,'..'),'geometry.js');
const digest=s=>createHash('sha256').update(s.replaceAll('\r\n','\n')).digest('hex');
assert.equal(digest(baseline),'53401bda2b0aec7040cd931f5fd817998142864c1105957dde2e4061c8441ad2');
const origin=process.argv.indexOf('--kawasaki');
if(origin!==-1){
 const source=fs.readFileSync(path.join(process.argv[origin+1],'engine','track03.js'),'utf8').split(/\r?\n/);
 const fragments=[701,706,712,713,718];
 for(const line of fragments){
  const code=source[line-1].trim();
  assert.ok(code.length>32&&candidate.includes(code),'Kawasaki engine/track03.js line '+line)
 }
 console.log('Kawasaki geometry fragments match:',fragments.join(', '))
}
const GSI=JSON.parse(old('gsi.json')),DEM=JSON.parse(old('dem.json')),USE=JSON.parse(old('use.json'));
assert.equal(GSI.b.length,111303);

// Hold all non-Batch inputs at their 0.1.7 values. Use the atlas cell IDs,
// not a canvas or a mock WebGL renderer. Signs below have a fixed test UV slot.
function make(source){
 const world=old('world.js'),facades=old('facades14.js');
 const body=[
  source.slice(0,source.indexOf('function materials()')),
  old('terrain.js').split('const landscapes=')[0].replace('function ground(', 'function altitude('),
  'let calls=0;function ground(x,z){calls++;return altitude(x,z)}',
  'const mat=new T.MeshStandardMaterial(),signPages14=[{material:mat.clone()}],label=()=>13;',
  source.slice(source.indexOf('const coal=')),
  world.split('const cells=')[0],world.slice(world.indexOf('function bounds('),world.indexOf('function inside(')),
  world.slice(world.indexOf('const roofs='),world.indexOf('function cellMesh(')),
  old('front16.js'),facades.slice(0,facades.indexOf('function bake(')),
  'names.forEach((key,i)=>{(i<16?cells:Front16)[key]=32+i});return cells})();',
  old('sites15.js').split('window.districtStops15')[0],old('urban.js'),
  'function build(g,i,lod){const [code,q]=GSI.b[i],p=bounds(q);seed=(p[0]*5017+p[1]*14969)|0;building(g,...p,code,q,i,lod)}',
  'return {Batch,build,pool:scratch15,calls:()=>calls}'
 ];
 return new Function('THREE','GSI','DEM','USE',body.join('\n'))(T,GSI,DEM,USE)
}
const pre=make(baseline),post=make(candidate);
let vertices=0,meshes=0,total=0;
const signature=createHash('sha256');
function view(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength)}
function check(groupA,groupB){
 assert.equal(groupA.children.length,groupB.children.length);
 groupA.children.forEach((mesh,i)=>{
  const other=groupB.children[i],g=mesh.geometry,h=other.geometry;
  assert.equal(mesh.castShadow,other.castShadow);
  assert.equal(mesh.receiveShadow,other.receiveShadow);
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!h.boundingSphere)h.computeBoundingSphere();
  assert.deepEqual(g.boundingSphere,h.boundingSphere);
  assert.deepEqual(Object.keys(g.attributes),Object.keys(h.attributes));
  for(const name of [...Object.keys(g.attributes),'index']){
   const a=name==='index'?g.index:g.attributes[name],b=name==='index'?h.index:h.attributes[name];
   if(!a){assert.equal(b,null);continue}
   assert.equal(a.array.constructor,b.array.constructor);
   assert.equal(a.itemSize,b.itemSize);
   assert.equal(a.count,b.count);
   assert.ok(view(a.array).equals(view(b.array)),name+' differs on mesh '+meshes);
   signature.update(view(b.array));total+=b.array.byteLength
  }
  vertices+=h.attributes.position.count;meshes++;
 })
}
function compare(callback,stream=true){
 const a=new pre.Batch(stream),b=new post.Batch(stream);
 callback(a,pre);callback(b,post);
 check(a.finish(),b.finish())
}
for(const stream of [false,true]){
 const g=new post.Batch(stream);
 assert.equal(g.finish().children.length,0);
 const s=new post.Batch(stream);
 s.sign(123,4,-24,4,1,1,'test',0,1);
 assert.equal(s.finish().children.length,1)
}
// Actual building() at both non-close LODs across the complete footprint list.
for(const lod of [1,2]){
 for(let start=0;start<GSI.b.length;start+=257)compare((g,api)=>{
  for(let i=start;i<Math.min(start+257,GSI.b.length);i++)api.build(g,i,lod)
 })
}
function kit(g,count,observe){
 for(let i=0;i<count;i++){
  const x=(i*37)%1337-600,z=(i*769)%5000-1500,a=i*.07;
  if(i%3===0)g.offset=(u,v)=>u*.008-v*.012;
  g.box(x,1.25,z,16.7,2.02,.3,a,0x336355,13);
  g.box(x,.58,z,2.7,1.16,3.8,-a,0x70634d,2);
  g.pole(x,z,0,6,.18,0x245857);
  g.disc(x,z,.41,.53,0x36491a);
  g.line(x,z,x+9.7,z-5.1,9.8,.12,0x626248,21);
  g.offset=null;
  if(observe&&i%48===0)observe()
 }
}
for(const stream of [false,true]){
 compare(g=>{kit(g,544);g.sign(123,4,-24,4,1,1,'test',0,1)},stream);
 for(const count of [16383,16384,16385]){
  compare(g=>{
   const v=[[1,0,-2],[1,0,1],[1,1,2],[1,1,0]];
   for(let i=0;i<count;i++)g.face(v,0x7b8189,35)
  },stream)
 }
}
// Interleave live batches, cancel a third, then take over a static generator.
const unfinished=new post.Batch(true),aborted=new post.Batch(true);
kit(unfinished,24);kit(aborted,48);
aborted.release17();aborted.release17();
assert.ok(new Set(post.pool).size===post.pool.length);
const fresh=new post.Batch(true);
assert.notEqual(fresh.work15,unfinished.work15);
kit(fresh,53);const done=fresh.finish();
kit(unfinished,15);
const takeover=Object.assign(new post.Batch(),unfinished);
const original=new pre.Batch(true);kit(original,24);kit(original,15);
check(original.finish(),takeover.finish());
for(let i=0;i<4;i++){const b=new post.Batch(true);kit(b,72);b.finish()}
const control=new pre.Batch(true);kit(control,53);check(control.finish(),done);
const large=new post.Batch(true);kit(large,1800);large.release17();
assert.ok(post.pool.length<=2&&post.pool.every(work=>work[0].buf.length<=262144));
console.log(JSON.stringify({node:process.version,meshes,vertices,bytes:total,signature:signature.digest('hex')}));

if(process.argv.includes('--verify-only'))process.exit(0);
assert.ok(global.gc,'--expose-gc is required for the timing pass');
function run(api,stream,observe){
 const g=new api.Batch(stream),n=api.calls();
 kit(g,900,observe);
 const mesh=g.finish().children[0];
 if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
 if(observe)observe();
 return api.calls()-n
}
function memory(api,stream){
 global.gc();
 const before=process.memoryUsage();
 let peakHeap=0,peakArrays=0;
 const calls=run(api,stream,()=>{
  const current=process.memoryUsage();
  peakHeap=Math.max(peakHeap,current.heapUsed-before.heapUsed);
  peakArrays=Math.max(peakArrays,current.arrayBuffers-before.arrayBuffers)
 });
 return {calls,peakHeap,peakArrays}
}
for(const stream of [false,true]){
 const timings=[[],[]];
 for(let i=0;i<12;i++)for(const index of (i%2?[1,0]:[0,1])){
  global.gc();
  const start=performance.now();
  run(index?post:pre,stream);
  if(i>=3)timings[index].push(+(performance.now()-start).toFixed(2))
 }
 const median=timings.map(values=>values.sort((a,b)=>a-b)[4]);
 const measured=[memory(pre,stream),memory(post,stream)];
 console.log(JSON.stringify({stream,median,timings,measured}))
}
