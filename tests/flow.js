'use strict';
// Runs through the public buttons of the same HTML shipped to the player.
// Injected fixtures below are isolated from real browser storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const harness=require('./controls.js');
const x=harness(true);
const {env,get,getText,step,click,save,handlers,locals,elapse}=x,D=env.DT,G=D.game;
const pref=k=>{click('open','settings');click('pref',k);click('close')};
const again=(s)=>{
 locals.set('tycoon.aonagi.073.3',G.encode(s));
 click('open','settings');click('load',3);
};
// A timed quest notice can legitimately precede the next route decision.
// Only resume past those notices. An unexpected prompt must fail the test.
const skipTo=(expected,label)=>{
 let s=save();
 for(let i=0;i<12;i++){
  const t=s.t,prevSeq=s.flowSeq;click('skip');s=save();
  if(expected(s))return s;
  assert.ok(s.t>t&&s.flow.some(e=>e.id>(prevSeq||0)&&['newQuest','questStart','questDeadline','quest','delay','kitchen','congestion','restriction','traffic'].includes(e.type)),
    'unexpected stop before '+label+' at '+s.t+' in '+s.mode);
 }
 assert.fail('did not reach '+label);
};
assert.ok(get('modal').open);assert.match(getText('mbody'),/準備|参加しない/);
assert.match(get('mbody').innerHTML,/data-act="start" [^>]*disabled/);
assert.match(getText('mbody'),/1月1日（月） 00:00/);
assert.match(getText('mbody'),/1月8日（月） 00:00/);
click('open','book');
for(const z of D.zones)assert.ok(getText('mbody').includes(z.name));
for(const p of D.market.platforms)assert.ok(getText('mbody').includes(p.name));
click('close');
click('close');step(8);assert.match(getText("time"),/11:00/);if(!get('modal').open)click('open','intro');
assert.ok(get('modal').open);assert.equal(get('modal').className,'intro');
click('platform',0);click('platform',0);assert.equal(save().t,660);
click('quest',-1);assert.equal(save().explicitQuest,true);assert.equal(save().ready,false);
const other=harness(true);assert.equal(other.get('modal').className,'intro');
click('start');assert.equal(save().quest,-1);assert.equal(save().ready,true);step(50);assert.equal(save().t,660);
assert.match(getText('sideinfo'),/不参加/);
for(const p of ['report','apps','home','news','book']){
 if(p==='book')click('open','help');
 click('open',p);click('close');
}
console.log('PASS    deliberate opt-out and saved prep. All 9 districts and 4 brands in handbook.');
pref('offer');pref('fx');pref('cook');
click('depart');click('skip');
assert.ok(save().offer);const {leftMs:ms,pay:firstFare,p:firstPlatform}=save().offer;
assert.ok(firstFare>0);assert.equal(firstPlatform,1);
assert.match(getText('bid'),/DELIPORT/);
elapse(25000);assert.equal(save().offer.leftMs,ms);
assert.match(getText('bid'),/停止中/);
click('accept');assert.equal(save().job.total,firstFare);
click('speed',2);step(2);const paid=skipTo(s=>s.mode==='idle','first drop');
assert.equal(paid.last.earned,firstFare);assert.equal(paid.history[0].gross,firstFare);
assert.equal(paid.last.p,firstPlatform);assert.equal(paid.trips[0].paid,firstFare);
assert.equal(save().prompt,null);
click('open','returnPlan');click('backPlan','direct');if(save().mode==='return')skipTo(s=>s.mode==='home','home');
assert.equal(save().receipt.gross,firstFare);
click('open','recap');assert.match(getText('mbody'),/今週の売上/);
assert.match(getText('mbody'),/実質収益/);click('close');
console.log('PASS    pause offer timer, automatic wait, return receipt and handover.');
pref('traffic');
click('open','help');click('open','scenes');click('scenario','A');click('speed',2);for(let k=0;k<32&&save().t<1081;k++)step(1);assert.equal(save().reroute,null);skipTo(s=>s.mode==='idle','automatic detour');
assert.equal(save().reroute,null);assert.equal(save().last.routeGain,5);
assert.equal(save().last.at,1088);
click('open','report');assert.match(getText('mbody'),/短縮見込 5分/);click('close');
pref('traffic');
click('open','help');click('open','scenes');click('scenario','A');skipTo(s=>!!s.reroute,'detour review');
assert.equal(save().reroute.saved,5);const at=save().t;
step(30);assert.match(getText('bid'),/迂回/);step(30);assert.equal(save().t,at);
const r=save();assert.equal(r.reroute.saved,5);
again(r);click('reroute','keep');skipTo(s=>s.mode==='idle','original route');assert.equal(save().last.at,1090);
assert.equal(save().last.routeGain,0);
console.log('PASS    automatic detour, pause for explicit review, reloading during detour and route journal.');
pref('cook');pref('offer');
click('open','settings');get('seed').value=String(D.config.seed);click('new');
click('quest',1);click('start');click('depart');click('skip');
const manualFare=save().offer.pay;assert.equal(manualFare,firstFare);
// A guaranteed delayed order, scheduled before acceptance, to exercise the manual controls.
const staged=save();for(const o of staged.offer.orders){o.readyAt=staged.t+16;o.redo=true}again(staged);
click('accept');click('skip');
assert.equal(save().prompt,'incident');click('resolve','wait');
for(let i=0;i<12&&!save().job.orders[0].picked;i++)click('finishCooking');assert.ok(save().job.orders[0].picked);
assert.equal(skipTo(s=>s.mode==='idle','manual drop').last.earned,manualFare);
console.log('PASS    fast-forward after making a cooking decision.');
const live=D.liveShow(),date=live.t;
G.emit(live,'fatigue','同時警告の試験',{interrupt:true});
again(live);
assert.ok(save().offer.addon);assert.match(getText('desk'),/同時警告の試験/);
click('open','moments');assert.match(getText('mbody'),/同時警告の試験/);click('close');assert.equal(save().t,date);
const prior=fs.readFileSync(path.join(__dirname,'../examples/Live-1827.json'),'utf8');
locals.set('tycoon.aonagi.02.auto',prior);
click('open','settings');click('load','older');
assert.equal(save().origin,2);assert.equal(save().version,7);assert.equal(save().offer.pay,JSON.parse(prior).offer.pay);
click('accept');assert.equal(locals.get('tycoon.aonagi.02.auto'),prior);
console.log('PASS    concurrent offer + notice remain legible in markup. Old storage copied without writes.');
const s=D.scene('B');assert.ok(s.latestGoal);
again(s);click('open','moments');assert.match(getText('mbody'),/意欲/);
assert.match(getText('mbody'),/目標達成/);click('close');
const broken=G.decode(G.encode(s));broken.flow.find(e=>e.type==='goal').data=null;
assert.throws(()=>G.decode(G.encode(broken)));
const sceneA=D.scene('A');G.skip(sceneA,8,s=>!!s.reroute);
assert.ok(sceneA.reroute);sceneA.reroute.alternative.nodes[0]=999;
assert.throws(()=>G.decode(G.encode(sceneA)));
console.log('PASS    goal snapshot, malformed alert and malformed alternate path.');

