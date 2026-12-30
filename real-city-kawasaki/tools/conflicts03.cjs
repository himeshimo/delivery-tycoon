// Measure overlap of line interiors with the retained Region03 footprints.
// Run from the Kawasaki module: node tools/conflicts03.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.join(root,'work','v03');
require('../engine/region-data.js');
global.window=globalThis;
require('../engine/trips03.js');
const R=Region03,{origin:[lon,lat],scale:[sx,sy]}=require('../data/osm.json').meta;
const {min,max,abs,floor,hypot}=Math,S=R.size,F=64,EPS=1e-8;
const fmt=n=>+n.toFixed(4);
const pt=(x,y)=>({x:fmt(x),y:fmt(y),lon:+(lon+x/sx).toFixed(7),lat:+(lat+y/sy).toFixed(7)});
const cross=(x,y,u,v)=>x*v-y*u;
const clamp=t=>max(0,min(t,1));

// Strict polygon interior. Walking along a wall or merely touching a vertex
// contributes no length. Coordinates are planar metres, +x east and +y north.
function inside(p,x,y){
 let odd=false;
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  const ax=p[j],ay=p[j+1],bx=p[i],by=p[i+1];
  if(x>=min(ax,bx)-EPS&&x<=max(ax,bx)+EPS&&y>=min(ay,by)-EPS&&y<=max(ay,by)+EPS&&
   abs(cross(x-ax,y-ay,bx-ax,by-ay))<=EPS*max(1,hypot(bx-ax,by-ay)))return false;
  if((ay>y)!==(by>y)&&x<ax+(bx-ax)*(y-ay)/(by-ay))odd=!odd
 }
 return odd
}
function cut(p,x,y,dx,dy){
 const knots=[0,1],len2=dx*dx+dy*dy;
 if(!len2)return [];
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
  const a=p[j]-x,b=p[j+1]-y,u=p[i]-p[j],v=p[i+1]-p[j+1],d=cross(dx,dy,u,v);
  if(abs(d)>EPS){
   const t=cross(a,b,u,v)/d,r=cross(a,b,dx,dy)/d;
   if(t>0&&t<1&&r>=-EPS&&r<=1+EPS)knots.push(t)
  }else if(abs(cross(a,b,dx,dy))<=EPS){
   knots.push(clamp((a*dx+b*dy)/len2),clamp(((a+u)*dx+(b+v)*dy)/len2))
  }
 }
 knots.sort((a,b)=>a-b);
 const result=[];
 for(let i=1;i<knots.length;i++){
  const a=knots[i-1],b=knots[i],t=(a+b)/2;
  if(b-a>1e-11&&inside(p,x+t*dx,y+t*dy))result.push([a,b])
 }
 return result
}
const square=[0,0,4,0,4,4,0,4];
assert.deepEqual(cut(square,-2,2,8,0),[[.25,.75]]);
assert.deepEqual(cut(square,2,1,0,1),[[0,1]]);
assert.deepEqual(cut(square,-1,0,7,0),[]);
assert.deepEqual(cut(square,-1,1,2,-2),[]);
assert.deepEqual(cut([0,0,6,0,6,4,4,4,4,1,2,1,2,4,0,4],-1,2,8,0),[[.125,.375],[.625,.875]]);

// Footprints are stored by home tile. Verify once that the 3 x 3 search
// neighbourhood covers every vertex. A second 64 m index limits edge tests.
let nBuildings=0;
const tiles=new Map(),key=(a,b)=>a*65536+b;
for(const id of Object.keys(R.tiles)){
 const [i,j]=id.split(',').map(Number),bins=new Map();
 tiles.set(key(i,j),bins);
 const buildings=R.load(i,j).buildings;
 for(let index=0;index<buildings.length;index++){
  const [height,p,kind]=buildings[index];
  if(p.length<6)continue;
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(let j=0;j<p.length;j+=2){l=min(l,p[j]);r=max(r,p[j]);b=min(b,p[j+1]);t=max(t,p[j+1])}
  assert(l>=(i-1)*S&&r<(i+2)*S&&b>=(j-1)*S&&t<(j+2)*S,'3x3 search too small for '+id);
  const house={id:id+'/'+index,height,kind,p,l,r,b,t,seen:-1};
  nBuildings++;
  for(let a=floor(l/F);a<=floor(r/F);a++)for(let z=floor(b/F);z<=floor(t/F);z++){
   const k=key(a,z);
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(house)
  }
 }
}
let serial=0;
function intersect(x,y,X,Y){
 const l=min(x,X),r=max(x,X),b=min(y,Y),t=max(y,Y),spans=[];
 serial++;
 for(let i=floor(l/S)-1;i<=floor(r/S)+1;i++)for(let j=floor(b/S)-1;j<=floor(t/S)+1;j++){
  const bins=tiles.get(key(i,j));
  if(!bins)continue;
  for(let a=floor(l/F);a<=floor(r/F);a++)for(let z=floor(b/F);z<=floor(t/F);z++){
   const items=bins.get(key(a,z));
   if(!items)continue;
   for(const h of items){
    if(h.seen===serial||h.r<=l||h.l>=r||h.t<=b||h.b>=t)continue;
    h.seen=serial;
    for(const [u,v] of cut(h.p,x,y,X-x,Y-y))spans.push({u,v,h})
   }
  }
 }
 return spans.sort((a,b)=>a.u-b.u)
}
const segment=(x,y,X,Y)=>x<X||x===X&&y<Y?[x,y,X,Y].join(','):[X,Y,x,y].join(',');
const network=new Map();
for(const [i,[width,p,kind,one,lanes,bridge]] of R.roads.entries()){
 for(let j=2;j<p.length;j+=2){
  const k=segment(p[j-2],p[j-1],p[j],p[j+1]);
  if(!network.has(k)||bridge)network.set(k,{index:i,kind,width,bridge:!!bridge})
 }
}
function measure(p,road){
 let meters=0,overlap=0,wide=0,bridge=0;
 const houses=new Set(),runs=[];
 for(let i=2;i<p.length;i+=2){
  const x=p[i-2],y=p[i-1],X=p[i],Y=p[i+1],dx=X-x,dy=Y-y,length=hypot(dx,dy);
  if(!length)continue;
  const edge=road||network.get(segment(x,y,X,Y));
  if(edge)wide+=length;
  const at=t=>pt(x+t*dx,y+t*dy);
  for(const {u,v,h} of intersect(x,y,X,Y)){
   const start=meters+length*u,end=meters+length*v,last=runs.at(-1);
   const hInfo={id:h.id,height:h.height,kind:h.kind};
   houses.add(h.id);
   const extra=last&&start<=last.end+EPS?max(0,end-last.end):end-start;
   overlap+=extra;
   if(edge?.bridge)bridge+=extra;
   if(last&&start<=last.end+EPS){
    if(end>last.end){last.end=end;last.exit=at(v)}
    if(!last.houses.some(b=>b.id===h.id))last.houses.push(hInfo);
    if(edge&&!last.roads.includes(edge.index))last.roads.push(edge.index);
    last.bridge||=!!edge?.bridge
   }else runs.push({start,end,entry:at(u),exit:at(v),houses:[hInfo],roads:edge?[edge.index]:[],bridge:!!edge?.bridge})
  }
  meters+=length
 }
 const hits=runs.map(({start,end,...v})=>({fromM:fmt(start),toM:fmt(end),lengthM:fmt(end-start),...v}));
 assert(abs(overlap-runs.reduce((sum,v)=>sum+v.end-v.start,0))<.0001);
 return {meters,wide,overlap,bridge,hits,buildings:houses.size}
}
const groups={};
function add(name,metrics){
 const a=groups[name]??={lines:0,meters:0,affected:0,crossings:0,overlap:0,bridge:0,wide:0};
 a.lines++;if(metrics.overlap>0)a.affected++;
 a.crossings+=metrics.hits.length;
 for(const k of ['meters','wide','overlap','bridge'])a[k]+=metrics[k]
}
function summary(a){
 const {meters,wide,overlap,bridge,...rest}=a;
 return {...rest,meters:fmt(meters),onRegion03M:fmt(wide),overlapM:fmt(overlap),overlapPct:fmt(100*overlap/meters),bridgeOverlapM:fmt(bridge)}
}
const trips=Trips03.map(({name,to,p},index)=>{
 const m=measure(p);
 add('tours',m);
 return {index,name,to,...summary(m)}
});
const issues=[];
for(const [index,[width,p,kind,one,lanes,bridge]] of R.roads.entries()){
 const m=measure(p,{index,kind,width,bridge:!!bridge});
 add('roads',m);
 add(kind?'vehicleRoads':'otherPaths',m);
 if(m.overlap>0)issues.push({index,kind,width,bridge:!!bridge,...summary(m)})
}
issues.sort((a,b)=>b.overlapM-a.overlapM);
const sourceHash=file=>createHash('sha256').update(fs.readFileSync(path.join(root,'engine',file))).digest('hex');
const result={
 method:'線分と外周の交点で分割し、厳密な内部区間の和集合を路線距離で計測。辺に沿うだけの区間と点接触は0 m。平面上の走行中心線のみ。高架・駅庇・アーケードを除外しない。',
 limitations:[
  '旧版のコア建物は対象外。登戸中心などRegion03の建物がない区間は、数値が0でも無干渉を示さない。onRegion03Mは広域道路の線分と両端が一致した距離。',
  '車道幅、車体の張り出し、建物の開口、高低差・階層、地物の更新時期を考慮しないため実際の衝突距離ではない。',
  '道路ごと・ツアーごとに集計。逆向きツアーや別路線の共有区間は各路線に計上。bridgeOverlapMは該当する道路レコードに橋属性がある部分の参考値。',
  '位置は川崎版の局所座標 x 東・y 北（m）と近似経緯度。建物IDはタイルi,j/配列添字。道路はRegion03.roadsの0始まり添字。'
 ],
 source:{'region-data.js':sourceHash('region-data.js'),'trips03.js':sourceHash('trips03.js')},
 tileSizeM:S,tiles:tiles.size,buildings:nBuildings,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,summary(v)])),trips,issues
};
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'conflicts.json'),JSON.stringify(result,null,2)+'\n');
if(process.argv.includes('--refresh')){
 const source=createHash('sha256').update(fs.readFileSync(path.join(root,'engine/region-data.js'),'utf8').replaceAll('\r\n','\n')).digest('hex');
 const roads=issues.filter(r=>r.kind).map(r=>r.index).sort((a,b)=>a-b);
 fs.writeFileSync(path.join(root,'engine/excluded03.json'),JSON.stringify({source,roads})+'\n')
}
console.log(result.groups);
console.table(trips.map(({name,to,meters,onRegion03M,overlapM,hits})=>({name,to,meters,onRegion03M,overlapM,crossings:hits.length})));
