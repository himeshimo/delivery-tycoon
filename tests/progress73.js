'use strict';
const assert=require('node:assert/strict'),h=require('./controls')(true,{observe:true,fresh:true});
const {getText,get,click,env,elapse}=h,D=env.DT,G=D.game,read=()=>env.readState().s;
const scene=k=>{click('open','scenes');click('try73',k);return read()};
const ms=n=>{while(n>=20){elapse(20);n-=20}if(n)elapse(n)};
const bid=()=>getText('bid'),bar=()=>get('bid').innerHTML;
assert.equal(D.config.msPerMinute,560);
scene('instant');click('open','settings');click('reading','classic');click('close');
for(let n of [1,2]){
 let s=scene('G'),t=s.t;
 click('speed',n);ms(560/n-20);assert.equal(s.t,t);ms(30);assert.equal(s.t,t+1);
 s=scene('A');let left=s.offer.leftMs;click('speed',n);ms(1000);
 assert.equal(s.offer.leftMs,left-1000);click('speed',0);ms(700);assert.equal(s.offer.leftMs,left-1000);
 const start=s.session.idleSince;click('reject');assert.equal(s.session.idleSince,start);
 assert.match(bid(),/最終受信から 0分/);
}
let s=scene('E');
assert.match(bid(),/8分経過/);assert.match(bar(),/track73 flow/);assert.doesNotMatch(bar(),/aria-valuenow/);
click('speed',1);ms(570);click('speed',0);assert.equal(G.day(s).wait73,9);
click('open','break');click('nap',30);assert.equal(s.session.idleSince,undefined);
click('finishActivity');assert.equal(G.day(s).wait73,9);assert.equal(s.session.idleSince,s.t);
scene('tri');assert.match(bid(),/配達工程 0 \/ 5 完了 1 受取 .*2 受取 ×2 .*3 お届け .*4 お届け .*5 お届け/);
scene('C');assert.match(bid(),/配達工程 0 \/ 4 完了 1 受取 .*2 受取 .*3 お届け .*4 お届け/);
scene('plus');click('accept');assert.match(bid(),/追加込み.*お届け .*お届け /);
function reload(){click('open','settings');click('save',1);click('load',1);return read()}
for(let [k,d] of [['instant',1650],['cooked',1200],['door',1250]]){
 s=scene(k);let t=s.t,day=G.day(s),gross=day.gross,count=day.count,w=s.weekCounts[0];
 let prev=JSON.stringify(s);
 assert.equal(D.duration73(s),d);assert.equal(JSON.stringify(s),prev);
 assert.match(bid(),k==='door'?/商品お渡し中/:/混雑.*商品受け取り中/);
 assert.match(bar(),/track73 exact/);
 click('speed',1);ms(500);click('speed',0);ms(3000);assert.equal(s.t,t);
 s=reload();click('speed',1);ms(d-550);assert.equal(s.t,t);ms(90);assert.equal(s.t,t+1);
 if(k==='door'){
   assert.equal(G.day(s).count,count+1);assert.equal(s.weekCounts[0],w+1);assert.equal(G.day(s).gross,gross+241);
   ms(1000);assert.equal(G.day(s).gross,gross+241);
 }else assert.equal(s.job.done73.length,1);
}
scene('D');assert.match(bid(),/9〜23分.*2.3 km.*11〜19分.*2.9 km/);
for(let k of ['jam','rail']){
 s=scene(k);assert.ok(s.leg.delay);assert.match(bid(),/解消時刻は未定/);assert.match(bar(),/track73 flow/);
 const before=bid();click('speed',2);ms(300);assert.notEqual(bid(),before);
}
s=scene('F');click('living','free');assert.match(bar(),/track73 exact/);click('speed',1);ms(1125);
assert.match(bid(),/残り 58分/);click('finishActivity');assert.doesNotMatch(bid(),/自由時間中/);
click('toPlan');assert.equal(s.t,990);assert.equal(s.mode,'home');
click('open','scenes');click('mission','F');click('kitchen',7);
if(read().prompt)click('resolve','wait');
assert.doesNotMatch(bid(),/受取 ×2|3 お届け/);
assert.match(bid(),/2 お届け/);
scene('F');click('open','home');get('picked').value='18:30';click('timepick','watchSleep');
assert.match(bid(),/就寝中/);click('finishActivity');assert.equal(read().t,1110);
const old=require('./controls')(true,{release72:true,observe:true});
old.click('open','scenes');old.click('try72','F');
const raw=h.locals.get('tycoon.aonagi.072.auto');
click('open','settings');click('load','sevenTwo');
assert.equal(h.locals.get('tycoon.aonagi.072.auto'),raw);
assert.equal(read().t,old.save().t);
assert.equal(read().cash,old.save().cash);
console.log('PASS 0.7.3 timers, waiting, sequence, on-site replay, traffic, home and skip');
