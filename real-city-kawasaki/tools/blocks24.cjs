// Run in the module root with node tools/blocks24.cjs [Detail-1/architecture.js].
// When that file is absent, read it from the unmodified Git base commit.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const T=global.THREE=require('../vendor/three.min.js');
global.window=global;
const read=p=>fs.readFileSync(p,'utf8');
const base='56b61c842721ef6e3eaf9709a766f7fba3213571';
const before=process.argv[2]?read(process.argv[2]):require('node:child_process').execFileSync('git',['show',base+':real-city-kawasaki/architecture.js'],{encoding:'utf8'});
const osm=require('../data/osm.json'),pl=require('../data/plateau.json'),dem=require('../data/dem.json');
const buildings=pl.buildings,Geo=require('./prepare.js'),bundle=Geo.prepare(osm,dem,pl);
const {width:w}=require('../integrity.js').prepare(bundle,buildings),land=require('../landscape.js').prepare(osm,dem,w,Geo);
require('../stations.js');require('../urban/blocks.js');
const custom=new Set([...Stations.ids,3228].map(i=>buildings[i]));
const storeIds=new Set([1605,1966,1194,2149,942,851,5880,6975,5631,3549,3237,9766,7009,7051]);
const skip=new Set(Array.from(storeIds,i=>buildings[i][1]));
global.Storefronts={skip};
const load=text=>vm.runInNewContext(text+'\n;Architecture',{THREE:T,Storefronts:global.Storefronts});
const A=load(before),B=load(read('architecture.js')),result={base,stations:custom.size,stores:skip.size,buildings:0,vertices:0,beforeParts:0,frontages:0,fittings:0,tileLoads:0,evictions:0,maxDepth:0};
const scene=new T.Scene,blocks=UrbanBlocks.create({T,scene,land,custom,buildings});
const protectedRows=new Set([...custom].map(row=>row[1]));
const proxy={register(r){
 assert(!protectedRows.has(r.p)); assert(!skip.has(r.p));
 blocks.register(r);result.frontages++;
 UrbanBlocks.fittings(r,land.H,(x,z,y,u,t,width,h,d,color,mark)=>{
  result.fittings++;
  assert([x,z,y,u,t,width,h,d].every(Number.isFinite)&&Math.min(width,h,d)>0);
  const distance=(x-r.x)*t+(y+r.y)*u;
  assert(z+h*.5<=r.eaves+.003);
  assert(distance+d*.5<.43);
  result.maxDepth=Math.max(distance+d*.5,result.maxDepth)
 });
}};
for(const chunk of bundle.chunks){
 const prior=[],current=[];
 const a=A.construct(chunk,land,custom,{box(...args){prior.push(args)}},{osm,w});
 const b=B.construct(chunk,land,custom,{box(...args){current.push(args)}},{osm,w,blocks:proxy});
 assert.deepEqual(prior,current);result.beforeParts+=prior.length;
 for(const name of ['position','uv','color','form','normal']){
  assert.deepEqual(a.g.getAttribute(name).array,b.g.getAttribute(name).array);
 }
 assert.deepEqual(a.g.index.array,b.g.index.array);
 const metric=b.g.getAttribute('baySize');
 assert.equal(metric.count,b.g.getAttribute('position').count);
 let start=0;
 for(const it of b.items){
  assert(!protectedRows.has(it.p));
  for(let j=start;j<it.end;j++){
   const i=b.g.index.getX(j);
   assert.equal(metric.getX(i)===0,skip.has(it.p))
  }
  start=it.end
 }
 result.vertices+=metric.count;result.buildings+=b.items.length;
 a.g.dispose();b.g.dispose()
}
const cam=new T.PerspectiveCamera();
for(const [x,y] of [[516,-671],[80,481],[-349,131],[1004,-53],[516,-671]]){
 cam.position.set(x,land.H(x,y)+1.6,-y);
 for(let t=0;t<64;t++)blocks.update(cam,{enabled:true,full:true});
 const m=blocks.stats();assert.equal(m.queued,0);assert(m.parts>0);assert(m.active<40);
 for(const g of scene.children){assert(g.isInstancedMesh);assert(g.instanceMatrix.array.every(Number.isFinite))}
}
blocks.update(cam,{enabled:true,full:false});
const info=blocks.stats();
assert.equal(info.active,0);assert.equal(scene.children.length,0);assert.equal(info.built,info.evictions);
result.tileLoads=info.built;result.evictions=info.evictions;result.indexed=info.indexed;
blocks.dispose();console.log(JSON.stringify(result,null,2));
