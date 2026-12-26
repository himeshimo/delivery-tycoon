'use strict';
const assert=require('node:assert/strict'),make=require('./controls');
const {get,getText,click,env,elapse,locals}=make(true,{observe:true,fresh:true});
const scene=k=>{click('open','scenes');click('try73',k);return env.readState().s};
const preset=k=>{click('open','settings');click('reading',k);click('close')};
const play=n=>{while(n>=10){elapse(10);n-=10}if(n)elapse(n)};
for(const [mode,d] of [['clear',3600],['long',5500],['classic',null]]){
 if(d!==3600)preset(mode);
 for(const speed of [1,2]){
  for(const [id,legacy] of [['instant',1650],['cooked',1200],['door',1250]]){
   const s=scene(id),t=s.t,count=env.DT.game.day(s).count,ms=d||legacy/speed;
   click('speed',speed);play(ms-40);assert.equal(s.t,t);
   click('speed',0);play(1000);assert.equal(s.t,t);
   click('speed',speed);play(60);assert.equal(s.t,t+1);
   if(id==='door')assert.equal(env.DT.game.day(s).count,count+1);
   else assert.equal(s.job.done73.length,1);
  }
  let s=scene('A'),left=s.offer.leftMs;click('speed',speed);play(1000);assert.equal(s.offer.leftMs,left-1000);
 }
}
preset('clear');
let s=scene('C'),t=s.t;
click('speed',1);play(1000);assert.equal(s.t,t);play(2250);assert.match(getText('bid'),/受け取り中/);
s=scene('door');click('speed',1);play(1800);preset('long');assert.equal(locals.get('tycoon.aonagi.073.reading'),'long');
click('speed',2);play(2600);assert.ok(s.job);play(210);assert.ok(!s.job);
const again=make(true,{observe:true});again.click('open','settings');assert.match(again.getText('mbody'),/✓ じっくり/);
console.log('PASS 3 presets × 2 speeds × 3 handoffs, mid-gauge switching, saved settings, short trip, timer');
