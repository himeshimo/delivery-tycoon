'use strict';
const harness=require('./controls'),assert=require('node:assert/strict');
const seeds=[77123,8812,51211];
function run(seed,release72,n,skip=false){
 const {env,click,elapse}=harness(false,{observe:true,seed,release72,tempo:'normal',fresh:true});
 const resumeReasons=[];let ms=0,last=null,post=null,extra=0,stops=0,actions=0,skips=0,checks=0,travel=0,unneeded=0;
 const gaps=[],quotes=[],seen=new Set(),decisions=[];
 function step(dt){ms+=dt;elapse(dt)}
 function respond(a,v){actions++;for(let i=0;i<40;i++)step(50);click(a,v)}
 click('speed',n);click('depart');actions+=2;
 for(let i=0;i<50000;i++){
  const {s,speed}=env.readState();
  if(s.mode==='home'&&!s.prompt)break;
  if(s.last&&last!==s.last){post=ms;last=s.last}
  if(s.offer){
   if(!s.offer.addon&&post!=null){gaps.push(ms-post);post=null}
   quotes.push([s.t,s.offer.p,s.offer.pay,s.offer.eta,s.offer.orders.length]);
   respond(s.offer.addon?'reject':'accept');continue;
  }
  if(s.prompt||s.reroute){
   stops++;decisions.push([s.t,s.prompt||'reroute']);
   if(s.reroute)respond('reroute','keep');
   else respond('resolve',s.prompt==='incident'?'wait':'push');
   continue;
  }
  if(s.mode==='idle'&&s.t>=1140){
   click('speed',0);click('open','returnPlan');actions+=2;respond('backPlan','direct');continue;
  }
  if(skip){skips++;actions++;ms+=350;click('skip');continue}
  if(!speed){resumeReasons.push([s.t,s.mode,s.flow[0]?.type]);unneeded++;respond('speed',n);continue}
  if(!release72&&!seen.has(s.t)){
    seen.add(s.t);extra+=(env.DT.duration73(s)-560)/n;
  }
  step(50);
 }
 const {s}=env.readState(),h=s.history[0];
 assert.equal(s.mode,'home');assert.equal(s.seed,seed);
 const balance={quotes,decisions,trip:s.trips.map(t=>[t.start,t.end,t.paid]),work:h.work,gross:h.gross,count:h.count,stores:h.stores,km:h.km,costs:h.costs,quest:s.weekCounts,body:s.body,mind:s.mind,sleepy:s.sleepy,hunger:s.hunger,motivation:s.motivation,sat:s.sat,cash:s.cash};
 return {seed,version:release72?'072':'073',n,skip,ms,extra,stops,actions,skips,unneeded,resumeReasons,gaps,balance};
}
const rows=[];
for(const seed of seeds){
 const group=[];
 for(const old of [true,false])for(const [n,skip] of [[1,false],[2,false],[1,true]]){
  const r=run(seed,old,n,skip);
  if(group.length)assert.deepEqual(JSON.parse(JSON.stringify(r.balance)),JSON.parse(JSON.stringify(group[0].balance)));
  group.push(r);rows.push(r);
  console.log(seed,r.version,n,skip,r.ms,r.actions,r.stops,r.unneeded,r.balance.count,r.balance.gross);
 }
}
require('node:fs').writeFileSync('tests/results/clock73.json',JSON.stringify(rows));

