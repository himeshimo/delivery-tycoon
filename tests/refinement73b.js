'use strict';
const assert=require('node:assert/strict'),make=require('./controls');
const h=make(true,{observe:true,fresh:true}),{get,getText,click,env,elapse}=h,D=env.DT,G=D.game;
const scene=k=>{click('open','scenes');click('try73',k);return env.readState().s};
const check=s=>{
 const rows=D.deliverySequence(s),v=G.view(s);
 assert.equal(rows.length,(s.job.done73||[]).length+s.steps.length);
 assert.deepEqual(Array.from(v.stops,b=>b.number),Array.from(rows.filter(b=>!b.done),b=>b.number));
 assert.equal(rows.filter(b=>b.state==='here').length,1);
 assert.match(getText('bid'),new RegExp('配達工程 '+(s.job.done73?.length||0)+' / '+rows.length+' 完了'));
 assert.equal((get('bid').innerHTML.match(/aria-current="step"/g)||[]).length,1);
 assert.doesNotMatch(get('desk').innerHTML,/route-list/);
 return rows;
};
for(const [name,num] of [['G',2],['instant',4],['C',4],['tri',5]]){
 const s=scene(name);assert.equal(check(s).length,num);
}
let s=scene('instant');
assert.match(getText('bid'),/店舗混雑度.*商品はすでに完成しています.*商品受け取り中/);
const initial=check(s)[0];
click('speed',1);for(let i=0;i<80&&s.job.done73.length===0;i++)elapse(50);click('speed',0);
let rows=check(s);assert.equal(rows[0].state,'past');assert.equal(rows[0].store,initial.store);assert.equal(rows[0].number,1);
assert.equal(G.view(s).stops[0].number,2);
click('open','settings');click('save',1);click('load',1);
s=env.readState().s;assert.equal(check(s)[0].state,'past');assert.equal(check(s)[0].store,initial.store);
s=scene('plus');click('accept');click('speed',0);check(s);
scene('cooked');assert.match(getText('bid'),/店舗混雑度.*商品はすでに完成しています/);
scene('door');assert.match(getText('bid'),/商品お渡し中/);
click('open','scenes');click('mission','F');click('kitchen',7);
if(env.readState().s.prompt)click('resolve','wait');
s=env.readState().s;assert.equal(check(s).length,2);
// Queue phase, dedup, coalescing, expiry, gap, no routine notices.
const N=D.notification,q=N.queue();
const item=(kind,id,t=100,text=kind,extra={})=>({kind,key:id,t,text,source:'test',...extra});
q.push(item('rain','1'),100);q.push(item('goal','2'),100);q.push(item('goal','3'),100);
q.push(item('pickup','4'),100);assert.equal(q.pending(),2);
assert.equal(q.tick(0,100).item.kind,'rain');assert.equal(q.tick(299,100).phase,'enter');
assert.equal(q.tick(1,100).phase,'hold');assert.equal(q.tick(5999,100).item.kind,'rain');
assert.equal(q.tick(1,100).phase,'exit');assert.equal(q.tick(300,100).item,null);
assert.equal(q.tick(499,100).item,null);assert.equal(q.tick(1,100).item.kind,'goal');
q.reset();q.push(item('rain','old',0),100);assert.equal(q.pending(),0);
q.push(item('newQuest','expired',99,'終了',{expires:100}),100);assert.equal(q.pending(),0);
q.push(item('rain','a',100,'雨',{group:'weather'}),100);q.push(item('rain','b',101,'晴れ',{group:'weather'}),101);
assert.equal(q.pending(),1);assert.equal(q.tick(0,101).item.text,'晴れ');
q.reset();for(let i=0;i<50;i++)q.push(item('goal','g'+i,100,'目標'+i),100);
assert.equal(q.pending(),N.timing.limit);assert.equal(q.tick(0,151).item,null);
q.reset();q.push(item('goal','a'),100);q.tick(0,100);q.push(item('rain','b'),100);
q.tick(46000,100);assert.equal(q.tick(500,100).item,null);
// Integration: real-clock phases while paused, actual background progression
h.locals.set('tycoon.aonagi.073.3',G.encode(G.decode(require('./archive')('B'))));click('open','settings');click('load',3);click('speed',2);for(let i=0;i<6;i++)elapse(50);
assert.match(getText('moment'),/クエスト発表/);assert.ok(env.readState().s.t>=990);
assert.equal((get('moment').innerHTML.match(/class="notice73b"/g)||[]).length,1);
click('speed',0);const t=env.readState().s.t;
for(let i=0;i<145;i++)elapse(50);
assert.equal(env.readState().s.t,t);assert.match(getText('moment'),/WEATHER UPDATE/);
click('open','settings');click('save',2);click('load',2);assert.equal(getText('moment'),'');
console.log('PASS numbered itinerary, complete prefix, bundle/cancel/add-on, store, single non-interrupting notification, TTL, FIFO, pause, load');
