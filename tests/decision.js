
'use strict';
// Exercise actual handlers, including the click that can race the last timer frame.
const harness=require('./controls'),assert=require('node:assert/strict');
const {click,save,env,elapse,handlers,get,getText,locals}=harness();
const D=env.DT,G=D.game;
const start=()=>{
 click('open','settings');get('seed').value=String(D.config.seed);click('new');click('quest',1);click('start');
};
for(const n of [1,2]){
 start();click('speed',n);click('depart');for(let i=0;i<25&&!save().offer;i++)elapse(50);
 if(!save().offer)elapse(760);
 let s=save();assert.equal(s.offer.windowMs,20000);
 const time=s.t,id=s.offer.id;
 elapse(2500);click('speed',0);assert.equal(save().offer.leftMs,17500);
 elapse(30000);click('speed',n);assert.equal(save().offer.leftMs,17500);
 click('open','inbox');assert.match(getText('mbody'),/提示中/);
 elapse(30000);click('close');elapse(17499);assert.equal(get('seconds').textContent,1);
 // Click at the exact boundary before another frame could fire.
 elapse(1,false);click('accept');s=save();
 assert.equal(s.offer,null);assert.equal(s.job,null);assert.equal(s.t,time);
 assert.equal(s.inbox[0].result,'時間切れ');assert.equal(G.act(s,'accept',id),false);
}
console.log('PASS   1x, 2x, pause, modal and stale click on exact deadline');
start();
click('open','settings');get('timerSeconds').value='8';click('timerSetting');click('close');
click('depart');click('skip');assert.equal(save().offer.windowMs,8000);
elapse(1800);env.document.hidden=true;handlers['doc:visibilitychange']();elapse(50000);
assert.equal(save().offer.leftMs,6200);
env.document.hidden=false;elapse(60000);
click('open','settings');click('save',2);click('close');
click('speed',2);elapse(6200);assert.equal(save().offer,null);
click('open','settings');click('load',2);assert.equal(save().offer.leftMs,6200);
elapse(8000);click('accept');assert.ok(save().job);
assert.equal(save().inbox[0].result,'受諾');
console.log('PASS   skip, eight seconds, tab hiding, timed expiry and reloading a frozen offer');
start();click('open','shop');click('gear',2);click('close');
click('depart');click('skip');assert.equal(save().offer.windowMs,25000);
click('open','help');click('scenario','live');const p=save().job.p;
click('speed',2);elapse(20001);assert.equal(save().offer,null);assert.equal(save().job.p,p);
click('skip');assert.ok(save().job?.p===p||!save().job);
console.log('PASS   phone benefit, same-company add-on expiry preserves existing deliveries');
// Mid-road offers stop the simulation clock, including any in-progress road segment.
// Test all three outcomes from the same scripted, nonzero-cost journey.
for(const decision of ['expire','reject','accept']){
 click('open','help');click('open','scenes');click('mission','B');
 const b=save();assert.equal(b.offer.during,'move');
 assert.ok(b.leg&&b.session.km>0&&b.session.fuel>0);
 assert.match(getText('bid'),/移動中/);
 click('speed',2);elapse(50);elapse(b.offer.leftMs-51);
 assert.equal(get('seconds').textContent,1);assert.equal(save().offer.leftMs,1);
 if(decision==='expire')elapse(1);else click(decision);
 const next=save();
 assert.equal(next.t,b.t);assert.equal(next.loc,b.loc);assert.deepEqual(next.leg,b.leg);
 for(const k of ['km','fuel','work'])assert.equal(next.session[k],b.session[k]);
 assert.equal(next.offer,null);
 if(decision==='accept'){
  assert.equal(next.mode,'delivery');assert.equal(next.job.total,b.offer.pay);
  assert.equal(next.steps[0].type,'pickup');assert.equal(next.job.startKm,b.session.km);
 }else{
  assert.equal(next.mode,'move');assert.deepEqual(next.steps,b.steps);
  if(decision==='expire')assert.equal(next.inbox[0].result,'時間切れ');
 }
}
console.log('PASS   mid-road acceptance, rejection and timeout preserve progress at 40x');
click('open','help');click('open','scenes');click('mission','D');
click('open','settings');click('pref','announce');click('close');
const leisure=save();assert.equal(leisure.activity,'free');
click('skip');const rain=save();
assert.equal(rain.t,leisure.t+1);assert.equal(rain.until,leisure.until);
assert.equal(rain.activity,'free');assert.equal(rain.special.unread,leisure.special.unread+1);
assert.ok(rain.flow.some(e=>e.type==='newQuest'&&e.t===rain.t&&e.text.includes('雨')));
assert.match(getText('quests'),/新着/);
click('finishActivity');assert.equal(save().mode,'home');assert.equal(save().t,leisure.until);
click('open','settings');click('pref','announce');click('close');
console.log('PASS   home quest interruption, unfinished leisure, finish-action skip');
start();
assert.match(getText('sideinfo'),/1月1日（月） 00:00/);
assert.match(getText('sideinfo'),/1月8日（月） 00:00/);
assert.match(getText('sideinfo'),/6日 13:00/);
// Clock-specific waits run to completion. Home event skips must still land on
// the exact weekly reminders, even when another notice shares the timestamp.
function waitAtHome(until){
 const previous=save().t;
 assert.ok(previous<until&&until-previous<=1440);
 click('open','home');get('picked').value=D.clock(until);click('timepick','wait');
 assert.equal(save().t,until);assert.equal(save().mode,'home');
}
for(let day=1;day<6;day++)waitAtHome(day*1440+660);
for(const remaining of [1440,360,60]){
 waitAtHome(7*1440-remaining-1);
 click('skip');
 const s=save();
 assert.equal(G.quest(s).remaining,remaining);
 assert.ok(s.flow.some(e=>e.type==='quest'&&e.t===s.t));
}
waitAtHome(7*1440-1);
assert.match(getText('sideinfo'),/残り 0:01/);
click('open','home');get('picked').value='00:00';click('timepick','sleepMin');
click('confirmQuest',1);assert.match(getText('sideinfo'),/残り 7日 0:00/);
assert.match(getText('sideinfo'),/1月15日（月） 00:00/);
assert.equal(G.quest(save()).remaining,10080);
console.log('PASS   weekly quest visible all week, calendar boundaries and remaining time');
start();click('district',5);click('unselect');
click('open','help');click('scenario','route');
const fare=save().offer.pay;
assert.doesNotMatch(get('routes').innerHTML,/data-act="route"/);
click('accept');assert.equal(save().job.total,fare);
assert.doesNotMatch(get('bid').innerHTML,/data-act="(?:route|estimateRoute)"/);
click('return');click('skip');
assert.equal(save().prompt,'incident');
click('resolve','ask');
for(let i=0;i<12&&save().mode!=='home';i++){
 if(save().prompt)click('resolve','wait');else if(save().reroute)click('reroute','keep');else click('skip');
}
assert.equal(save().mode,'home');assert.equal(save().sessions.at(-1).count,3);
assert.equal(save().trips[0].switched,false);
assert.equal(save().trips[0].paid,save().sessions.at(-1).gross);
click('open','report');assert.match(getText('mbody'),/経路と遅延の振り返り/);
assert.match(getText('mbody'),/経路/);click('close');
console.log('PASS   district preview, no route selector, quote lock, inquiry, return reservation and settlement');
locals.set('tycoon.aonagi.01.auto',require('node:fs').readFileSync(__dirname+'/../examples/Legacy-0.1.json','utf8'));
const old=locals.get('tycoon.aonagi.01.auto');
click('open','settings');click('load','legacy');assert.equal(save().version,7);assert.equal(save().offer.pay,650);
click('reject');assert.equal(locals.get('tycoon.aonagi.01.auto'),old);
console.log('PASS   separate storage, one-way copy and preservation of legacy state');

