
'use strict';
const assert=require('node:assert/strict');
for(const k of ['base','market','life','traffic','events','special','living','trips','game','missions','practice'])require('../src/'+k);
const D=globalThis.DT,G=D.game,T=D.traffic,H=D.living;
const act=(s,a,v)=>assert.ok(G.act(s,a,v),[s.t,s.mode,a,v].join(' '));
const round=s=>G.decode(G.encode(s));
function tick(s,n){while(n-->0)assert.ok(G.tick(s),s.mode)}
function until(s,done,accept=true){
 for(let i=0;i<1400;i++){
  if(done(s))return s;
  if(s.reroute)act(s,'reroute','change');
  if(s.prompt)act(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.offer)act(s,accept&&!s.offer.addon?'accept':'reject',s.offer.id);
  tick(s,1);
 }
 assert.fail('timeout '+s.mode);
}
const launch=s=>{act(s,'depart');if(s.prompt)act(s,'resolve','push')};
const tallies=s=>[s.cash,G.day(s).gross,G.day(s).work,G.day(s).count,s.dutyMin,s.body,s.mind,s.sat,s.motivation,s.weekCounts.slice(),s.flow.filter(e=>e.type==='goal').length];
const one=s=>{const n=G.day(s).count;until(s,q=>!q.job&&G.day(q).count>n)};
const home=s=>{if(s.offer)act(s,'reject',s.offer.id);act(s,'backPlan','direct');until(s,q=>q.mode==='home')};
for(const p of H.styles){
 let s=G.create(99,true);act(s,'style',p.id);act(s,'quest',-1);act(s,'start');s=round(s);
 assert.equal(s.t,p.schedule.wake);assert.equal(s.lastWake,s.t);
 assert.equal(s.lastSleep,(s.t-p.schedule.bed+1440)%1440);
 assert.ok(s.routeMode==='auto'&&s.autoRoutes);
}
const matches=[];
for(const target of [0,30000,100]){
 let s=D.practice('A');act(s,'goals',[target,0,0]);
 const original=D.life.achievement;let gains=0;
 D.life.achievement=(s,i)=>{if(i===0)gains++;return original(s,i)};
 one(s);const first=G.day(s).gross;home(s);
 assert.equal(s.ended,target===100);assert.equal(s.receipt.summary.hit,s.ended);
 const base=tallies(s);act(s,'endDay');s=round(s);act(s,'endDay');
 assert.deepEqual(tallies(s),base);
 if(!s.ended)act(s,'endDay');
 assert.ok(s.ended);
 launch(s);assert.ok(!s.ended);
 assert.deepEqual(tallies(s).slice(0,6),base.slice(0,6));
 one(s);home(s);s=round(s);
 assert.equal(gains,target===100?1:0);
 assert.equal(s.history[0].gross,s.sessions.reduce((n,q)=>n+q.gross,0));
 assert.equal(s.history[0].work,s.sessions.reduce((n,q)=>n+q.work,0));
 assert.equal(s.history[0].count,s.sessions.reduce((n,q)=>n+q.count,0));
 assert.equal(s.ended,target===100);
 D.life.achievement=original;
 matches.push({target,first,total:G.day(s).gross,work:G.day(s).work,gains});
}
console.log('PASS   Seven starts, target off, temporary/finished, early end, two real runs, one bonus only',matches);
{
 let s=D.mission('E'),start=s.t,x=tallies(s);
 act(s,'mealRest');tick(s,17);s=round(s);tick(s,8);
 assert.equal(s.activity,'rest');tick(s,45);assert.equal(s.t,start+70);assert.equal(s.mode,'home');
 act(s,'living','nap');tick(s,30);assert.deepEqual(tallies(s).slice(0,5),x.slice(0,5));
 assert.ok(s.body<x[5]&&s.mind<x[6]);assert.equal(s.ended,false);
 act(s,'endDay');act(s,'overnight',{bed:1340,wake:540});s=round(s);
 assert.ok(!s.ended&&s.receipt.rested);assert.equal(s.dutyMin,0);assert.equal(G.day(s).gross,0);
 assert.equal(s.history[0].gross,x[1]);
}
for(const target of [100,50000]){
 let s=D.practice('A');act(s,'goals',[target,0,0]);one(s);
 s.enabled.fill(false);assert.ok(s.loc!==D.config.home);
 act(s,'break',550);tick(s,1439-s.t);act(s,'backPlan','direct');tick(s,1);s=round(s);
 until(s,q=>q.mode==='home');assert.equal(s.day,1);assert.equal(s.ended,target===100);
 assert.equal(s.receipt.summary.gross,s.history[0].gross);
 assert.equal(s.receipt.summary.day,0);assert.equal(s.receipt.today,0);
 assert.equal(s.sessions[0].work,s.history[0].work+s.history[1].work);
}
console.log('PASS   Meal + rest, nap, overnight, target at 23:59 and midnight during actual return.');
let geo=[];
for(const mode of ['direct','rest','online','toward','forced']){
 let s=D.practice('E');const km=s.session.km,start=s.t,bill=s.session.fuel,pred=T.home(s);let heard=0;
 if(mode==='forced'){s.body=100;tick(s,1);assert.ok(s.session.forced)}
 else act(s,'backPlan',mode);
 if(mode==='rest'){tick(s,10);s=round(s);tick(s,10);assert.equal(s.mode,'return');assert.equal(s.session.breakMin,20)}
 s=round(s);
 while(s.mode!=='home'){
  assert.ok(s.t<start+190);if(s.offer){
   assert.ok(['online','toward'].includes(mode));heard++;
   if(mode==='toward'){
    const dest=T.plan(s,s.offer.orders).steps.at(-1).node;
    assert.ok(T.path(s,dest,D.config.home).km+D.config.nearerKm<=T.home(s).km);
   }
   act(s,'reject',s.offer.id);
  }
  tick(s,1);
 }
 const q=s.sessions.at(-1);assert.ok(q.km>km&&q.fuel>bill);
 assert.ok(pred.minutes>20&&q.work>0);assert.equal(s.ended,mode==='forced');round(s);
 geo.push({mode,estimate:pred.minutes,elapsed:s.t-start,km:+(q.km-km).toFixed(2),cost:q.fuel-bill,heard});
}
assert.ok(geo[2].heard>0&&geo[3].heard>0);
console.log('PASS   Remote home, four choices, forced return without offers.',geo);
{
 const s=D.practice('E');act(s,'backPlan','rest');tick(s,5);act(s,'resume');tick(s,1);
 assert.equal(s.mode,'idle');assert.equal(s.afterBreak,false);
 const c=D.mission('E');act(c,'mealRest');tick(c,1);act(c,'resume');assert.ok(!c.thenRest&&c.mode==='home');
}

