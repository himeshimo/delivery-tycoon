'use strict';
const assert=require('node:assert/strict');
const h=require('./controls')(false,{fresh:true,observe:true});
const {click,getText,get,env,save}=h;
const D=env.DT,G=D.game,A=D.assess,H=D.living,Q=D.special;
const trial=k=>{if(get('modal').open)click('close');click('open','scenes');click('trial',k);return env.readState().s};
for(const k of 'ABCDEFGHI'){
 const s=trial(k);assert.equal(s.version,7);assert.equal(G.decode(G.encode(s)).t,s.t);assert.match(get('now7').innerHTML,new RegExp(D.clock(s.t)));
 if(k==='G')assert.match(getText('mbody'),/残り 42分/);
}
const s=env.readState().s;assert.equal(s.day,39);
assert.match(getText('mbody'),/貯蓄目標.*68%/);
const cash=s.cash+s.savings,rng=s.rng,book=JSON.stringify(s.history);
get('b7reserve').value=150000;get('b7budget').value=10000;get('b7hourly').value=1800;click('saveBench');
assert.equal(save().benchmarks.hourly,1800);assert.match(getText('mbody'),/113%/);
click('close');click('open','report');
for(const p of ['day','week','month','all']){
 click('period',p);assert.match(getText('mbody'),/調理待ち.*空車移動率.*心身の負担.*予定との差/);
 assert.doesNotMatch(getText('mbody'),/NaN|Infinity|undefined/);
}
assert.equal(s.cash+s.savings,cash);assert.equal(s.rng,rng);assert.equal(book,JSON.stringify(s.history));
assert.equal(A.rate(0,null,false).tone,'none');
assert.deepEqual([699,700,899,900,1100].map(x=>A.rate(x,1000,true).tone).join(), 'bad,warn,warn,none,good');
assert.equal(A.rate(999,1000,true,true).tone,'warn');assert.equal(A.rate(1000,1000,true,true).tone,'good');
assert.equal(A.diff(3,1,A.cfg.wait).tone,'warn');assert.equal(A.diff(4,1,A.cfg.wait).tone,'bad');assert.equal(A.diff(1,3,A.cfg.wait).tone,'good');
assert.equal(A.diff(60,70,A.cfg.joy,false).tone,'bad');
assert.equal(A.diff(1,null,A.cfg.empty).tone,'none');
assert.equal(A.moneyGrade(-4000,false).tone,'none');
assert.equal(A.goal(0,13000,false).tone,'none');assert.equal(A.goal(12000,0).tone,'none');
assert.equal(A.budget(85,100).tone,'warn');assert.equal(A.budget(101,100).tone,'bad');
assert.equal(A.rowRate({count:1,minutes:15,gross:100},[{count:3,minutes:60,gross:1000}]).tone,'none');
const idle=G.create(9);
idle.history[0].expenses=4000;idle.history[0].costs.living=4000;idle.benchmarks={reserve:0,budget:100,hourly:0};
assert.doesNotMatch(A.finance(idle),/ev7-bad/);
console.log('PASS   Evaluation boundaries, neutral rest, unchanged RNG, cash & history, 40-day report and trials A–I.');
function reach(s,target){
 for(let i=0;i<25&&s.t<target;i++){
  const t=s.t;const j=G.toPlan(s);assert.ok(j&&s.t>t&&s.t<=target);
  if(s.awaitQuest)G.act(s,'confirmQuest',0);
 }
 assert.equal(s.t,target);
}
for(const st of H.styles){
 const a=G.create(713,true);G.act(a,'style',st.id);G.act(a,'quest',0);G.act(a,'start');
 assert.equal(a.t,st.schedule.wake);assert.equal((a.t-a.lastSleep+1440)%1440,st.schedule.bed);
 const first=H.hint(a).nextStart;
 if(st.id!==6)assert.equal(first,st.schedule.start);
 const j=G.decode(G.encode(a));
 reach(j,first);
 if(st.id!==6)assert.ok(H.agenda(j).active);
 while(j.t<1440+st.schedule.wake)G.tick(j);
 assert.equal(H.hint(G.decode(G.encode(j))).nextStart,st.id===6?H.hint(j).nextPeak:first+1440);
}
const evening=trial('C');assert.equal(evening.minute,630);
const b=G.decode(G.encode(evening));
click('toPlan');assert.equal(evening.t,990,'quiet UI jump crosses minor news in one tap');
while(evening.t<990)click('toPlan');
while(b.t<990)G.tick(b);
for(const k of ['body','mind','sat','debt','hunger','sleepy','motivation','weather','meals','cash','lastSleep','rng'])assert.equal(evening[k],b[k],k);
assert.equal(JSON.stringify(evening.market),JSON.stringify(b.market));
assert.equal(evening.meals,0);assert.equal(evening.t,990);
const two=trial('E');assert.ok(!two.ended);const tally=G.day(two).gross;
click('mealRest');for(let i=0;i<20&&two.t<1050;i++)click('toPlan');
assert.equal(two.t,1050);assert.equal(two.meals,1);assert.equal(two.mode,'home');click('depart');assert.equal(G.day(two).gross,tally);
const night=G.create(55,true);G.act(night,'style',4);G.act(night,'quest',1);G.act(night,'start');
while(night.t<1420)G.tick(night);
reach(night,1440);assert.ok(H.agenda(night).active);assert.ok(G.day(night).expenses>=4000);
const rain=trial('G'),q=rain.special.list.find(x=>x.kind==='rain');while(rain.t<q.end)G.tick(rain);
assert.ok(!q.fresh&&rain.special.list.includes(q));assert.equal(rain.special.unread,rain.special.list.filter(x=>x.fresh).length+Number(rain.special.weeklyFresh));
const f=trial('F');
for(let k=0;k<180&&!f.latestGoal;k++)h.elapse(50);
assert.ok(f.latestGoal);assert.equal(env.readState().speed,2);assert.equal(f.flow.filter(e=>e.type==='goal').length,1);
trial('A');click('skip');const o=save().offer;assert.ok(o);assert.match(getText('bid'),/推定案件時給/);assert.ok(getText('bid').includes(Math.round(60*o.pay/o.eta).toLocaleString('ja-JP')));
console.log('PASS   Seven starts, following days, exact plan interrupt/resume, two shifts, midnight costs, expiry, 2x non-blocking goal and quoted rate.');

// Award all rain tiers once, leave the history intact, remove its unread badge.
const end=trial('G'),rain7=end.special.list.find(x=>x.kind==='rain');
const cap=rain7.tiers.at(-1),store=D.market.stores.find(x=>rain7.z<0||x.z===rain7.z);
let paid=0;
for(let id=1;id<=cap[0];id++){
 const o={id,store:store.id,done:true};
 paid+=Q.payout(end,o,rain7.p);assert.equal(Q.payout(end,o,rain7.p),0);
}
assert.equal(paid,cap[1]);Q.tidy(end);
assert.equal(rain7.fresh,false);assert.equal(Q.state(end,rain7),'達成');
assert.equal(end.special.list.find(q=>q.id===rain7.id).paid,cap[1]);
assert.equal(end.special.unread,end.special.list.filter(x=>x.fresh).length+Number(end.special.weeklyFresh));
assert.equal(A.budget(100,100).tone,'warn');assert.equal(A.budget(84,100).tone,'good');
assert.equal(A.diff(25,10,A.cfg.empty).tone,'bad');assert.equal(A.diff(8,10,A.cfg.load).tone,'good');
assert.equal(A.data([{work:100,count:3,km:11,stores:{}}]).empty,null);
const checkPlan=trial('I');click('close');click('open','report');click('period','month');
assert.match(getText('mbody'),/予定との差 \/ 稼働日.*小幅な延長.*合計 \+92分/);
assert.doesNotMatch(getText('mbody'),/-0 pt/);
console.log('PASS   Completed quest payout and badge, daily average versus total, legacy distance and budget cutoffs.');
