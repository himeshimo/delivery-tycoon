'use strict';
// Use the shipping way geometry, height data, code and terrain interpolation.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const staticAreas=[];
const src=name=>fs.readFileSync(__dirname+'/../src/'+name+'.js','utf8');
const GSI=require('../src/gsi.json'),pi=Math.PI,sqrt=Math.sqrt;
const DEM=require('../src/dem.json'), INFRA=require('../src/infra.json'),OSM=require('../src/osm.json');
const {floor,round,max,min,atan2,hypot,abs,sin,cos}=Math,clamp=(x,a,b)=>max(a,min(x,b)),mix=(x,y,t)=>x+(y-x)*t;
const dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),Geography17={frame:{tile:240}},S={drive:false,yaw:0};
let route=OSM.tour.points,pathLength=24772.159;
const source=[src('relief17r/data'),src('relief17r/main'),src('terrain').split('const landscapes')[0],
 src('world').split('const roofs=')[0],src('land18/banks'),src('land18/joints'),src('cuts18/main'),src('routes18/data'),src('routes18/main'),
 src('rail011').split('function rail011(')[0],src('land18/seiryu'),src('ui').split('function sampleRoute')[1].split('function setTourPose')[0]];
source[source.length-1]='function sampleRoute'+source.at(-1);
const output=eval(source.join('\n')+'\n('+function(){
 const D=ROUTES_18,rows=new Map(Routes18.roads.map(r=>[r[0],r]));
 const supplemental=new Set(D.extra.map(r=>r[0]));
 assert.equal(supplemental.size,D.extra.length);
 assert.equal(OSM.roads.filter(r=>supplemental.has(r[0])).length,0);
 for(const r of Routes18.roads){
  if(r[1]<1)continue;
  split(unpack(r[7]),(a,b)=>add((a[0]+b[0])/2,(a[1]+b[1])/2,'r',[a,b,r]))
 }
 const crossings=D.cross.map(([upper,lower,x,z])=>{
  const y=(id)=>Routes18.height(x,z,id)??structure011.roadH(x,z,id);
  const delta=y(upper)-y(lower);
  assert(delta>5.85,'headroom '+upper+' / '+lower+' '+delta);
  return [upper,lower,+delta.toFixed(2)]
 });
 const results=[];
 for(let index=1;index<=2;index++){
  S.drive=false;Routes18.choose(index);S.drive=true;
  const parts=D.paths[index-1],from=route[0],to=route.at(-1);
  for(const [id,a,b] of parts){
   assert(!rows.get(id)[4]||b>a,'oneway '+id)
  }
  assert(dst(from,[205.2,191.1])<.01);
  assert(dst(to,[995.5,20836.6])<.01);
  let y0=null,maxStep=0,where=0,checks=0,maxDelta=0,errorAt=0;
  for(let s=0;s<pathLength;s+=1){
   S.s=s;
   const q=sampleRoute(s),a=sampleRoute(s-3),b=sampleRoute(s+7),off=Routes18.offset(s);
   S.yaw=atan2(b[1]-a[1],b[0]-a[0]);
   const x=q[0]+sin(S.yaw)*off,z=q[1]-cos(S.yaw)*off;
   // Before the airport corridor, select the explicit OSM way. The
   // dedicated bridge overrides the generic deck across both carriageways.
   const segments=Routes18.courses[index-1].sections;
   const way=segments.findLast(sec=>sec[0]<=s)[1];
   const y=Routes18.height(x,z)??Seiryu18.elevation(x,z)??structure011.roadH(x,z,way);
   assert(Number.isFinite(y));
   if(y0!=null&&Math.abs(y-y0)>maxStep){maxStep=abs(y-y0);where=s}
   if(s>8000){
    S.drive=false;
    const free=Routes18.height(x,z)??structure011.roadH(x,z);
    S.drive=true;
    if(abs(free-y)>maxDelta){maxDelta=abs(free-y);errorAt=s}
   }
   y0=y;checks++
  }
  assert(maxStep<.40 && maxDelta<.10, JSON.stringify({maxStep,where,maxDelta,errorAt}));
  results.push({index,metres:+pathLength.toFixed(3),ways:parts.length,checks,maxStep:+maxStep.toFixed(3),where,maxDelta:+maxDelta.toFixed(3),errorAt});
 }
 S.drive=false;Routes18.choose(0);assert.equal(route.length,OSM.tour.points.length);
 return {crossings,results}
}+')()');
console.log(JSON.stringify(output,null,2));
