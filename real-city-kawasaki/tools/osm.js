// Original importer for DELIVERY TYCOON | REAL CITY. No third-party dependencies.
(function (root) {
'use strict';
const X0=139.5685, Y0=35.6160, SCALEX=90596, SCALEY=110950, L=1024;
const endpoint=['https://overpass.private.coffee/api/interpreter','https://maps.vk.com/osm/tools/overpass/api/interpreter'];
const bbox=[Y0-1150/SCALEY,X0-1150/SCALEX,Y0+1150/SCALEY,X0+1150/SCALEX].map(v=>v.toFixed(7)).join(',');
const query='[out:json][timeout:60][bbox:'+bbox+'];(way[highway];way[railway~"^(rail|light_rail|tram|narrow_gauge)$"];way[waterway~"^(river|stream|canal|drain|ditch|riverbank)$"];wr[natural~"^(water|wood|grassland|scrub)$"];wr[landuse~"^(forest|grass|meadow|recreation_ground|village_green)$"];wr[leisure~"^(park|garden|nature_reserve)$"];nw[railway~"^(station|halt|level_crossing|crossing)$"];node[highway=traffic_signals];node[place~"^(neighbourhood|suburb|quarter|locality|city_block|village)$"];nw[amenity~"^(restaurant|fast_food|cafe|food_court|ice_cream)$"];way[building][building!=no];);out body geom;';
const round=n=>Math.round(n*100)/100;
const xy=({lon,lat})=>[round((lon-X0)*SCALEX),round((lat-Y0)*SCALEY)];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const inside=([x,y])=>Math.abs(x)<=L&&Math.abs(y)<=L;
const meters=x=>{const m=String(x).trim().match(/^(\d+(?:\.\d+)?)\s*(?:m|metres?|meters?)?$/i);return m&&+m[1]>0?+m[1]:null};
const truthy=v=>v!=null&&!['no','false','0'].includes(v);
function clean(a){return a.filter((v,i)=>!i||!same(v,a[i-1]));}
function segment(a,b){
 let from=0,to=1;
 for(let i=0;i<2;i++){
  const d=b[i]-a[i];
  if(!d){if(Math.abs(a[i])>L)return null;continue}
  const t0=(-L-a[i])/d,t1=(L-a[i])/d;
  from=Math.max(from,Math.min(t0,t1));to=Math.min(to,Math.max(t0,t1));
 }
 if(from>=to)return null;
 return [from,to].map(t=>[round(a[0]+(b[0]-a[0])*t),round(a[1]+(b[1]-a[1])*t)]);
}
function lines(a){
 const output=[];let current;
 for(let i=1;i<a.length;i++){
  const seg=segment(a[i-1],a[i]);if(!seg||same(...seg)){current=null;continue}
  if(!current||!same(current[current.length-1],seg[0]))output.push(current=[seg[0]]);
  current.push(seg[1]);
 }
 return output.map(p=>p.flat());
}
function ring(a){
 if(a.length<4||!same(a[0],a[a.length-1]))return [];
 a=a.slice(0,-1);
 for(const axis of [0,1])for(const sign of [-1,1]){
  let out=[];
  for(let j=0;j<a.length;j++){
   let b=a[j],c=a[(j+1)%a.length],u=b[axis]*sign<=L,v=c[axis]*sign<=L;
   if(u!==v){let f=(L*sign-b[axis])/(c[axis]-b[axis]);out.push(b.map((x,i)=>round(x+f*(c[i]-x))))}
   if(v)out.push(c);
  }
  a=clean(out);
 }
 if(a.length&&same(a[0],a[a.length-1]))a.pop();
 return a.length<3?[]:a.flat();
}
function connect(members){
 const chains=members.filter(m=>m.type==='way'&&m.role!=='inner'&&m.geometry?.length&&m.geometry.every(Boolean)).map(m=>m.geometry.map(xy)),out=[];
 while(chains.length){
  let ch=chains.pop();while(!same(ch[0],ch[ch.length-1])){
   const end=ch[ch.length-1],i=chains.findIndex(c=>same(c[0],end)||same(c[c.length-1],end));
   if(i<0)break;
   const next=chains.splice(i,1)[0];if(!same(next[0],end))next.reverse();ch.push(...next.slice(1));
  }if(ch.length>=4&&same(ch[0],ch[ch.length-1]))out.push(ch);
 }
 return out;
}
function convert(raw,source='local',acquired=null){
 if(raw.remark||!Array.isArray(raw.elements))throw Error(raw.remark||'Overpass JSON に elements がありません');
 const meta={source,credit:'© OpenStreetMap contributors',license:'ODbL 1.0',terms:'https://opendatacommons.org/licenses/odbl/1-0/',acquired,osmBase:raw.osm3s?.timestamp_osm_base||null,origin:[X0,Y0],scale:[SCALEX,SCALEY],half:L,version:1,missingGeometry:0,skippedInner:0};
 const result={meta,attribution:'© OpenStreetMap contributors',license:'ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',source:'https://www.openstreetmap.org/copyright',roads:[],rails:[],areas:[],points:[],waterlines:[],buildings:[],intersections:[]};
 const nodes=new Map();
 for(const el of raw.elements){
  const t=el.tags||{},name=t['name:ja']||t.name||null,id=el.type[0]+el.id;
  const surface=t.natural==='water'||t.waterway==='riverbank'?'water':/^(wood|grassland|scrub)$/.test(t.natural)||/^(grass|meadow|forest|recreation_ground|village_green)$/.test(t.landuse)||/^(park|garden|nature_reserve)$/.test(t.leisure)?'green':null;
  if(el.type==='relation'){
   if(surface&&el.members){
    meta.skippedInner+=el.members.filter(m=>m.role==='inner').length;
    for(const ch of connect(el.members)){const p=ring(ch);if(p.length)result.areas.push({kind:surface,p,name,id})}
   }
   continue;
  }
  const geo=el.type==='node'?[el]:el.geometry;
  if(!geo?.length||!geo.every(z=>z&&Number.isFinite(z.lat)&&Number.isFinite(z.lon))){meta.missingGeometry++;continue}
  const a=geo.map(xy);
  const kind=/^(station|halt)$/.test(t.railway)?'station':/^(level_crossing|crossing)$/.test(t.railway)?'crossing':t.highway==='traffic_signals'?'signal':/^(restaurant|fast_food|cafe|food_court|ice_cream)$/.test(t.amenity)?'food':t.place?'place':null;
  if(kind){
   const center=[0,1].map(i=>{let lo=Infinity,hi=-Infinity;for(const z of a){lo=Math.min(lo,z[i]);hi=Math.max(hi,z[i])}return round((lo+hi)/2)});
   if(inside(center))result.points.push({x:center[0],y:center[1],kind,name,id,position:el.type==='node'?'node':'bbox-center'});
  }
  if(el.type!=='way')continue;
  if(surface||t.building){
   const p=ring(a);
   if(p.length&&surface)result.areas.push({kind:surface,p,name,id});
   if(p.length&&t.building&&t.building!=='no')result.buildings.push([meters(t.height),p,t['building:use']||null]);
  }
  const road=t.highway&&!/^(construction|proposed|abandoned|razed|platform|services|rest_area|elevator|bus_stop)$/.test(t.highway)&&t.area!=='yes';
  const track=/^(rail|light_rail|tram|narrow_gauge)$/.test(t.railway),water=/^(river|stream|canal|drain|ditch)$/.test(t.waterway);
  if(!road&&!track&&!water)continue;
  const common={id,name,bridge:truthy(t.bridge),tunnel:truthy(t.tunnel),layer:t.layer!=null&&Number.isFinite(+t.layer)?+t.layer:null};
  for(const p of lines(a)){
   if(road)result.roads.push({...common,p,kind:t.highway,width:meters(t.width),widthTag:t.width||null,oneway:t.oneway||null,access:t.access||null,motor_vehicle:t.motor_vehicle||null});
   if(track)result.rails.push({...common,p,kind:t.railway});
   if(water)result.waterlines.push({...common,p,kind:t.waterway,width:meters(t.width)});
  }
  if(road&&el.nodes?.length===a.length)el.nodes.forEach((nid,i)=>{
   if(!inside(a[i]))return;
   const n=nodes.get(nid)||{id:'n'+nid,x:a[i][0],y:a[i][1],ways:new Set(),degree:0};n.ways.add(id);n.degree+=(i===0||i===a.length-1?1:2);nodes.set(nid,n);
  });
 }
 for(const n of nodes.values())if(n.degree>=3&&n.ways.size>=2)result.intersections.push({...n,ways:[...n.ways]});
 return result;
}
async function download(progress=()=>{},getRaw=false){
 let errors=[];
 for(const url of endpoint){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),85000);
  try{
   progress('地物を取得中　'+new URL(url).host);
   const response=await fetch(url+'?data='+encodeURIComponent(query),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const text=await response.text();progress('変換中　'+(text.length/1e6).toFixed(1)+' M文字');
   const raw=JSON.parse(text),acquired=new Date().toISOString(),data=convert(raw,url,acquired);
   if(!data.roads.length||!data.rails.length)throw Error('道路または鉄道が空です');
   if(getRaw)return {data,raw:text};
   return data;
  }catch(e){const message=new URL(url).host+'  '+e.message;errors.push(message);progress(message)}
  finally{clearTimeout(timeout)}
 }
 throw Error(errors.join('\n'));
}
root.RealOSM={download,convert,query,endpoint};
if(typeof module!=='undefined'){
 module.exports=root.RealOSM;
 if(typeof require==='function'&&require.main===module){
  (async()=>{
   const fs=require('node:fs'),path=require('node:path'),base=path.resolve(__dirname,'..'),src=path.resolve(base,'sources/osm-overpass.json'),out=path.resolve(base,'data/osm.json');
   fs.mkdirSync(path.dirname(src),{recursive:true});fs.mkdirSync(path.dirname(out),{recursive:true});
   let data;
   if(process.argv[2]&&process.argv[2]!=='--refresh'){
    const f=path.resolve(process.argv[2]);
    data=convert(JSON.parse(fs.readFileSync(f,'utf8')),path.basename(f));
   }else if(fs.existsSync(src)&&process.argv[2]!=='--refresh'){
    const stamp=fs.existsSync(src+'.meta')?JSON.parse(fs.readFileSync(src+'.meta','utf8')):{};
    data=convert(JSON.parse(fs.readFileSync(src,'utf8')),stamp.source,stamp.acquired);
   }else{
    const d=await download(console.log,true);data=d.data;fs.writeFileSync(src,d.raw);fs.writeFileSync(src+'.meta',JSON.stringify(data.meta));
   }
   if(!data.roads.length||!data.rails.length)throw Error('道路または鉄道が空です');
   fs.writeFileSync(out,JSON.stringify(data));console.log(out,fs.statSync(out).size,'bytes',data.meta);
  })().catch(e=>{console.error(e.message);process.exitCode=1});
 }
}
})(globalThis);
