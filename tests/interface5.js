
'use strict';
// Exercise the self-contained application. No network, renderer or user profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const harness=require('./controls');
const h=harness(true,{fresh:true,observe:true}),{get,getText,click,env,elapse,save}=h,G=env.DT.game;
const read=()=>env.readState().s;
const paint=process.argv.includes('--paint');
const page=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
assert.ok(page.indexOf('id="dashboard"')<page.indexOf('id="board"'));
assert.match(page,/<div id="dock"><div id="apps72"><\/div><div id="bid"><\/div><\/div><div id="pace">/);assert.doesNotMatch(page,/id="routes"/);
function scene(id){
 if(get('modal').open)click('close');
 click('open','help');click('open','scenes');click('mission',id);
 const s=read();
 assert.equal(save().t,s.t);
 assert.equal(save().version,7);
 assert.match(getText('meters'),/身体疲労.*精神疲労.*空腹.*意欲.*眠気.*満足度/);
 assert.doesNotMatch(get('desk').innerHTML,/data-act="accept"/);
 assert.ok(!s.offer||/data-act="accept"/.test(get('bid').innerHTML));
 if(paint)fs.writeFileSync(path.join(__dirname,'../../art06-'+id+'.png'),get('city').toBuffer('image/png'));
 return s;
}
function settle(){
 for(let i=0;read().job&&i<30;i++){
  const s=read();
  if(s.offer)click('reject');
  else if(s.prompt)click('resolve','wait');
  else if(s.reroute)click('reroute','keep');
  else click('skip');
 }
 assert.equal(read().job,null);
}
for(let i=0;i<7;i++){
 click('style',i);assert.equal(read().style,i);assert.ok(getText('mbody').includes(env.DT.living.styles[i].name));
}
click('style',1);click('quest',1);click('start');assert.equal(read().t,540);
click('open','schedule');
for(const [key,t] of Object.entries(read().schedule))get('life-'+key).value=env.DT.clock(t);
get('life-start').value='10:52';click('saveSchedule');assert.equal(save().schedule.start,652);click('close');
const at=read().t;click('speed',2);elapse(290);assert.equal(read().t,at+1);
click('speed',0);elapse(1000);assert.equal(read().t,at+1);click('skip');assert.ok(read().t>at+1);
assert.ok(['phase','newQuest','rain','questStart','questDeadline'].includes(read().flow[0].type));
console.log('PASS   Presets, schedule editor, home clock and next-event stop.');
let s=scene('A');assert.match(getText('bid'),/川見/);assert.match(getText('bid'),/受取.*配達/);
click('accept');settle();assert.equal(G.zone(s),2);assert.equal(s.trips[0].count,1);
click('open','trips');click('tripDetail',0);assert.match(getText('mbody'),/調理待ち/);
s=scene('B');assert.equal(s.mode,'move');assert.match(getText('bid'),/高効率.*移動中/);
assert.ok(s.leg);const reached=JSON.stringify(s.leg),ledger=[s.t,s.session.km,s.session.fuel,s.body];
click('reject');assert.equal(JSON.stringify(s.leg),reached);click('moveOnline');for(let i=0;i<12&&s.mode==='move';i++)click('skip');
assert.equal(G.zone(s),3);assert.equal(s.mode,'idle');
s=scene('B');click('accept');assert.equal(s.mode,'delivery');assert.equal(JSON.stringify(s.leg),reached);
assert.deepEqual([s.t,s.session.km,s.session.fuel,s.body],ledger);
s=scene('C');assert.equal(s.offer.p,1);click('reject');click('platform',1);assert.equal(s.enabled[1],false);
console.log('PASS   A/B/C cross-zone, moving acceptance and rejection, service switches.');
s=scene('D');click('speed',1);h.step(3);
assert.equal(s.t,945);assert.match(getText('moment'),/クエスト発表.*雨の日/);
assert.match(getText('quests'),/雨の日ボーナス/);
click('open','special');assert.match(getText('mbody'),/16:30/);click('specialJoin',2);assert.ok(s.special.list.find(q=>q.id===2).joined);
click('specialRead');assert.equal(s.special.unread,0);click('close');click('resume');assert.equal(s.mode,'home');
s=scene('E');assert.match(getText('bid'),/一時帰宅/);assert.ok(s.receipt.count>0);
click('endDay');assert.ok(save().ended);click('open','home');
const prior=s.hunger;click('living','homeMeal');assert.equal(s.mode,'rest');click('finishActivity');assert.ok(s.hunger<prior);
click('open','home');get('picked').value='17:30';click('timepick','wait');assert.equal(s.t,1050);
click('depart');if(s.prompt)click('resolve','push');
assert.equal(s.ended,false);assert.equal(s.mode,'idle');assert.equal(s.sessions.length,1);
console.log('PASS   D/E quest, opt-in and read state, home meal, end day and re-entry.');
s=scene('F');assert.match(getText('bid'),/10分経過.*当初の見込みを超過.*完成済み 1/);
const cost=s.session.fuel,t=s.t;click('resolve','wait');click('kitchen','review');click('kitchen','minute');
assert.equal(s.t,t+1);assert.equal(env.readState().speed,0);assert.equal(s.prompt,'incident');
click('kitchen',7);assert.equal(s.job.cancelled,1);assert.equal(s.session.fuel,cost);
if(s.prompt)click('resolve','wait');if(s.steps[0]?.type==='pickup'&&s.steps[0].remaining)click('finishCooking');
settle();assert.equal(s.trips[0].count,1);assert.equal(s.trips[0].cancel,1);
const actual=[];
for(const choice of ['keep','change']){
 s=scene('G');assert.equal(s.reroute.saved,4);click('reroute',choice);settle();
 let x=s.trips[0];actual.push(x.end-x.start);assert.match(getText('bid'),/案件時給/);
 click('tripDetail',0);assert.ok(getText('mbody').includes(x.end-x.start+'分'));assert.match(getText('mbody'),/推定/);
}
assert.deepEqual(actual,[45,41]);
s=scene('H');assert.ok(s.hunger>=80);assert.match(getText('bid'),/空腹.*高単価/);
click('open','break');click('open','food');const cash=s.cash,work=s.session.work;
click('living','store');click('finishActivity');assert.equal(s.cash,cash-390);assert.equal(work,s.session.work);assert.ok(s.hunger<35);
assert.equal(save().session.work,work);
console.log('PASS   F/G/H review, partial cancellation, result lines on both paths and meal ledger.');


// Capture the actual frequencies scheduled by the built UI. This cannot test speakers or browser audio permissions.
{
 const a=harness(false,{observe:true,fresh:true}), tones=[];
 a.env.window.AudioContext=class {
   constructor(){this.currentTime=0}
   resume(){return Promise.resolve()}
   createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}}
   createOscillator(){return {frequency:{value:0},connect(){},start(){tones.push(this.frequency.value)},stop(){}}}
 };
 const enter=id=>{a.click('open','help');a.click('open','scenes');a.click('mission',id)};
 enter('B');
 assert.deepEqual(tones.slice(-5),[740,587,880,1109,1320]);
 enter('D');a.click('speed',1);a.step(3);
 assert.deepEqual(tones.slice(-4),[659,988,831,1319]);
 console.log('PASS   A-H, cooking & results, meals, hot offer and quest tone scheduling (mock Web Audio).');
}
