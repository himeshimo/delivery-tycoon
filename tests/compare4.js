
'use strict';
const {styles,simulate}=require('./balance.js'),base=globalThis.DT,assert=require('node:assert/strict');
const versions={};
for(const n of [2,3,4]){
 if(n!==4)for(const x of ['base','market','life','traffic','events','game'])require('../reference/DeliveryTycoon-0.'+n+'/src/'+x+'.js');
 const engine=n===4?base:globalThis.DT;
 globalThis.DT=base;
 const G=engine.game,act=G.act;
 const apps=engine.market.platforms.map(p=>({name:p.name,offers:0,taken:0,total:0,addons:0,takenExtra:0}));
 const rates=[];
 G.act=(s,a,v)=>{
  if(s.offer&&(a==='accept'||a==='reject')){
   const o=s.offer,m=apps[o.p],yes=+(a==='accept');
   if(o.addon){m.addons++;m.takenExtra+=yes}
   else{m.offers++;m.taken+=yes;m.total+=o.pay}
  }
  return act(s,a,v);
 };
 for(const seed of [77123,334455,8812]){
  const r=simulate(styles[1],56,seed,{engine,instrument:true});
  rates.push({seed,net:r.net,gross:r.gross,workHours:r.hours,hourly:r.hourly,declined:r.declined,accepted:r.accepted});
 }
 G.act=act;
 const offers=apps.reduce((a,m)=>a+m.offers,0);
 assert.equal(offers+apps.reduce((a,m)=>a+m.addons,0),rates.reduce((a,r)=>a+r.declined+r.accepted,0));
 versions[n]={policy:styles[1],daysPerSeed:56,rates,apps:apps.map(m=>({...m,meanPay:Math.round(m.total/m.offers),share:+(100*m.offers/offers).toFixed(2),acceptance:+(100*m.taken/m.offers).toFixed(2)}))};
}
console.log(JSON.stringify(versions,null,2));

