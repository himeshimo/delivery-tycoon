'use strict';
const test=require('node:assert/strict'),fs=require('node:fs');
const h=require('./controls')(true,{fresh:true,observe:true});
const {get,click,env,save,getText,locals}=h;
const D=env.DT,{game:G,market:M,living:H}=D;
const read=()=>env.readState().s;
const scene=k=>{click('open','scenes');click('try72',k)};
const copy=x=>G.decode(G.encode(x));
const act=(x,k,v)=>test.ok(G.act(x,k,v),k+' '+v);
const go=(x,t)=>{while(x.t<t)test.ok(G.tick(x))};
const show=x=>{locals.set('tycoon.aonagi.073.3',G.encode(x));click('open','settings');click('load',3)};
click('open','scenes');click('try72','B');
const primary=()=>get('bid').innerHTML.match(/<button class="primary" data-act="([^"]+)/)?.[1];
for(const style of H.styles){
 const x=G.create(773,true);
 for(const [k,v] of [['style',style.id],['quest',1],['start']])act(x,k,v);
 test.equal(x.t,style.schedule.wake);
 const orig=JSON.stringify(x.schedule);
 show(x);
 test.equal(primary(),style.id===6?'depart':'toPlan');
 if(style.id!==6){
  test.equal(H.agenda(x).next.from,style.schedule.start);
  click('toPlan');test.equal(read().t,style.schedule.start);
  test.equal(primary(),'depart');
  const early=copy(x);act(early,'depart');test.ok(early.session||early.prompt);
 }
 const d=copy(x);
 act(d,'todayPlan',{...d.schedule,start:830,end:1110,pause:0,resume:0});
 test.equal(H.windows(copy(d),0)[0].from,830);
 test.equal(JSON.stringify(d.schedule),orig);
 test.deepEqual(JSON.parse(JSON.stringify(H.windows(d,1))),JSON.parse(JSON.stringify(H.windows(x,1))));
 act(d,'todayPlan','rest');test.equal(H.windows(d,0).length,0);
 show(d);test.notEqual(primary(),'depart');click('depart');test.ok(read().session||read().prompt);
 act(d,'todayPlan','reset');test.equal(JSON.stringify(d.schedule),orig);
}
scene('B');click('open','schedule');
for(const [k,v] of Object.entries({start:'12:30',pause:'14:00',resume:'17:30',end:'21:15'}))get('only-'+k).value=v;
click('once72','time');test.equal(H.agenda(save()).next.from,750);
test.equal(save().schedule.start,990);click('toPlan');test.equal(read().t,750);
go(read(),840);test.ok(H.agenda(read()).paused);
test.equal(H.agenda(copy(read())).next.from,1050);
const y=copy(read());act(y,'todayPlan',{...y.schedule,start:1200,end:180,pause:1410,resume:0});
go(y,1425);test.ok(H.agenda(y).paused);go(y,1460);
test.equal(H.agenda(copy(y)).active.day,0);test.equal(H.agenda(y).next.from,2430);
test.ok(H.windowAt(y).planned);
scene('C');test.match(getText('bid'),/ランチ便/);test.equal(primary(),'toPlan');
test.match(getText('sideinfo'),/日次目標.*週間目標/);
scene('A');
const before=save(),copyNoUI=x=>{const a=JSON.parse(G.encode(x));delete a.appView;return JSON.stringify(a)};
for(let i=0;i<4;i++){
 click('appView',i);test.equal(copyNoUI(save()),copyNoUI(before));
 test.ok(getText('apps72').includes(M.platforms[i].name));
 test.match(getText('bid'),/推定案件時給/);
}
test.notEqual(before.offer.p,before.appView);
click('reject');test.equal(save().appView,3);test.ok(!save().offer);
scene('A');click('accept');test.equal(save().job.p,before.offer.p);
test.equal(save().appView,before.offer.p);
test.equal(G.act(read(),'platform',0),false);
const fake=copy(read());fake.offer={...before.offer,p:0,addon:true};test.equal(G.act(fake,'accept',fake.offer.id),false);
test.equal(M.stores.length,57);test.equal(M.badge(1),M.badge(40));
test.match(M.badge(1),/chain72/);test.match(M.badge(9),/solo72/);
for(const a of M.stores)test.ok(a.food&&a.trait&&a.glyph&&a.capacity);
const map=fs.readFileSync('src/city.js','utf8');
test.match(map,/!overRoute\(x,y,bw,bh\)/);test.match(map,/openStores.some/);test.match(map,/detail\|\|hover/);
scene('G');const g=save();test.ok(g.visits[36].n>=3);
test.equal(g.observed[36].time,949);test.equal(g.visits[36].n,g.history[0].stores[36].count);
test.equal(g.visits[36].total,g.history[0].stores[36].wait-g.visits[36].n);
test.equal(JSON.stringify(copy(g).visits),JSON.stringify(g.visits));
scene('wait');test.match(getText('bid'),/混雑/);
const waiting=save();test.equal(waiting.prompt,'incident');
test.equal(copy(waiting).steps[0].remaining,waiting.steps[0].remaining);
const cleared=copy(waiting);act(cleared,'resolve','cancel');test.equal(cleared.trips[0].paid,0);
test.equal(G.act(cleared,'resolve','cancel'),false);
click('resolve','wait');click('kitchen','review');test.equal(read().prompt,'incident');
const many=copy(waiting),b=many.steps[0],j=many.job;
const extra={...j.orders[0],id:++many.seq,readyAt:many.t+2,pay:245};
j.orders.push(extra);j.total+=extra.pay;many.steps.push({...many.steps.at(-1),ids:[extra.id]});
b.ids.push(extra.id);b.kitchen.ready.push({id:extra.id,at:3});
act(many,'kitchen',extra.id);test.ok(extra.cancelled);test.equal(b.ids.length,1);test.ok(!G.act(many,'kitchen',extra.id));
function step(x){
 if(x.reroute)act(x,'reroute','keep');
 if(x.prompt)act(x,'resolve','wait');
 if(x.offer)act(x,x.offer.addon?'reject':'accept',x.offer.id);
 test.ok(G.tick(x));
}
function run(x,n){
 const a=[];let time=x.t;
 for(let i=0;i<320&&a.length<n;i++){
   if(i%4===1)x=copy(x);
   step(x);if(x.lastShop?.finish>time){a.push(x.lastShop);time=x.lastShop.finish}
 }
 test.equal(a.length,n);return a;
}
const f=run(copy(D.samples72.F),3);test.deepEqual(f.map(e=>e.mins),[0,1,16]);
const d1=run(copy(D.samples72.D1),1)[0],d2=run(copy(D.samples72.D2),1)[0];
test.ok(d1.level>=2&&d1.mins>d2.mins);
const near=copy(D.samples72.E1);act(near,'accept',near.offer.id);
const order=near.job.orders[0],stop=near.steps[0];test.ok(order.orderedAt<=order.startedAt&&order.startedAt<=near.t);
near.t=order.readyAt+1;near.minute=near.t%1440;stop.spent=0;
D.events.arrive(near,stop,order);test.equal(stop.remaining,1);test.equal(near.prompt,null);
for(const old of Object.values(D.samples71)){
 const a=copy(old),b=copy(a);test.equal(JSON.stringify(a.history),JSON.stringify(b.history));
 if(a.reroute)test.equal(JSON.stringify(a.reroute),JSON.stringify(b.reroute));
}
const old=G.encode(D.samples71.multi);
locals.set('tycoon.aonagi.071.auto',old);click('open','settings');click('load','sevenOne');
test.equal(locals.get('tycoon.aonagi.071.auto'),old);
test.equal(JSON.stringify(save().history),JSON.stringify(D.samples71.multi.history));
const data=v=>require('./results/v72-0.7.'+v+'-risk.json').picks;
const b0=data(1),b1=data(2);
const avg=a=>a.reduce((n,x)=>n+x[1],0)/a.length;
const subset=(a,p)=>a.filter(x=>x[0]===p);
test.ok(avg(subset(b1,'アイドルタイム'))<avg(subset(b0,'アイドルタイム')));
for(const part of ['昼ピーク','夜ピーク']){
 const r=subset(b1,part);test.ok(r.some(x=>!x[1])&&r.some(x=>x[1]>=10));
 test.ok(r.filter(x=>x[1]>=10).length/r.length<.07);
}
test.ok(avg(b1.filter(x=>M.stores[x[2]].family))<avg(b1.filter(x=>!M.stores[x[2]].family)));
test.ok(avg(b1.filter(x=>x[2]===40))>avg(b1.filter(x=>x[2]===1)));
test.ok(b1.some(x=>!x[1]&&x[6]===3)&&b1.some(x=>x[1]&&x[6]===0));
console.log('PASS   7 styles, quiet jump and override, independent receiver, store visits, 3 stops, recheck, cancellation, compatibility and wait distributions.');
