'use strict';
// Controlled endurance comparison. No offers, earnings, incentives or driving choices
// confound the cost of identical workloads. Uses archived versions. Supply --old PATH to override v0.1.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const args=process.argv.slice(2), oldArg=args.indexOf('--old');
const oldPath=oldArg===-1?path.join(__dirname,'../reference/DeliveryTycoon-0.1'):path.resolve(args[oldArg+1]);
const hasOld=fs.existsSync(path.join(oldPath,'src/life.js'));
function engine(dir) {
  const ctx=vm.createContext({});
  for(const name of ['base','life','market']) {
    const file=path.join(dir,'src',name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
  }
  return ctx.DT;
}
if(oldArg!==-1&&!hasOld)throw new Error('Provide the original 0.1 project with --old PATH');
const before=hasOld?engine(oldPath):null;
const previous=engine(path.join(__dirname,'../reference/DeliveryTycoon-0.2'));
const current=engine(path.join(__dirname,'..'));
const pick=n=>Math.round(n*10)/10;
const record=()=>({work:0,gross:0,expenses:0,free:0,costs:{living:0,rent:0,fuel:0,repair:0,fun:0,buy:0}});
const stats=s=>Object.fromEntries(['body','mind','sleepy','debt','sat','motivation'].map(x=>[x,pick(s[x])]));

function run(D,{seed=77123,vehicle=2,rain=0,start=660,gear=[],rested=false,deprived=false,limit=960,homeSleep=480,blanket=false}={}){
  const L=D.life;
  const s={day:0,t:start,minute:start,rng:seed,logs:[],history:[record()],mode:'home',loc:49,
    streakMin:0,dutyMin:0,breakMin:0,rain};
  L.init(s);s.vehicle=vehicle;s.gear=gear.slice();
  if(deprived)Object.assign(s,{sleepDeficit:6,sleepy:31,vigil:120});
  s.session={work:0,breakMin:0};
  const rows=[],warnings=[];
  let warned=0;
  function tick(mode,motion={}){
    s.mode=mode;
    const work=mode==='delivery';
    if(work){s.streakMin++;s.dutyMin++;s.session.work++;s.history[s.day].work++}
    else if(mode==='break'){
      s.breakMin++;s.session.breakMin++;
      s.streakMin=(s.breakMin-1)%30>=14?0:Math.max(0,s.streakMin-1.5);
    }
    L.tick(s,motion);s.t++;s.minute=s.t%1440;
    if(!s.minute){
      const prev=s.history[s.day++];s.history.push(record());
      L.daily(s,prev);
    }
    for(const name of ['body','mind','sat','sleepy','debt','motivation'])assert.ok(s[name]>=0&&s[name]<=100,name);
    if(work&&L.riskLevel){
      const lv=L.riskLevel(s);
      if(lv>warned){warnings.push({level:lv,active:s.dutyMin});warned=lv}
    }
  }
  for(let i=1;i<=limit;i++){
    // A consistent three minutes in five moving; otherwise an outdoor handoff.
    if(rested&&(i===211||i===421||i===631)){
      for(let j=0;j<30;j++)tick('break');
    }
    tick('delivery',{km:i%5>1?.28:0,slope:.25});
    const cap=Math.max(s.body,s.sleepy)>=100;
    if(i%120===0||cap||i===limit){
      const copy=JSON.stringify(s),risk=L.risk?.(s);
      if(risk){
        assert.equal(copy,JSON.stringify(s),'forecast is read-only');
        assert.equal(risk.level,L.riskLevel(s),'label and warning must match');
        assert.ok(Number.isInteger(risk.mins)&&risk.mins>=0&&risk.mins<=1440);
        assert.ok(risk.mins>0||cap);
      }
      rows.push({active:i,rest:s.breakMin,...stats(s),...(risk?{level:risk.level,minutesLeft:risk.mins}:{} )});
    }
    if(cap)break;
  }
  const atStop=rows.at(-1),forced=Math.max(s.body,s.sleepy)>=100;
  s.session=null;s.mode='sleep';
  if(blanket)s.gear.push(3);
  L.action(s,'sleep');
  for(let j=0;j<homeSleep;j++)tick('sleep');
  L.wake(s,'sleep');
  return {seed,vehicle,rain,start,rested,gear,limit,rows,forced,atStop,warnings,afterSleep:stats(s)};
}
function check(){
  const fresh=run(current,{limit:600});
  const rested=run(current,{limit:600,rested:true});
  const bed=run(current,{limit:600,blanket:true});
  const rain=run(current,{rain:2});
  const raincoat=run(current,{rain:2,gear:[0,1]});
  const bike=run(current,{vehicle:0}),mini=run(current,{vehicle:3}),full=run(current),car=run(current,{vehicle:5});
  const indebted=run(current,{deprived:true});
  const late=run(current,{start:19*60,limit:600});
  assert.ok(!fresh.forced&&fresh.atStop.active===600,'no automatic cutoff at ten hours');
  assert.ok(full.atStop.active>600&&full.atStop.active<720,'continuous dry scooter has a physical limit');
  assert.deepEqual(full.warnings.map(w=>w.level),[1,2,3,4,5]);
  assert.ok(rested.atStop.body<fresh.atStop.body-12&&rested.atStop.mind<fresh.atStop.mind-6);
  assert.ok(rested.atStop.debt<fresh.atStop.debt&&rested.atStop.sat>fresh.atStop.sat);
  assert.ok(rested.afterSleep.body<fresh.afterSleep.body&&rested.afterSleep.debt<fresh.afterSleep.debt);
  assert.ok(bed.afterSleep.body<fresh.afterSleep.body&&bed.afterSleep.mind<fresh.afterSleep.mind);
  assert.ok(rain.atStop.active<raincoat.atStop.active);
  assert.ok(bike.atStop.active<full.atStop.active&&car.atStop.active>mini.atStop.active&&mini.atStop.active>full.atStop.active);
  assert.ok(indebted.atStop.active<full.atStop.active);
  assert.ok(late.atStop.active>=480&&late.atStop.debt>10,'cost must survive midnight');
  const probes={};
  for(const [key,D] of Object.entries({v01:before,v02:previous,v03:current})){
    if(!D)continue;
    probes[key]=[false,true].map(rested=>run(D,{rested,limit:600}));
  }
  if(before){
    const old=probes.v01[0];
    assert.ok(fresh.atStop.body>old.atStop.body+12&&fresh.atStop.debt>old.atStop.debt+10);
  }
  for(let i=0;i<2;i++){
    const old=probes.v02[i],now=probes.v03[i];
    assert.ok(now.atStop.body>old.atStop.body && now.atStop.debt>old.atStop.debt);
    assert.ok(now.atStop.motivation<old.atStop.motivation);
  }
  // A projection responds to weather, equipment and the amount of rest already taken.
  const f={t:660,minute:660,day:0,loc:49,rain:0,logs:[]};
  current.life.init(f);
  const risk=(mods={})=>current.life.risk({...f,...mods});
  assert.equal(risk().level,0);
  assert.equal(risk({body:100}).mins,0);
  assert.equal(risk({sleepy:100}).level,5);
  assert.ok(risk({rain:2}).mins<risk({rain:2,gear:[1]}).mins);
  assert.ok(risk({streakMin:420,dutyMin:510}).mins<risk({streakMin:0,dutyMin:510,breakMin:45}).mins);
  assert.ok(risk({vigil:1000}).mins<risk({vigil:90}).mins);
  // The comparison above isolates strain using the same clock-based cold period
  // as 0.1. Also verify live temperature and protective clothing in 0.3.
  const night={minute:240,t:240,market:{seed:832}};
  assert.ok(current.market.temperature({...f,...night})<current.life.cfg.load.coldStartC);
  assert.ok(risk(night).mins<risk({...night,gear:[0]}).mins);
  assert.ok(risk({sat:20,motivation:5}).mins<risk({sat:90,motivation:90}).mins);
  assert.ok(risk({debt:50}).mins<risk().mins);
  const schedules=[];
  for(let vehicle=0;vehicle<6;vehicle++)for(const start of [660,1140])for(const rain of [0,2])for(const rested of [false,true]){
    const opts={vehicle,start,rain,rested};
    const v03=run(current,opts),v02=run(previous,opts);
    const v01=before&&run(before,opts);
    schedules.push({...opts,v01:v01?.atStop.active??null,v02:v02.atStop.active,v03:v03.atStop.active,
      forced02:v02.forced,forced03:v03.forced,
      debt02:v02.afterSleep.debt,debt03:v03.afterSleep.debt});
  }
  const summary={};
  for(const v of ['v02','v03']){
    const capped=schedules.filter(r=>r['forced'+v.slice(1)]).map(r=>r[v]).sort((a,b)=>a-b);
    summary[v]={n:schedules.length,forced:capped.length,reach600:schedules.filter(r=>r[v]>=600).length,
      limits:[0,.25,.5,.75,1].map(p=>capped[Math.floor((capped.length-1)*p)]),
      meanLimit:pick(capped.reduce((x,y)=>x+y,0)/capped.length)};
  }
  assert.ok(summary.v03.meanLimit<summary.v02.meanLimit);
  // Typical bad-rest / good-rest contrasts after the same 10h of activity.
  const sleep=Object.fromEntries([240,360,480,600].map(minutes=>[minutes,run(current,{limit:600,homeSleep:minutes}).afterSleep]));
  assert.ok(sleep[240].motivation<sleep[480].motivation);
  assert.ok(sleep[360].debt>sleep[600].debt && sleep[360].mind>sleep[600].mind);
  return {conditions:'Fixed 60% moving, slope 0.25. No offers or income feedback. Fixed weather and identical clock-based cold periods. Optional 30min rest after 210,420,630 active minutes. Stop at 100 body/sleepiness or censor at 960 min. Limits show min, quartiles and max active minutes for forced stops only. Sleep comparison after 600 min dry scooter unbroken.',probes,summary,sleep,schedules};
}
if(require.main===module){
  const results=check();
  if(args.includes('--json'))console.log(JSON.stringify(results,null,2));
  else {
    console.log('PASS  endurance and 48 mixed trajectories. Before-and-after engine:',hasOld?'included':'v0.2 and v0.3 only, provide --old PATH for v0.1');
    for(const [version,list] of Object.entries(results.probes))for(const r of list){
      console.log(version,r.rested?'30m × 2 rest':'through','50cc','snapshot after 8h sleep',r.afterSleep);
      console.table(r.rows.filter(x=>x.active>=240));
    }
    console.table(results.summary);
    console.table(results.schedules.filter(r=>!r.rain&&r.start===660));
  }
}
module.exports={run,check};

