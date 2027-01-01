// Build deterministic demonstration routes on shared OSM nodes. Never join by proximity.
'use strict';
require('../engine/region-data.js');
const {roads}=require('../data/osm.json'),fs=require('fs'),{hypot}=Math;
const graph=new Map();
function node(x,y){
 const id=Math.round(x*100)+','+Math.round(y*100);
 if(!graph.has(id))graph.set(id,{x,y,arcs:[],id});
 return graph.get(id)
}
function way(a,one,w){
 let from=node(a[0],a[1]);
 for(let i=2;i<a.length;i+=2){
  const to=node(a[i],a[i+1]);
  if(from===to)continue;
  const meters=hypot(to.x-from.x,to.y-from.y);
  const cost=meters*(1+Math.max(0,6.7-w)*.19);
  from.arcs.push([to,cost,meters]);
  if(!one)to.arcs.push([from,cost,meters]);
  from=to
 }
}
const avoid=require('../engine/excluded03.json');
const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(require.resolve('../engine/region-data.js'),'utf8').replaceAll('\r\n','\n')).digest('hex');
if(hash!==avoid.source)throw Error('Regional data changed. Run node tools/conflicts03.cjs --refresh before generating routes.');
const forbidden=new Set(avoid.roads);
for(const [i,[width,p,k,one]] of Region03.roads.entries())if(k&&width>=2.7&&!forbidden.has(i))way(p,one,width);
for(const r of roads)if(/^(primary|secondary|tertiary|trunk|residential|unclassified|living_street|road)$/.test(r.kind)&&!r.tunnel&&!['private','no'].includes(r.access)&&!['private','no'].includes(r.motor_vehicle))way(r.p,r.oneway==='yes',+r.width||5);
const points=Region03.stations.concat([{name:'長沢',x:-2546.62,y:-1747.37},{name:'菅生',x:-1224.81,y:-2001.28},{name:'菅生ケ丘',x:-2273.04,y:-2174.31}]);
const goals=['宿河原','久地','津田山','武蔵溝ノ口','武蔵新城','武蔵中原','武蔵小杉','向河原','平間','鹿島田','矢向','尻手','川崎','尻手','読売ランド前','新百合ヶ丘','百合ヶ丘','生田','百合ヶ丘','登戸','菅生','長沢','菅生'];
function trip(s,t){
 const dist=(v,w)=>hypot(v.x-w.x,v.y-w.y);
 let end=null,min=Infinity;
 const q=[],best=new Map;
 function add(v,score,prev,len){
  if(best.get(v)?.score<=score)return;
  const state={v,score,prev,len,rank:score+dist(v,t)};
  best.set(v,state);
  let l=0,r=q.length;
  while(l<r){const m=(l+r)>>1;if(q[m].rank<state.rank)r=m;else l=m+1}
  q.splice(l,0,state)
 }
 for(const v of graph.values())if(dist(v,s)<220)add(v,dist(v,s)*7,null,0);
 while(q.length){
  const state=q.pop(),{v,len,score}=state;
  if(state.rank>min)break;
  if(best.get(v)!==state)continue;
  const cost=score+dist(v,t)*7;
  if(len>360&&cost<min){min=cost;end=state}
  for(const [to,c,d] of v.arcs)add(to,score+c,state,len+d)
 }
 if(!end)throw Error(s.name+' no route');
 const p=[];
 for(let a=end;a;a=a.prev)p.push(a.v.y,a.v.x);
 p.reverse();
 const miss=Math.round(dist(t,end.v));
 console.log(s.name,t.name,Math.round(end.len),miss);
 return {name:s.name,x:s.x,y:s.y,to:t.name,miss,meters:Math.round(end.len),p}
}
const routes=points.map((s,i)=>trip(s,points.find(q=>q.name===goals[i])));
fs.writeFileSync('engine/trips03.js',"// tools/trips03.cjs · © OpenStreetMap contributors, ODbL 1.0\nwindow.Trips03="+JSON.stringify(routes)+";\n");
