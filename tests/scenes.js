'use strict';
// node tests/scenes.js [--write] [--ui]
// Regenerate just the five 0.3 examples after verifying every decision branch.
// Older saves remain migration fixtures for tests/scenario.js.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game','scenario'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,market:M,traffic:T,life:L}=D;
const copy=s=>G.decode(G.encode(s));
function act(s,a,v){assert.ok(G.act(s,a,v),`${D.clock(s.t)} ${a} ${v??''}`)}
function advance(s,predicate,limit=90){
 const until=s.t+limit;
 while(!predicate(s)){
  assert.ok(!s.prompt&&!s.offer&&!s.reroute&&s.t<until,'Unexpected decision or time limit at '+D.clock(s.t));
  assert.ok(G.tick(s));
 }
 return s;
}
function home(s){
 const h=copy(s);
 act(h,'return');
 advance(h,r=>r.mode==='home');
 assert.ok(h.receipt&&!h.session);
 assert.equal(h.receipt.gross,G.day(h).gross);
 assert.equal(h.receipt.net,h.receipt.gross-h.receipt.fees);
 return h;
}
function oneMore(s,pay,platform,delayed=false){
 const j=copy(s);
 act(j,'advice','more');
 advance(j,r=>r.offer);
 if(pay){
  assert.equal(j.t,s.t+1);
  assert.equal(j.offer.pay,pay);
  assert.equal(j.offer.p,platform);
  assert.ok(M.value(j,j.offer).hot);
 }
 act(j,'accept',j.offer.id);assert.equal(j.again,2);
 if(delayed){
  advance(j,r=>r.prompt);
  assert.equal(j.prompt,'incident');
  assert.ok(j.incident.forfeit>0);
  act(j,'resolve','wait');
 }
 while(j.job){
  advance(j,r=>!r.job||r.reroute||r.prompt);
  if(j.prompt)act(j,'resolve','wait');
  if(j.reroute)act(j,'reroute','keep');
 }
 assert.equal(j.advice.kind,'again');
 assert.ok(j.session.gross>s.session.gross);
 return copy(j);
}
function pause(s,index){
 const b=copy(s),option=L.breaks[index];
 act(b,'takeBreak',index);
 advance(b,r=>r.mode==='idle');
 assert.equal(b.t-s.t,option.minutes);
 assert.equal(s.cash-b.cash,option.cost);
 assert.equal(b.streakMin,0);
 assert.equal(s.dutyMin,b.dutyMin);
 assert.ok(b.body<s.body&&b.mind<s.mind&&b.motivation>s.motivation);
 return b;
}
const examples={A:'A-Dusk',B:'B-Goal',C:'C-SlowDay',D:'D-Cooling',E:'E-Break'};
const snapshots={},write=process.argv.includes('--write');
assert.deepEqual(D.scenes.map(x=>x.id),Object.keys(examples));
assert.throws(()=>D.scene('Z'));
for(const e of D.scenes){
 const s=D.scene(e.id),file=path.join(__dirname,'../examples',examples[e.id]+'.json');
 assert.equal(G.encode(s),G.encode(D.scene(e.id)),'Non-reproducible scene '+e.id);
 assert.ok(e.desc.includes(D.clock(s.t))&&e.desc.includes(D.zones[D.nodes[s.loc].z].name));
 const data=G.encode(s);
 assert.ok(s.session&&s.ready&&!s.prompt&&!s.offer&&!s.reroute);
 snapshots[e.id]={file,data};
 if(!write)assert.deepEqual(G.decode(fs.readFileSync(file,'utf8')),copy(s),'Outdated fixture '+e.id);
}
function scene(id){return G.decode(snapshots[id].data)}

const a=scene('A');
assert.equal(a.routeMode,'distance');
assert.ok(a.t<1080&&a.mode==='delivery');
advance(a,r=>r.reroute,8);
assert.ok(a.t>=1080&&a.reroute.saved>=3&&a.reroute.extraKm>0);
assert.match(a.reroute.reason,/渋滞/);
function arrive(choice){
 const s=copy(a);
 act(s,'reroute',choice);
 assert.ok(!s.reroute&&!G.act(s,'reroute',choice));
 advance(s,r=>!r.job);
 return s;
}
const keep=arrive('keep'),change=arrive('change');
assert.ok(change.t<keep.t);
assert.equal(change.last.earned,keep.last.earned);
assert.equal(change.last.routeGain,a.reroute.saved);
console.log(`A  ${D.clock(a.t)} ${a.reroute.reason}  予測 −${a.reroute.saved}分  継続 ${D.clock(keep.t)}  迂回 ${D.clock(change.t)}`);

const b=scene('B');
assert.ok(b.latestGoal?.t===b.t&&b.latestGoal.data.gross>=b.goals[0]);
assert.ok(b.flow.some(x=>x.type==='surge'&&x.t===b.t));
assert.equal(b.advice.kind,'home');
const now=home(b),more=home(oneMore(b,1109,1));
assert.ok(now.t<more.t&&now.receipt.net<more.receipt.net);
console.log(`B  日商 ${now.receipt.gross}円  即帰宅 ${D.clock(now.t)}  もう1組 ${D.clock(more.t)}  日商 ${more.receipt.gross}円`);

const c=scene('C');
assert.ok(c.session.gross<c.goals[0]&&c.dutyMin>=480&&T.home(c).minutes>=25);
assert.ok(c.mind>=65&&c.motivation<40&&c.body>55);
assert.equal(c.advice.kind,'home');
const finish=home(c),overtime=oneMore(c,0,null,true);
assert.ok(overtime.body>c.body&&overtime.session.gross<c.goals[0]);
assert.ok(finish.receipt.work>c.session.work&&finish.receipt.fees>c.session.fuel);
console.log(`C  稼働 ${c.dutyMin}分  意欲 ${Math.round(c.motivation)}  日商 ${finish.receipt.gross}円  帰宅 ${D.clock(finish.t)}`);

const d=scene('D'),z=D.nodes[d.loc].z;
const market=M.read(d,z),cool=d.flow.find(x=>x.type==='cool');
assert.equal(cool.data.z,z);
assert.ok(d.marketCoolUntil>d.t&&market.frequency<.1&&market.price<1);
const stay=copy(d),move=copy(d);
act(stay,'advice','continue');advance(stay,s=>s.offer);
// Keep the 0.3 no-dispatch transfer for the paired comparison. motion5.js
// covers en-route offers and the associated decisions.
act(move,'moveOnline',false);act(move,'move',5);advance(move,s=>s.mode==='idle');
assert.ok(stay.t-d.t>=8&&move.t<stay.t);
assert.ok(M.read(move,5).frequency>market.frequency);
assert.ok(!move.marketCoolUntil);
pause(d,0);home(d);
console.log(`D  ${cool.text}  待機 ${stay.t-d.t}分  桜凪町への移動 ${move.t-d.t}分`);

const e=scene('E');
assert.equal(e.advice.kind,'rest');
assert.ok(e.streakMin>=420&&M.read(e,D.nodes[e.loc].z).surge);
const coffee=pause(e,1),rush=oneMore(e,1244,3);
assert.equal(rush.session.count-e.session.count,2);
assert.ok(coffee.body<rush.body&&coffee.mind<rush.mind);
const afterCoffee=home(coffee);
assert.equal(afterCoffee.receipt.fees-afterCoffee.sessions.at(-1).fuel,L.breaks[1].cost);
console.log(`E  コーヒー休憩後の心身疲労 ${Math.round(coffee.mind)}/${Math.round(coffee.body)}  追加稼働後 ${Math.round(rush.mind)}/${Math.round(rush.body)}`);

if(write)for(const {file,data} of Object.values(snapshots))fs.writeFileSync(file,data);
console.log('PASS   A–E, deterministic opening states, migration-safe round trips and alternative outcomes');


if(process.argv.includes('--ui')){
 // Exercise the public buttons in the generated standalone HTML.
 const {click,save,getText}=require('./controls.js')();
 function skipTo(done){
  // Market updates and life events now interrupt some waits before a decision.
  for(let i=0;i<20;i++){
   const s=save();
   if(done(s))return;
   if(s.reroute){click('reroute','keep');continue}
   if(s.prompt==='incident'){click('resolve','wait');continue}
   assert.ok(!s.offer&&!s.prompt&&!s.reroute);
   click('skip');
   const next=save();assert.ok(next.t>s.t||done(next));
  }
  assert.fail('No scene decision within 20 skips');
 }
 function begin(id){
  click('open','help');click('open','scenes');
  assert.ok(getText('mbody').includes(D.scenes.find(e=>e.id===id).title));
  click('scenario',id);
  assert.equal(save().t,scene(id).t);
  assert.ok(save().managed);
 }
 for(const choice of ['change','keep']){
  begin('A');skipTo(s=>s.reroute);
  assert.equal(save().reroute.saved,a.reroute.saved);
  assert.match(getText('bid'),/迂回する/);
  click('reroute',choice);skipTo(s=>!s.job);
  assert.equal(save().last.at,(choice==='change'?change:keep).t);
 }
 begin('B');
 assert.match(getText('moment'),/目標達成/);
 assert.match(getText('bid'),/帰宅/);
 click('advice','more');skipTo(s=>s.offer);
 assert.match(getText('bid'),/DELIPORT/);
 assert.equal(save().offer.pay,1109);
 click('accept');skipTo(s=>!s.job);
 assert.equal(save().advice.kind,'again');
 click('open','returnPlan');click('backPlan','direct');skipTo(s=>s.mode==='home');
 assert.equal(save().receipt.gross,more.receipt.gross);
 begin('C');
 assert.match(getText('bid'),/帰宅/);
 click('open','returnPlan');click('backPlan','direct');skipTo(s=>s.mode==='home');
 assert.equal(save().receipt.net,finish.receipt.net);
 begin('D');
 assert.match(getText('moment'),/川見.+鈍化/);
 click('advice','continue');skipTo(s=>s.offer);
 assert.equal(save().t,stay.t);
 assert.equal(save().offer.pay,stay.offer.pay);
 begin('E');
 assert.match(getText('bid'),/休憩/);
 click('open','break');click('takeBreak',1);skipTo(s=>s.mode==='idle');
 assert.equal(save().t,coffee.t);assert.equal(save().mind,coffee.mind);
 begin('E');click('advice','more');skipTo(s=>s.offer);
 assert.equal(save().offer.pay,1244);
 assert.equal(save().offer.orders.length,2);
 console.log('PASS   Offline HTML buttons for A–E, reroute, one more, return, waiting, coffee and NEX dispatch');
}

