'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game','progress'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,market:M}=D, scenes={};
const act=(s,a,v)=>assert.ok(G.act(s,a,v),[s.t,a,v]);
function take(k,s){
 if(scenes[k])return;
 const x=G.decode(G.encode(s));
 x.appView=x.job?.p??0;
 scenes[k]=x;
 console.log(k,s.seed,D.clock(s.t),s.mode,s.steps[0]?.type,s.leg?.reason,s.leg?.delay,s.steps[0]?.remaining);
}
const base=require('../examples/Scenarios72.json');
take('B',base.F);take('F',base.B);take('D',require('../examples/Scenarios71.json').long);

for(let i=0;i<500&&Object.keys(scenes).length<16;i++){
 const s=G.create(i+1);
 act(s,'style',1);
 const start=i%3===0?900:i%3===1?1080:680;
 while(s.t<start)G.tick(s);
 act(s,'depart',i%3===0?1:i%3===1?6:4);
 while(s.t<start+320&&s.mode!=='home'){
  if(s.reroute)act(s,'reroute','keep');
  if(s.prompt)act(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.offer){
   if(s.offer.addon){take('plus',s);act(s,'reject',s.offer.id)}
   else{
    const count=s.offer.orders.length;
    if(s.mode==='idle'&&count===1&&s.offer.eta<24)take('A',s);
    act(s,'accept',s.offer.id);
    if(count===2&&s.steps.length===4)take('C',s);
    if(count===3&&s.steps.length>=5)take('tri',s);
   }
  }
  if(s.mode==='idle'&&s.session.idleSince!=null&&s.t-s.session.idleSince>=8&&s.minute>=900&&s.minute<1000)take('E',s);
  if(s.mode==='idle'&&s.session.count&&s.t<850&&s.loc!==D.config.home){
   const r=G.decode(G.encode(s));act(r,'backPlan','direct');
   if(r.mode==='return'){take('back',r);while(r.mode==='return')G.tick(r);if(!r.ended)take('home',r)}
  }
  if(s.job){
   const b=s.steps[0],ms=D.duration73(s);
   if(s.leg?.delay>=2&&s.leg.reason==='渋滞')take('jam',s);
   if(s.leg?.delay>=2&&s.leg.reason==='踏切待ち')take('rail',s);
   if(ms===1650&&M.loadAt(s,M.stores[b.store]).level>=2)take('instant',s);
   if(ms===1200&&b.spent>=3)take('cooked',s);
   if(ms===1250&&s.steps.length===1)take('door',s);
   if(s.steps.length===2&&s.leg&&!s.leg.delay&&s.leg.remaining>=2)take('G',s);
  }
  G.tick(s);
 }
 if(Object.keys(scenes).length>=16)break;
}
assert.equal(Object.keys(scenes).length,16);
fs.writeFileSync('examples/Scenarios73.json',JSON.stringify(scenes));
