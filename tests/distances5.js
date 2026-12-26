'use strict';
// Reproduce: node tests/distances5.js > tests/results/distances5.json
// No changes to archived builds. All averages are matched by seed, place and
// time. Offer rates exclude player decisions, quest payouts and time on jobs.
const assert=require('node:assert/strict');
function engine(version){
 const root=version===4?'../reference/DeliveryTycoon-0.4/src/':'../src/';
 for(const mod of ['base','market','life','traffic','events','game'])require(root+mod+'.js');
 if(version===5)require(root+'special.js');
 assert.equal(globalThis.DT.config.version,version);
 return globalThis.DT;
}
const old=engine(4),next=engine(5);
const seeds=[77123,334455,8812],hours=[8,12,15,19,23];
const quick=process.argv.includes('--quick'),days=quick?7:42,stride=11;
const round=x=>+x.toFixed(3);
const sum=a=>a.reduce((x,y)=>x+y,0);
const avg=a=>sum(a)/Math.max(1,a.length);
const pct=(a,b)=>round(100*a/Math.max(b,1));
const center=z=>z*9+4;
const far=z=>z===0||z===8;
const city=z=>[2,3,6].includes(z);
const pair=(a,b)=>Math.min(a,b)*10+Math.max(a,b);
const ring=new Set([12,14,15,25,26,45,47,56,57,67]);
const neighbor=(z,w)=>ring.has(pair(z,w))||[23,36].includes(pair(z,w));
function stats(a){
 const v=a.slice().sort((x,y)=>x-y);
 const q=f=>round(v[Math.floor(f*(v.length-1))]||0);
 return {n:v.length,mean:round(avg(v)),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99)};
}
function rider(D,seed,hour,rain=0,v=2){
 const s=D.game.create(seed);
 s.minute=s.t=hour*60;
 s.vehicle=v;s.owned=[...new Set([...s.owned,v])];
 D.market.weather(s,rain);
 return s;
}
function send(D,s,a,v){assert.ok(D.game.act(s,a,v),a+' @'+s.t)}
function depart(D,s,z){
 send(D,s,'depart',z);
 if(s.prompt)send(D,s,'resolve','push');
}
function geography(D){
 const T=D.traffic;
 const groups={localShop:[],ring:[],adjacent:[],separateHub:[],remote:[],outerPair:[]};
 const pairs={},byWeather={};
 for(const seed of seeds)for(const hour of hours)for(const rain of [0,2]){
  const s=rider(D,seed,hour,rain),label=rain?'rain':'dry';
  const bins=byWeather[label]??=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]));
  function add(k,x){bins[k].push(x);if(!rain)groups[k].push(x)}
  for(const shop of D.market.stores){
   const from=center(shop.z);
   if(shop.node!==from&&D.market.isOpen(s,shop))add('localShop',T.path(s,from,shop.node).km);
  }
  for(let z=0;z<9;z++)for(let w=z+1;w<9;w++){
   const r=T.path(s,center(z),center(w));
   assert.ok(r.minutes>0&&r.km>0&&r.nodes.length>1);
   if(!rain)(pairs[z+'-'+w]??=[]).push(r.km);
   if(ring.has(pair(z,w)))add('ring',r.km);
   if(far(z)&&far(w))add('outerPair',r.km);
   else if(far(z)||far(w))add('remote',r.km);
   else if(neighbor(z,w))add('adjacent',r.km);
   else if(city(z)||city(w))add('separateHub',r.km);
  }
 }
 const pack=o=>Object.fromEntries(Object.entries(o).map(([k,a])=>[k,stats(a)]));
 return {nodes:D.nodes.length,edges:D.edges.length,stores:D.market.stores.length,
   dry:pack(groups),rain:pack(byWeather.rain),dryPairKilometers:pack(pairs)};
}
console.log(JSON.stringify({unit:"km",before:geography(old),after:geography(next)},null,2));
