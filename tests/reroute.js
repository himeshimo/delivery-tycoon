'use strict';
// node tests/reroute.js > tests/results/road-reroutes.json
// Compare both choices from the very same saved state. No UI or wall clock.
const assert=require('node:assert/strict');
for(const file of ['base','market','life','traffic','events','game'])require('../src/'+file+'.js');
const D=globalThis.DT,G=D.game,M=D.market,T=D.traffic;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const send=(s,a,v)=>assert.ok(G.act(s,a,v),'action '+a+' failed at '+s.t);
const clone=s=>G.decode(G.encode(s));
const sum=x=>Object.values(x).reduce((a,b)=>a+b,0);
const report={};
const paired=x=>+x.toFixed(3);
function snapshot(s){
  return JSON.stringify([s.t,s.loc,s.session?.work,s.session?.km,s.cash,s.history[s.day].costs,
    s.body,s.mind,s.sleepy,s.motivation,s.fuelResidue,s.job.start,s.job.total,s.job.orders,s.job.delays]);
}
// Isolate the movement layer. No job/offer RNG here, only street conditions.
function probe(seed,from,to,mode){
  const s=G.create(seed);
  s.routeMode=mode;s.loc=from;
  s.job={start:s.t,total:1210,orders:[{pay:1210,id:1}],delays:{}};
  s.steps=[{type:'drop',node:to,ids:[1]}];
  assert.ok(T.refresh(s));
  return s;
}
function step(s){
  const accounted=sum(s.job.delays),r=T.moveMinute(s);
  assert.ok(r);
  const charged=sum(s.job.delays)-accounted;
  assert.ok(charged===0||charged===1);
  s.t++;s.minute++;
  return r.km;
}
function arrive(s){
  const target=s.steps[0].node;
  let km=0;
  while(s.loc!==target){
    assert.ok(s.t-s.job.start<180,'route did not terminate');
    km+=step(s);
  }
  return km;
}
function moving(){
  // Recomputing even the *same* policy should now change the chosen streets.
  const s=probe(1273014,49,1,'time');
  let traveled=0;
  for(let i=0;i<3;i++)traveled+=step(s);
  assert.ok(s.leg&&s.leg.remaining<s.leg.total&&traveled>0);
  const original=T.itinerary(s,s.steps);
  M.force(s,'works',0);
  const r=T.review(s);
  assert.ok(r&&r.saved>=2&&!r.turnBack&&r.fromMode===r.toMode);
  assert.deepEqual(r.current.nodes,original.nodes);
  assert.notDeepEqual(r.current.nodes,r.alternative.nodes);
  assert.equal(r.current.nodes[0],s.leg.to);
  assert.equal(r.alternative.nodes[0],s.leg.to);
  assert.ok(r.current.exposure.worksKm>0&&r.currentRate<r.alternativeRate);
  const leg={...s.leg},ledger=snapshot(s);
  const pair=[false,true].map(change=>{
    const x=structuredClone(s),choice=change?r.alternative:r.current;
    assert.ok(T.choose(x,r,change));
    assert.equal(snapshot(x),ledger);
    assert.deepEqual(x.leg,leg);
    assert.deepEqual(T.itinerary(x,x.steps).nodes,choice.nodes);
    assert.equal(T.review(x),null);
    assert.equal(T.choose(x,r,change),false);
    near(arrive(x),choice.km);
    return {totalKm:paired(traveled+choice.km),actualMinutes:x.t-x.job.start};
  });
  report.inFlightWorks={alreadyTraveled:paired(traveled),projectedSaving:r.saved,keep:pair[0],change:pair[1]};
}
function gate(){
  const s=probe(1,40,41,'distance');
  near(step(s),0);
  const r=T.review(s);
  assert.ok(r.turnBack&&r.reason==='踏切待ち');
  assert.ok(r.current.exposure.crossings>r.alternative.exposure.crossings);
  assert.equal(s.job.delays['踏切待ち'],1);
  const before=snapshot(s),keep=structuredClone(s);
  assert.ok(T.choose(keep,r,false)&&T.choose(s,r,true));
  assert.equal(before,snapshot(s));
  assert.equal(s.leg,null);
  assert.deepEqual(T.itinerary(s,s.steps).nodes,r.alternative.nodes);
  near(arrive(keep),r.current.km);
  near(arrive(s),r.alternative.km);
  assert.equal(s.job.delays['踏切待ち'],1);
  assert.ok(s.t<keep.t);
  const minor=probe(1,40,41,'distance');
  step(minor);
  minor.leg.delay=1;
  assert.equal(T.review(minor),null);
  report.gate={waitConsumed:1,keep:keep.job.delays['踏切待ち'],change:s.job.delays['踏切待ち'],projectedSaving:r.saved};
}
function blocked(){
  const s=probe(2,48,50,'distance');
  step(s);
  assert.equal(s.leg.to,49);
  const before=snapshot(s);
  M.force(s,'festival',5);
  assert.equal(T.review(s),null);
  assert.equal(before,snapshot(s));
  const path=T.itinerary(s,s.steps);
  assert.ok(path.exposure.detour&&path.nodes.length>2);
  assert.equal(path.nodes[0],49);
  near(arrive(s),path.km);
  assert.ok(s.job.delays['通行止め迂回']>0);
  report.closure={continuingTo:path.nodes[0],forcedBypass:path.nodes,charged:s.job.delays['通行止め迂回']};
}
function entryClosure(){
  const s=probe(1,49,50,'distance');
  near(step(s),0);
  assert.equal(s.leg.remaining,s.leg.total);
  const spent=sum(s.job.delays);
  M.force(s,'festival',5);
  const occupied=structuredClone(s);
  occupied.offer={addon:true};
  assert.equal(T.review(occupied),null);
  const whileOccupied=step(occupied)+arrive(occupied);
  assert.equal(T.review(s),null);
  assert.equal(s.leg,null);
  const route=T.itinerary(s,s.steps);
  assert.ok(route.exposure.detour&&route.nodes[0]!==50);
  assert.equal(sum(s.job.delays),spent);
  near(arrive(s),route.km);
  near(whileOccupied,route.km);
  report.closure.stoppedAtGate={consumed:spent,forcedBypass:route.nodes};
}
function allClosures(){
  let journeys=0,minutes=0;
  for(const [i,mode] of Object.keys(T.modes).entries())for(let vehicle=0;vehicle<6;vehicle++)for(let z=0;z<9;z++){
    const s=probe(70+journeys,9*z+4,9*((z+4)%9)+4,mode);
    s.vehicle=vehicle;
    M.weather(s,(z+vehicle+i)%4);
    T.refresh(s);
    step(s);
    for(const district of D.zones)M.force(s,'festival',district.id);
    while(s.loc!==s.steps[0].node){
      const r=T.review(s);
      if(r)assert.ok(T.choose(s,r,journeys%2===0));
      if(!s.leg){
        const node=T.itinerary(s,s.steps).nodes[0];
        const edge=D.adj[s.loc].find(x=>x.to===node).e;
        assert.ok(edge.gate==null||!M.read(s,edge.gate).closed);
      }
      step(s);
      assert.ok(s.t-s.job.start<320);
    }
    journeys++;minutes+=s.t-s.job.start;
  }
  report.closedNetwork={journeys,minutes};
}
function answer(s,allowNew=true,allowAdds=false){
  if(s.prompt)send(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.offer)send(s,s.job?allowAdds?'accept':'reject':allowNew?'accept':'reject',s.offer.id);
}
function compare(s){
  const r=s.reroute;
  assert.ok(r&&r.saved>=(r.turnBack&&s.leg?.wave?(s.leg.delay>=3?0:1):T.cfg.reroute.minimum));
  assert.equal(r.current.minutes-r.alternative.minutes,r.saved);
  near(r.extraKm,r.alternative.km-r.current.km);
  assert.equal(r.extraCost,Math.round(r.extraKm*D.life.vehicles[s.vehicle].kmCost)||0);
  const serialized=G.encode(s),ledger=snapshot(s);
  assert.deepEqual(G.view(s).trip,r.current);
  assert.equal(G.view(s).altRoute.length,r.alternative.nodes.length+1);
  assert.equal(G.encode(s),serialized);
  const branches=['keep','change'].map((action,i)=>{
    const x=G.decode(serialized),trip=i?r.alternative:r.current;
    assert.deepEqual(x.reroute,r);
    send(x,'reroute',action);
    assert.equal(G.act(x,'reroute',action),false);
    assert.equal(x.reroute,null);
    assert.equal(snapshot(x),ledger);
    if(!i||!r.turnBack){
      const leg=structuredClone(s.leg);
      if(!i&&leg?.wave){if(r.retry)leg.wave.again=true;leg.wave.kept=s.t}
      assert.deepEqual(x.leg,leg);
    }
    assert.deepEqual(T.itinerary(x,x.steps).nodes,trip.nodes);
    assert.equal(T.itinerary(x,x.steps).minutes,trip.minutes);
    const y=clone(x);
    while(y.job){
      assert.ok(y.t-s.t<260);
      answer(y,false);
      if(y.reroute)send(y,'reroute','keep');
      G.tick(y);
    }
    const result=y.trips[0];
    assert.ok(!result.forced);
    assert.equal(result.p,s.job.p);
    assert.equal(result.count,s.job.orders.filter(o=>!o.cancelled).length);
    return {finish:y.t,km:paired(result.km),paid:result.paid,delays:result.delays};
  });
  return {at:s.t,reason:r.reason,projectedSaving:r.saved,extraKm:paired(r.extraKm),
    keep:branches[0],change:branches[1]};
}
function dusk(){
  // Different road lengths change the arrival slot. Seed 11 reaches
  // a live queue with the dispatch receiver off during relocation.
  const s=clone(require('./dusk71.json')); // Same 0.7.1 road entry, independent of restaurant timing.
  const r=s.reroute;
  assert.ok(r&&r.current.exposure.queue>0);
  const street=D.adj[s.loc].find(x=>x.to===r.current.nodes[0]).e;
  const state=T.street(street,D.zones.map(z=>M.read(s,z.id)),s.minute);
  assert.ok(state.queue>0&&state.jam>=.85);
  report.dusk=compare(s);
  assert.ok(report.dusk.change.finish<report.dusk.keep.finish);
  const bad=clone(s);
  bad.job.track.parts.at(-1).nodes.push(-1);
  assert.throws(()=>clone(bad));
  const legacy=clone(s);
  legacy.reroute=null;delete legacy.job.track;
  const restored=clone(legacy);
  assert.equal(T.review(restored),null);
  assert.ok(restored.job.track);
}
function sessions(){
  const modes=Object.keys(T.modes);
  const data={seeds:72,minutesPerSeed:260,jobs:0,addons:0,reviews:0,turns:0,rolling:0,samePolicy:0,
    byReason:{},byVehicle:{},projectedMinutes:0,actualMinutes:0,earlier:0,sameTime:0,later:0};
  for(let seed=1;seed<=data.seeds;seed++){
    const s=G.create(seed),mode=modes[seed%modes.length];
    s.vehicle=seed%6;s.owned=[...new Set([...s.owned,s.vehicle])];
    const name=D.life.vehicles[s.vehicle].name;
    data.byVehicle[name]??={starts:0,reviews:0};
    send(s,'route',mode);send(s,'depart',seed%9);
    const until=s.t+data.minutesPerSeed;
    let previous=-Infinity,latestStart=-1,count=0;
    while(s.t<until&&s.session){
      if(!s.job&&s.offer){
        data.jobs++;data.byVehicle[name].starts++;
        send(s,'route',mode);
      }
      const allowAdds=seed%2===0;
      if(s.offer&&s.job&&allowAdds){
        assert.ok(s.offer.addon&&s.job.p===s.offer.p);data.addons++;
      }
      answer(s,true,allowAdds);
      if(s.reroute){
        const r=s.reroute;
        assert.ok(s.job.start!==latestStart||s.t-previous>=T.cfg.reroute.cooldown);
        latestStart=s.job.start;previous=s.t;
        data.reviews++;data.byVehicle[name].reviews++;
        data.samePolicy+=+(r.fromMode===r.toMode);
        data.turns+=+r.turnBack;
        data.rolling+=+(!!s.leg&&s.leg.remaining<s.leg.total);
        const key=r.reason.startsWith('到着見込み')?'到着見込みの遅れ':r.reason;
        data.byReason[key]=(data.byReason[key]||0)+1;
        const pair=compare(s),actual=pair.keep.finish-pair.change.finish;
        data.projectedMinutes+=r.saved;data.actualMinutes+=actual;
        data[actual>0?'earlier':actual===0?'sameTime':'later']++;
        send(s,'reroute','change');
      }
      G.tick(s);
      assert.ok(++count<400);
    }
  }
  assert.ok(data.turns&&data.rolling&&data.samePolicy&&data.addons);
  assert.ok(data.reviews>0&&data.reviews<data.jobs*.25);
  assert.ok(data.actualMinutes>0);
  report.sessions=data;
}
moving();gate();blocked();entryClosure();allClosures();dusk();sessions();
console.log(JSON.stringify(report,null,2));
