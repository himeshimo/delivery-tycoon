// Shared source-to-runtime conversion. Preserves source features in independent layers.
(function(root){
'use strict';
const hypot=Math.hypot,L=1024,N=512;
const key=(x,y,cols=4)=>Math.min(cols-1,Math.max(0,Math.floor((x+L)/N)))+cols*Math.min(3,Math.max(0,Math.floor((y+L)/N)));
function nearest(roads,x,y,fn=()=>true){
 let best={d:Infinity};
 roads.forEach((road,id)=>{
  if(!fn(road))return;
  const p=road.p;
  for(let i=2;i<p.length;i+=2){
   let a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1))),X=a+t*u,Y=b+t*v,d=hypot(X-x,Y-y);
   if(d<best.d)best={id,i,x:X,y:Y,d,angle:Math.atan2(u,v)}
  }
 });return best
}
const drivable=r=>/^(primary|secondary|tertiary|trunk|residential|unclassified|living_street|road)$/.test(r.kind)&&!r.tunnel&&!r.bridge&&!['private','no'].includes(r.access)&&!['private','no'].includes(r.motor_vehicle);
function heightFn(d){
 let {n,step,heights:h}=d;
 return (x,y)=>{
  const u=Math.min(n-1,Math.max(0,(x+L)/step)),v=Math.min((d.ny||n)-1,Math.max(0,(y+L)/step)),i=Math.min(n-2,u|0),j=Math.min((d.ny||n)-2,v|0),k=j*n+i,a=u-i,b=v-j;
  return a+b<=1?h[k]*(1-a-b)+h[k+1]*a+h[k+n]*b:h[k+n+1]*(a+b-1)+h[k+n]*(1-a)+h[k+1]*(1-b)
 }
}
function route(roads,stations){
 // Shortest path on the shared vertices of OSM ways. Not suitable for navigation.
 let edges=new Map, pmap=new Map;
 for(let [index,r] of roads.entries()){
  if(!drivable(r))continue;
  let p=r.p;
  for(let i=2;i<p.length;i+=2){
   let a=p.slice(i-2,i),b=p.slice(i,i+2),d=hypot(a[0]-b[0],a[1]-b[1]);
   if(!d)continue;
   const add=(u,v)=>{let k=u.join(',');pmap.set(k,u);if(!edges.has(k))edges.set(k,[]);edges.get(k).push([v.join(','),d,index])};
   if(r.oneway!=='-1')add(a,b);if(!['yes','1','true'].includes(r.oneway))add(b,a)
  }
 }
 if(!edges.size)throw Error('走行候補の道路がありません');
 const ends=stations.length>=2?stations:[{x:-400,y:-50},{x:100,y:500}];
 const distance=(k,t)=>hypot(pmap.get(k)[0]-t.x,pmap.get(k)[1]-t.y);
 const keys=Array.from(edges.keys()).sort((a,b)=>distance(a,ends[0])-distance(b,ends[0]));
 let longest=null;
 for(let src of keys.slice(0,60)){
  let costs=new Map([[src,0]]),q=[src],parent=new Map,dist=Infinity,target=src;
  while(q.length){
   let u=q.pop();let delta=distance(u,ends[1]);if(delta<dist){dist=delta;target=u}
   for(let [v,w,id] of edges.get(u)||[]){
    if(!pmap.has(v))continue;
    let next=costs.get(u)+w;
    if(next<(costs.get(v)??Infinity)){costs.set(v,next);parent.set(v,[u,id]);q.push(v)}
   }
  }
  let path=[],ids=[],k=target;
  while(k){path.push(pmap.get(k));if(k===src)break;ids.push(parent.get(k)[1]);k=parent.get(k)[0]}
  let out={p:path.reverse().flat(),ids:ids.reverse(),distance:costs.get(target),destinationOffset:dist,originOffset:distance(src,ends[0])};
  if(!longest||dist<longest.destinationOffset)longest=out;
  if(dist<90&&path.length>1)break
 }
 if(longest.p.length<4)throw Error('連結した道路がありません');return longest
}
function prepare(osm,dem,pl){
 if(!osm?.roads?.length||!dem?.heights||dem.heights.length!==dem.n*(dem.ny||dem.n)||dem.heights.some(v=>!Number.isFinite(v)))throw Error('道路または地形が不足しています。');
 let pts=osm.points,stations=[];
 for(let name of ['向ヶ丘遊園','登戸']){
  let s=pts.find(p=>p.kind==='station'&&p.name?.replace(/駅$/,'').replace('ケ','ヶ')===name);
  if(s)stations.push(s)
 }
 let buildings=pl?.buildings?.length?pl.buildings:osm.buildings;
 if(!buildings?.length)throw Error('建物の外形がありません');
 const cols=(dem.n-1)/64,chunks=Array.from({length:4*cols},()=>[]);
 for(const b of buildings){
  let p=b[1],x=0,y=0;for(let i=0;i<p.length;i+=2){x+=p[i];y+=p[i+1]}
  chunks[key(x*2/p.length,y*2/p.length,cols)].push(b)
 }
 const get=heightFn(dem);
 let rises=[],homes=[],main=[];
 for(let [id,r] of osm.roads.entries()){
  if(!drivable(r))continue;
  let p=r.p,len=0;
  for(let i=2;i<p.length;i+=2){
   let x=p[i-2],y=p[i-1],X=p[i],Y=p[i+1],d=hypot(x-X,y-Y);len+=d;
   let dz=get(X,Y)-get(x,y);
   if(d>=14&&d<=140&&Math.abs(dz/d)<.22&&Math.max(Math.abs(x),Math.abs(y))<951)rises.push({x:dz>=0?x:X,y:dz>=0?y:Y,angle:Math.atan2(X-x,Y-y)+(dz<0?Math.PI:0),grade:Math.abs(dz/d),id,delta:Math.abs(dz),length:d});
  }
  let i=Math.floor(p.length/4)*2;let spot={x:p[i],y:p[i+1],angle:Math.atan2(p[i]-p[i-2],p[i+1]-p[i-1]),id,len};
  if(Math.max(Math.abs(spot.x),Math.abs(spot.y))>810)continue;
  if(r.kind==='residential')homes.push(spot);
  if(/^(trunk|primary|secondary)$/.test(r.kind))main.push(spot)
 }
 const byLen=(a,b)=>b.len-a.len;
 const bestSlope=rises.sort((a,b)=>b.delta-a.delta)[0];
 const views=[{x:0,y:0,name:'街全体',angle:-.32,range:1870},...stations.slice().reverse().map(s=>({...nearest(osm.roads,s.x,s.y,drivable),name:s.name.replace(/駅$/,'')+'駅',range:555})),
 ...[['住宅街',homes.sort(byLen)[0]],['幹線道路',main.sort(byLen)[0]],['坂道',bestSlope]].filter(i=>i[1]).map(([name,v])=>({...v,name,range:370}))];
 let stats={buildings:buildings.length,knownH:buildings.filter(b=>b[0]>0).length,knownUse:buildings.filter(b=>b[2]!=null).length,taggedWidth:osm.roads.filter(r=>r.width).length,roads:osm.roads.length,rails:osm.rails.length,water:osm.areas.filter(a=>a.kind==='water').length,green:osm.areas.filter(a=>a.kind==='green').length,intersections:osm.intersections.length,points:Object.fromEntries(['station','place','food','signal','crossing'].map(k=>[k,pts.filter(p=>p.kind===k).length])),zmin:Math.min(...dem.heights),zmax:Math.max(...dem.heights),cells:chunks.map(c=>c.length)};
 const {buildings:ignored,...rest}=osm;
 const core={osm:rest,dem,plateau:pl?.metadata||null,stats,views,stations,route:route(osm.roads,stations)};
 return {core,chunks,cols}
}
root.Geo={prepare,heightFn,nearest,drivable,key};
if(typeof module!=='undefined')module.exports=root.Geo
})(globalThis)
