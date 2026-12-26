'use strict';
// Separate controlled rider responses from actual, seeded command replays.
// Run with --json for machine-readable snapshots. No browser or packages.
const assert=require('node:assert/strict');
for(const moduleName of ['base','market','life','traffic','events','game'])require('../src/'+moduleName+'.js');
const D=globalThis.DT,{game:G,market:M,life:L}=D;
const round=x=>Math.round(x*100)/100;
const attrs=['body','mind','sleepy','motivation','sat','debt'];
const stats=s=>Object.fromEntries(attrs.map(k=>[k,round(s[k])]));
function act(s,command,value){
  assert.ok(G.act(s,command,value),[command,value,s.t,s.mode].join(' '));
}
function tick(s,n){
  for(let i=0;i<n;i++)assert.ok(G.tick(s));
}
function rider(seed=77123){
  const s=G.create(seed);
  act(s,'depart');
  if(s.prompt==='reluctant')act(s,'resolve','push');
  assert.equal(s.mode,'idle');
  return s;
}
function tired(){
  return Object.assign(rider(),{body:58,mind:64,motivation:45,sleepy:52,debt:16,dutyMin:240,streakMin:220,vigil:440,sleepDeficit:1.2});
}
function breakReplay(){
  const snapshots=[];
  for(const [i,b] of [...L.breaks,{name:'仮眠',minutes:30,cost:0}].entries()){
    const s=tired(),cash=s.cash;
    if(i===L.breaks.length)act(s,'nap',b.minutes);
    else act(s,'takeBreak',i);
    assert.equal(s.cash,cash-b.cost);
    assert.equal(s.session.breakCost,b.cost);
    assert.equal(s.history[0].costs.living,b.cost);
    assert.equal(s.until-s.t,b.minutes);
    assert.equal(s.body,58,'a purchase alone has no recovery value');
    assert.equal(G.act(s,'takeBreak',i),false);
    tick(s,7);
    const again=G.decode(G.encode(s));
    for(const x of [s,again])tick(x,b.minutes-7);
    assert.equal(G.encode(s),G.encode(again),'mid-break save should replay exactly');
    assert.equal(s.cash,cash-b.cost);
    assert.equal(s.streakMin,0);
    assert.equal(s.breakMin,b.minutes);
    assert.equal(s.dutyMin,240);
    assert.equal(s.debt,16);
    assert.equal(s.breakStyle,-1);
    assert.ok(s.body<58&&s.mind<64&&s.sleepy<52&&s.motivation>45);
    assert.equal(s.mode,'idle');
    snapshots.push({name:b.name,minutes:b.minutes,cost:b.cost,...stats(s),vigil:round(s.vigil),deficit:round(s.sleepDeficit)});
  }
  const [short,cafe,meal,long,nap]=snapshots;
  assert.ok(cafe.sleepy<short.sleepy&&cafe.mind<short.mind);
  assert.ok(meal.body<cafe.body&&meal.sat>cafe.sat);
  assert.ok(long.mind<meal.mind&&nap.sleepy<short.sleepy&&nap.deficit<cafe.deficit&&nap.vigil<short.vigil);
  const poor=tired();poor.cash=-500;
  const save=G.encode(poor);
  for(const id of [1,2,-1,5,1.5])assert.equal(G.act(poor,'takeBreak',id),false);
  assert.equal(save,G.encode(poor));
  act(poor,'takeBreak',0);
  tick(poor,3);act(poor,'resume');
  assert.ok(poor.streakMin>0&&poor.body>short.body&&poor.cash===-500);
  return {start:stats(tired()),snapshots};
}

function replayUntilForced(style){
  // Most sheltered vehicle, no jobs, fixed dry weather and no long rides.
  // Rotate one block of work with a break, including after midnight. Even
  // repeated naps and short stops cannot keep the rider active indefinitely.
  const s=rider();
  s.vehicle=5;s.owned.push(5);M.weather(s,0);
  for(let p=0;p<4;p++)act(s,'platform',p);
  let count=0;
  const start=s.t;
  while(s.mode==='idle' && s.t-start<4800){
    for(let i=0;i<35&&s.mode==='idle';i++)tick(s,1);
    if(s.mode!=='idle')break;
    const duty=s.dutyMin,carry=s.debt;
    if(style==='nap')act(s,'nap',30);
    else act(s,'takeBreak',style);
    const n=s.until-s.t;
    tick(s,n);
    assert.equal(s.dutyMin,duty);
    assert.ok(s.debt>=carry || s.day!==Math.floor((s.t-n)/1440));
    count++;
  }
  if(s.mode==='return')tick(s,1);
  const q=s.sessions.at(-1);
  assert.ok(q?.forced && !s.session && s.mode==='home','work/rest loop always ends');
  assert.ok(q.work>600&&q.breakMin>=180&&s.dutyMin===q.work);
  return {style:style==='nap'?'仮眠':L.breaks[style].name,count,work:q.work,breaks:q.breakMin,
    elapsed:s.t-start,...stats(s)};
}

function goalResponse(){
  function test(change=()=>{},index=0,seed=77123){
    const s=rider(seed);
    Object.assign(s,{mind:57,motivation:52,body:60,dutyMin:400});
    s.history[0].gross=s.goals[0];
    change(s);
    const {motivation,mind,sat}=s;
    L.achievement(s,index);
    assert.ok(s.sat>sat&&s.mind<mind);
    return {drive:round(s.motivation-motivation),satisfaction:round(s.sat-sat),mind:round(s.mind-mind)};
  }
  const ordinary=test(),tiny=test(s=>{s.goals[0]=1;});
  const quest=test(s=>{s.weekCounts[0]=M.quests[s.quest].count-1;});
  const urgent=test(s=>{s.cash=4000;s.savings=0;});
  const fit=test(s=>{s.body=s.mind=20;});
  const behind=test(s=>{s.day=5;s.history[5]=s.history[0];});
  const hot=test(()=>{},0,449);
  assert.ok(M.read(G.create(449),5).surge,'seeded high-price region');
  assert.ok(ordinary.drive<0 && ordinary.mind<0);
  assert.ok(Math.abs(tiny.mind)<.01);
  for(const v of [quest,urgent,fit,behind,hot])assert.ok(v.drive>ordinary.drive);
  assert.ok(hot.drive>=0&&quest.drive>=0);
  return {ordinary,tiny,quest,urgent,fit,behind,hot,week:test(()=>{},1),month:test(()=>{},2)};
}

function countedOnce(){
  const s=rider();
  act(s,'goals',[1,1,1]);
  function runOrder(x){
    for(let i=0;i<200&&!x.offer;i++)tick(x,1);
    act(x,'accept',x.offer.id);
    for(let i=0;i<300&&x.job;i++){
      if(x.prompt)act(x,'resolve','wait');
      if(x.offer)act(x,'reject');
      tick(x,1);
    }
    assert.equal(x.mode,'idle');
  }
  runOrder(s);
  assert.deepEqual(s.history[0].met,[true,true,true]);
  assert.equal(s.flow.filter(e=>e.type==='goal').length,3);
  act(s,'goals',[1e6,2e6,3e6]);
  const control=G.decode(G.encode(s));
  act(s,'goals',[2,2,2]);
  runOrder(s);runOrder(control);
  assert.equal(s.flow.filter(e=>e.type==='goal').length,3);
  // Changed goals can affect drive over time. Completion must not grant
  // another satisfaction bonus or relief award after the goal is toggled.
  assert.equal(s.sat,control.sat);
  assert.equal(s.latestGoal.id,control.latestGoal.id);
  return {notices:3,completed:s.session.count};
}

function psychology(){
  const s=tired();s.motivation=42;
  const common=stats(s);
  const first=G.encode(s);
  const rest=L.advice(s,12);
  assert.equal(rest.kind,'rest');
  assert.equal(first,G.encode(s),'advice cannot mutate game state or seed');
  const far=L.advice({...s,body:76},72);
  assert.equal(far.kind,'home');assert.match(far.text,/72/);
  const unmet=L.advice({...s,mind:93},9);
  assert.equal(unmet.kind,'home');assert.match(unmet.text,/目標/);
  const met=structuredClone(s);met.history[0].gross=met.goals[0];
  const after=L.advice(met,12);
  assert.equal(after.kind,'home');assert.match(after.text,/達成/);
  assert.equal(L.advice(rider(),10).kind,'mood');

  const good=structuredClone(s);
  L.offerMood(good,{id:9,pay:1800,km:3.1,eta:20});
  const poor=structuredClone(s);
  const low={id:4,pay:255,km:2.4,eta:18};
  L.offerMood(poor,low);assert.equal(poor.motivation,s.motivation);
  poor.inbox=[1,2].map(id=>({id,t:s.t-id,pay:260,n:1,rate:900}));
  L.offerMood(poor,low);
  assert.ok(poor.motivation<s.motivation&&good.motivation>s.motivation);
  assert.equal(L.efficiency(good),L.efficiency(poor));
  const o={p:0,orders:[{}],rain:0,peak:.4,promo:false,factor:1,tariff:1};
  assert.ok(M.pay(good,o,4,24)>0);
  assert.equal(M.pay(good,o,4,24),M.pay(poor,o,4,24));
  const net=(minutes,km)=>{
    const trip=structuredClone(s);trip.job={start:s.t-minutes,startKm:0};trip.session.km=km;
    L.reward(trip,1400,1);return round(trip.motivation);
  };
  assert.ok(net(19,4)>net(78,23));
  const drift=values=>{
    const x=Object.assign(structuredClone(s),values);
    for(let i=0;i<30;i++){L.tick(x);x.t++;x.minute++;}
    return stats(x);
  };
  const usual=drift({}),silence=drift({idleMin:45}),delayed=drift({leg:{delay:12}});
  assert.ok(silence.motivation<usual.motivation&&silence.mind>usual.mind);
  assert.ok(delayed.motivation<usual.motivation&&delayed.mind>usual.mind);
  return {common,rest,far,unmet,after,good:round(good.motivation),poor:round(poor.motivation),
    efficient:net(19,4),slow:net(78,23),usual,silence,delayed};
}

function adviceCooldown(){
  const s=tired();s.next=s.t+150;
  tick(s,5);assert.ok(s.advice);
  const at=s.t;
  act(s,'advice','continue');
  tick(s,89);assert.equal(s.advice,null);
  tick(s,5);assert.ok(s.advice);
  const gap=s.advice.t-at;
  act(s,'advice','more');assert.equal(s.again,1);
  s.next=s.t+1;
  for(let i=0;i<200&&!s.offer;i++)tick(s,1);
  act(s,'accept',s.offer.id);assert.equal(s.again,2);
  for(let i=0;i<300&&s.job;i++){
    if(s.prompt)act(s,'resolve','wait');
    if(s.offer)act(s,'reject');
    tick(s,1);
  }
  assert.equal(s.advice?.kind,'again');
  assert.ok(s.session.count>0&&s.history[0].gross<s.goals[0]);
  act(s,'return');
  for(let i=0;i<240&&s.mode!=='home';i++)tick(s,1);
  assert.equal(s.mode,'home');assert.ok(!s.sessions.at(-1).forced);
  return {gap,sales:s.history[0].gross,target:s.goals[0]};
}

const results={breaks:breakReplay(),goals:goalResponse(),once:countedOnce(),psychology:psychology(),
  decisions:adviceCooldown(),exhaustion:[0,1,2,3,'nap'].map(replayUntilForced)};
if(process.argv.includes('--json'))console.log(JSON.stringify(results,null,2));
else {
  console.log('PASS  Motivation, goal effects, one-time awards, decisions, break fees, recovery, save replay and forced return.');
  console.table(results.goals);console.table(results.breaks.snapshots);console.table(results.exhaustion);
}
