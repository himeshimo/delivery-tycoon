'use strict';
// node tests/scenario.js [--ui]
// Keep original 0.1 and 0.2 saves read-only. --ui tests the compiled offline page.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
for(const name of ['base','market','life','traffic','events','special','living','trips','game','scenario'])require('../src/'+name+'.js');
const D=globalThis.DT,G=D.game,T=D.traffic;
const act=(s,a,v)=>assert.ok(G.act(s,a,v),a+' '+(v??''));
const copy=s=>G.decode(G.encode(s));
const file=name=>path.join(__dirname,'../examples',name+'.json');
function fixture(name,version){
  const text=fs.readFileSync(file(name),'utf8');
  assert.equal(JSON.parse(text).version,version);
  const sample=G.decode(text);
  assert.equal(sample.version,D.config.version);
  assert.deepEqual(copy(sample),sample,'Round trip after migration: '+name);
  return sample;
}
function until(s,done){
  const t=s.t;
  while(!done()){
    assert.ok(s.t-t<300,'Scenario made no progress');
    if(s.reroute)act(s,'reroute','keep');
    assert.ok(G.skip(s,300,st=>!!st.reroute)>0 || s.prompt || s.offer);
    assert.ok(!s.prompt&&!s.offer || done(),'Unexpected decision');
  }
}
const legacy=fixture('Legacy-0.1',1);
assert.ok(legacy.offer.addon&&legacy.offer.p===legacy.job.p);
assert.equal(legacy.t,18*60+7);
assert.equal(legacy.offer.pay,650);

const live=fixture('Live-1827',2);
assert.equal(live.t,18*60+27);
assert.ok(live.market.waves.some(w=>w.type==='live'&&w.z===6&&w.start<=live.t));
assert.equal(live.job.p,1);
assert.equal(live.job.orders[0].pay,844);
assert.equal(live.offer.pay,864);
assert.equal(live.job.orders[0].store,live.offer.orders[0].store);
assert.ok(live.offer.addon&&live.offer.p===live.job.p);
const declined=copy(live);
act(declined,'reject');
act(declined,'return');
until(declined,()=>declined.mode==='home');
assert.equal(declined.sessions.at(-1).count,1);
act(live,'accept',live.offer.id);
until(live,()=>live.offer);
assert.ok(live.offer.addon&&live.offer.p===live.job.p);
assert.equal(live.t,18*60+32);
// Existing offers keep their quoted price. The fresh 0.5 third job is now
// a longer cross-district trip. Confirm it before the kitchen decision.
assert.equal(live.offer.pay,1177);
assert.equal(D.nodes[live.offer.orders[0].to].z,7);
act(live,'accept',live.offer.id);
act(live,'return');
function finishLive(s){
  until(s,()=>s.prompt);
  assert.equal(s.prompt,'incident');
  assert.equal(s.incident.forfeit,1177);
  act(s,'resolve','wait');
  until(s,()=>s.reroute);
  assert.ok(s.reroute.saved>0);
  act(s,'reroute','keep');
  until(s,()=>s.mode==='home');
}
finishLive(live);
function checkShift(s,old=false){
  const q=s.sessions.at(-1);
  assert.equal(s.mode,'home');assert.equal(s.t,19*60+(old?31:34));
  assert.equal(q.fuel,107);assert.equal(q.gross,old?2885:3227);
  assert.equal(q.work,old?81:82);assert.equal(q.count,3);
  assert.equal(q.work,q.end-q.start);assert.equal(q.gross,s.last.earned);
  assert.equal(s.weekCounts[1],3);
}
checkShift(live,true);
const replay=copy(D.liveShow());
assert.deepEqual(replay,copy(D.liveShow()));
assert.ok(replay.market.waves.some(w=>w.type==='live'&&w.z===6&&w.start<=replay.t));
assert.equal(replay.t,18*60+29);
assert.equal(replay.job.orders[0].pay,848);
assert.equal(replay.job.orders[0].store,replay.offer.orders[0].store);
for(const pay of [902,1177]){
  until(replay,()=>replay.offer);
  assert.ok(replay.offer.addon&&replay.offer.p===1&&replay.job.p===1);
  assert.equal(replay.offer.pay,pay);
  act(replay,'accept',replay.offer.id);
}
act(replay,'return');
finishLive(replay);
checkShift(replay);
console.log('PASS   Legacy save, original delivery alone, both DELIPORT add-ons and automatic return');

const route=fixture('Route-1107',2),today=copy(D.routeShow());
assert.equal(today.t,route.t);
assert.deepEqual(today.offer.orders,route.offer.orders);
assert.equal(today.offer.pay,route.offer.pay);
assert.equal(route.t,11*60+7);
assert.equal(route.offer.pay,783);
assert.equal(route.offer.orders.length,3);
const paths=new Set(),results={};
for(const mode of Object.keys(T.modes)){
  const s=copy(route);
  act(s,'route',mode);
  const trip=G.view(s).trip;
  paths.add(trip.nodes.join(','));
  act(s,'accept',s.offer.id);
  assert.equal(s.job.total,783);
  act(s,'return');
  until(s,()=>s.prompt);
  assert.equal(s.prompt,'incident');
  assert.equal(s.incident.forfeit,261);
  if(mode==='time'){
    const cancel=copy(s);
    act(cancel,'resolve','cancel');
    assert.ok(!G.act(cancel,'resolve','cancel'));
    until(cancel,()=>cancel.mode==='home');
    assert.equal(cancel.sessions.at(-1).gross,522);
    assert.equal(cancel.weekCounts[0],2);
  }
  act(s,'resolve','wait');
  until(s,()=>!s.job);
  results[mode]={km:+trip.km.toFixed(2),crossings:trip.exposure.crossings,elapsed:s.t-route.t};
  assert.equal(s.weekCounts[0],3);
  if(mode==='distance')assert.ok(s.logs.some(x=>x.text.includes('踏切待ち')));
  until(s,()=>s.mode==='home');
}
// Vehicle-fit and gentle both avoid the rail crossing on this moped route.
// Count distinct paths, not just the five policy names. Fleet-wide differences
// are tested in roads.js and network5.js.
assert.equal(Object.keys(results).length,6);
assert.equal(paths.size,4);
assert.deepEqual(results.distance,{km:4.51,crossings:2,elapsed:48});
assert.deepEqual(results.gentle,{km:5.66,crossings:0,elapsed:38});
console.log('PASS   Automatic routing and five legacy policies, measured crossing delays and selective cancellation',results);

if(process.argv.includes('--ui')){
  const {click,save}=require('./controls.js')();
  click('open','help');click('open','scenes');click('scenario','live');
  assert.equal(save().offer.pay,902);
  function skipTo(done){
    // A service notification or district change can also interrupt a skip.
    for(let i=0;i<20;i++){
      const start=save();
      if(done(start))return;
      assert.ok(!start.offer&&!start.prompt&&!start.reroute);
      click('skip');const end=save();
      assert.ok(end.t>start.t||done(end));
    }
    assert.fail('No scenario decision within 20 skips');
  }
  click('accept');skipTo(s=>s.offer);assert.equal(save().offer.pay,1177);
  click('accept');click('return');skipTo(s=>s.prompt);
  assert.equal(save().incident.forfeit,1177);
  click('resolve','wait');skipTo(s=>s.reroute);
  assert.ok(save().reroute.saved>0);
  click('reroute','keep');skipTo(s=>s.mode==='home');
  checkShift(save());
  click('open','help');click('open','scenes');click('scenario','route');
  assert.equal(save().offer.pay,783);
  click('accept');skipTo(s=>s.prompt);
  assert.equal(save().prompt,'incident');
  click('resolve','cancel');
  assert.equal(save().job.cancelled,1);
  console.log('PASS   Both scenario buttons in the offline game, two additions and partial cancellation');
}
