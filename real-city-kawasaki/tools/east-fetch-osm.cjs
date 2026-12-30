// Shift the converter frame exactly 1,536 m east, restore world coordinates
// in the result. The 0.2.1 importer and old data are left untouched.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const OSM=require('./osm.js');
const root=path.resolve(__dirname,'..'),cache=path.join(root,'work/east-cache');
const raw=JSON.parse(fs.readFileSync(path.join(cache,'osm.json')));
const meta=JSON.parse(fs.readFileSync(path.join(cache,'osm.meta')));
const dx=1536,metres=a=>Math.round(a*100)/100;
const toWorld=p=>p.map((v,i)=>i%2?v:metres(v+dx));
const shift=p=>{if(p?.lon!==undefined)p.lon-=dx/90596};
for(const el of raw.elements){
 shift(el);el.geometry?.forEach(shift);
 for(const m of el.members||[]){shift(m);m.geometry?.forEach(shift)}
}
const d=OSM.convert(raw,meta.source,meta.acquired);
const source=new Map(raw.elements.map(e=>[e.type[0]+e.id,e]));
const want=(t,names)=>Object.fromEntries(names.filter(k=>t?.[k]!=null).map(k=>[k,t[k]]));
for(const a of d.roads)Object.assign(a,want(source.get(a.id).tags,['lanes','maxspeed','ref','surface','junction','sidewalk','cycleway','footway','crossing']));
for(const a of d.rails)Object.assign(a,want(source.get(a.id).tags,['service','operator','ref','usage','tracks']));
for(const a of d.points)Object.assign(a,want(source.get(a.id).tags,['operator','ref','brand','branch']));
function inside(p,x,y){
 let isIn=false;
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
  if((p[i+1]>y)!==(p[j+1]>y)&& x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])isIn=!isIn;
 return isIn
}
let holes=0;
for(const rel of raw.elements.filter(e=>e.type==='relation')){
 const members=rel.members.filter(m=>m.role==='inner').map(m=>({...m,role:'outer'}));
 if(!members.length)continue;
 for(const h of OSM.convert({elements:[{...rel,members}]}).areas){
  const p=d.areas.filter(a=>a.id===h.id && h.p.some((x,i,z)=>i%2===0 && inside(a.p,x,z[i+1])));
  if(p.length===1){(p[0].holes??=[]).push(h.p);holes++}
 }
}
d.meta.innerMembersBeforeClipping=d.meta.skippedInner;delete d.meta.skippedInner;delete d.meta.half;
Object.assign(d.meta,meta,{elements:raw.elements.length,holesInBounds:holes,clip:[512,-1024,2560,1024],coverage:[900,-1024,2048,1024]});
for(const l of [d.roads,d.rails,d.waterlines,d.areas])for(const a of l){a.p=toWorld(a.p);if(a.holes)a.holes=a.holes.map(toWorld)}
for(const l of [d.points,d.intersections])for(const p of l)p.x=metres(p.x+dx);
for(const b of d.buildings)b[1]=toWorld(b[1]);
const xy=p=>[metres((p.lon-139.5685)*90596+dx),metres((p.lat-35.616)*110950)];
d.platforms=[];d.facilities=[];d.nodes=[];d.restrictions=[];
for(const el of raw.elements){
 const t=el.tags;if(!t)continue;
 const p=el.type==='node'?[xy(el)]:(el.geometry||[]).map(xy), id=el.type[0]+el.id;
 if(t.type==='restriction'){
  d.restrictions.push({id,restriction:t.restriction,roles:el.members.map(m=>[m.type[0]+m.ref,m.role])});continue
 }
 if(!p.length)continue;
 const x=metres((Math.min(...p.map(a=>a[0]))+Math.max(...p.map(a=>a[0])))/2),y=metres((Math.min(...p.map(a=>a[1]))+Math.max(...p.map(a=>a[1])))/2);
 if(y<-1024||y>1024||x<512||x>2560)continue;
 if(t.railway==='platform'||t.public_transport==='platform')d.platforms.push({id,x,y,p:p.flat(),...want(t,['railway','name','operator','ref','train','highway','bus','local_ref'])});
 if(t.shop||t.amenity)d.facilities.push({id,x,y,position:p.length===1?'node':'bbox-center',...want(t,['name','name:ja','shop','amenity','brand','branch','operator','level','building:levels'])});
 if(el.type==='node'&&['crossing','stop','give_way','street_lamp','traffic_mirror'].includes(t.highway))d.nodes.push([el.id,x,y,want(t,['highway','crossing','crossing:markings','crossing:island','tactile_paving','bicycle','kerb'])]);
}
const station=d.points.find(a=>a.name==='宿河原'&&a.kind==='station');assert(station);
console.log(station,Object.fromEntries(Object.entries(d).filter(([k,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length])));
fs.writeFileSync(path.join(root,'data/east-osm.json'),JSON.stringify(d));
