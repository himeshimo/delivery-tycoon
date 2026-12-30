'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(process.argv[2]||'.'),old=path.resolve(process.argv[3]||'../REAL-CITY-0.2');
const load=name=>require(path.join(root,name));
const T=globalThis.THREE=load('vendor/three.min.js');
globalThis.window=globalThis;
function read(dir,file,what) {
 const text=fs.readFileSync(path.join(dir,file+'.js'),'utf8');
 return vm.runInNewContext(text+'\n;'+what,{THREE:T,window:globalThis,Storefronts:globalThis.Storefronts});
}
const dem=load('data/dem.json'),osm=load('data/osm.json'),pl=load('data/plateau.json'),buildings=pl.buildings;
const Geo=load('tools/prepare.js'),b=Geo.prepare(osm,dem,pl),integrity=load('integrity.js').prepare(b,buildings);
const w=r=>integrity.width(r),land=load('landscape.js').prepare(osm,dem,w,Geo);
const ids=read(root,'stations','window.Stations.ids');
const custom=new Set([...ids,3228].map(i=>buildings[i]));
globalThis.Storefronts={skip:new Set([2149,1194,1966,1605,942,5880,5631,6975,851].map(i=>buildings[i][1]))};
const A=read(old,'architecture','Architecture'),B=read(root,'architecture','Architecture');
let stats={source:buildings.length,integrity:integrity.stats,stations:custom.size,reserved:0,facades:0,facadeTypes:{},unchangedVertices:0,changedVertices:0,unmatchedFaces:0,changedBoundaries:0,changedHeights:0,positionErrors:0,indicesErrors:0,oldExtras:0,newExtras:0,badExtras:0,changedFrontage:0,priorNear:0,nextNear:0};
const oldExtras={box(){stats.oldExtras++}},newExtras={box(...v){stats.newExtras++;if(v.some(x=>!Number.isFinite(x))||Math.min(...v.slice(3,6))<=0)stats.badExtras++}};
function collect(g,items){
 const {position,form}=g.attributes;
 let front=null,p=0;
 const f=[];
 for(const it of items){
  for(;p<it.end;p+=3){
   let k=g.index.array[p],v=g.index.array[p+1];
   if(form.getZ(k)!==2||position.getY(k)!==position.getY(v)||position.getY(k)>it.lo+.01)continue;
   front=[position.getX(k),-position.getZ(k),position.getX(v),-position.getZ(v)];
  }
  f.push(front);front=null;
 }
 return f
}
function nearby(){
 const cells={};
 for(const r of osm.roads){
  if(r.bridge||r.tunnel||/footway|steps|path|cycleway/.test(r.kind))continue;
  for(let i=2;i<r.p.length;i+=2){
   let x=r.p[i-2],y=r.p[i-1],X=r.p[i],Y=r.p[i+1];
   const u=X-x,v=Y-y,l=u*u+v*v;
   if(l<.01)continue;
   let edge={x,y,u,v,l};
   for(let a=Math.floor((Math.min(x,X)-20)/32);a<=Math.floor((Math.max(x,X)+20)/32);a++)
   for(let b=Math.floor((Math.min(y,Y)-20)/32);b<=Math.floor((Math.max(y,Y)+20)/32);b++)
    (cells[a*145+b]??=[]).push(edge);
  }
 }
 return f=>{
  if(!f)return false;
  let [a,b,c,d]=f,u=c-a,v=d-b,l=Math.hypot(u,v),x=(a+c)/2,y=(b+d)/2;
  let score=Infinity;
  for(let r of cells[Math.floor(x/32)*145+Math.floor(y/32)]||[]){
   let dx=x-r.x,dy=y-r.y,t=Math.min(1,Math.max(0,(dx*r.u+dy*r.v)/r.l));
   let X=t*r.u-dx,Y=t*r.v-dy,m=Math.hypot(X,Y);
   if(m<.01||m>15)continue;
   if((v*X-u*Y)/(l*m)>=Math.SQRT1_2)return true
  }
  return false
 }
}
let testFront=nearby();
for(let chunk of b.chunks){
 const old=A.construct(chunk,land,custom,oldExtras),next=B.construct(chunk,land,custom,newExtras,{osm:b.core.osm,w});
 const a=old.g.attributes.position.array,b2=next.g.attributes.position.array;
 for(let i=0;i<a.length;i+=3){
  if(a[i]===b2[i]&&a[i+1]===b2[i+1]&&a[i+2]===b2[i+2])stats.unchangedVertices++;else stats.changedVertices++;
  if(!Number.isFinite(b2[i]+b2[i+1]+b2[i+2]))stats.positionErrors++;
 }
 if(a.length!==b2.length)stats.unmatchedFaces++;
 if(!Buffer.from(old.g.index.array.buffer).equals(Buffer.from(next.g.index.array.buffer)))stats.indicesErrors++;
 const faces=collect(old.g,old.items),f2=collect(next.g,next.items);
 for(let [idx,it] of old.items.entries()){
  const q=next.items[idx];
  stats.facades++;
  if(q.p!==it.p)stats.changedBoundaries++;
  if(q.roof!==it.roof)stats.changedHeights++;
  stats.facadeTypes[q.type]=1+(stats.facadeTypes[q.type]||0);
  if(globalThis.Storefronts.skip.has(it.p)){stats.reserved++;continue}
  if(JSON.stringify(faces[idx])!==JSON.stringify(f2[idx]))stats.changedFrontage++;
  if(testFront(faces[idx]))stats.priorNear++;
  if(testFront(f2[idx]))stats.nextNear++;
 }
}
console.log(JSON.stringify(stats,null,2));
