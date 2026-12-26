
'use strict';
// Public engine path, with isolated completed-drop fixtures for exact boundaries.
const assert=require('node:assert/strict');
for(const f of ['base','market','life','traffic','events','special','trips','living','game','specialUI','homeUI','tripsUI','experience','panels'])require('../src/'+f+'.js');
const D=globalThis.DT,G=D.game,Q=D.special,M=D.market;
const clone=s=>G.decode(G.encode(s));
const advance=(s,t)=>{
 for(let i=0;s.t<t&&i<50000;i++)assert.ok(G.tick(s),`tick ${s.t} ${s.mode} ${s.prompt}`);
 assert.equal(s.t,t);
};
const find=(s,k)=>s.special.list.find(q=>q.kind===k);
const received=(s,type,q)=>s.flow.some(f=>f.type===type&&(!q||f.data?.id===q.id));
const send=(s,a,v)=>assert.ok(G.act(s,a,v),`${s.t} ${s.mode} ${a} ${v}`);
const store=z=>M.stores.find(x=>x.z===z).id;
const drop=(id,z=5)=>({id,store:store(z),to:D.config.home,done:true});
const stats=(s)=>s.special.stats;
const render=D.panels({
 btn:(a,t,v)=>'['+a+' '+v+']'+t,I:()=>'',chip:t=>t,platforms:(s,p)=>M.platforms[p].name,
 yen:n=>'¥'+n.toLocaleString('ja-JP'),meter:()=>'',dur:n=>n+'分',eventTime:D.clock
});
const host=G.create(7);
advance(host,850);
const rush=find(host,'rush');
assert.ok(rush&&received(host,'newQuest',rush)&&received(host,'questStart',rush));
const outside=(rush.z+1)%9;
assert.ok(Q.pressure(host,rush.z)[rush.p]>0);
assert.equal(Q.pressure(host,outside)[rush.p],0);
assert.equal(Q.payout(host,drop(1,outside),rush.p),0);
assert.equal(Q.payout(host,drop(2,rush.z),rush.p),180);
assert.equal(rush.done,1);
assert.equal(Q.payout(host,drop(2,rush.z),rush.p),0);
assert.equal(rush.done,1);
const s=G.create(7);
advance(s,900);
const dinner=find(s,'dinner');
assert.ok(!dinner.joined&&received(s,'newQuest',dinner));
assert.ok(render('special',s,{}).includes('[specialJoin '+dinner.id+']'));
const optedIn=clone(s);
send(optedIn,'specialJoin',dinner.id);
assert.ok(!G.act(optedIn,'specialJoin',dinner.id));
advance(optedIn,dinner.start);
assert.equal(Q.targets(optedIn,drop(1),dinner.p).length,1);
send(s,'specialRead');
assert.equal(Q.summary(s).unread,0);
send(s,'rest');
advance(s,945);
const rain=find(s,'rain');
assert.equal(s.mode,'rest');
assert.equal(rain.start,990);
assert.equal(rain.end,1230);
assert.ok(received(s,'newQuest',rain)&&rain.fresh);
assert.equal(Q.summary(s).unread,1);
const detail=render('special',s,{});
for(const text of ['GO EATS','DELIPORT','新着','15:45','16:30','20:30','累計報酬','¥2,400','＋¥900'])assert.ok(detail.includes(text),text);
assert.ok(D.widgets.Q.compact(s).includes('新着 1'));
assert.equal(Q.payout(s,drop(1),rain.p),0);
const before=G.encode(s);
Q.tick(s);
assert.equal(G.encode(s),before,'same minute reload or double tick');
advance(s,989);
assert.equal(Q.pressure(s,5)[0],0);
advance(s,990);
assert.ok(received(s,'questStart',rain)&&Q.pressure(s,5)[0]>0);
const addon={p:0,orders:[drop(1)],eta:10,routeEta:rain.end-s.t};
assert.match(D.widgets.Q.offer(s,addon),/期限注意.*あと3件で＋¥300/);
assert.equal(D.widgets.Q.offer(s,{...addon,p:1}),'');
const unregistered=clone(s);
advance(unregistered,dinner.start);
assert.ok(!G.act(unregistered,'specialJoin',dinner.id));
assert.equal(Q.targets(unregistered,drop(1),dinner.p).length,0);
assert.deepEqual(Q.pressure(unregistered,5),Q.pressure(optedIn,5),'NPCs act independently');
const asleep=G.create(7);
send(asleep,'sleepMin',300);
advance(asleep,950);
assert.ok(asleep.special.asleep>0&&!received(asleep,'newQuest'));
advance(asleep,960);
assert.ok(asleep.flow.some(f=>f.type==='newQuest'&&f.data.sleep));
assert.equal(asleep.special.asleep,0);
assert.ok(find(asleep,'rain').fresh);

// Compare the same tick with the same weather, backlog, online apps, city and RNG.
const off=clone(s);
Q.init(off);off.market.rev++;
const a=M.read(off,5),b=M.read(s,5);
assert.equal(a.demand,b.demand);
assert.ok(b.supply>a.supply&&b.price<a.price&&b.frequency<a.frequency);
assert.ok(b.intensities[0]<a.intensities[0]&&b.questPressure[0]>0);
assert.ok(b.questPressure.slice(1).every(v=>v===0));
const f=x=>Number(x.toFixed(4));
console.log('Rain comparison, seed 7 Mon 16:30 zone 5',JSON.stringify([a,b].map(v=>({
 supply:f(v.supply),base:f(v.price),dispatch:f(v.intensities[0]),allChance:f(v.frequency)
}))));

// A real spell of GO-only work through the public acceptance and resolution actions.
let run=clone(s);
for(const p of [1,2,3])send(run,'platform',p);
send(run,'depart');
while(run.t<rain.end){
 if(run.offer)send(run,'accept',run.offer.id);
 if(run.prompt)send(run,'resolve',run.prompt==='reluctant'?'push':'wait');
 assert.ok(G.tick(run));
 if(run.t%9===0)run=clone(run);
}
const amount=find(run,'rain').paid;
assert.ok(amount>0&&stats(run).byBrand[0]===amount);
assert.equal(run.history[0].specialBonus,amount);
assert.equal((run.session||run.sessions.at(-1)).specialBonus,amount);
assert.equal(run.history[0].gross,run.history[0].platforms[0].gross);
assert.equal(run.cash+run.savings,D.life.cfg.wallet+D.life.cfg.reserve+run.history[0].gross-run.history[0].expenses);
assert.ok(received(run,'questWin',rain)&&received(run,'questDeadline',rain)&&received(run,'questEnd',rain));

// Check rain's cumulative payouts, independent per-order identity, partial completion and end.
let paid=clone(s);
M.weather(paid,0);
assert.equal(Q.payout(paid,{...drop(1),cancelled:true},0),0);
assert.equal(Q.payout(paid,{...drop(1),done:false},0),0);
assert.equal(Q.payout(paid,drop(1),1),0);
assert.equal(find(paid,'rain').done,0);
for(let id=1;id<=12;id++){
 const o=drop(id),extra=({3:300,6:500,9:700,12:900})[id]||0;
 paid.seq=id;
 assert.equal(Q.payout(paid,o,0),extra);
 assert.equal(o.special[0].done,id);
 assert.equal(o.special[0].bonus,extra);
 assert.equal(Q.payout(paid,o,0),0);
 paid=clone(paid);
 assert.equal(Q.payout(paid,drop(id),0),0);
 assert.equal(find(paid,'rain').done,id);
}
assert.equal(stats(paid).paid,2400);
assert.equal(stats(paid).completed,1);
assert.equal(Q.payout(paid,drop(13),0),0);
assert.ok(Q.pressure(paid,5)[0]>0,'NPCs stay after personal completion');
const invalid=clone(paid);
find(invalid,'rain').tiers[0][1]=9e6;
assert.throws(()=>clone(invalid));
const edge=clone(s);
advance(edge,rain.end-1);
Q.payout(edge,drop(1),0);Q.payout(edge,drop(2),0);
advance(edge,rain.end);
assert.ok(received(edge,'questEnd',rain));
assert.equal(Q.payout(edge,drop(3),0),0);
assert.equal(find(edge,'rain').done,2);
assert.equal(Q.pressure(edge,5)[0],0);

// Announcement timing, area expansion, weekend carry-over and bounded records.
let long=G.create(7);
const seen=new Set();
for(let i=0;i<21*1440;i++){
 assert.ok(G.tick(long));
 const q=long.special.list[0];
 if(q&&q.announced===long.t){
  seen.add(q.kind);
  if(q.kind==='expand')assert.ok(!M.hasNex(long,q.z)&&M.hasNex({day:long.day+1},q.z));
  if(q.kind==='weekend')assert.equal(Math.floor(q.end/1440)-Math.floor(q.start/1440),1);
  if(q.kind==='late')assert.equal(q.end%1440,120);
 }
 if(long.minute===0)long=clone(long);
}
assert.deepEqual(seen,new Set(Object.keys(Q.catalogue)));
assert.equal(long.special.list.length,32);
assert.ok(Q.valid(long));
console.log(`PASS ${seen.size} campaign kinds, ${stats(long).announced} announcements in 21 days, sleep & rest, registration, NPCs, boundaries and cumulative payouts, ¥${amount} in live GO bonuses.`);

