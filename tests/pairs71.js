'use strict';
// Reproducible paired route replay, plus checkpoints taken before user choices.
const fs=require('node:fs'), assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,market:M,traffic:T}=D, samples={},pairs=[];
const copy=s=>G.decode(G.encode(s));
const act=(s,a,v)=>assert.ok(G.act(s,a,v),a+' '+s.mode);
const decide=(r,k)=>{
 const [a,b]=r.ranges;
 return k===1||k===2&&.4*(a[0]-b[0])+.6*(a[1]-b[1])>=1+Math.max(0,r.extraKm)*2.5;
};
function branch(state,k){
 const s=copy(state),j=s.job,r=s.reroute,start=s.t,session=s.session;
 const before=[s.t,s.cash,s.body,s.mind,session.km,session.fuel,s.rng];
 const km=session.km,fuel=session.fuel,body=s.body;
 let retry=0,count=0,other=false,interruption=false;
 while(s.job){
  assert.ok(s.t-start<280);
  if(s.offer){if(!retry)interruption=true;act(s,'reject',s.offer.id)}
  if(s.prompt)act(s,'resolve','wait');
  if(s.reroute){
   retry+=+s.reroute.retry;count++;
   const c=decide(s.reroute,k);
   act(s,'reroute',c?'change':'keep');
   if(!c&&s.leg?.wave)assert.deepEqual(copy(s).leg,s.leg);
   if(count===1){
    assert.deepEqual(before,[s.t,s.cash,s.body,s.mind,session.km,session.fuel,s.rng]);
    assert.deepEqual(T.itinerary(s,s.steps).nodes,(c?r.alternative:r.current).nodes);
   }
  }
  G.tick(s);
  if(j.otherQueue)other=true;
 }
 const minutes=s.t-start,range=r.ranges[+decide(r,k)];
 assert.ok(session.km>=km&&session.fuel>=fuel);
 return {minutes,retry,interruption,count,km:+(session.km-km).toFixed(3),fuel:session.fuel-fuel,fatigue:+(s.body-body).toFixed(3),other,
  wait:Object.entries(j.delays).reduce((a,[key,v])=>a+(/渋滞|踏切|規制|工事|信号/.test(key)?v:0),0),
  range,inside:minutes>=range[0]&&minutes<=range[1],paid:s.trips[0].paid};
}
function save(s,key,app){
 if(!samples[key]) samples[key]=copy({...s,appView:app??s.job?.p??0});
}
let jobs=0;
for(let seed=1;seed<=220;seed++){
 const s=G.create(seed);
 if(seed%2){act(s,'wait',385);while(s.t<1045)G.tick(s)}
 if(seed%4===2){s.vehicle=1;if(!s.owned.includes(1))s.owned.push(1)}
 act(s,'depart',seed%4===3?6:5);
 const stop=s.t+415;
 while(s.t<stop&&s.mode!=='home'){
  if(s.prompt)act(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.offer){
   const o=s.offer;
   if(!s.job){
    if(o.orders.length===1&&s.t%1440<1400&&s.day===0&&s.inbox.length>=3&&s.inbox.length<=12&&s.vehicle===2){
     if(o.p!==2||o.pay>=940)save(s,['go','back','flash','nex'][o.p],o.p===1?0:o.p);
    }
    jobs++;act(s,'accept',o.id);
   }else act(s,'reject',o.id);
  }
  if(s.reroute){
   const r=s.reroute;
   if(!s.job.handledAt){
    const [a,b,c]=[0,1,2].map(k=>branch(s,k));
    const gate=!!(s.leg?.wave&&r.turnBack);
    pairs.push({seed,t:s.t,v:s.vehicle,reason:r.reason,gate,saved:r.saved,stay:a,turn:b,risk:c});
    if(gate&&s.day===0&&r.extraKm>.03&&r.ranges[0][0]<r.ranges[1][0]){
     if(a.minutes<b.minutes&&!a.retry&&a.wait<5&&r.reason==='渋滞')save(s,'early');
     if(s.vehicle===2&&r.ranges[0][0]+2<=r.ranges[1][0]&&a.retry&&!a.interruption&&a.minutes>b.minutes&&r.reason==='渋滞'&&seed===36)save(s,'long');
    }
   }
   act(s,'reroute','keep');
  }
  if(s.mode==='idle'&&!s.job&&!s.offer&&G.day(s).platforms.every(p=>p.count>0)&&s.vehicle===2&&s.day===0)save(s,'multi',0);
  G.tick(s);
 }
}
console.log(jobs,pairs.length,Object.keys(samples),pairs.filter(p=>p.stay.retry).length);
fs.writeFileSync('tests/results/v71-pairs.json',JSON.stringify({jobs,pairs}));
fs.writeFileSync('examples/Scenarios71.json',JSON.stringify(samples));
