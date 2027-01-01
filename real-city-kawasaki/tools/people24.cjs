// Kawasaki pedestrian strips — check against the actual station & plaza triangles.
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
for(const name of ['plaza-road','plaza-garden','underpass-light','passage','station-art','stations','urban/people'])require('../'+name+'.js');
const scene=new T.Scene(),plaza=PlazaRoad.create({T,scene,H});
PlazaGarden.create({T,scene,road:plaza,H});
Stations.create({T,scene,H,w,osm,buildings});
const district=UrbanPeople.kawasaki({H,plaza});
const key=(x,y)=>Math.floor(x/3)*10000+Math.floor(y/3);
const bins=new Map(),lines=[];
for(const site of [...district.tracks,...district.waiting]){
 const count=lines.length,g=site.xy?null:UrbanPeople.oval(site),n=g?Math.ceil(g.length/.18):1;
 const row={key:site.key,id:count,n,blocked:0,buildings:0,conflict:0,first:null};
 lines.push(row);
 for(let i=0;i<n;i++){
  const d=g?g.length*i/n:0;
  const [x,y]=g?g.at(d):site.xy;
  const z=site.floor(x,y);
  assert(Number.isFinite(z));
  const v=new T.Vector3(x,z,-y);
  const box=new T.Box3(new T.Vector3(x-.32,z+.121,-y-.32),new T.Vector3(x+.32,z+1.85,-y+.32));
  const pt={x,y,z,d,v,box,row,hit:false};
  for(let s=-1;s<=1;s++)for(let t=-1;t<=1;t++){
   const k=key(x+3*s,y+3*t);
   for(const q of bins.get(k)||[])if(q.row!==row&&v.distanceTo(q.v)<.75)row.conflict++
  }
  const k=key(x,y);
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(pt)
 }
}
function failure(p,kind){
 if(!p.row.first)p.row.first=[kind,...[p.x,p.y,p.z,p.d].map(a=>+a.toFixed(2))];
 p.row[kind]++
}
// Stay inside the clipped sidewalk, and well clear of both vehicle route
// centrelines in the approved forecourt model.
const inside=([x,y],poly)=>poly.reduce((b,[u,v],i)=>{
 const [a,c]=poly[(i+1)%poly.length];
 return (v>y)!==(c>y)&&x<(a-u)*(y-v)/(c-v)+u?!b:b
},false);
const {pathA,pathB}=PlazaRoad.plan;
let clearance=Infinity;
for(const samples of bins.values())for(const p of samples)if(p.row.key==='noborito.bay'){
 const uv=plaza.uv(p.x,p.y);
 assert(inside(uv,pathA)||inside(uv,pathB));
 for(const route of [plaza.route,plaza.busRoute])for(const point of route)
  clearance=Math.min(clearance,Math.hypot(p.x-point[0],p.y-point[1]));
}
console.log('Plaza vehicle centre samples, nearest in m',clearance.toFixed(3));
assert(clearance>3);
scene.updateMatrixWorld(true);
const a=new T.Vector3(),b=a.clone(),c=a.clone(),tri=new T.Triangle(a,b,c),area=new T.Box3();
scene.traverse(m=>{
 if(!m.geometry||m.userData.lightVolume)return;
 const g=m.geometry,index=g.index?.array,p=g.attributes.position;
 for(let i=0;i<(index?.length||p.count);i+=3){
  for(let k=0;k<3;k++)[a,b,c][k].fromBufferAttribute(p,index?index[i+k]:i+k).applyMatrix4(m.matrixWorld);
  area.setFromPoints([a,b,c]).expandByScalar(.36);
  for(let j=Math.floor(area.min.x/3);j<=Math.floor(area.max.x/3);j++)
   for(let k=Math.floor(-area.max.z/3);k<=Math.floor(-area.min.z/3);k++)
    for(const q of bins.get(j*10000+k)||[]){
     if(!q.hit && q.box.intersectsBox(area)&&q.box.intersectsTriangle(tri)){q.hit=true;failure(q,'blocked')}
    }
 }
});
const skip=new Set(Stations.ids.map(k=>buildings[k]));
for(const b of bundle.chunks.flat()){
 if(skip.has(b))continue;
 const p=b[1];let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(let j=0;j<p.length;j+=2){x0=Math.min(x0,p[j]);x1=Math.max(x1,p[j]);y0=Math.min(y0,p[j+1]);y1=Math.max(y1,p[j+1])}
 for(let i=Math.floor((x0-.31)/3);i<=Math.floor((x1+.31)/3);i++)for(let k=Math.floor((y0-.31)/3);k<=Math.floor((y1+.31)/3);k++)
 for(const q of bins.get(i*10000+k)||[]){
  let inside=false,near=false;
  for(let j=0,t=p.length-2;j<p.length;t=j,j+=2){
   const dx=p[j]-p[t],dy=p[j+1]-p[t+1],a=q.x-p[t],b=q.y-p[t+1];
   const u=Math.max(0,Math.min(1,(a*dx+b*dy)/(dx*dx+dy*dy||1)));
   if(Math.hypot(a-u*dx,b-u*dy)<.31)near=true;
   if((p[j+1]>q.y)!==(p[t+1]>q.y)&&a<b*dx/dy)inside=!inside;
  }
  if(inside||near)failure(q,'buildings')
 }
}
for(const l of lines)console.log(l.id,l.key,l.n,l.blocked,l.buildings,l.conflict,l.first||'');
const actors=UrbanPeople.create({T,scene,H,plaza}),camera=new T.PerspectiveCamera();
camera.position.set(134,23,-497);actors.update(.05,camera,{enabled:true,night:false,full:true});
const statsDay=actors.stats();
console.log(JSON.stringify(statsDay),lines.reduce((n,l)=>n+l.n,0));
assert(statsDay.walking>0&&statsDay.waiting>0);
actors.update(.075,camera,{enabled:true,night:true,full:false});
assert(actors.stats().visible<statsDay.visible);
actors.update(.05,camera,{enabled:false});assert.equal(actors.stats().visible,0);
actors.dispose();
// The catalog variants are ordinary, independently usable metrical meshes.
for(const sample of [UrbanPeople.bench(T),...Array.from({length:10},(_,i)=>UrbanPeople.actor(T,i))]){
 sample.geometry.computeBoundingBox();
 const {min,max}=sample.geometry.boundingBox;
 assert(min.y>-.004&&min.y<.022&&max.y>.82&&max.y<1.8);
 sample.geometry.dispose();sample.material.dispose()
}
assert(lines.every(l=>l.blocked+l.buildings+l.conflict===0));
