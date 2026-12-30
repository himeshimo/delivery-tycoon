// Intersect small oriented test boxes with the actual merged station triangles.
// This is for the bundled local map only. It does not certify real clearances.
'use strict';
const T=require('../vendor/three.min.js'),osm=require('../data/osm.json'),buildings=require('../data/plateau.json').buildings;
const Geo=require('../tools/prepare.js'),dem=require('../data/dem.json'),Landscape=require('../landscape.js'),rail=require('../railway.js');
const bundle=Geo.prepare(osm,dem,require('../data/plateau.json'));
const {width:w,stats}=require('../integrity.js').prepare(bundle,buildings);
if(!stats.active)throw Error('This test requires the packaged GIS data.');
const {H}=Landscape.prepare(osm,dem,w,Geo);
global.window={};
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
require('../underpass-light.js');require('../passage.js');require('../station-art.js');require('../stations.js');
const scene=new T.Scene();
window.Stations.create({T,scene,osm,H,w,buildings});
const fs=require('fs'),assert=require('node:assert/strict');
const key=(i,j)=>i*1024+j;
const bins=new Map(),floor=x=>Math.floor(x/5);
let count=0;
scene.updateMatrixWorld(true);
const point=new T.Vector3();
scene.traverse(m=>{
 if(!m.geometry)return;
 if(m.userData.lightVolume && m.material.transparent && !m.material.depthWrite)return; // optical glow, no physical surface
 const g=m.geometry,p=g.attributes.position,points=Array.from({length:p.count},(_,i)=>{
  point.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
  return [point.x,-point.z,point.y]
 });
 for(let i=0;i<g.index.count;i+=3){
  const pts=[0,1,2].map(j=>points[g.index.getX(i+j)]);
  const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),z=pts.map(p=>p[2]);
  const triangle={pts,lo:Math.min(...z),hi:Math.max(...z)};
  count++;
  for(let a=floor(Math.min(...x)-2);a<=floor(Math.max(...x)+2);a++)
   for(let b=floor(Math.min(...y)-2);b<=floor(Math.max(...y)+2);b++){
    const k=key(a,b);if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(triangle);
   }
 }
});
if(!count)throw Error('Station meshes failed to build.');
console.log('Station triangles',count);
const {hypot,ceil}=Math;
const results={};
for(const kind of ['rails','roads']){
 const train=kind==='rails',height=train?4.2:2.3,half=train?1.45:.92;
 const box=new T.Box3(new T.Vector3(-.48,-half,.18),new T.Vector3(.48,half,height));
 const tri=new T.Triangle();
 let hits=0,samples=0;
 for(const [index,r] of osm[kind].entries()){
  if(!train&&!Geo.drivable(r)||r.tunnel)continue;
  let p=r.p,hit=0,details=[];
  for(let k=2;k<p.length;k+=2){
   const dx=p[k]-p[k-2],dy=p[k+1]-p[k-1],len=hypot(dx,dy),a=dx/len,b=dy/len,n=ceil(len/.94);
   for(let j=0;j<n;j++){
    const x=p[k-2]+(j+.5)*dx/n,y=p[k-1]+(j+.5)*dy/n;
    const list=bins.get(key(floor(x),floor(y)));
    if(!list)continue;
    const z=train?rail.railHeight(r,x,y,H):H(x,y);
    samples++;
    for(const t of list){
     if(z+.18>t.hi||z+height<t.lo)continue;
     for(let i=0;i<3;i++){
      const [X,Y,Z]=t.pts[i];
      [tri.a,tri.b,tri.c][i].set((X-x)*a+(Y-y)*b,(Y-y)*a-(X-x)*b,Z-z);
     }
     if(box.intersectsTriangle(tri)){
      if(hit<2)details.push([x,y,z,t.lo,t.hi].map(v=>+v.toFixed(2)));
      hit++;hits++;break;
     }
    }
   }
  }
  if(hit)console.log(kind,index,r.id,'samples hitting geometry',hit,'[x,y,base,zMin,zMax]',JSON.stringify(details))
 }
 results[kind]={samples,hits};
 console.log(kind,'samples',samples,'hits',hits);
 if(hits)process.exitCode=1;
}

const pa=window.NoboritoPassage;
function test(route,name){
 assert.ok(route.length>1&&route.every(p=>p.length===3&&p.every(Number.isFinite)),name+' has no valid route');
 const box=new T.Box3(new T.Vector3(-.23,-.23,-1.27),new T.Vector3(.23,.23,.33));
 const tri=new T.Triangle();
 let total=0,hits=0;
 for(let j=1;j<route.length;j++){
  const A=route[j-1],B=route[j];
  const n=Math.max(1,Math.ceil(Math.hypot(...B.map((x,i)=>x-A[i]))/.188));
  // Include the very last sample at each threshold.
  for(let k=j===1?0:1;k<=n;k++){
   let [x,y,z]=B.map((x,i)=>A[i]+(x-A[i])*k/n);total++;
   for(let t of bins.get(key(floor(x),floor(y)))||[]){
    if(z-1.27>t.hi||z+.33<t.lo)continue;
    t.pts.forEach(([X,Y,Z],i)=>[tri.a,tri.b,tri.c][i].set(X-x,Y-y,Z-z));
    if(box.intersectsTriangle(tri)){hits++;if(hits<4)console.log('blocked',name,j,pa.to(x,y),t.pts);break}
   }
  }
 }
 results[name]={samples:total,hits};
 console.log(name,total,hits);if(hits)process.exitCode=1
}

test(pa.walk,'walk');
// Only the station interior moves to the other side of the surveyed pedestrian path.
const reflected=v=>17.35-v, tolerance=1e-6;
const doors={yoshinoya:[1.46,reflected(5.55)],yoshiSide:[-1.69,reflected(2.48)],hidakaya:[-1.69,reflected(-2.49)],starbucks:[7.52,reflected(5.55)],starbucksPlaza:[11.68,reflected(-2)]};
assert.deepEqual(Object.keys(pa.doors).sort(),Object.keys(doors).sort());
for(const [name,point] of Object.entries(doors)){
 const actual=pa.doors[name],roundTrip=pa.to(...pa.from(...actual));
 for(const [i,n] of point.entries()){
  assert.ok(Math.abs(actual[i]-n)<tolerance,name+' threshold changed: '+actual);
  assert.ok(Math.abs(roundTrip[i]-n)<tolerance,name+' map conversion failed: '+roundTrip)
 }
}
const approach=[[-12.66,10.04],[-9,9.6],[-6,9.19],[-3.44,8.91]];
const steps=[...approach,[-3.44,reflected(6.32)],[-3.44,reflected(4.28)]];
const front=[...approach,[1.46,8.31]],cafe=[...front,[7.52,7.69]];
// Positive cross product in the real east/north plane means left. Compare actual
// door points to the two ends of the unmodified tunnel, independent of the tour.
const way=osm.roads.find(r=>r.id==='w32695400').p;
const crossing=way.slice(-2),rotary=way.slice(0,2);
const exit=pa.from(-3.49,11.026),junction=pa.from(-3.49,8.91);
const eastNorth=Object.fromEntries(Object.entries(pa.doors).map(([k,v])=>[k,pa.from(...v)]));
function side([x,y],[a,b],[u,v]){
 return ((a-x)*(v-y)-(b-y)*(u-x))/hypot(a-x,b-y)
}
const offsets={
 leftRotary:side(exit,junction,rotary),rightCrossing:side(exit,junction,crossing),
 leftYoshinoya:side(exit,junction,eastNorth.yoshiSide),leftHidakaya:side(exit,junction,eastNorth.hidakaya),
 leftYoshinoyaFromGate:side(crossing,rotary,eastNorth.yoshinoya),
 leftStarbucksFromGate:side(crossing,rotary,eastNorth.starbucks),
 leftStationFromGate:side(crossing,rotary,exit)
};
for(const [k,d] of Object.entries(offsets))
 assert.ok((k.startsWith('left')?d:-d)>tolerance,k+' wrong side of walk: '+d);
assert.ok(pa.doors.hidakaya[1]>pa.doors.yoshiSide[1]&&pa.doors.yoshiSide[1]>11.026,'entering station: Yoshinoya must precede Hidakaya on the right');
console.log('Left/right from station and crossing verified');
const routes={
 yoshinoya:[...front,doors.yoshinoya],
 yoshiSide:[...steps,[-3.44,reflected(2.48)],doors.yoshiSide],
 hidakaya:[...steps,[-3.44,reflected(-2.49)],doors.hidakaya],
 starbucks:[...cafe,doors.starbucks],
 starbucksPlaza:[[24.49,5.9],[19.34,6.36],[16.53,7.45],[14.93,8.18],[14.7,11],[14.5,19.35],doors.starbucksPlaza],
 passage:[...cafe,[9.63,7.44],[11.88,7.65],[13.36,8.26],[14.93,8.18],[16.53,7.45],[19.34,6.36],[24.49,5.9],[28.7,5.48]]
};
const outgoing=[[-3.49,19.84],[-3.49,14.87],[-3.49,13.07],[-3.49,11.026],[-3.49,8.91]];
routes.exitRight=[...outgoing,...approach.slice(0,-1).reverse()];
routes.exitLeft=[...outgoing,...routes.passage.slice(approach.length)];
routes.cafeConnection=[doors.starbucks,[7.52,reflected(3)],[7.52,reflected(-2)],doors.starbucksPlaza];
routes.restaurantSteps=[doors.yoshiSide,[-.88,reflected(2.48)],[.77,reflected(2.48)],[1.46,reflected(2.48)],doors.yoshinoya];
const lower=21.91,upper=28.94;
function ground([u,v]){
 const [x,y]=pa.from(u,v);
 return [x,y,pa.eye(x,y)??H(x,y)+1.737]
}
for(const [k,local] of Object.entries(routes)){
 const path=local.map(ground);
 test(path,k);
 const h=path.at(-1)[2];
 if(k==='hidakaya'||k==='yoshiSide')assert.ok(Math.abs(h-lower)<.09,k+' must be on the recessed floor, got '+h);
 else assert.ok(h-lower>.5,k+' must be accessible at street level, got '+h);
}
function checkHeight(u,v,prev,limit,label){
 const [x,y]=pa.from(u,v),h=pa.eye(x,y,prev);
 assert.ok(Number.isFinite(h)&&Math.abs(h-prev)<=limit,label+' eye at '+[u,v]+' changed from '+prev+' to '+h);
 return h
}
for(const [k,u] of [['stairs',-7.18-.646],['escalator',-7.18+.994]]){
 const way=[...steps,[-3.44,reflected(-3.48)],[u,reflected(-3.48)]];
 const run=[[u,reflected(-2.10)],[u,reflected(15.44)],[u,reflected(16.70)]];
 routes[k]=[...way,...run];
 test([...way.map(ground),...run.map(([x,v],i)=>pa.from(x,v,i===0?lower:upper))],k);
 let prev=lower;
 for(let t=0;t<=400;t++){
  const v=reflected(-3.3+(200-Math.abs(200-t))*.1);
  prev=checkHeight(u,v,prev,.135,k);
  if(t===200)assert.ok(Math.abs(prev-upper)<.06,k+' did not reach landing');
 }
 assert.ok(Math.abs(prev-lower)<.06,k+' did not return to shop level');
}
let prev=ground([-3.44,8.91])[2];
assert.ok(Math.abs(ground([-3.44,11.03])[2]-lower-.73)<.08,'unexpected rise of the short steps');
for(let i=0;i<=260;i++){
 const v=8.91+(130-Math.abs(130-i))*.093;
 prev=checkHeight(-3.44,v,prev,.09,'short steps');
 if(i===130)assert.ok(Math.abs(prev-lower)<.06,'short steps did not reach shop level');
}
prev=ground(approach[0])[2];
for(let i=-125;i<=100;i++){
 const u=i*.1,v=8.43-.102*u;
 prev=checkHeight(u,v,prev,.14,'pedestrian tunnel');
 assert.ok(prev<23.23&&prev>lower+.5,'incorrect floor under overhead stairs '+prev);
}
fs.mkdirSync('evidence/detail',{recursive:true});
fs.writeFileSync('evidence/detail/paths.json',JSON.stringify({path:pa.path,doors:pa.doors,routes,results,offsets,views:pa.views},null,2));
console.log('Local geometry and elevation tests finished');


