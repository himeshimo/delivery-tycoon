'use strict';
const assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game','missions','practice','assessment'])require('../src/'+n+'.js');
const D=globalThis.DT,G=D.game,M=D.market,H=D.living;
const act=(s,k,v)=>{if(!G.act(s,k,v))throw Error([s.t,k,v])};
const E=D.events;
function probe(band,elapsed){
 const store=M.stores.find(x=>x.prep>=6),read=M.read;
 let ready=0;
 try{
  M.read=()=>({demand:1,peakName:band});
  for(let seed=1;seed<=1200;seed++){
   const s={rng:seed,t:750,day:0,cash:2000,logs:[],gear:[],weekCounts:[4,3,0,1],mind:20,motivation:60};
   E.init(s);
   const o={id:1,store:store.id,prep:6,pay:330,acceptedAt:s.t-elapsed};
   const b={type:'pickup',node:store.node,store:store.id,ids:[1],wait:6,spent:0};
   s.job={p:0,orders:[o],start:o.acceptedAt};s.steps=[b];
   E.arrive(s,b,o);if(b.remaining===1)ready++;
  }
 }finally{M.read=read}
 return ready/1200;
}
const idle=probe('アイドルタイム',6),lunch=probe('昼ピーク',6);
assert.ok(idle>.92&&idle<1&&idle>lunch+.19&&idle>probe('アイドルタイム',1));
assert.equal(probe('夜ピーク',6),lunch);
const fs=require('node:fs');
const [a,b]=[6,7].map(n=>JSON.parse(fs.readFileSync(__dirname+'/results/study'+n+'-56.json')));
assert.deepEqual(a.seeds,b.seeds);
for(const band of ['昼ピーク','夜ピーク','アイドルタイム']){
 const [baseline,rate]=[a,b].map(d=>{const rows=d.picks.filter(x=>x[0]===band);return rows.filter(x=>x[1]>0).length/rows.length});
 if(band==='アイドルタイム')assert.ok(rate<baseline*.65);
 else assert.ok(Math.abs(rate-baseline)<.06);
}
assert.ok(b.summary[2].goalWeeks<a.summary[2].goalWeeks&&b.summary[2].goalWeeks>12);
assert.ok(b.summary[5].sat>b.summary[2].sat&&b.summary[7].hourly>b.summary[2].hourly);
assert.ok(b.prices.some(x=>x[2]>=45)&&b.prices.some(x=>x[3]&&x[2]<=2));
const days=new Map();
for(const [seed,day,m,surge,freq,price] of b.observed){
 if(day>=56||m<1020||m>=1260)continue;
 const key=seed+'-'+day;if(!days.has(key))days.set(key,[]);days.get(key).push(freq*price);
}
const score=Array.from(days.values()).map(v=>v.reduce((a,x)=>a+x,0)/v.length);
assert.ok(Math.min(...score)>0&&Math.max(...score)>3*Math.min(...score));
assert.ok(b.observed.some(r=>r[3]===1&&r[5]>1.3));
assert.equal(b.records.length,1680);
for(const d of [a,b])for(const row of d.summary){
 assert.ok(row.days>0&&row.days<=168);
 assert.ok(Math.abs(row.gross-row.costs-row.net)<=1);
}
console.log('PASS   Live kitchen overlap, off-peak reduction, controlled peaks, cold and hot evenings, strategy tradeoffs, 3,360 recorded days.');
