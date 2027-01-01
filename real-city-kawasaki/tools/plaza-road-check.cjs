// Numerical checks for the bundled 0.2.3 survey. No graphics driver or npm dependency.
'use strict';
const T=require('../vendor/three.min.js'),G=require('./prepare.js'),assert=require('node:assert/strict');
const osm=require('../data/osm.json'),pl=require('../data/plateau.json'),dem=require('../data/dem.json');
const bundle=G.prepare(osm,dem,pl),buildings=pl.buildings;
const {width:w,stats}=require('../integrity.js').prepare(bundle,buildings);
assert(stats.active);
const {H}=require('../landscape.js').prepare(osm,dem,w,G);
global.window=global;
const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(t,p)=>t[p]||(()=>{})});
global.document={createElement:()=>({getContext:()=>context})};
require('../plaza-road.js');require('../plaza-garden.js');require('../stations.js');
const scene=new T.Scene(),road=PlazaRoad.create({T,scene,H}),garden=PlazaGarden.create({T,scene,road,H});
const {xy,uv,plan}=PlazaRoad;
const nonGround=new Set(Stations.ids.map(i=>buildings[i]));
const parts=bundle.chunks.flat().filter(b=>!nonGround.has(b)&&b[1].some((x,i,p)=>i%2===0&&x>26&&x<205&&p[i+1]>400&&p[i+1]<565)).map(b=>Array.from({length:b[1].length/2},(_,i)=>b[1].slice(2*i,2*i+2)));
const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function toEdge(p,a,b){
 const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1],t=Math.max(0,Math.min(1,(x*u+y*v)/(x*x+y*y||1)));
 return Math.hypot(u-t*x,v-t*y)
}
function toArea(p,a){
 let d=Infinity,b=false;
 for(let i=0,j=a.length-1;i<a.length;j=i++){
  const x=a[i],y=a[j];
  d=Math.min(d,toEdge(p,x,y));
  if((x[1]>p[1])!==(y[1]>p[1])&&p[0]<(y[0]-x[0])*(p[1]-x[1])/(y[1]-x[1])+x[0])b=!b
 }
 return b?-d:d
}
const edges=['pathA','pathB','island','little'].map(k=>plan[k].map(p=>xy(...p)));
let terrainError=0;
const mesh=road.group.children[0].geometry,idx=mesh.index.array,a=mesh.attributes.position;
for(let i=0;i<idx.length;i+=3){
 let x=0,y=0,h=0;
 for(let j=0;j<3;j++){x+=a.getX(idx[i+j])/3;y-=a.getZ(idx[i+j])/3;h+=a.getY(idx[i+j])/3}
 const z=h-H(x,y)-.036;
 terrainError=Math.max(terrainError,Math.min(...[0,.14,.20].map(v=>Math.abs(z-v))));
}
const result={triangles:idx.length/3,terrainErrorM:terrainError,nearbyBuildingCount:parts.length};
for(const name of ['route','busRoute']){
 let distance=0,maxGrade=0,radius=Infinity,minSide=Infinity,minShop=Infinity,minPost=Infinity,minTree=Infinity,minFixture=Infinity,minPark=Infinity;
 const line=road[name];
 for(let i=0;i<line.length;i++){
  const q=line[i],p=line[i-1];
  if(i){distance+=gap(q,p);maxGrade=Math.max(maxGrade,Math.abs(q[2]-p[2])/gap(q,p))}
  if(i>=5&&i<line.length-5){
   const l=line[i-5],r=line[i+5],twiceArea=Math.abs((q[0]-l[0])*(r[1]-l[1])-(q[1]-l[1])*(r[0]-l[0]));
   radius=Math.min(radius,gap(q,l)*gap(r,q)*gap(r,l)/(2*twiceArea||1e-10))
  }
  for(let j=0;j<4;j++){
   let m=i?q.map((s,k)=>s+(p[k]-s)*j/4):q;
   for(let b of edges)minSide=Math.min(minSide,toArea(m,b));
   for(let b of parts)minShop=Math.min(minShop,toArea(m,b));
   for(let b of garden.posts)minPost=Math.min(minPost,gap(m,b));
   for(let b of garden.edges)minFixture=Math.min(minFixture,gap(m,b));
   for(let [u,v,x,y,r,w] of [[1095,497,1,-.25,22.3,.9],[1191,855,-.015,1,45.6,1.23]])
    minPark=Math.min(minPark,toEdge(m,xy(u-x*r,v-y*r),xy(u+x*r,v+y*r))-w);
   for(let b of garden.trees)minTree=Math.min(minTree,gap(m,b))
  }
 }
 result[name]={points:line.length,lengthM:distance,maxGrade,minRadiusM:radius,minKerbM:minSide,minBuildingM:minShop,minSupportAxisM:minPost,minParkedClearanceM:minPark,minFixtureAxisM:minFixture,minTreeAxisM:minTree};
}
console.log(JSON.stringify(result,null,2));
assert(terrainError<.001);
for(const q of [result.route,result.busRoute]){
 assert(q.maxGrade<.07&&q.minRadiusM>4.8);
 assert(q.minFixtureAxisM>1.5&&q.minParkedClearanceM>1.5&&q.minKerbM>1.5&&q.minSupportAxisM>1.5&&q.minTreeAxisM>1.5&&q.minBuildingM>1.5)
}
