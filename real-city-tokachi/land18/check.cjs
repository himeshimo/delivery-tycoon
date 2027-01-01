'use strict';
// Repeatable cross sections in metres. Samples test the model only, not surveyed dimensions.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8');
const context={assert,atob,console,window:{},S:{yaw:0,drive:false,air:false},links:[],staticAreas:[],Geography17:{frame:{tile:240}}};
for(const key of ['gsi','dem','infra','osm'])context[key.toUpperCase()]=require('../src/'+key+'.json');
const source=[
 'const {floor,round,max,min,atan2,hypot,abs,sin,cos,PI:pi,sqrt}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t,dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);',
 src('relief17r/data'),src('relief17r/main'),src('terrain').split('const landscapes')[0],
 src('world').split('const roofs=')[0],src('world').slice(src('world').indexOf('function overRoad'),src('world').indexOf('function landscape(')),
 src('land18/banks'),src('land18/joints'),src('land18/pavement'),src('cuts18/main'),src('routes18/data'),src('routes18/main'),
 src('rail011'),src('land18/seiryu'),src('bridges15')
];
function test(){
 Pavement18R.init();
 const fmt=x=>+x.toFixed(3),stats=a=>{
  assert(a.length&&a.every(Number.isFinite));
  a.sort((x,y)=>x-y);return [a[0],a[floor(a.length/2)],a.at(-1)].map(fmt)
 };
 for(const r of Routes18.roads)if(r[1]>0)split(unpack(r[7]),(a,b)=>{
  links.push([a,b,r]);add((a[0]+b[0])/2,(a[1]+b[1])/2,'r',[a,b,r])
 });
 const banks=Levees18.lines.map(({name,path})=>{
  const lift=[],diff=[],baseline=[],steps=[];
  let prev;
  for(const p of path){
   const y=ground(p.x,p.z);
   if(prev!=null)steps.push(abs(y-prev));
   prev=y;
   if(p.weight<.95)continue;
   assert(y>=p.h);
   lift.push(y-p.h);
   for(const off of [-18,18]){
    const x=p.x-p.dz*off,z=p.z+p.dx*off;
    diff.push(y-ground(x,z));baseline.push(p.h-datum18(x,z))
   }
  }
  return {name,length:fmt(path.at(-1).u),samples:lift.length,lift:stats(lift),before:stats(baseline),after:stats(diff),max3m:fmt(max(...steps))}
 });
 const hubs=Joints18.nodes.map(([x,z,y,r,R,a,name])=>{
  const errors=[];
  for(let i=0;i<32;i++)for(let j=0;j<=10;j++){
   const u=x+cos(i*pi/16)*r*j/10,v=z+sin(i*pi/16)*r*j/10;
   errors.push(abs(structure011.roadH(u,v)-y))
  }
  return {name,base:y,samples:errors.length,peak:fmt(max(...errors))}
 });
 const b=Seiryu18,lower=[];
 for(const [p,q,r] of links){
  const [u,v]=b.coordinates(...p),[U,V]=b.coordinates(...q);
  if(v*V>0||abs(v-V)<1e-6||b.ids.has(r[0]))continue;
  const t=v/(v-V),s=mix(u,U,t);if(s<=-b.lead||s>=b.run)continue;
  const [x,z]=b.point(s);
  S.yaw=atan2(q[1]-p[1],q[0]-p[0]);
  const h=roadElevation(x,z),clearance=[];
  // Conservative soffit estimate uses the full 2.59 m girder depth at all offsets.
  for(let d=-16;d<=16;d++){
   const k=(d-v)/(V-v);if(k<0||k>1)continue;
   const X=mix(p[0],q[0],k),Z=mix(p[1],q[1],k);
   for(const a of [0,pi]){
    S.yaw=atan2(q[1]-p[1],q[0]-p[0])+a;
    const y=roadElevation(X,Z);
    assert(abs(y-ground(X,Z))<.1);
    clearance.push(b.grade(mix(u,U,k))-2.59-y)
   }
  }
  assert(min(...clearance)>4.5);
  // Enter from the river road, turn to face parallel with the bridge,
  // then repeat on the deck while looking directly across its parapet.
  for(const d of [1,-1]){
   b.reset();
   for(let m=20;m>=0;m--){
    const k=(d*m-v)/(V-v);
    S.x=mix(p[0],q[0],k);S.z=mix(p[1],q[1],k);
    b.follow(S.x,S.z);
    S.yaw=b.angle;
    assert(abs(roadElevation(S.x,S.z)-ground(S.x,S.z))<.1)
   }
   b.reset();
   S.yaw=b.angle;
   [S.x,S.z]=b.point(s,7*d);b.follow(S.x,S.z);
   S.yaw=b.angle+pi/2;
   assert(abs(roadElevation(S.x,S.z)-b.grade(s))<.01);
   b.reset()
  }
  lower.push({way:r[0],station:fmt(s),surfaceDelta:fmt(b.grade(s)-h),aboveGround:fmt(h-ground(x,z)),soffit:fmt(b.grade(s)-2.59-h),minimum:fmt(min(...clearance)),samples:clearance.length})
 }
 const deck=[],guards=[],seams=[];
 S.yaw=b.angle;
 for(let i=0;i<=560;i++){
  const u=mix(-b.lead,b.run,i/560);
  for(const v of [-8.5,8.5]){
   const y=roadElevation(...b.point(u,v));
   deck.push(y-b.grade(u))
  }
 }
 for(const u of [-b.lead,0,99,231,477]){
  const xyz=[],sides=new Set();b.walls(xyz,...b.point(u,7));
  for(let i=0;i<xyz.length;i+=3){
   const [a,d]=b.coordinates(xyz[i],xyz[i+2]);
   sides.add(fmt(d));
   const y=fmt(xyz[i+1]-b.grade(a));
   assert(y===-.12||y===1.48)
  }
  assert.equal([...sides].sort((a,b)=>a-b).join(),'-15.54,-2.43,2.43,15.54');assert(xyz.length%18===0);
  guards.push(xyz.length/9)
 }
 for(const id of [115706654,463810731,115706657,463810735]){
  const points=unpack(OSM.roads.find(r=>r[0]===id)[7]);
  const diff=points.map(p=>{
   const [s]=b.coordinates(...p);
   return [min(abs(s+b.lead),abs(s-477)),structure011.roadH(...p,id)-b.grade(s),roadElevation(...p)-b.grade(s)]
  }).sort((a,b)=>a[0]-b[0]);
  const [skew,approach,free]=diff[0].map(fmt);
  assert(skew<1.65&&abs(approach)<.1&&abs(free)<.001,JSON.stringify({id,skew,approach,free}));
  seams.push({id,skew,approach,free})
 }
 // Sample each abutment at 0.1 m intervals over both lanes and directions.
 const seamPaths=[];
 for(const u of [-b.lead,b.run])for(const side of [-1,1]){
  let peak=0;
  S.yaw=b.angle+(side>0?pi:0);
  for(const lane of [4,6,9]){
   let prev;
   for(let k=-30;k<=30;k++){
    const y=roadElevation(...b.point(u+k/10,side*lane));
    if(prev!=null)peak=max(peak,abs(y-prev));
    prev=y
   }
  }
  assert(peak<.03);
  seamPaths.push({at:fmt(u),side,maxStep:fmt(peak)})
 }
 // Exercise intervening, formerly unraised links as well as the table itself.
 const inbound=[];
 for(const id of [177181946,199980069,1371940175,1371940174,1371940173,1371940172,174726892,162558414,463809468,1371944229,199980068,1371944214,1371944209,1371944219,1371944218]){
   const pts=unpack(OSM.roads.find(o=>o[0]===id)[7]);let peak=0,free=0,n=0;
   for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],[X,Z]=pts[j],steps=Math.ceil(4*hypot(X-x,Z-z));let last,Y;
    S.yaw=atan2(Z-z,X-x);
    for(let k=0;k<=steps;k++){
     const u=mix(x,X,k/steps),v=mix(z,Z,k/steps);
     if(!Joints18.hub(u,v,52))continue;
     const h=roadElevation(u,v,id),eye=roadElevation(u,v);
     if(last!=null){peak=max(peak,abs(h-last));free=max(free,abs(eye-Y))}
     last=h;Y=eye;n++
    }
   }
   assert(n>100&&peak<.05&&free<.05,JSON.stringify({id,n,peak,free}));
   inbound.push({id,n,peak:fmt(peak),free:fmt(free)})
 }
 const joins=[];
 for(const [id,side] of [[115706654,-1],[463810731,1]]){
  const points=unpack(OSM.roads.find(r=>r[0]===id)[7]);
  if(side>0)points.reverse();
  const samples=[];
  for(let i=1;i<points.length;i++){
   const p=points[i-1],q=points[i],n=Math.ceil(dst(p,q));
   for(let j=0;j<=n;j++){
    const x=mix(p[0],q[0],j/n),z=mix(p[1],q[1],j/n);
    samples.push(structure011.roadH(x,z,id))
   }
  }
  const peak=max(...samples.slice(1).map((y,i)=>abs(y-samples[i])));
  assert(peak<.1);
  joins.push({id,samples:samples.length,maxStep:fmt(peak)})
 }
 assert.equal(banks.length,5);assert(banks.every(x=>x.after[1]>x.before[1]&&x.after[1]>1));
 assert.equal(hubs.length,4);assert(hubs.every(q=>q.peak===0));
 assert.equal(lower.length,3);assert(deck.every(d=>abs(d)<.001));
 return {inbound,units:'m',bankMethod:'min, median, max at 95%+ weights, both sides 18 m. max3m includes transitions.',
  banks,hubs,lower,deckSamples:deck.length,deckError:stats(deck),seams,seamPaths,guards,joins}
}
const result=vm.runInNewContext(source.join('\n')+'\n('+test+')()',context);
console.log(JSON.stringify(result,null,2));
