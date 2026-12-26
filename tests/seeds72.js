'use strict';
// Checkpoints cut from unedited sessions. Use only player commands.
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,market:M}=D, samples={};
const act=(s,a,v)=>assert.ok(G.act(s,a,v),[s.t,a,v]);
const clone=s=>G.decode(G.encode(s));
function take(k,s,i){
 if(samples[k])return;
 const t=clone(s);
 t.appView=i??s.job?.p??0;
 samples[k]=t;
 console.log(k,t.seed,D.clock(t.t),t.job?.p??t.offer?.p,t.offer?.orders.map(x=>x.store),t.steps[0]?.store,t.steps[0]?.remaining);
}
function decide(s){
 if(s.reroute)act(s,'reroute','keep');
 if(s.prompt)act(s,'resolve',s.prompt==='incident'?'wait':'push');
 if(s.offer)act(s,s.offer.addon?'reject':'accept',s.offer.id);
}
for(let seed=1;seed<=180;seed++){
 const e=G.create(seed,true);act(e,'style',3);act(e,'quest',0);act(e,'start');
 take('B',e);while(e.t<675)G.tick(e);
 if(e.special.list.find(x=>x.kind==='lunch'))take('C',e);
 const s=G.create(seed);act(s,'style',1);
 if(seed%2)while(s.t<1050)G.tick(s);
 const dest=[0,6,5,2,6,0,5][seed%7];
 act(s,'depart',dest);
 let last=0,lastOffer=null,seen=[],scenes=[];
 const stop=s.t+540;
 while(s.t<stop&&s.mode!=='home'){
  const o=s.offer,b=s.steps[0];
  if(o&&!s.job){
    lastOffer=clone(s);
    if(o.orders.length===1){
     const x=o.orders[0],shop=M.stores[x.store];
     if(o.p===1&&s.t>=1090&&s.t<1185&&s.history[0].count>1&&s.history[0].count<8&&s.session.work<155&&shop.pop>1.2)take('A',s,0);
     if(s.minute>=1080&&s.minute<=1250&&(shop.id===1||shop.id===40)&&s.dutyMin<220){
       const v=clone(s);act(v,'accept',v.offer.id);
       while(v.job&&!v.steps[0]?.visit&&v.t<s.t+35){decide(v);G.tick(v);if(v.lastShop?.finish>s.t)break}
       if(shop.id===40&&v.steps[0]?.visit?.level>=2&&v.steps[0].remaining>=4||shop.id===1&&v.lastShop?.finish>s.t&&v.lastShop.mins<=1)
        take(shop.id===1?'D2':'D1',s,o.p);
     }
     if(!shop.family&&shop.pop>1.34&&shop.prep>=4)take('E1',s,o.p);
     if(shop.family&&shop.quick)take('E2',s,o.p);
    }
  }
  if(s.prompt==='incident'&&b?.visit&&b.visit.level>=2&&b.ids.length===1&&b.remaining>=7&&s.job.orders.length===1)take('wait',s);
  if(b?.visit&&b.remaining===3&&!s.prompt&&b.spent===1)take('short',s);
  if(s.lastShop&&s.lastShop.finish!==last){
   last=s.lastShop.finish;
   seen.push(s.lastShop.mins);
   scenes.push(lastOffer);
   if(seen.length>=3&&seen.slice(-3).some(v=>v===0)&&seen.slice(-3).some(v=>v>0&&v<=4)&&seen.slice(-3).some(v=>v>=10)&&
    scenes.at(-3)&&[...new Set(seen.slice(-3))].length===3&&M.periodOf(0,scenes.at(-3).minute).endsWith('ピーク')){
     if(!samples.F)console.log('F waits',seen.slice(-3));
     take('F',scenes.at(-3));
   }
  }
  if(!s.offer&&!s.job&&s.mode==='idle'&&Object.keys(s.visits||{}).filter(id=>s.visits[id].n>=3&&M.stores[id].z===G.zone(s)).length>=2)take('G',s);
  decide(s);G.tick(s);
 }
 if(Object.keys(samples).length===11)break;
}
assert.equal(Object.keys(samples).length,11);
fs.writeFileSync('examples/Scenarios72.json',JSON.stringify(samples));
