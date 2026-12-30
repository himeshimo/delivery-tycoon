'use strict';
const assert=require('node:assert/strict'),T=require('../vendor/three.min.js'),Geo=require('./prepare.js'),Railway=require('../railway.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json'),net=require('../data/network.json');
const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings,w=require('../integrity.js').prepare(bundle,buildings).width;
const land=require('../landscape.js').prepare(osm,dem,w,Geo),{H}=land;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),rail=Railway.create({T,scene,osm,H,w,buildings});
const {UrbanTraffic}=require('../urban/traffic.js');
const {abs,sin,cos,hypot,min,max}=Math;
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const Streets=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../streets.js'),'utf8')+'\nStreets;', {THREE:T,Geo,Landscape:require('../landscape.js'),window:{}});
const streets=Streets.setup({scene,osm,land,w,bundle});
const sim=UrbanTraffic.create({T,scene,osm,H,w,land,rail,streets});
const station=new T.Scene();
global.window={};global.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:10})},{get:(t,p)=>t[p]||(()=>{})})})};
require('../passage.js');require('../station-art.js');require('../stations.js');
window.Stations.create({T,scene:station,osm,H,w,buildings});station.updateMatrixWorld(true);
const triangles=[],vertex=new T.Vector3();
station.traverse(m=>{
 if(!m.geometry||m.userData.lightVolume)return;
 const g=m.geometry,pts=Array.from({length:g.attributes.position.count},(_,i)=>{
  vertex.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld);return [vertex.x,-vertex.z,vertex.y]
 });
 for(let j=0;j<g.index.count;j+=3){
  const v=[0,1,2].map(i=>pts[g.index.getX(j+i)]);
  const x=v.map(p=>p[0]),y=v.map(p=>p[1]),h=v.map(p=>p[2]);
  if(max(...x)<-28||min(...x)>191||max(...y)<421||min(...y)>643)continue;
  triangles.push({v,l:min(...x)-3,r:max(...x)+3,b:min(...y)-3,t:max(...y)+3,low:min(...h),hi:max(...h)})
 }
});
const box=new T.Box3(new T.Vector3(-.95,-2.18,.14),new T.Vector3(.95,2.18,1.96)),tri=new T.Triangle;
function stationHit(x,y,u,v){
 if(x<-31||x>194||y<418||y>646)return false;
 const ground=H(x,y);
 for(const a of triangles){
  if(x<a.l||x>a.r||y<a.b||y>a.t||ground+.14>a.hi||ground+1.96<a.low)continue;
  for(let j=0;j<3;j++){const [X,Y,Z]=a.v[j];[tri.a,tri.b,tri.c][j].set(v*(X-x)-u*(Y-y),u*(X-x)+v*(Y-y),Z-ground)}
  if(box.intersectsTriangle(tri))return true
 }
 return false
}
const indexed=new Map(),cell=(a,b)=>a*1000+b;
for(const [,p] of bundle.chunks.flat()){
 if(buildings[7653][1]===p)continue; // replaced by the station mesh above
 let x0=1e4,y0=1e4,x1=-1e4,y1=-1e4;
 for(let i=0;i<p.length;i+=2){x0=min(p[i],x0);x1=max(p[i],x1);y0=min(p[i+1],y0);y1=max(p[i+1],y1)}
 for(let x=Math.floor((x0-3)/12);x<=Math.floor((x1+3)/12);x++)
 for(let y=Math.floor((y0-3)/12);y<=Math.floor((y1+3)/12);y++){
  const k=cell(x,y);if(!indexed.has(k))indexed.set(k,[]);indexed.get(k).push(p)
 }
}
function intersects(x,y){
 for(let p of indexed.get(cell(Math.floor(x/12),Math.floor(y/12)))||[]){
  let inside=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
   if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])inside=!inside;
  if(inside)return true
 }
 return false
}
const good=new Set(net.usableEdges.map(i=>net.edges[i].join(','))),nodes=new Map(net.vertices.map(([x,y],i)=>[[x,y].join(','),i]));
let encroach=0,excluded=0,samples=0;
for(const lane of sim.lanes){
 for(const k of lane.ways){
  const idx=osm.roads.findIndex(r=>r.id==='w'+abs(k)),r=osm.roads[idx],reverse=(k<0)!==lane.reverse;
  assert(!(r.oneway==='yes'&&reverse));assert(!(r.oneway==='-1'&&!reverse));
  let invalid=0;
  for(let i=2;i<r.p.length;i+=2){
   let a=nodes.get(r.p.slice(i-2,i).join(',')),b=nodes.get(r.p.slice(i,i+2).join(','));
   if(a===b)continue;
   if(!good.has([reverse?b:a,reverse?a:b,idx].join(',')))invalid++
  }
  if(invalid){console.log('unsafe',k,invalid);excluded+=invalid}
 }
 let hit=0,start=0,end=0;
 for(let s=0;s<lane.length;s+=.5){
  const [x,y]=lane.at(s),[a,b]=lane.at(s-1.41),[c,d]=lane.at(s+1.41),q=Math.atan2(c-a,d-b),u=sin(q),v=cos(q);
  samples++;
  if(stationHit(x,y,u,v)||[-2.18,0,2.18].some(t=>[-.95,0,.95].some(k=>intersects(x+t*u+k*v,y+t*v-k*u)))){
   if(!hit)start=s;end=s;hit++
  }
 }
 if(hit){console.log('footprint',lane.index,lane.reverse,hit,start,end,lane.at(end));encroach+=hit}
}
console.log('static',{samples,encroach,excluded});
assert.equal(sim.lanes.length,22);
require('../plaza-road.js');require('../urban/people.js');
const plaza=window.PlazaRoad.create({T,scene,H}),district=window.UrbanPeople.kawasaki({H,plaza});
let minPedestrian=Infinity;
for(const site of [...district.tracks,...district.waiting]){
 const g=site.xy?null:window.UrbanPeople.oval(site),n=g?Math.ceil(g.length/.18):1;
 for(let i=0;i<n;i++){
  const [x,y]=g?g.at(g.length*i/n):site.xy;
  for(const lane of sim.lanes)minPedestrian=min(minPedestrian,lane.project(x,y).best)
 }
}
console.log('Nearest pedestrian strip to traffic lane (metres)',minPedestrian);
assert(minPedestrian>3);
const lenses=new Set();
camera.position.set(430,25,-270);rail.cue('crossing');
let gate=false,signal=false,conflicts=0,hits=0;
const pairs=new Set();
for(let i=0;i<1200;i++){
 rail.update(.1,camera,{enabled:true,full:true,night:false,volume:0});
 sim.update(.1,camera,{enabled:true,full:true,night:false,railEnabled:true});
 let status=sim.stats();
 const first=streets.signals.find(q=>q.lamps.length);
 lenses.add(first.active);
 const lens=first.lamps.find(l=>l.state===first.active),lit=new T.Color();
 lens.mesh.getColorAt(lens.slot,lit);
 assert.equal(lit.getHex(),[0x39ddb2,0xffbf27,0xff3930][first.active]);
 if(status.waitingRail)gate=true;
 if(status.waitingRed)signal=true;
 let positions=[];
 for(let lane of sim.lanes){
  let prev=null;
  for(let car of lane.vehicles){
   if(prev)assert(prev.s-prev.half-car.s-car.half>1.3);prev=car;
   if(car.s<4||car.s>lane.length-4)continue;
   for(const g of lane.gates)if(g.gate.train&&abs(g.s-car.s)<g.gate.half+car.half)hits++;
   let [x,y]=lane.at(car.s);
   for(let [e,n,k] of positions)if((x-e)**2+(y-n)**2<2.1**2){
    conflicts++;
    pairs.add([lane.index,k].join(','))
   }
   positions.push([x,y,lane.index])
  }
 }
}
console.log('dynamic',sim.stats(),{gate,signal,hits,conflicts,pairs});
assert(gate&&signal&&sim.stats().signalDepartures&&sim.stats().railDepartures);
assert.equal(lenses.size,3);
assert.equal(encroach+excluded+conflicts+hits,0);
sim.update(.1,camera,{full:false,night:true,railEnabled:false});
assert(sim.stats().visible>0);
sim.update(.1,camera,{enabled:false});assert.equal(sim.stats().visible,0);
sim.dispose();assert(!scene.getObjectByName('UrbanTraffic'));
