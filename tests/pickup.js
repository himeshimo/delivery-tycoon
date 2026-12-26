'use strict';
// Test what the restaurant tells the courier independently of traffic, offer
// selection and market RNG. The game-level cancellation tests live in check.js.
const assert = require('node:assert/strict');
for(const moduleName of ['base','market','events'])require('../src/'+moduleName+'.js');
const D=globalThis.DT, E=D.events, M=D.market;
const baseline={t:660,day:0,cash:2100,weekCounts:[5,2,0,1],prompt:null};
const quick=M.stores.find(x=>x.prep<=3);
const slow=M.stores.find(x=>x.prep>=6);
function arrive(seed,{store=slow,prep=5,demand=1,elapsed=5,extra=null,phone=false,platform=0}={}){
  const s={...baseline,rng:seed,logs:[],gear:phone?[2]:[],mind:30,motivation:60};
  E.init(s);
  const orders=[{id:1,store:store.id,prep,pay:310,acceptedAt:s.t-elapsed}];
  if(extra!==null)orders.push({id:2,store:store.id,prep,pay:400,acceptedAt:s.t-extra});
  const step={type:'pickup',node:store.node,store:store.id,ids:orders.map(x=>x.id),wait:prep,spent:0};
  s.job={p:platform,orders,start:s.t-elapsed};
  s.steps=[step];
  const original=M.read;
  try {
    M.read=()=>({demand});
    E.arrive(s,step,orders[0]);
  } finally {M.read=original}
  return s;
}
const samples=1500;
function readyRate(options){
  let ready=0;
  for(let seed=1;seed<=samples;seed++){
    const s=arrive(seed,options),step=s.steps[0];
    if(step.remaining===1){
      assert.equal(s.prompt,null);
      assert.equal(s.incident,null);
      ready++;
    }else{
      assert.equal(s.prompt,'incident');
      assert.ok(s.incident.lo<=step.remaining && step.remaining<=s.incident.hi);
      assert.ok(s.incident.lo<s.incident.hi);
      assert.ok(s.incident.text.includes(E.waitLabel(step)));
    }
  }
  return ready/samples;
}
const base=readyRate({});
assert.ok(readyRate({elapsed:13})>base);
assert.ok(readyRate({elapsed:1})<base);
assert.ok(readyRate({prep:8})<base);
assert.ok(readyRate({store:quick})>base);
assert.ok(readyRate({demand:3})<base);
assert.ok(readyRate({elapsed:13,extra:0})<readyRate({elapsed:13,extra:13}));
console.log('PASS   Cooking overlaps travel by order, with store and demand effects');

let shorter=0,longer=0,severe=0;
for(let seed=1;seed<=samples;seed++){
  const opts={extra:0,platform:seed%4};
  const s=arrive(seed,opts);
  if(!s.prompt)continue;
  const step=s.steps[0],rng=s.rng;
  assert.equal(s.incident.count,2);
  assert.equal(s.incident.forfeit,710);
  assert.ok(s.incident.askChance<arrive(seed,{...opts,phone:true}).incident.askChance);
  const midpoint=E.estimate(step);
  assert.ok(midpoint>=s.incident.lo && midpoint<=s.incident.hi);
  assert.equal(E.estimate({...step,spent:1}),Math.max(1,midpoint-1));
  assert.equal(s.rng,rng);
  assert.ok(!E.resolve(s,'unknown'));
  if(s.cooldowns.incident)severe++;
  for(const choice of ['wait','ask','cancel']){
    const r=JSON.parse(JSON.stringify(s)),b=r.steps[0];
    assert.ok(E.resolve(r,choice));
    assert.equal(r.prompt,null);
    assert.equal(r.incident,null);
    assert.ok(!E.resolve(r,choice));
    assert.equal(r.cash,s.cash);
    assert.deepEqual(r.weekCounts,s.weekCounts);
    assert.deepEqual(r.rank,s.rank); // game.act records platform-specific changes.
    if(choice==='wait'){
      assert.equal(b.remaining,step.remaining);
      assert.equal(r.rng,rng);
    }
    if(choice==='ask'){
      assert.ok(b.waitLo<=b.remaining && b.remaining<=b.waitHi);
      assert.ok(b.waitHi-b.waitLo<step.waitHi-step.waitLo);
      if(b.remaining<step.remaining)shorter++;
      if(b.remaining>step.remaining)longer++;
    }
    const n=choice==='cancel'?2:0;
    assert.equal(r.mind,s.mind+n*E.cfg.pickup.cancelMind);
    assert.equal(r.motivation,s.motivation-n*E.cfg.pickup.cancelMotivation);
  }
}
assert.ok(shorter>0 && longer>0 && severe>0);
console.log('PASS   Quote stability, contact trade-off, bundle cancellation and replay protection', {shorter,longer,severe});
