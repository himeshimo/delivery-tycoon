'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const js=name=>read(name+'.js');
const [DEM,INFRA,OSM,GSI]=['dem','infra','osm','gsi'].map(n=>JSON.parse(read(n+'.json')));
const harness=[
 'const {max,min,hypot,floor,sqrt,atan2,round,abs,cos,sin}=Math,pi=Math.PI,window={},S={drive:false},staticAreas=[];',
 'const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;',
 'const dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);',
 'const unpack=f=>Array.from({length:f.length/2},(_,j)=>[f[2*j]/10,f[2*j+1]/10]);',
 js('relief17r/data'),js('relief17r/main'),
 js('terrain').split('const landscapes')[0],
 js('cuts18/main'),
 js('rail011'),
 'const T=THREE,ivory=0xe9e8e0,tau=2*pi,paint=c=>new T.Color(c),label=()=>0;',
 js('geometry').slice(js('geometry').indexOf('const scratch15=')),
 js('mobility17/motion').slice(js('mobility17/motion').indexOf('const Solid ='),js('mobility17/motion').indexOf('// app/shade.js')),
 'return {S,staticAreas,ground,roadElevation,railElevation,unpack,Cuts18,Batch,Solid,Walker}'
].join('\n');
const T=require('../src/vendor/three.min.js');
const {S,staticAreas,ground,roadElevation,railElevation,unpack,Cuts18,Batch,Solid,Walker}=new Function('DEM','INFRA','OSM','THREE',harness)(DEM,INFRA,OSM,T);
S.x=0;S.z=0;S.air=false;
function model(p,index){
 const geometry=new T.BufferGeometry;
 geometry.setAttribute("position",new T.Float32BufferAttribute(p,3));
 if(index)geometry.setIndex(index);
 const group=new T.Group;group.add(new T.Mesh(geometry));
 return group
}
function solid(group,t){
 const data=new Solid(group,()=>false);
 data.build(t.x,t.z,t.limit+5);return data
}
function terrain(t){
 const p=[],uv=[],idx=[],startX=10*Math.floor((t.x-t.limit)/10),startZ=10*Math.floor((t.z-t.limit)/10);
 const count=Math.ceil(t.limit*2/10)+3;
 for(let j=0;j<count;j++)for(let i=0;i<count;i++){
  const x=startX+i*10,z=startZ+j*10,n=p.length/3;
  p.push(x,ground(x,z)-.083,z);uv.push(i/count,j/count);
  if(i+1<count&&j+1<count)idx.push(n,n+count,n+1,n+1,n+count,n+count+1)
 }
 Cuts18.clip(p,uv,idx);
 for(let i=0;i<p.length/3;i++){
  const x=p[3*i],z=p[3*i+2];assert(Math.abs(uv[2*i]-(x-startX)/(10*count))<1e-9);
  assert(Math.abs(uv[2*i+1]-(z-startZ)/(10*count))<1e-9);
  assert(Math.abs(ground(x,z)-.083-p[3*i+1])<1e-7,'interpolated terrain edge')
 }
 return solid(model(p,idx),t)
}
const results=[];
for(const [i,t] of Cuts18.sites.entries()){
 const {from,to,a,b,point,base}=t;
 const chunk=staticAreas.find(a=>a.x===t.x&&a.z===t.z);
 const g=new Batch;chunk.fn(g);
 const skin=solid(model(g.p.take(),Array.from(g.idx.take())),t);
 const p=[];
 // Concatenate the real collision providers at successive positions.
 for(let s=from;s<to+24;s+=100)Cuts18.walls(p,...point(s));
 const proxy=model(p),hit=solid(proxy,t),land=terrain(t);
 const lanes=t.median?[-6.55,-3.22,3.22,6.55]:[-1.84,1.84];
 const meta={name:t.name,length:to-from,cover:b-a,triangles:g.idx.length/3,
   checks:0,peakGrade:0,largestStep:0,clearance:100,deckError:0,runs:[]};
 for(const v of lanes){
  let last;
  for(let u=from-1;u<to+1;u+=.25){
   const [x,z]=point(u,v),y=roadElevation(x,z),h=base(x,z);
   assert(Number.isFinite(y));
   if(last!=null){
    meta.largestStep=Math.max(meta.largestStep,Math.abs(y-last));
    if(u>from+1&&u<to-1)meta.peakGrade=Math.max(meta.peakGrade,Math.abs(y-last)*400)
   }
   last=y;
   if(u<from+.07||u>to-.07)continue;
   assert(Math.abs(y-h)<1e-5,'wrong level');
   const floor=skin.floor(x,z,y+.35);
   meta.deckError=Math.max(meta.deckError,Math.abs(floor-y-.082));
   assert(Math.abs(floor-y-.082)<.049,'missing pavement '+[t.key,u,v,floor,y]);
   const clear=Math.min(hit.ceiling(x,z,y+.32),skin.ceiling(x,z,y+.32),land.ceiling(x,z,y+.32))-y-.082;
   meta.clearance=Math.min(meta.clearance,clear);
   assert(clear>4.7,'obstruction above lane '+[t.key,u,v,clear]);
   assert.equal(hit.push(new T.Vector3(x,y+1.1,z),.84),0);
   const roof=land.floor(x,z,999);
   if(u>a+.1&&u<b-.1)assert(roof>y+5.7,'cover depth');
   if(u<a-.1||u>b+.1)assert.equal(roof,-Infinity,'uncut earth');
   meta.checks++
  }
 }
 assert(meta.peakGrade<8&&meta.largestStep<.036);
 for(const dir of [-1,1]){
  const v=dir*(t.median?-3.22:-1.84),u0=dir===1?from-1:to+1,u1=dir===1?to+1:from-1;
  const [x,z]=point(u0,v);
  const keys=new Set(['KeyW']);
  const player=new Walker(proxy,keys,roadElevation,()=>false,null);
  S.x=x;S.z=z;
  player.place(x,roadElevation(x,z),z,Math.PI/2-t.angle);player.riding=true;
  let steps=0,progress=u0,climb=0;
  while((u1-progress)*dir>0&&steps<3000){
   const [tx,tz]=point(progress+dir*6,v);
   player.yaw=player.face=Math.atan2(tx-S.x,tz-S.z);
   player.update(1/60,steps*1000/60);
   S.x=player.at.x;S.z=player.at.z;
   progress=t.u(S.x,S.z);
   assert(player.grounded&&Math.abs(player.at.y-roadElevation(S.x,S.z))<.025);
   climb=Math.max(climb,Math.abs(t.v(S.x,S.z)-t.side(progress)-v));
   steps++
  }
  assert((progress-u1)*dir>=0&&climb<.18,'drive '+[t.key,progress,climb]);
  meta.runs.push({dir,steps,metres:Math.abs(progress-u0),maxDeviation:climb});
 }
 // Entry from an upper street must not select the through level.
 for(let w=t.half+3;w>=-t.half-3;w-=.25){
  [S.x,S.z]=point(0,w);
  assert(Math.abs(roadElevation(S.x,S.z)-ground(S.x,S.z))<1e-5,'street above roof')
 }
 const [X,Z]=point(0,t.edge-.22);
 assert(hit.push(new T.Vector3(X,base(X,Z)+1.2,Z),.84)>.1,'side wall not solid');
 results.push(meta)
}
console.log(JSON.stringify(results,(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2));
