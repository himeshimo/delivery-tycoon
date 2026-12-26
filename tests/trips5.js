
'use strict';
// Run with node tests/trips5.js. Only the controlled setup of the GO bundle
// below injects an offer. Every elapsed minute follows game.tick().
const assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game','tripsUI'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,trips:R}=D;
const send=(s,a,v)=>assert.ok(G.act(s,a,v),`${s.t} ${a} ${v}`);
const clone=s=>G.decode(G.encode(s));
const inspect=s=>{assert.equal(R.valid(s),true);assert.deepEqual(clone(s),JSON.parse(G.encode(s)))};
const finish=s=>{
  const t=s.t;
  while(s.job){assert.ok(s.t-t<400);step(s)}
  inspect(s);
  return s.trips[0];
};
const step=s=>{
  if(s.prompt)send(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.reroute)send(s,'reroute','keep');
  if(s.offer)send(s,s.offer.addon?'reject':'accept',s.offer.id);
  assert.ok(G.tick(s));
};
const play=(seed,t)=>{
  const s=G.create(seed);
  send(s,'depart',5);
  while(s.t<t)step(s);
  inspect(s);
  return s;
};
const join=(a,b)=>String(a)+String(b);
const pack=a=>a.map(x=>x.join(' ')).join('\n');
const ui=D.tripsUI({
  btn:(a,b,id)=>a+' '+b+' '+id,chip:x=>x,yen:n=>'¥'+Math.round(n),platforms:(s,p)=>D.market.platforms[p].name,
  eventTime:x=>D.clock(x),card:join,row:join,pairs:pack,grid:a=>a,stats:pack
});
function render(s){
  const raw=G.encode(s),text=ui.review(s)+ui.strip(s)+ui.list(s)+ui.detail(s,0);
  assert.equal(G.encode(s),raw,'Viewing a receipt or kitchen must not run RNG or advance the clock');
  assert.doesNotMatch(text,/undefined|NaN|Infinity/);
  return text;
}
function checkLedger(s,x){
  const d=x.detail;
  assert.ok(d);
  assert.equal(d.shopMin+d.cookMin+d.dropMin+d.doorMin,x.end-x.start);
  assert.equal(d.initial+d.added,x.estimate);
  assert.equal(x.count,d.orders.filter(o=>o.done).length);
  assert.equal(x.paid,d.orders.reduce((v,o)=>v+(o.done?o.tip+o.amount:0),d.bonus));
  assert.equal(x.paid,s.last.earned+s.last.bonus);
  assert.equal(d.fuel,s.last.fuel);
  assert.equal(d.gross,G.day(s).gross);
  assert.equal(d.work,G.day(s).work);
  assert.equal(d.goal,s.goals[0]);
  assert.equal(d.open,D.market.read(s,x.to).open);
  assert.match(render(s),/案件時給/);
  assert.match(render(s),/当日の稼働時給/);
}

// F. Ordinary lunch trip. Check forced stops, time spent and whether each
// choice updates a fresh estimate without pretending to know future delays.
// Preserve two historical cooking checkpoints from 0.7.1.
const f=clone(require('./bundles71.json')[0]);
const first=f.steps[0],k=first.kitchen;
assert.ok(k&&first.ids.length===2&&first.remaining+first.spent>k.hi);
assert.equal(f.prompt,null);
assert.match(render(f),/再判断/);
const oldRng=f.rng;
send(f,'kitchen','review');
assert.ok(f.prompt==='incident'&&R.items(f,first).filter(r=>r.ready).length===1);
const visible=render(f);
assert.match(visible,/この1件を取消/);assert.match(visible,/完成済み/);
assert.equal(f.rng,oldRng);
assert.ok(!G.act(f,'kitchen','review'));
inspect(f);
{
  const s=clone(f),until=s.t+7;
  while(s.t<until){send(s,'kitchen','minute');assert.equal(s.prompt,'incident');inspect(s)}
  assert.match(render(s),/当初の見込みを超過/);
  const b=s.steps[0];
  send(s,'resolve','ask');
  assert.ok(b.waitLo<=b.spent+b.remaining&&b.waitHi>=b.spent+b.remaining,'new quote relative to arrival');
  send(s,'kitchen','review');
  const raw=G.encode(s);
  assert.ok(!G.act(s,'resolve','ask'));assert.equal(G.encode(s),raw);
  const next=clone(s);
  send(s,'resolve','wait');send(next,'resolve','wait');
  assert.deepEqual(finish(s),finish(next));
  checkLedger(s,s.trips[0]);
}
{
  const s=clone(f),b=s.steps[0],j=s.job;
  const late=R.items(s,b).find(i=>!i.ready).o;
  const early=R.items(s,b).find(i=>i.ready).o;
  const ledger=()=>[s.t,s.cash,s.session.km,s.session.fuel,s.session.work,s.session.gross,s.weekCounts.join()];
  const prev=ledger(),done=s.weekCounts[j.p],cost=j.startFuel;
  assert.ok(!G.act(s,'kitchen',99999));
  send(s,'kitchen',String(late.id));
  assert.deepEqual(ledger(),prev);
  assert.equal(s.incident.forfeit,early.pay);
  assert.equal(b.remaining,1);
  assert.ok(!s.steps.some(x=>x.ids.includes(late.id)));
  assert.ok(!G.act(s,'kitchen',late.id));
  assert.ok(!G.act(s,'kitchen',early.id));
  assert.ok(!G.act(s,'resolve','ask'));
  inspect(s);
  send(s,'kitchen','minute');
  assert.equal(s.prompt,null);assert.ok(early.picked);
  assert.ok(!G.act(s,'kitchen','review'));
  const x=finish(s);
  checkLedger(s,x);
  assert.equal(x.count,1);assert.equal(x.cancel,1);
  assert.equal(x.detail.fuel,s.session.fuel-cost);
  assert.equal(s.weekCounts[j.p],done+1);
  assert.equal(x.paid,s.session.gross-prev[5]);
  assert.ok(!G.act(s,'resolve','cancel'));
}
{
  const s=clone(f),day=G.day(s);
  const before=[s.t,s.cash,day.gross,day.costs.fuel,s.session.work,...s.weekCounts];
  send(s,'resolve','cancel');
  assert.equal(s.mode,'idle');
  assert.deepEqual([s.t,s.cash,day.gross,day.costs.fuel,s.session.work,...s.weekCounts],before);
  assert.equal(s.trips[0].paid,0);assert.equal(s.trips[0].cancel,2);
  assert.ok(s.trips[0].detail.fuel>0);
  checkLedger(s,s.trips[0]);inspect(s);
}
console.log('PASS  調理見込みの更新・再判断・問い合わせの再実行防止・部分取消・全件取消');

// A controlled double with the same platform and shop. GO ranks and both
// award schedules must count only the delivered order.
function bundle(seed,p=0){
  const s=G.create(seed),store=D.market.stores.find(x=>x.node===s.loc).id;
  s.rank.active=true;
  s.weekCounts[0]=G.quest(s).count-1;
  const spec=D.special.catalogue.supply;
  s.special.list=[{id:1,kind:'supply',title:spec.title,tiers:spec.tiers,p:0,z:5,
    announced:s.t-2,start:s.t-1,end:s.t+180,joined:true,fresh:false,done:0,paid:0,ids:[]}];
  Object.assign(s.special.stats,{announced:1,joined:1});
  send(s,'depart');
  if(s.prompt)send(s,'resolve','push');
  s.offer={p,id:++s.seq,addon:false,expires:s.t+5,leftMs:20000,windowMs:20000,pay:901,
    orders:[{store,prep:8,to:50,id:++s.seq},{store,prep:5,to:48,id:++s.seq}]};
  send(s,'accept',s.offer.id);G.tick(s);
  return s;
}
let early=0,later=0;
for(let seed=1;seed<=140;seed++){
  const s=bundle(seed),b=s.steps[0],k=b.kitchen;
  if(!k?.revise)continue;
  const actual=b.remaining;
  send(s,'resolve','wait');
  while(k.revise)G.tick(s);
  assert.equal(s.prompt,null);assert.ok(b.spent+b.remaining!==actual);
  if(b.spent+b.remaining<actual)early++;else later++;
  inspect(s);
}
assert.ok(early&&later);
{
  let s;
  for(let seed=1;seed<100;seed++){s=bundle(seed);if(s.prompt)break}
  const q=G.quest(s),saved=clone(s),b=s.steps[0],before=[s.mind,s.motivation,s.cash];
  send(s,'kitchen',b.ids[0]);
  assert.equal(s.mind,before[0]+D.events.cfg.pickup.cancelMind);
  assert.equal(s.motivation,before[1]-D.events.cfg.pickup.cancelMotivation);
  assert.equal(D.events.metrics(s).cancel,1);
  const x=finish(s),r=D.events.metrics(s);
  checkLedger(s,x);
  assert.equal(r.done,1);assert.equal(r.cancel,1);assert.equal(r.loss,.5);
  assert.equal(s.weekCounts[0],q.count);
  assert.equal(x.detail.bonus,q.bonus+D.special.catalogue.supply.tiers[0][1]);
  assert.equal(x.detail.specialBonus,D.special.catalogue.supply.tiers[0][1]);
  assert.equal(s.cash,before[2]+x.paid-x.detail.fuel);
  const order=x.detail.orders.find(o=>o.done);
  assert.equal(order.weekly.done,q.count);
  assert.equal(order.special[0].done,1);
  const raw=G.encode(s);
  assert.ok(!G.act(s,'resolve','cancel'));
  assert.equal(G.encode(s),raw);
  send(saved,'resolve','cancel');
  assert.equal(D.events.metrics(saved).cancel,2);
  assert.equal(saved.weekCounts[0],q.count-1);
  assert.equal(saved.special.list[0].done,0);inspect(saved);
}
console.log('PASS  完成前倒し・混雑による延長・GO取消率・週間と臨時の達成報酬', {early,later});

// G. Compare the very same remaining run with two navigation choices.
// The estimate recorded at the decision is distinct from actual time saved.
{
  const saved=clone(require('./bundles71.json')[1]),outcomes=[];
  const quote=saved.reroute.saved;
  assert.ok(quote>0);
  for(const choice of ['keep','change']){
    const s=clone(saved),base=s.job.detail;
    send(s,'reroute',choice);
    const x=finish(s);
    checkLedger(s,x);
    assert.equal(x.detail.body,s.body-base.body);
    assert.equal(x.detail.mind,s.mind-base.mind);
    assert.equal(x.routeGain,choice==='keep'?0:quote);
    if(choice==='change')assert.match(render(s),/推定短縮/);
    const nav=x.detail.nav[0];
    assert.equal(nav.change,choice==='change');
    assert.equal(nav.reason,saved.reroute.reason);
    assert.equal(nav.keep-nav.alternate,quote);
    assert.match(render(s),/判断から終了まで/);
    outcomes.push(x.end-x.start);
    const malformed=clone(s);malformed.trips[0].detail.shopMin++;
    assert.throws(()=>clone(malformed));
    const legacy=clone(s);delete legacy.trips[0].detail;
    assert.match(render(clone(legacy)),/以前のバージョン/);
  }
  console.log('PASS  迂回の短縮見込み・実績・経費・疲労・旧履歴・破損検出',{quote,outcomes});
}
{
  const s=clone(f);
  s.body=100;
  send(s,'kitchen','minute');
  assert.ok(!s.job&&!s.incident&&!s.prompt);
  assert.ok(s.trips[0].forced);inspect(s);
  assert.equal(s.trips[0].paid,0);
  while(s.mode==='return')G.tick(s);
  assert.equal(s.mode,'home');inspect(s);
  const unsafe=clone(f);unsafe.steps[0].kitchen.ready[0].id=0;
  assert.throws(()=>clone(unsafe));
}
console.log('PASS  再判断中の強制帰宅・待機中セーブの整合性');

