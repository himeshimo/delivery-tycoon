// Sample the delivered Nambu train envelope under the new grade separation.
const assert=require('node:assert/strict'),G=require('./prepare'),T=require('../vendor/three.min.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json');
const bundle=G.prepare(osm,dem,pl),buildings=pl.buildings,w=require('../integrity.js').prepare(bundle,buildings).width;
const {H,spans}=require('../landscape.js').prepare(osm,dem,w,G),scene=new T.Scene();
const {path}=require('../railway.js').create({T,scene,osm,H,w,buildings}).trains[0];
const {pts,r,width}=spans.find(q=>q.r.id==='w47360906');
const out={id:r.id,deckThicknessM:1.16,trainTestHeightM:4.2,halfWidth:1.45,samples:0,minGapM:Infinity,maxGradePct:0};
for(let i=1;i<pts.length;i++)out.maxGradePct=Math.max(out.maxGradePct,Math.abs(pts[i].z-pts[i-1].z)/(pts[i].s-pts[i-1].s)*100);
for(let d=0;d<path.distance;d+=.2){
 const p=path.at(d);if(p.x<1880||p.x>1960)continue;
 for(const a of [-1.45,0,1.45]){
  let x=p.x+a*Math.cos(p.yaw),y=p.y-a*Math.sin(p.yaw),n=G.nearest([r],x,y);
  if(n.d>width/2)continue;
  let s=Math.hypot(n.x-r.p[0],n.y-r.p[1]),i=pts.findIndex(q=>q.s>=s),u=pts[i-1],v=pts[i];
  const underside=u.z+(v.z-u.z)*(s-u.s)/(v.s-u.s)-out.deckThicknessM;
  out.samples++;out.minGapM=Math.min(out.minGapM,underside-p.h-out.trainTestHeightM);
 }
}
console.log(JSON.stringify(out,null,2));assert(out.samples>80&&out.minGapM>0)
