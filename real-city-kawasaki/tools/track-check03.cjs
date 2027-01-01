'use strict';
const T=require('../vendor/three.min.js'),assert=require('assert/strict');
global.window=global;global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
require('../engine/region-data');require('../engine/stream03');require('../engine/district03');require('../engine/track03');
const R=Region03,scene=new T.Scene(),right=require('../data/osm.json').meta.rightEdge;
const edge=y=>{for(let i=1;i<right.length;i++)if(y<=right[i][1]){const [a,b]=right[i-1],[c,d]=right[i];return a+(y-b)*(c-a)/(d-b)}return 1024};
global.Verge03=()=>({});const land={H:R.H};
const {level,within}=District03({T,scene,R,land,edge,renderer:{shadowMap:{}}});
const check=(()=>{
'use strict';
const {floor,max,min,hypot}=Math;
require('../engine/region-data');const R=Region03;
const roads=new Map();
const key=(x,y)=>floor(x/12)*10000+floor(y/12);
for(const [w,path,k] of R.roads){
 for(let i=2;i<path.length;i+=2){
  const x=path[i-2],y=path[i-1],u=path[i]-x,v=path[i+1]-y,d=1/(u*u+v*v||1);
  const e={x,y,u,v,r:w*.5,d,k};
  for(let a=floor((min(x,x+u)-w*.5)/12);a<=floor((max(x,x+u)+w*.5)/12);a++)
   for(let b=floor((min(y,y+v)-w*.5)/12);b<=floor((max(y,y+v)+w*.5)/12);b++){
    const k=a*10000+b;
    if(!roads.has(k))roads.set(k,[]);
    roads.get(k).push(e)
   }
 }
}
let hits=0,drive=0,ped=0;
return {scan(points,level,label){
 for(let i=0;i<points.length;i+=3){
  const x=points[i],y=-points[i+2],h=points[i+1]-level(x,y);
  if(h>=4.2||h<-.3)continue;
  const test=roads.get(key(x,y))||[];
  for(const a of test){
   const t=min(1,max(0,((x-a.x)*a.u+(y-a.y)*a.v)*a.d)),d=hypot(x-a.x-a.u*t,y-a.y-a.v*t)-a.r;
   if(d<-.02){if(hits++<6)console.log('contact',label,...[x,y,h,d,a.k].map(n=>n.toFixed(2))); if(a.k)drive++;else ped++;break}
  }
 }
},result:()=>({hits,drive,ped})};


})(); const track=Track03({T,scene,R,level,within});
let total={cells:0,railsM:0,raisedM:0,platformM:0,skipM:0,signs:0,piers:0,vertices:0,draws:0},stored=new Set(),errors=0,contacts=0,calls=0,max=0,frames=0,seenSigns=[];
const time=performance.now();
function load(x,y,full=true,night=false){
 let pending;let ticks=0,current=performance.now();
 do{
  let t=performance.now();pending=track.update({x,y,mode:1,enabled:true,full,night});max=Math.max(max,performance.now()-t);
  assert.ok(++ticks<2000)
 }while(pending.length);
 const end=performance.now();
 for(const m of scene.children){
  if(stored.has(m.name))continue;
  const info=m.userData.info;
  stored.add(m.name);total.cells++;
  for(const k of ['railsM','raisedM','platformM','skipM','signs','piers'])total[k]+=info[k];
  total.draws+=m.children.length;
  for(const mesh of m.children){
   const g=mesh.geometry,points=g.attributes.position.array;
   check.scan(points,level,m.name); total.vertices+=g.attributes.position.count;
   assert.ok(Number.isFinite(g.boundingSphere.radius));
   assert.ok(points.every(Number.isFinite));assert.equal(g.index.count%6,0);
   for(let i=0;i<points.length;i+=3){
    if(within(points[i],-points[i+2])){contacts++;if(contacts<8)console.log('IN',m.name,...points.slice(i,i+3))}
   }
   if(mesh.material.map)seenSigns.push(m.name)
  }
 }
 frames+=ticks;calls++;
 return [ticks,+(end-current).toFixed(2)]
}
for(const {x,y,name} of R.stations){
 const t=load(x,y);
 const q=track.stats(); console.log(name,...t,q.visible,q.stations.join('/'),q.signs,q.piers,q.railsM.toFixed(0),q.raisedM.toFixed(0),q.skipM.toFixed(0));
}
for(const [k,a] of Object.entries(R.tiles))if(a[2]){
 const [i,j]=k.split(',').map(Number);if(stored.has('広域線路 '+k))continue;
 load((i+.5)*R.size,(j+.5)*R.size)
}
const {x,y}=R.stations[5];load(x,y,false,true);
const lean=track.stats();
assert.ok(scene.children.every(g=>!g.userData.ties?.visible));
track.update({x,y,mode:0,enabled:false});
assert.equal(scene.children.length,0);
track.dispose();
console.log(total,check.result(),{contacts,elapsed:performance.now()-time,frames,calls,max,lean});
assert.equal(check.result().hits,0);assert.equal(contacts,0);assert.equal(total.cells,110);assert.equal(lean.errors,0);
