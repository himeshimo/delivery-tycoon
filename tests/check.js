'use strict';
// Focused scenarios use normal game commands after controlled state setup.
// No DOM, network, browser storage, npm install or wall clock required.
const assert = require('node:assert/strict');
const { assertLedger } = require('./balance.js');
const D=globalThis.DT, G=D.game, M=D.market, T=D.traffic, C=D.config;
const initial=D.life.cfg.wallet + D.life.cfg.reserve;
const make=(seed=C.seed)=>G.create(seed);
const send=(s,action,v)=>assert.ok(G.act(s,action,v),[action,v,s.t,s.mode].join(' '));
const copy=s=>G.decode(G.encode(s));
const total=(s,k)=>s.history.reduce((v,h)=>v+h[k],0);
const tick=(s,n)=>{for(let j=0;j<n;j++) G.tick(s)};
// 0.2 can also stop for an alert (e.g. prolonged silence). Respect the time
// budget across those stops. Never skip past an actual player decision.
const advance=(s,minutes)=>{
  const mode=s.mode,end=s.t+minutes;
  while(s.t<end && s.mode===mode && !s.offer && !s.prompt){
    const before=s.t;
    G.skip(s,end-s.t);
    assert.ok((s.t>before || s.prompt==='incident') && s.t<=end, 'skip stuck or over budget');
  }
};
const depart=s=>{
  send(s,'depart');
  if (s.prompt==='reluctant') send(s,'resolve','push');
  assert.equal(s.mode,'idle');
};
const offer=s=>{
  if (!s.offer) advance(s,180);
  assert.ok(s.offer, 'no offer in test window');
  assert.ok(s.offer.pay>0 && s.offer.eta>0 && s.offer.km>=0 && s.offer.expires>s.t);
  return s.offer;
};
const resume=s=>{ if(s.prompt==='incident')send(s,'resolve','wait'); };
const finish=s=>{
  const start=s.t;
  let guard=0;
  while(s.mode==='delivery'){
    assert.ok(++guard<1000, 'stuck in delivery');
    resume(s);
    if(s.offer) send(s,'reject');
    G.tick(s);
    assert.ok(s.t-start<=600, 'delivery did not finish');
  }
  assert.equal(s.mode,'idle');
  assert.ok(!s.job && !s.offer);
};
let passed=0,failed=0;
function check(name,test) {
  try {
    const note=test();
    console.log('PASS  '+name+(note?'  '+note:''));
    passed++;
  } catch(e) {
    console.error('FAIL  '+name+'\n'+e.stack);
    failed++;
    process.exitCode=1;
  }
}

check('Seed replay, read-only views and save between stops',()=>{
  const s=make(), start=G.encode(s);
  assert.equal(s.mode,'home');
  assert.equal(s.day,0);
  assert.equal(s.minute,660);
  assert.equal(start,G.encode(make()));
  assert.notEqual(start,G.encode(make(C.seed+1)));
  G.view(s); M.read(s,5); T.path(s,49,4); M.forecast(s);
  assert.equal(G.encode(s),start);
  depart(s);
  const o=offer(s);
  send(s,'accept',o.id);
  G.tick(s);
  assert.equal(s.mode,'delivery');
  const r=copy(s);
  // Compare JSON values (not object key order or undefined fields).
  const snapshot=x=>JSON.parse(G.encode(x));
  assert.deepEqual(snapshot(r),snapshot(s));
  for(let j=0;j<180;j++){
    for(const game of [r,s]) {
      resume(game);
      if(game.offer) send(game,'accept',game.offer.id);
      G.tick(game);
    }
  }
  assert.deepEqual(snapshot(r),snapshot(s));
  assertLedger(s,initial);
});

check('Expiry, stale clicks and duplicate acceptance',()=>{
  const s=make();
  depart(s);
  s.cooldowns.tip=s.t+1440;
  const first=offer(s);
  tick(s,first.expires-s.t+1);
  assert.ok(!s.offer || s.offer.id!==first.id);
  assert.ok(!G.act(s,'accept',first.id));
  const next=offer(s);
  assert.ok(!G.act(s,'accept',first.id));
  send(s,'accept',next.id);
  assert.ok(!G.act(s,'accept',next.id));
  assert.ok(!G.act(s,'sleep',8));
  assert.ok(!G.act(s,'gear',1));
  assert.ok(!G.act(s,'move',2));
  assert.ok(!G.act(s,'vehicle',0));
  finish(s);
  assert.equal(G.day(s).count,next.orders.length);
  assert.equal(G.day(s).gross,next.pay);
  assertLedger(s,initial);
});

check('Platform lock, real add-on insertion, payout and release',()=>{
  for(let k=1;k<=50;k++){
    const s=make(k);
    s.cooldowns.tip=s.t+1440;
    M.force(s,'rush',5);
    depart(s);
    const first=offer(s);
    send(s,'accept',first.id);
    // Inject a stale but otherwise well-shaped non-add-on into an active job.
    const forged=copy(s);
    forged.offer={...first,p:(first.p+1)%4,expires:s.t+10};
    assert.ok(!G.act(forged,'accept',first.id));
    assert.equal(forged.job.p,first.p);
    const timeout=s.t+300;
    do {
      resume(s); advance(s,timeout-s.t);
    } while(s.prompt==='incident' && s.t<timeout);
    if(!s.job || !s.offer) continue;
    const add=s.offer;
    assert.ok(add.addon);
    assert.equal(add.p,first.p);
    assert.equal(add.orders.length,1);
    assert.ok(s.job.orders.length+add.orders.length<=C.maxOrders);
    const wrong=copy(s);
    wrong.offer.p=(first.p+1)%4;
    assert.ok(!G.act(wrong,'accept',add.id), 'another platform accepted mid-trip');
    assert.equal(wrong.job.orders.length,first.orders.length);
    const masquerade=copy(s);
    masquerade.offer.addon=false;
    assert.ok(!G.act(masquerade,'accept',add.id), 'second regular dispatch accepted');
    const drops=steps=>steps.filter(x=>x.type==='drop').length;
    const before=drops(s.steps);
    const previous=JSON.stringify(s.steps);
    const replay=copy(s);
    for(const x of [s,replay]) send(x,'accept',add.id);
    assert.notEqual(JSON.stringify(s.steps),previous);
    assert.equal(drops(s.steps),before+1);
    assert.ok(T.itinerary(s,s.steps).minutes>0);
    assert.equal(s.job.orders.length,first.orders.length+1);
    for(const x of [s,replay]) finish(x);
    assert.deepEqual(JSON.parse(G.encode(s)),JSON.parse(G.encode(replay)));
    assert.equal(G.day(s).gross,first.pay+add.pay);
    assert.equal(G.day(s).count,first.orders.length+1);
    assert.equal(s.weekCounts[first.p],first.orders.length+1);
    assertLedger(s,initial);
    send(s,'platform',first.p);
    const next=offer(s);
    assert.notEqual(next.p,first.p);
    send(s,'accept',next.id);
    return 'seed='+k+' / '+first.orders.length+'+1 / ¥'+G.day(s).gross;
  }
  assert.fail('No add-on across 50 seeded rush trials');
});

check('Observed arrival rates, bundle types, affiliated stores and add-ons',()=>{
  const sample=(type,n=4000)=>{
    const s=make(71234);
    M.force(s,type,5);
    const result={offers:0,doubles:0,same:0,triples:0,adds:0,far:0,by:[0,0,0,0]};
    for(let i=0;i<n;i++){
      const a=M.generate(s,5,0,1);
      if(a){
        assert.equal(a.p,0);
        assert.equal(a.orders.length,1);
        result.adds++;
      }
      const o=M.generate(s,5,null,3);
      if(!o)continue;
      result.offers++;
      result.by[o.p]++;
      if(o.orders.length===2){
        result.doubles++;
        if(o.orders[0].store===o.orders[1].store) result.same++;
      }
      if(o.orders.length===3)result.triples++;
      for(const order of o.orders){
        const store=M.stores[order.store];
        assert.ok(M.isOpen(s,store));
        assert.notEqual(order.to,store.node);
        if(o.p===3)assert.ok(store.nex && M.hasNex(s,5));
        if(D.zones[D.nodes[order.to].z].type==='far')result.far++;
      }
    }
    return result;
  };
  const a=sample('slump'), b=sample('rush');
  assert.ok(a.offers>0 && b.offers>a.offers);
  assert.equal(a.triples,0);
  assert.ok(b.triples>0 && b.adds>a.adds && b.doubles/b.offers>a.doubles/a.offers);
  assert.ok(b.same>0 && b.doubles>b.same && b.far>0 && b.by.every(x=>x>0));
  return 'slump→rush, 4000 each: offers '+a.offers+'→'+b.offers+
    ', doubles '+a.doubles+'→'+b.doubles+', triples '+a.triples+'→'+b.triples+
    ', GO add-ons '+a.adds+'→'+b.adds;
});

check('Independent supply, rain, rollover and unscheduled price waves',()=>{
  const s=make(), normal=M.read(s,5);
  M.weather(s,3);
  const wet=M.read(s,5);
  assert.ok(wet.demand>normal.demand && wet.supply<normal.supply);
  M.weather(s,0);
  M.force(s,'supply',5);
  const crowded=M.read(s,5);
  assert.equal(crowded.demand,normal.demand);
  assert.ok(crowded.ratio<normal.ratio);
  const x=make();
  const durations=new Set(), types=new Set();
  let surged=false, lull=false;
  for(let i=0;i<7*1440;i++){
    G.tick(x);
    if(i%5===0){
      for(const e of x.market.waves) {
        types.add(e.type);
        if(['rush','late','festival','shortage'].includes(e.type)) durations.add(e.end-e.start);
      }
      if(M.read(x,5).surge) surged=true; else lull=true;
    }
  }
  assert.ok(surged && lull && durations.size>2 && types.has('rush') && types.has('late'));
  assert.equal(x.day,7);
  assert.equal(x.minute,660);
  assertLedger(x,initial);
  return durations.size+' different event durations';
});

check('Road network, construction, travel time and real operating cost',()=>{
  const s=make(), home=C.home;
  for (const z of D.zones){
    const p=T.path(s,home,z.id*9+4);
    assert.ok(Number.isFinite(p.minutes) && Number.isFinite(p.km));
    assert.equal(p.nodes[0],home);
    assert.equal(p.nodes.at(-1),z.id*9+4);
  }
  const near=T.path(s,home,40), far=T.path(s,home,4);
  assert.ok(far.km>near.km && far.minutes>near.minutes);
  const bike=make();
  send(bike,'vehicle',0);
  assert.ok(T.path(bike,home,40).minutes>near.minutes);
  M.force(s,'works',5);
  assert.ok(T.path(s,home,40).minutes>near.minutes);
  for(const x of [bike,s]){
    depart(x); send(x,'moveOnline',false); send(x,'move',4); advance(x,200);
    assert.equal(x.mode,'idle');
    assert.equal(D.nodes[x.loc].z,4);
    assert.ok(G.day(x).km>0);
    send(x,'return'); advance(x,200);
    assert.equal(x.mode,'home');
    assert.equal(x.loc,home);
    assertLedger(x,initial);
  }
  assert.equal(G.day(bike).costs.fuel,0);
  assert.ok(G.day(s).costs.fuel>0);
  assert.ok(Math.abs(G.day(s).costs.fuel-G.day(s).km*D.life.vehicles[2].kmCost)<1.001);
});

check('Weekly GO incentive pays once and resets on Monday',()=>{
  const s=make();
  if(s.quest!==0) send(s,'quest',0);
  for(const i of [1,2,3]) send(s,'platform',i);
  s.cooldowns.tip=s.t+1440;
  s.weekCounts[0]=M.quests[0].count-1;
  depart(s);
  assert.ok(!G.act(s,'quest',1));
  let fares=0;
  for(let i=0;i<2;i++){
    const first=offer(s);
    assert.equal(first.p,0);
    send(s,'accept',first.id);
    fares+=first.pay;
    finish(s);
  }
  assert.equal(G.day(s).bonus,M.quests[0].bonus);
  assert.equal(G.day(s).gross,fares+M.quests[0].bonus);
  send(s,'return');
  if(s.mode==='return') advance(s,300);
  tick(s,10080-s.t);
  assert.equal(s.day,7);
  assert.deepEqual(s.weekCounts,[0,0,0,0]);
  send(s,'quest',2);
  assertLedger(s,initial);
});

check('Departure reluctance, four choices and hard limits',()=>{
  for(const option of ['push','delay','short','off']){
    const s=make();
    s.mind=98; s.motivation=3;
    send(s,'depart');
    assert.equal(s.prompt,'reluctant');
    send(s,'resolve',option);
    assert.ok(!s.prompt);
    if(['push','short'].includes(option)) assert.equal(s.mode,'idle');
    else assert.ok(!['idle','delivery'].includes(s.mode));
    if(option==='short'){
      tick(s,C.shortShift+100);
      assert.equal(s.mode,'home');
    }
  }
  for(const key of ['sleepy','body']){
    const s=make();
    depart(s); send(s,'moveOnline',false); send(s,'move',2); advance(s,120);
    assert.equal(s.mode,'idle');
    s[key]=100;
    G.tick(s);
    assert.equal(s.mode,'return');
    assert.ok(!s.job && !s.offer);
    advance(s,240);
    assert.equal(s.mode,'home');
    assert.equal(s.loc,C.home);
  }
});

check('Free rest, hobbies, equipment and savings transfers',()=>{
  const s=make();
  s.mind=s.body=s.sleepy=80;
  send(s,'transfer',1000);
  assert.equal(s.savings,D.life.cfg.reserve+1000);
  assert.ok(!G.act(s,'transfer',s.cash+1));
  send(s,'transfer',-1000);
  assert.equal(s.cash,D.life.cfg.wallet);
  const baseline=copy(s);
  send(s,'gear',3);
  assert.ok(!G.act(s,'gear',3));
  assert.equal(s.cash,D.life.cfg.wallet-D.life.gear[3].price);
  for(const x of [s,baseline]){
    send(x,'sleep',6); advance(x,500);
    assert.equal(x.mode,'home');
    assert.ok(x.sleepy<80);
    assertLedger(x,initial);
  }
  assert.ok(s.body<baseline.body && s.mind<baseline.mind);
  const mind=s.mind, sat=s.sat;
  send(s,'hobby'); advance(s,180);
  assert.ok(s.mind<mind && s.sat>sat);
  const poor=make();
  poor.cash=-5000; poor.body=poor.mind=60;
  send(poor,'rest'); advance(poor,120);
  assert.equal(poor.cash,-5000);
  assert.ok(poor.mind<60 && poor.body<60);
  depart(poor);
});

check('Cross-midnight trip and household ledger',()=>{
  const s=make();
  tick(s,1438-s.t);
  depart(s);
  send(s,'moveOnline',false);
  send(s,'move',0);
  tick(s,2);
  assert.equal(s.day,1);
  assert.equal(s.minute,0);
  assert.equal(s.mode,'move');
  const r=copy(s);
  for(const x of [s,r]) {
    advance(x,250);
    assert.equal(x.mode,'idle');
    assert.equal(D.nodes[x.loc].z,0);
    assert.ok(x.history[0].work>0 && x.history[1].work>0);
    assert.ok(total(x,'expenses')>=D.life.cfg.living+D.life.cfg.rent);
    assert.ok(x.session && x.session.start===1438);
    send(x,'return'); advance(x,300);
    assert.equal(x.mode,'home');
    const shift=x.sessions.find(a=>a.start===1438);
    assert.ok(shift && shift.end>=1440 && shift.work===total(x,'work'));
    assertLedger(x,initial);
  }
  assert.deepEqual(JSON.parse(G.encode(s)),JSON.parse(G.encode(r)));
});

check('Precise sleep, waiting and outside nap',()=>{
  const s=make();
  const start=s.t;
  send(s,'wait',39); advance(s,90);
  assert.equal(s.t,start+39);
  send(s,'sleepMin',487); advance(s,600);
  assert.equal(s.t,start+39+487);
  assert.equal(s.lastSleep,487);
  const rhythm=s.rhythm;
  depart(s);
  s.sleepy=60;
  const now=s.t;
  send(s,'nap',45);
  assert.ok(!G.act(s,'depart'));
  advance(s,120);
  assert.equal(s.t,now+45);
  assert.ok(s.sleepy<60);
  assert.ok(s.lastNap && s.lastSleep===45 && s.rhythm===rhythm);
  assert.equal(s.mode,'idle');
});
check('Festival road closure and detour',()=>{
  const s=make(), from=C.home, to=from+1;
  const direct=T.path(s,from,to);
  assert.deepEqual(direct.nodes,[from,to]);
  M.force(s,'festival',5);
  const detour=T.path(s,from,to);
  assert.ok(detour.nodes.length>2 && detour.km>direct.km);
  assert.deepEqual(T.path(s,to,from).nodes.length,detour.nodes.length);
});

check('Pickup incident freezes the clock, resumes and supports cancellation',()=>{
  for(let k=1;k<=250;k++){
    const s=make(600+k);
    depart(s);
    const o=offer(s);
    if(o.orders.length!==1) continue;
    send(s,'accept',o.id);
    advance(s,300);
    if(s.prompt!=='incident') continue;
    const t=s.t;
    G.tick(s);
    assert.equal(s.t,t);
    for(const decision of ['wait','ask','cancel']){
      const r=copy(s);
      send(r,'resolve',decision);
      assert.ok(!r.prompt);
      if(decision==='cancel'){
        assert.ok(!r.job && !r.offer);
        assert.equal(total(r,'count'),0);
      }else{
        finish(r);
        assert.equal(total(r,'count'),1);
        assert.ok(total(r,'gross')>=o.pay);
      }
      assertLedger(r,initial);
    }
    return 'seed='+(600+k);
  }
  assert.fail('No incident in seeded trials');
});
check('NEX rollout and platform-specific waiting',()=>{
  const s=make();
  const coverage=()=>D.zones.filter(z=>M.hasNex(s,z.id)).length;
  const before=coverage();
  for(let i=0;i<3;i++) send(s,'platform',i);
  assert.deepEqual(s.enabled,[false,false,false,true]);
  depart(s);
  const o=offer(s);
  assert.equal(o.p,3);
  assert.ok(o.orders.every(a=>M.stores[a.store].nex));
  send(s,'reject');
  send(s,'return');
  if(s.mode==='return')advance(s,120);
  tick(s,7*1440);
  assert.ok(coverage()>before);
  assert.ok(s.rank.active && s.rank.level>=0 && s.rank.level<=2);
});

check('GO rank launch, promotion, loss and expiry',()=>{
  const s=make(), E=D.events;
  E.record(s,'accept',40);
  assert.equal(E.metrics(s).offers,0);
  tick(s,E.cfg.launchDay*1440-s.t);
  assert.ok(s.rank.active);
  E.record(s,'accept',30);
  E.record(s,'done',10);
  assert.equal(s.rank.level,1);
  E.record(s,'done',20);
  assert.equal(s.rank.level,2);
  assert.ok(E.multiplier(s)>1);
  E.record(s,'cancel',3);
  assert.equal(s.rank.level,1);
  E.record(s,'reject',40);
  assert.equal(s.rank.level,0);
  assert.equal(E.multiplier(s),1);
  tick(s,E.cfg.window*1440);
  assert.equal(E.metrics(s).offers,0);
});
check('Action-independent weather and market events',()=>{
  const a=make(3878), b=make(3878);
  depart(b);
  for(let i=0;i<320;i++){
    if(b.offer)send(b,'reject');
    G.tick(a); G.tick(b);
  }
  assert.equal(a.rain,b.rain);
  assert.deepEqual(a.market.waves,b.market.waves);
  assert.equal(a.market.next,b.market.next);
});

check('Interrupted break cannot end a later trip',()=>{
  const s=make();
  depart(s);
  send(s,'break',5);
  send(s,'return');
  assert.equal(s.mode,'home');
  assert.equal(s.until,0);
  depart(s);
  send(s,'moveOnline',false);
  send(s,'move',0);
  tick(s,6);
  assert.equal(s.mode,'move');
  assert.ok(s.session && s.steps.length);
  advance(s,300);
  assert.equal(s.mode,'idle');
});

check('Damaged saves are rejected before replacement',()=>{
  const s=make(), saved=G.encode(s);
  assert.throws(()=>G.decode(saved.slice(0,-1)));
  const corrupt=[
    x=>{x.version++;}, x=>{x.t++;}, x=>{x.mode='delivery';},
    x=>{x.history[0].hours.length=12;}, x=>{x.history[0].stores.bad={};},
    x=>{x.logs=[];}, x=>{delete x.enabled;}, x=>{delete x.market.waves;}, x=>{x.market.backlog[3]=null;},
    x=>{x.logs[0].text='<b>プレイヤー</b>';}, x=>{x.logs[0].constructor='x';},
    x=>{x.rank.level=4;},x=>{x.gear=[33];},x=>{x.loc=-1;},
    x=>{x.market.agenda[0].type='bad';}, x=>{x.prompt='incident';}
  ];
  for(const mutate of corrupt){
    const candidate=JSON.parse(saved);
    mutate(candidate);
    assert.throws(()=>G.decode(G.encode(candidate)));
  }
  assert.throws(()=>G.decode(saved.replace('"seed":','"__proto__":{},"seed":')));
  assert.equal(saved,G.encode(s));
  depart(s);
  const o=offer(s);
  send(s,'accept',o.id);
  const damaged=copy(s);
  damaged.steps=damaged.steps.filter(x=>x.type!=='drop');
  assert.throws(()=>copy(damaged));
  const conflict=copy(s);
  conflict.offer={...o,p:(o.p+1)%4,addon:true};
  assert.throws(()=>copy(conflict));
});
check('Partial cancellation preserves the other restaurant delivery',()=>{
  const cfg=D.events.cfg.pickup, old=cfg.serious;
  try {
    cfg.serious=1;
    for(let seed=1;seed<=100;seed++){
      const s=make(seed);
      M.force(s,'rush',5); depart(s);
      const o=offer(s);
      if(o.orders.length!==2 || o.orders[0].store===o.orders[1].store)continue;
      s.cooldowns.tip=s.t+600;
      send(s,'accept',o.id);
      for(let i=0;i<100 && !s.prompt;i++){
        if(s.offer)send(s,'reject');
        G.tick(s);
      }
      assert.equal(s.prompt,'incident');
      const untouched=s.job.orders.find(x=>x.store!==s.steps[0].store);
      assert.ok(untouched);
      send(s,'resolve','cancel');
      const r=copy(s);
      assert.ok(r.job && r.job.p===o.p);
      finish(r);
      assert.equal(total(r,'count'),1);
      assert.equal(total(r,'gross'),untouched.pay);
      assertLedger(r,initial);
      return 'seed='+seed;
    }
    assert.fail('No two-store delivery found');
  } finally {
    cfg.serious=old;
  }
});
check('Save while en route across midnight credits exactly one shift',()=>{
  const s=make();
  tick(s,1436-s.t);
  M.force(s,'rush',5);
  depart(s);
  const o=offer(s);
  assert.ok(s.day===0 && s.minute+o.eta>1440);
  send(s,'accept',o.id);
  send(s,'return');
  for(let i=0;i<20 && !s.day;i++){resume(s);G.tick(s)}
  assert.equal(s.day,1);
  assert.equal(s.mode,'delivery');
  const r=copy(s);
  for(let i=0;i<300 && r.mode!=='home';i++){resume(r);G.tick(r)}
  assert.equal(r.mode,'home');
  assert.equal(r.sessions.length,1);
  assert.equal(r.sessions[0].count,o.orders.length);
  assert.equal(r.sessions[0].gross,total(r,'gross'));
  assert.equal(r.sessions[0].fuel,r.history.reduce((sum,h)=>sum+h.costs.fuel,0));
  assertLedger(r,initial);
});

check('All five route choices preserve the quote and lock, even after reloading',()=>{
  const s=make();
  assert.ok(!G.act(s,'route','invalid'));
  depart(s);
  const o=offer(s);
  s.cooldowns.tip=s.t+1440;
  for(const mode of ['time','distance','quiet','gentle','vehicle']){
    const x=copy(s);
    send(x,'route',mode);
    const projected=G.view(x,null,'traffic',mode==='time'?'distance':'time');
    assert.ok(projected.altRoute.length && projected.trip.minutes>0);
    assert.deepEqual(x.offer,o);
    send(x,'accept',o.id);
    assert.equal(x.job.initialEta,projected.trip.minutes);
    assert.equal(x.job.total,o.pay);
    assert.ok(!G.act(x,'platform',(o.p+1)%4));
    const r=copy(x);
    assert.equal(r.routeMode,mode);
    send(r,'route','time');
    assert.equal(r.job.total,o.pay);
    finish(r);
    assert.equal(r.last.initialEta,projected.trip.minutes);
    assert.equal(total(r,'gross'),o.pay);
    assertLedger(r,initial);
  }
});

check('Silence interrupts skip, leaves choices open and tracks breaks without erasing duty',()=>{
  const s=make();
  depart(s);
  // The market is sampled in the seeded runs. Here isolate the alarm thresholds.
  s.next=s.t+60;
  const start=s.t;
  for(const threshold of C.silence){
    G.skip(s,120);
    assert.equal(s.t,start+threshold);
    assert.equal(s.idleMin,threshold);
    assert.equal(s.lastPulse.key,'silent');
    assert.equal(s.lastPulse.interrupt,true);
    assert.equal(s.dutyMin,threshold);
  }
  const active=s.dutyMin;
  send(s,'platform',2);send(s,'break',15);advance(s,30);
  assert.equal(s.mode,'idle');
  assert.equal(s.idleMin,0);
  assert.equal(s.session.breakMin,15);
  assert.equal(s.breakMin,15);
  assert.equal(s.streakMin,0);
  assert.equal(s.dutyMin,active);
  const o=offer(s);
  assert.notEqual(o.p,2);
  assert.equal(s.lastWait,s.t-start-active-15);
  assert.equal(s.dutyMin,active+s.lastWait);
  send(s,'reject',o.id);
  send(s,'return');
  assert.equal(s.mode,'home');
  assert.equal(s.sessions[0].work,s.dutyMin);
  const duty=s.dutyMin;
  depart(s);tick(s,2);
  assert.equal(s.dutyMin,duty+2);
  send(s,'return');
  send(s,'sleepMin',D.life.cfg.mainSleep);advance(s,500);
  assert.equal(s.dutyMin,0);
  assert.equal(s.breakMin,0);
  assert.equal(s.streakMin,0);
  assertLedger(s,initial);
});

check('GO same-store cancellation counts each order for rank, never for quests or earnings',()=>{
  const E=D.events,c=E.cfg.pickup,serious=c.serious;
  try{
    c.serious=1;
    const s=make(991);
    tick(s,E.cfg.launchDay*1440-s.t+120);send(s,'sleep',9);advance(s,540);
    assert.ok(s.rank.active);
    for(const i of [1,2,3])send(s,'platform',i);
    send(s,'quest',0);
    s.weekCounts[0]=M.quests[0].count-1;
    M.force(s,'rush',5);depart(s);
    let o;
    for(let tries=0;tries<120;tries++){
      o=offer(s);
      if(o.orders.length===2 && o.orders[0].store===o.orders[1].store)break;
      send(s,'reject');
      if(tries%20===19)M.force(s,'rush',5);
    }
    assert.equal(o.orders.length,2);
    assert.equal(o.orders[0].store,o.orders[1].store);
    const prev=E.metrics(s);
    // Inject an incident at dispatch (no new roll on arrival).
    for(const x of o.orders){x.readyAt=s.t+40;x.redo=true}
    send(s,'accept',o.id);
    send(s,'return');
    advance(s,180);
    assert.equal(s.prompt,'incident');
    assert.equal(s.incident.count,2);
    assert.equal(s.incident.forfeit,o.pay);
    const r=copy(s);
    send(r,'resolve','cancel');
    assert.ok(!G.act(r,'resolve','cancel'));
    assert.ok(!G.act(r,'accept',o.id));
    if(r.mode==='return')advance(r,180);
    assert.equal(r.mode,'home');
    assert.equal(r.last.cancelled,2);
    assert.equal(r.last.earned,0);
    assert.equal(E.metrics(r).cancel,prev.cancel+2);
    assert.equal(E.metrics(r).done,prev.done);
    assert.equal(G.quest(r).left,1);
    assert.equal(total(r,'bonus'),0);
    assert.equal(total(r,'gross'),0);
    assertLedger(r,initial);
  }finally{c.serious=serious}
});

check('Sunday acceptance is credited on Monday, preserving the undivided session',()=>{
  const s=make(318),monday=7*1440;
  // Start the shift rested despite the late hour.
  tick(s,monday-485-s.t);send(s,'sleepMin',480);advance(s,500);
  for(const i of [1,2,3])send(s,'platform',i);
  send(s,'quest',0);
  s.weekCounts[0]=M.quests[0].count-1;
  M.force(s,'rush',5);depart(s);
  const o=offer(s);
  assert.ok(s.t<monday);
  const q=G.quest(s);
  assert.equal(q.start,0);assert.equal(q.end,monday);assert.equal(q.remaining,monday-s.t);
  assert.equal(q.left,1);assert.equal(q.per,Math.round(q.bonus/q.count));
  assert.equal(q.pct,Math.floor(100*(q.count-1)/q.count));
  send(s,'accept',o.id);send(s,'return');
  for(let j=0;j<60 && s.t<monday;j++){resume(s);G.tick(s)}
  assert.equal(s.t,monday);
  assert.equal(s.mode,'delivery');
  assert.equal(total(s,'gross'),0);
  const r=copy(s);
  assert.equal(G.quest(r).remaining,monday);
  assert.equal(G.quest(r).start,monday);
  assert.equal(G.quest(r).end,2*monday);
  assert.equal(G.quest(r).done,0);
  for(let j=0;j<300&&r.mode!=='home';j++){resume(r);G.tick(r)}
  assert.equal(r.mode,'home');
  assert.equal(total(r,'bonus'),0);
  assert.equal(G.quest(r).done,o.orders.length);
  assert.equal(r.sessions.length,1);
  assert.equal(r.sessions[0].work,total(r,'work'));
  assert.equal(r.history[7].gross,r.sessions[0].gross);
  assertLedger(r,initial);
});

check('A hard limit after a partial delivery preserves only completed pay and frees the app',()=>{
  for(let seed=1;seed<=150;seed++){
    const s=make(seed);
    s.cooldowns.tip=s.t+1440;
    M.force(s,'rush',5);
    depart(s);
    const o=offer(s);
    if(o.orders.length<2)continue;
    send(s,'accept',o.id);
    for(let j=0;j<200 && !total(s,'count');j++){
      resume(s);if(s.offer)send(s,'reject');
      G.tick(s);
    }
    if(!s.job || total(s,'count')!==1 || s.loc===C.home || s.steps[0]?.node===s.loc)continue;
    const finished=s.job.orders.find(x=>x.done),now=s.t;
    assert.equal(total(s,'gross'),finished.pay);
    s.body=100;
    G.tick(s);
    assert.equal(s.mode,'return');
    assert.ok(!s.job && !s.offer && !s.prompt);
    assert.ok(!G.act(s,'accept',o.id));
    const r=copy(s);
    advance(r,240);
    assert.equal(r.mode,'home');
    assert.equal(r.loc,C.home);
    assert.ok(r.t>now+1 && r.sessions[0].fuel>0);
    assert.equal(total(r,'gross'),finished.pay);
    assert.equal(total(r,'count'),1);
    assert.equal(r.weekCounts[o.p],1);
    assert.equal(r.sessions[0].count,1);
    send(r,'sleep',9);advance(r,600);
    depart(r);
    assert.ok(offer(r));
    assertLedger(r,initial);
    return 'seed='+seed;
  }
  assert.fail('No eligible partial delivery');
});

check('Delay totals use elapsed minutes only and survive a road incident save',()=>{
  for(let seed=1;seed<=80;seed++){
    const s=make(seed);
    M.force(s,'works',5);
    depart(s);
    const o=offer(s);
    send(s,'accept',o.id);
    const elapsed=x=>Object.values(x.delays).reduce((a,b)=>a+b,0);
    let found=false;
    for(let j=0;j<150&&s.job;j++){
      const before=elapsed(s.job),start=s.t;
      resume(s);if(s.offer)send(s,'reject');
      G.tick(s);
      const delta=elapsed(s.job||s.last)-before;
      assert.ok(delta>=0 && delta<=s.t-start);
      if(s.leg?.delay>0){found=true;break}
    }
    if(!found)continue;
    const r=copy(s);
    assert.equal(T.home(s).minutes,T.home(r).minutes);
    for(const x of [s,r]){
      const cause=x.leg.reason,prior=x.job.delays[cause]||0;
      G.tick(x);
      assert.equal(x.job.delays[cause],prior+1);
      finish(x);
      assert.ok(elapsed(x.last)>0 && elapsed(x.last)<=x.last.minutes);
      assertLedger(x,initial);
    }
    assert.deepEqual(s.last,r.last);
    return 'seed='+seed;
  }
  assert.fail('No replayable road incident');
});

check('Preparation freezes the clock and requires a deliberate GO course or opt-out even across a reload',()=>{
  for(const choice of [-1,0,1,2]){
    let s=G.create(77123,true);
    assert.ok(!s.ready&&s.awaitQuest&&!s.explicitQuest);
    assert.equal(G.quest(s).name,'未選択');
    const original=G.encode(s);
    assert.equal(G.tick(s),false);
    assert.equal(G.skip(s,1440),0);
    for(const [a,v] of [['start'],['sleep',9],['wait',60],['depart'],['quest',-2],['quest',3],['confirmQuest',1]])
      assert.equal(G.act(s,a,v),false);
    assert.equal(G.encode(s),original);
    send(s,'quest',choice);
    s=copy(s);
    assert.ok(!s.ready&&!s.awaitQuest&&s.explicitQuest);
    assert.equal(G.skip(s,12),0);
    assert.equal(s.t,660);
    send(s,'start');
    assert.equal(G.act(s,'start'),false);
    assert.equal(G.quest(s).bonus,M.quests[choice]?.bonus||0);
    assert.equal(G.quest(s).name,M.quests[choice]?.name||'不参加');
    assert.equal(G.skip(s,1),1);
    assert.equal(s.t,661);
  }
});

check('Managed Monday renewal preserves an ongoing activity and takes exactly one new selection',()=>{
  let s=G.create(512,true);
  send(s,'quest',2);send(s,'start');
  for(let i=0;i<6;i++){send(s,'sleep',24);tick(s,1440)}
  send(s,'sleep',14);
  tick(s,10079-s.t);
  assert.equal(G.quest(s).remaining,1);
  assert.equal(G.quest(s).bonus,M.quests[2].bonus);
  tick(s,1);
  s=copy(s);
  assert.equal(s.mode,'sleep');
  assert.ok(s.awaitQuest&&!s.explicitQuest);
  assert.equal(s.flow.filter(e=>e.type==='week').length,1);
  assert.equal(G.quest(s).remaining,10080);
  assert.equal(G.quest(s).start,10080);
  assert.equal(G.quest(s).end,20160);
  assert.equal(G.act(s,'confirmQuest',3),false);
  send(s,'confirmQuest',0);
  assert.equal(G.act(s,'confirmQuest',1),false);
  assert.equal(G.quest(s).bonus,M.quests[0].bonus);
  assert.equal(s.t,10080);
  tick(s,60);
  assert.equal(s.mode,'home');
  assertLedger(s,initial);
});

check('Declining GO incentives still allows GO orders without benefits or retroactive selection',()=>{
  let s=G.create(923,true);
  send(s,'quest',-1);send(s,'start');
  for(const i of [1,2,3])send(s,'platform',i);
  s.weekCounts[0]=M.quests[0].count-1;
  s.cooldowns.tip=s.t+1440;
  depart(s);
  const o=offer(s);assert.equal(o.p,0);
  send(s,'accept',o.id);
  s=copy(s);
  finish(s);
  assert.ok(s.weekCounts[0]>=M.quests[0].count);
  assert.equal(G.day(s).bonus,0);assert.equal(G.day(s).gross,o.pay);
  assert.equal(G.quest(s).bonus,0);assert.equal(s.flow.some(e=>e.type==='questWin'),false);
  assert.equal(G.act(s,'quest',0),false);assert.equal(G.act(s,'confirmQuest',0),false);
  assertLedger(s,initial);
});

check('Voluntary home before the target includes paid rest, fuel and return travel on the receipt',()=>{
  let s=make(677);depart(s);
  const o=offer(s);send(s,'accept',o.id);finish(s);
  send(s,'takeBreak',1);
  advance(s,100);assert.equal(s.mode,'idle');
  const fee=D.life.breaks[1].cost;
  assert.ok(fee>0);
  const t=s.t;
  assert.ok(!s.advice&&!G.day(s).met[0]);
  send(s,'return');advance(s,300);
  assert.ok(s.t>t);
  assert.equal(s.mode,'home');
  s=copy(s);
  const q=s.sessions[0],r=s.receipt;
  assert.ok(r.t===s.t&&r.gross<r.target&&!q.forced);
  assert.equal(r.work,r.t-q.start-D.life.breaks[1].minutes);
  assert.equal(r.breaks,D.life.breaks[1].minutes);
  assert.equal(r.gross,q.gross);
  assert.equal(r.net,q.gross-q.fuel-fee);
  assert.equal(r.fees,q.fuel+fee);
  assert.equal(r.rate,Math.round(60*r.net/r.work));
  assert.equal(r.todayCost,r.fees+G.day(s).costs.repair);
  assert.equal(s.flow.filter(e=>e.type==='recap').length,1);
  assertLedger(s,initial);
  depart(s);
  assert.equal(s.receipt,null);
  assert.equal(s.dutyMin,r.work);
});

console.log(passed+' passed, '+failed+' failed');
