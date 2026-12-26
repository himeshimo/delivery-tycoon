'use strict';
// Re-run from the game directory, node tests/balance5.js. No changes to engine
// state outside regular game actions. --baseline and --quick print diagnostics.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const seeds=[77123,334455,8812];
const allDay={id:2,name:'通し稼働',off:[1],slots:[[630,1290]],quest:2,minRate:0,body:96,pause:true};
const styles=[
  {id:0,name:'朝型',off:[1],slots:[[390,840]],quest:1,minRate:1000,body:90,early:true},
  {id:1,name:'昼夜ピーク集中',off:[1],slots:[[660,840],[1050,1290]],quest:1,minRate:2250,body:88,select:true,legacy:'ピーク選別'},
  allDay,
  {id:3,name:'夕方・夜型',off:[1],slots:[[990,1320]],quest:0,minRate:1050,body:90},
  {id:4,name:'深夜攻略',off:[6],slots:[[1200,1650]],quest:1,minRate:850,body:91,night:true,hub:3,legacy:'深夜遠征'},
  {id:5,name:'生活優先',off:[0,3],slots:[[680,825],[1060,1240]],quest:0,minRate:1200,body:72,leisure:true},
  {...allDay,id:6,name:'クエスト優先',minRate:1800,seek:true},
  {...allDay,id:6,name:'積極移動',afterSilence:10}
];
// Sensitivity trials are excluded from the pooled app tables.
const extraStyles=[
  {...styles.at(-1),name:'移動中オフ',offline:true},
  {...styles[4],name:'深夜移動オフ',offline:true},
  {...allDay,name:'食事なし',fasting:true},
  {...allDay,name:'臨時に登録',register:true},
  {...allDay,name:'推奨目標',preset:true},
  {...allDay,name:'余力を残す',buffer:45}
];
function engine(v){
  const common=['base','market','life','traffic','events'];
  const list=v===5?[...common,'special','living','trips','game']:[...common,'game'];
  for(const name of list)require((v===5?'../src/':'../reference/DeliveryTycoon-0.4/src/')+name+'.js');
  return globalThis.DT;
}
const total=xs=>xs.reduce((a,b)=>a+b,0);
const div=(a,b,n=1)=>b?+(a/b).toFixed(n):null;
const pct=(a,b)=>div(a*100,b,2);
const avg=xs=>div(total(xs),xs.length);
function dist(data){
  if(!data.length)return {n:0};
  const a=data.slice().sort((x,y)=>x-y);
  const q=p=>+a[Math.ceil(p*a.length)-1].toFixed(2);
  return {n:a.length,mean:avg(a),p10:q(.1),p50:q(.5),p90:q(.9),p95:q(.95)};
}
const zone=(D,s)=>D.game.zone?.(s)??D.nodes[s.loc].z;
const period=(D,t)=>D.market.periodOf(Math.floor(t/1440),t%1440);

// All active minutes of a stack are allocated to its original offer. A run
// that crosses midnight thus remains in one cell. No random numbers consumed.
function serviceTable(D){
  const bucket=()=>({offers:0,taken:0,trips:0,minutes:0,gross:0,bonus:0,special:0,fuel:0});
  const rows=D.market.platforms.map(p=>({
    name:p.name,all:bucket(),byPeriod:{},byZone:{},
    fares:[],km:[],cross:0,near:0,far:0,addons:0,takeAddon:0
  }));
  const groups=(r,time,z)=>[r.all,r.byPeriod[period(D,time)]??=bucket(),r.byZone[D.zones[z].name]??=bucket()];
  let online=0,move=0;
  function observe(s,take){
    const o=s.offer,r=rows[o.p];
    if(o.addon){r.addons++;if(take)r.takeAddon++;return}
    r.fares.push(o.pay);r.km.push(o.km);
    if(o.orders.some(x=>D.market.stores[x.store].z!==D.nodes[x.to].z))r.cross++;
    if(o.km<=2)r.near++;
    if(o.km>=6)r.far++;
    for(const b of groups(r,s.t,zone(D,s))){b.offers++;if(take)b.taken++}
    if(s.mode==='move')move++;
  }
  function beforeSkip(s){
    const t=s.t,q=s.session,j=s.job;
    const waiting=s.mode==='idle'||s.mode==='move'&&s.moveOnline;
    const {gross,bonus,specialBonus=0,fuel}=q||{};
    return ()=>{
      if(waiting)online+=s.t-t;
      if(!j)return;
      for(const b of groups(rows[j.p],j.start,j.from)){
        if(!s.job)b.trips++;
        b.minutes+=s.t-t;b.gross+=q.gross-gross;b.bonus+=q.bonus-bonus;
        b.special+=(q.specialBonus||0)-specialBonus;b.fuel+=q.fuel-fuel;
      }
    };
  }
  const rates=b=>({...b,acceptPct:pct(b.taken,b.offers),
    hourlyBase:div((b.gross-b.bonus)*60,b.minutes,0),
    hourlyTotal:div(b.gross*60,b.minutes,0),
    hourlyAfterFuel:div((b.gross-b.fuel)*60,b.minutes,0)});
  const groupRates=g=>Object.fromEntries(Object.entries(g).map(([k,b])=>[k,rates(b)]));
  const report=()=>({online,moveOffers:move,byApp:rows.map(r=>({
    name:r.name,...rates(r.all),perOnlineHour:div(r.all.offers*60,online,2),
    fares:dist(r.fares),km:dist(r.km),nearPct:pct(r.near,r.km.length),farPct:pct(r.far,r.km.length),
    crossPct:pct(r.cross,r.km.length),addons:r.addons,acceptedAddons:r.takeAddon,
    byPeriod:groupRates(r.byPeriod),byZone:groupRates(r.byZone)
  }))});
  return {observe,beforeSkip,report};
}
// Hooks at action/skip boundaries preserve engine RNG and automatic events.
function recorder(D,table){
  const travel={idle:0,move:0,return:0,delivery:0,break:0,nap:0};
  const wake=[],returns=[],voluntary=new Set(),onWayHome=new Set(),rests=[],activeHunger=[];
  let moving=0,movingTake=0,moves=0,moveReached=0,slept=0,breaks=0,homeMeals=0,planned=0;
  const beforeSkip=s=>{
    const t=s.t,mode=s.mode,end=table.beforeSkip(s);
    const q=s.session,wasForced=q?.forced;
    return ()=>{
      end();
      // 0.4 did not mark limit crossings after the return trip had begun.
      // Count that transition explicitly in both versions for fair comparison.
      if(mode==='return'&&!wasForced&&Math.max(s.body,s.sleepy)>=100)onWayHome.add(q.start);
      if(q)travel[mode]+=s.t-t;
      if(mode==='move'&&s.mode==='idle')moveReached++;
      if(mode==='sleep'){
        slept+=s.t-t;
        if(s.mode==='home')wake.push({body:s.body,mind:s.mind,debt:s.debt,sleepy:s.sleepy});
      }
      if(mode==='rest'&&!q)rests.push(s.t-t);
      if(q&&s.hunger!=null&&s.t>t)activeHunger.push(s.hunger);
      if(q&&!s.session)returns.push({body:s.body,mind:s.mind,debt:s.debt});
    };
  };
  function beforeAct(s,name,v){
    if(name==='accept'||name==='reject'){
      table.observe(s,name==='accept');
      if(s.mode==='move'){moving++;if(name==='accept')movingTake++}
    }
    if(name==='return')voluntary.add(s.session.start);
    if(name==='move')moves++;
    if(name==='break'||name==='takeBreak'||name==='living'&&s.session)breaks++;
    if(name==='living'&&v==='homeMeal')homeMeals++;
    if(name==='endDay')planned++;
  }
  function result(s,calendar){
    const all=[...s.sessions,s.session].filter(Boolean);
    const starts=all.map(q=>Math.floor(q.start/1440));
    const weeks=[];
    for(let i=0;i+7<=calendar.length;i+=7)weeks.push(sum(calendar.slice(i,i+7),h=>h.gross));
    const shifts=calendar.filter(h=>h.work),days=shifts.length;
    const forced=s.sessions.filter(q=>q.forced).length;
    const forcedBeforeReturn=s.sessions.filter(q=>q.forced&&!onWayHome.has(q.start)).length;
    const returnLimit=s.sessions.filter(q=>onWayHome.has(q.start)).length;
    const self=s.sessions.filter(q=>!q.forced&&voluntary.has(q.start));
    const missed=self.filter(q=>s.history[Math.floor(q.end/1440)].gross<s.goals[0]).length;
    const special=s.special?.stats||null;
    if(special) assert.equal(special.paid,sum(s.history,h=>h.specialBonus||0),'special bonus ledger');
    assert.equal(travel.move+travel.return+travel.idle+travel.delivery,sum(s.history,h=>h.work),'minutes ledger');
    assert.equal(sum(all,q=>q.gross),sum(s.history,h=>h.gross),'session ledger');
    const goalDays=shifts.filter(h=>h.gross>=s.goals[0]).length;
    const goalWeeks=weeks.filter(g=>g>=s.goals[1]).length;
    return {
      days,goalDays,weeks:weeks.length,goalWeeks,weeklyTotals:weeks,
      atLeast10h:shifts.filter(h=>h.work>=600).length,minutes:sum(shifts,h=>h.work),
      sessions:s.sessions.length,voluntary:self.length,voluntaryMissed:missed,forced,
      forcedBeforeReturn,returnLimit,
      automatic:s.sessions.length-forced-self.length,
      redepartures:starts.length-new Set(starts).size,startDays:new Set(starts).size,
      travel,moves,moveReached,movingOffers:moving,movingTaken:movingTake,breaks,
      homeRestOrMeal:total(rests),meals:s.meals??null,homeMeals,planned,
      slept,wakes:wake.length,afterSleep:{body:avg(wake.map(x=>x.body)),mind:avg(wake.map(x=>x.mind)),
        debt:avg(wake.map(x=>x.debt)),sleepy:avg(wake.map(x=>x.sleepy))},
      afterReturn:{body:avg(returns.map(x=>x.body)),mind:avg(returns.map(x=>x.mind)),debt:avg(returns.map(x=>x.debt))},
      hunger:dist(activeHunger),special,
      questWins:s.history.filter(h=>h.bonus>(h.specialBonus||0)).length
    };
  }
  return {beforeAct,beforeSkip,result};
}

const sum = (arr, fn) => arr.reduce((total, item) => total + fn(item), 0);
const round = x => +x.toFixed(1);
const assertLedger = (s,initial) => {
  assert.equal(s.cash+s.savings, initial+sum(s.history,h=>h.gross-h.expenses), 'cash conservation');
  for(const h of s.history) {
    assert.equal(h.expenses, sum(Object.values(h.costs),v=>v), 'expense ledger day ' + h.day);
    assert.equal(h.count, sum(h.platforms,p=>p.count), 'dispatch ledger day ' + h.day);
    assert.equal(h.gross, sum(h.platforms,p=>p.gross), 'sales ledger day ' + h.day);
  }
};

// Adapted from reference/DeliveryTycoon-0.4/tests/balance.js to preserve
// exact decision order, including returns, discretionary rest and saved games.
function simulate(D,table,style,days,seed){
  const G=D.game,track=recorder(D,table),v5=D.config.version===5;
  let s=G.create(seed);
  const relocateAfter=style.afterSilence;
  const until = 1440*days, initial = s.cash+s.savings;
  let assigned=-1, visited=new Set(), end=0, midday=false, fun=false, relocated=false;
  let starts=0, incidents=0, refused=0, declined=0, accepted=0, extra=0, multi=0, overtime=0, trip=0;
  let endedAt=-1;
  let minFunds=s.cash, peakDebt=0, safety=0;
  const act = (name,v) => {
    track.beforeAct(s,name,v);
    assert.ok(G.act(s,name,v), [style.name, s.day, s.minute, s.mode, name, v].join(' '));
  };
  const skip = (minutes=1440) => {
    const start=s.t;
    const finish=track.beforeSkip(s);
    G.skip(s,Math.min(minutes,until-start));
    finish();
    assert.ok((s.t>start || (s.t===start && s.prompt==='incident')) && s.t<=until, 'time skip stalled/overran at '+start+' '+s.mode);
  };
  if(v5){
    act('style',style.id);
    act('goals',style.preset?D.living.styles[style.id].goals:[13000,75000,300000]);
    act('moveOnline',!style.offline);
    act('homeOnline',false);
  }
  assert.deepEqual(s.goals,style.preset?D.living.styles[style.id].goals:[13000,75000,300000]);
  while(s.t<until) {
    assert.ok(++safety<until*5, 'decision loop stalled');
    const m=s.minute;
    minFunds=Math.min(minFunds,s.cash);
    peakDebt=Math.max(peakDebt,s.debt);
    if(assigned!==s.day){
      assigned=s.day;
      visited.clear();
      fun=false;
      // Resume from a normal save periodically as part of a multiweek run.
      if(s.day && s.day%14===0){
        assertLedger(s,initial);
        s=G.decode(G.encode(s));
      }
    }
    if (s.prompt==='incident') {
      incidents++;
      act('resolve',style.leisure || style.select ? 'ask':'wait');
      continue;
    }
    if (s.prompt) {
      assert.equal(s.prompt,'reluctant');
      refused++;
      act('resolve', style.leisure?'off':s.body>=82?'short':'push');
      if (s.mode==='idle') starts++;
      continue;
    }
    if (s.offer) {
      const o=s.offer, target=D.zones[D.nodes[o.orders.at(-1).to].z];
      const emptyReturn=target.type==='far'?24:target.type==='res'?5:0;
      const rate=(o.pay-o.km*D.life.vehicles[s.vehicle].kmCost)*60/Math.max(1,o.eta+emptyReturn);
      // Peak selection keeps short GO orders for the quest, but screens
      // other firms for deadheading and only diverts for efficient add-ons.
      const good=style.select
        ? (o.p===0 && target.type!=='far') ||
          (rate>=style.minRate*(o.addon?.65:1) && !['far','res'].includes(target.type))
        : rate>=style.minRate*(o.addon?.65:1);
      const questMatch=style.seek&&(
        o.p===0&&G.quest(s).left>0||o.orders.some(x=>D.special?.targets(s,x,o.p).length));
      const take=s.t<end && s.body<style.body && (good||questMatch) &&
        !(style.leisure && (o.eta>40 || s.t+o.eta>end+15));
      if (take) {
        assert.equal(!!o.addon,!!s.job);
        if (s.job) assert.equal(s.job.p,o.p);
        act('accept',o.id);
        accepted++;
        if(o.addon) extra++;
        if(o.orders.length>=2) multi++;
        if(o.orders.length===3) trip++;
      } else {
        act('reject');
        declined++;
      }
      continue;
    }
    if(v5&&(style.seek||style.register)&&(s.mode==='home'||s.mode==='idle')){
      for(const q of s.special.list)if(!q.joined&&s.t<q.start)act('specialJoin',q.id);
    }
    if (s.mode==='home') {
      if (s.weekCounts[0]===0 && s.quest!==style.quest) act('quest',style.quest);
      const slots=style.off.includes(s.day%7)?[]:style.slots;
      const i=slots.findIndex(([a,b],j)=>m>=a && m<b && !visited.has(j));
      if(i!==-1) {
        visited.add(i);
        end=s.day*1440+slots[i][1];
        if(s.body>=style.body || s.sleepy>=95 || (style.leisure && s.mind>78)) continue;
        midday=relocated=false;
        act('depart');
        if(!s.prompt)starts++;
        continue;
      }
      // Day workers aim for 23:00–08:00. The downtown evening route sleeps
      // 04:30–13:00, including on the night with no planned departure.
      const more=slots.some(([a])=>a>m);
      const last=s.sessions.at(-1)?.end;
      if(v5&&!s.ended&&last!=null&&endedAt!==last&&(!more||style.night)){
        act('endDay');endedAt=last;
      }
      const bedtime=style.early?1260:1380;
      if(style.night){
        if(m<270){act('wait',270-m);continue;}
        if(m<540){act('sleepMin',780-m);continue;}
      }else{
        if(m>=bedtime) { act('sleep',style.early?8:9); continue; }
        if(m<(style.early?240:360)) { act('sleep',Math.max(4,Math.round((480-m)/60))); continue; }
      }
      const next=slots.find(([a])=>a>m)?.[0]??(style.night?1440:bedtime);
      if(v5&&!style.fasting&&next-m>=25&&s.hunger>=42){
        act('living','homeMeal');
        continue;
      }
      if(!fun && (style.leisure || slots.length===0) && next-m>=120){
        act('hobby');
        fun=true;
        continue;
      }
      if(next-m>=60 && (s.body>30 || s.mind>35 || s.sleepy>55)){
        act('rest');
        continue;
      }
      const delta=Math.min(next-m,until-s.t);
      for(let j=0;j<delta;j++) G.tick(s);
      continue;
    }
    if(s.mode==='idle'){
      const buffer=style.buffer&&s.session.work>=300&&
        D.life.risk(s).mins<=D.traffic.path(s,s.loc,D.config.home).minutes+style.buffer;
      if(buffer || s.t>=end || s.body>=style.body || s.sleepy>=95){
        if(s.t>=end+30) overtime++;
        act('return');
        continue;
      }
      if(v5&&!style.fasting&&s.hunger>=75&&end-s.t>=30&&s.cash>=390){
        act('living','store');
        if(m>=900)midday=true;
        continue;
      }
      if(style.pause && !midday && m>=900){
        if(v5&&!style.fasting&&s.hunger>=25&&s.cash>=390)act('living','store');
        else act('break');
        midday=true;
        continue;
      }
      // Pay real repositioning time and fuel for the downtown play style.
      if(style.hub!=null && !relocated && D.nodes[s.loc].z!==style.hub){
        relocated=true;
        act('move',style.hub);
        continue;
      }
      // In the separate relocation trial a player reacts to the 10-minute
      // silence notice using only current visible offers/min, rate, and travel ETA.
      if(relocateAfter && s.idleMin>=relocateAfter && end-s.t>=45){
        const value=(z,travel)=>{
          const {frequency,price}=D.market.read(s,z);
          return price/(15+travel+1/Math.max(.001,frequency));
        };
        const here=zone(D,s);
        let score=value(here,0)*1.15, best=here;
        for(const {id} of D.zones){
          if(id===here)continue;
          const travel=D.traffic.path(s,s.loc,id*9+4).minutes;
          const candidate=value(id,travel);
          if(candidate>score && travel+25<end-s.t){score=candidate;best=id}
        }
        if(best!==here){act('move',best);continue}
      }
      skip(end-s.t);
      continue;
    }
    skip();
  }
  assert.equal(s.day,days);
  assert.equal(s.history.length,days+1);
  assertLedger(s,initial);
  const calendar=s.history.slice(0,days);
  // Include any midnight settlement just posted to the next ledger.
  const work=sum(calendar,h=>h.work), gross=sum(s.history,h=>h.gross);
  const count=sum(calendar,h=>h.count), costs=sum(s.history,h=>h.expenses);
  const restDays=calendar.filter(h=>!h.work).length;
  assert.ok(count>0 && Number.isFinite(gross) && work>0, 'no deliveries');
  assert.ok(calendar.every(h=>h.work<=1440 && h.work>=0 && h.km>=0));
  assert.ok(calendar.every(h=>h.sat>=0 && h.sat<=100));
  return {
    style:style.name,goals:s.goals,days,seed,restDays,hours:round(work/60),count,
    hourly:Math.round(gross*60/work),gross,costs,net:gross-costs,
    sat:round(sum(calendar,h=>h.sat)/days),
    assets:s.cash+s.savings,minFunds,peakDebt:round(peakDebt),
    fuel:sum(s.history,h=>h.costs.fuel),km:round(sum(calendar,h=>h.km)),
    bonus:sum(s.history,h=>h.bonus),accepted,declined,extra,multi,trip,refused,overtime,
    incidents,rank:s.rank?.level,starts,
    overnight:s.sessions.filter(q=>Math.floor(q.end/1440)!==Math.floor(q.start/1440)).length,
    mix:s.enabled.map((_,p)=>sum(calendar,h=>h.platforms[p].count)),
    weeklyGross:Math.round(7*gross/days),
    detail:track.result(s,calendar)
  };
}
function summarize(runs){
  const n=runs.length,b=runs.map(r=>r.detail);
  const all=k=>sum(runs,r=>r[k]),a=k=>sum(b,d=>d[k]),m=k=>div(all(k),n,0);
  const travel=k=>sum(b,d=>d.travel[k]);
  const special=k=>b[0].special?sum(b,d=>d.special[k]):null;
  const days=a('days'),sessions=a('sessions'),mins=a('minutes'),move=travel('move'),back=travel('return');
  const sleep=k=>avg(b.map(d=>d.afterSleep[k])),returned=k=>avg(b.map(d=>d.afterReturn[k]));
  return {
    name:runs[0].style,goals:runs[0].goals,gross:m('gross'),net:m('net'),costs:m('costs'),week:m('weeklyGross'),
    weeklySales:dist(b.flatMap(d=>d.weeklyTotals)),hourly:div(all('gross')*60,mins,0),
    meanOfHourly:avg(runs.map(r=>r.hourly)),sat:avg(runs.map(r=>r.sat)),
    count:all('count'),days,goalDays:a('goalDays'),dailyPct:pct(a('goalDays'),days),
    weeks:a('weeks'),goalWeeks:a('goalWeeks'),weeklyPct:pct(a('goalWeeks'),a('weeks')),
    atLeast10h:a('atLeast10h'),longPct:pct(a('atLeast10h'),days),hoursPerDay:div(mins,days*60,2),
    sessions,voluntary:a('voluntary'),voluntaryMissed:a('voluntaryMissed'),voluntaryPct:pct(a('voluntary'),sessions),
    forcedBeforeReturn:a('forcedBeforeReturn'),returnLimit:a('returnLimit'),
    forced:a('forced'),forcedPct:pct(a('forced'),sessions),automatic:a('automatic'),refused:all('refused'),
    redepartures:a('redepartures'),startDays:a('startDays'),relaunchPct:pct(a('redepartures'),a('startDays')),
    breaksPerDay:div(a('breaks'),days,2),breakMinutesPerDay:div(travel('break')+travel('nap'),days),
    mealsPerDay:b[0].meals==null?null:div(a('meals'),all('days'),2),sleepHours:div(a('slept'),60*all('days'),2),
    wakeBody:sleep('body'),wakeMind:sleep('mind'),wakeDebt:sleep('debt'),wakeSleepy:sleep('sleepy'),
    returnBody:returned('body'),returnMind:returned('mind'),returnDebt:returned('debt'),
    bonus:m('bonus'),weeklyWins:a('questWins'),specialPaid:special('paid'),joined:special('joined'),completed:special('completed'),
    moves:a('moves'),moveReached:a('moveReached'),movingOffers:a('movingOffers'),movingTaken:a('movingTaken'),
    offersPerMoveHour:div(a('movingOffers')*60,move,2),idlePerDay:div(travel('idle'),days),
    emptyPerDay:div(move+back,days),movePerDay:div(move,days),returnPerDay:div(back,days),
    kmPerDay:div(all('km'),days),fuelPerDay:div(all('fuel'),days,0)
  };
}
function run(v,days,which){
  const D=engine(v),main=serviceTable(D),runs=[],summary=[];
  const archived=require('../reference/DeliveryTycoon-0.4/tests/results/multiple-seeds.json');
  for(const style of (v===5?[...styles,...extraStyles]:styles)){
    const table=styles.includes(style)?main:serviceTable(D);
    const group=which.map(seed=>{
      const row=simulate(D,table,style,days,seed);
      assert.ok(row.detail.moveReached<=row.detail.moves);
      if(v===4||style.offline)assert.equal(row.detail.movingOffers,0);
      if(v===5&&days===56&&style.hub!=null&&!style.offline)assert.ok(row.detail.movingOffers>0);
      if(style.fasting)assert.equal(row.detail.meals,0);
      const old=archived.find(x=>x.seed===seed&&x.days===days&&x.style===(style.legacy||style.name));
      if(v===4&&old)for(const key of ['gross','net','count','hours','accepted','starts','sat','bonus']){
        assert.equal(row[key],old[key],'0.4 replay '+seed+' '+key);
      }
      return row;
    });
    const a=summarize(group);
    console.log('0.'+v,a.name,a.hourly+'円/h',a.net+'円',a.goalWeeks+'/'+a.weeks+'週',a.forced+'強制',a.forcedBeforeReturn+'稼働中',a.returnLimit+'帰路',a.wakeDebt+'疲労',a.movingOffers+'移動中',a.specialPaid==null?'臨時なし':a.specialPaid+'臨時');
    summary.push(a);runs.push(...group);
  }
  const apps=main.report(),primary=runs.slice(0,styles.length*which.length);
  for(const key of ['gross','bonus'])assert.equal(sum(primary,r=>r[key]),sum(apps.byApp,b=>b[key]),'app '+key);
  assert.equal(sum(primary,r=>r.detail.travel.delivery),sum(apps.byApp,b=>b.minutes),'app minutes');
  assert.equal(sum(primary,r=>r.detail.movingOffers),apps.moveOffers,'moving offers');
  assert.equal(sum(primary,r=>r.accepted+r.declined-r.extra),sum(apps.byApp,b=>b.offers+b.addons-b.acceptedAddons),'app offers');
  return {summary,apps,runs};
}
if(require.main===module){
  const quick=process.argv.includes('--quick'),baseline=process.argv.includes('--baseline');
  const current=process.argv.includes('--current');
  const days=quick?7:56,which=quick?[seeds[0]]:seeds;
  const previous=current?null:run(4,days,which);
  const updated=baseline?null:run(5,days,which);
  if(!quick&&previous&&updated){
    const result={days,seeds,goals:[13000,75000,300000],styles,extraStyles,previous,updated};
    const dir=path.join(__dirname,'results');
    const md=report(result);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'balance5.json'),JSON.stringify(result,null,2)+'\n');
    fs.writeFileSync(path.join(dir,'balance5.md'),md);
  }
}


function report({days,seeds,previous,updated}){
  const lines=[],write=(...text)=>lines.push(...text,'');
  const money=n=>n.toLocaleString('ja-JP'),delta=n=>(n>0?'+':'')+money(n);
  const percent=n=>n!=null?n+'%':'—';
  const detail=(a,k)=>a.summary.find(s=>s.name===k);
  const a=detail(previous,'通し稼働'),b=detail(updated,'通し稼働');
  const move=detail(updated,'積極移動'),off=detail(updated,'移動中オフ');
  const night=detail(updated,'深夜攻略'),direct=detail(updated,'深夜移動オフ');
  const preset=detail(updated,'推奨目標'),stop=detail(updated,'余力を残す');
  const length=styles.length,groups=updated.summary.slice(0,length);
  const top=key=>groups.reduce((one,two)=>two[key]>one[key]?two:one);
  const cols=row=>'| '+row.map(v=>v??'—').join(' | ')+' |';
  function table(header,rows){
    write(cols(header),cols(header.map((_,i)=>i?'---:':'---')),...rows.map(cols));
  }
  const gen=(v,list,row)=>list.map(x=>[x.name,'0.'+v,...row(x)]);
  const both=row=>previous.summary.flatMap((x,i)=>[[x.name,'0.4',...row(x)],[x.name,'0.5',...row(groups[i])]]);
  const slots=r=>r.slots.map(([a,b])=>[a,b].map(t=>(t>=1440?'翌':'')+
    String(Math.floor(t%1440/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')).join('〜')).join(' / ');
  write('# DELIVERY TYCOON 0.5　稼働戦略の比較');
  write('## どの稼ぎ方に何が残ったか');
  write(`0.5の8方針で、56日間の資産純増が最大だったのは${top('net').name}（${money(top('net').net)}円）。稼働1時間あたりの売上は${top('hourly').name}（${money(top('hourly').hourly)}円）、平均満足度は${top('sat').name}（${top('sat').sat}）が最も高かった。`);
  write(`- 通し稼働で週75,000円に届いたのは0.4で${a.goalWeeks}/24週、0.5で${b.goalWeeks}/24週。推奨の週${money(preset.goals[1])}円で遊び直すと${preset.goalWeeks}/24週。`,
    `- 通し稼働で帰宅を始める前に限界に達した回数は${a.forcedBeforeReturn}回から${b.forcedBeforeReturn}回。帰路で限界に達したのは${a.returnLimit}回から${b.returnLimit}回。`,
    `- 0.5で帰宅時間に45分の余裕をみると、帰宅前の限界到達は${stop.forcedBeforeReturn}回、資産純増は通し稼働比${delta(stop.net-b.net)}円。`,
    `- 積極移動の受信オンでは移動中に${move.movingOffers}組を提示、${move.movingTaken}組を受諾。オフと比べて時給${delta(move.hourly-off.hourly)}円、資産純増${delta(move.net-off.net)}円。`,
    `- 深夜攻略で都心まで直行できたのは受信オンで${night.moveReached}/${night.moves}回、オフで${direct.moveReached}/${direct.moves}回。オフにしたときの時給差は${delta(direct.hourly-night.hourly)}円。`);
  write('## 試験条件');
  write(`ゲームフォルダで \`node tests/balance5.js\` を実行。乱数シード ${seeds.join('、')} を各方針に使用し、1回${days}暦日。0.4と0.5の8方針に加え、0.5では${extraStyles.length}条件を変えて再試行。計${(length*2+extraStyles.length)*seeds.length}回、延べ${(length*2+extraStyles.length)*seeds.length*days}日。`);
  write('初期50cc原付、4社待機、日13,000円・週75,000円、最短時間優先。0.4のゲーム本体を保存版から読み直し、通し・昼夜・生活・深夜の12回は保存済みの売上・収支・件数・時間・受諾・出発・満足度・ボーナスと完全一致を検査した。両版とも14日ごとに通常のセーブを読み直し、現金＋貯金、費目、件数、アプリ別・出発別売上、稼働時間、0.5の臨時報酬を照合した。');
  write('旧試験と同じく初日は11時開始。初期設定を済ませた状態から開始し、GO週間クエストは同じ難度を更新する。時刻は受諾可能な予定枠。出発拒否時の短縮、体調による中止、受諾済み配達や帰路の延長を含む。表示されたオファーを直ちに判断し、交渉できる場合は昼夜・生活で問い合わせ、ほかは待つ。');
  table(['方針','稼働枠','休む曜日','GO目標件数','基準円/h','帰宅判断の身体疲労'],
    styles.map(s=>[s.name,slots(s),s.off.map(i=>'月火水木金土日'[i]).join('・'),[20,45,75][s.quest],s.minRate,s.body]));
  write('基準は提示額から推定燃料費を差し引き、所要時間に住宅地5分・遠方24分を加味した時給。追加は基準の65%。昼夜は遠方以外のGOを優先し、他社は住宅地と遠方を除外。生活は40分超や終了予定を15分超過する案件を除き趣味を確保。深夜は都心に移動する。クエスト優先ではGO未達と参加中の対象案件を基準未満でも受ける。');
  write('積極移動は無音10分以上の判断機会に、報酬倍率を現地への時間・推定待ち・配達15分の合計で割り、現在地より15%超有利なら移動。0.5は通常、地区移動中は受信し、帰宅中は受信しない。');
  write('0.5では自宅で空腹42以上かつ25分空いていれば自炊。稼働中は空腹75以上かつ残り30分以上でコンビニ食を選ぶ。通し系は15時以降に一度休み、空腹25以上なら食事20分、ほかは休憩30分。0.4は休憩のみ。クエスト優先と「臨時に登録」は自宅または待機中の判断機会に受付中の臨時枠に登録。ほかは自動参加分のみ。');
  write('## 収益と目標');
  write('売上・資産純増は56日の3試行平均、時給は3試行の売上合計÷稼働時間合計。金額は円。資産純増は家賃、生活費、食事代、趣味、燃料、整備など全支出を反映。時間は待機・移動・帰宅を含み、休憩を除く。満足度は暦日終了時の平均。');
  table(['方針','版','売上','資産純増','時給','満足度','日達成率','週達成','週達成率'],
    both(x=>[money(x.gross),money(x.net),money(x.hourly),x.sat,percent(x.dailyPct),x.goalWeeks+'/'+x.weeks,percent(x.weeklyPct)]));
  write('## 生活と帰宅');
  write('稼働日は作業が1分でもある暦日。日目標達成率・平均時間・10時間以上の比率・休憩回数もこの日数で計算。深夜は日付で分かれる。食事は全暦日あたり。再出発率は同日に2回出発した日数÷出発した日数。休憩と自宅滞在を区別した。');
  table(['方針','版','稼働日','時間/日','10h以上','休憩/日','食事/暦日','再出発率','帰宅回数'],
    both(x=>[x.days,x.hoursPerDay,percent(x.longPct),x.breaksPerDay,x.mealsPerDay,percent(x.relaunchPct),x.sessions]));
  write('自主は方針に従って自分で帰宅を指示し、強制扱いにならなかった回数。短時間プラン等の自動終了は別計上。強制率の分母は帰宅完了回数。0.5から帰路での限界も強制記録に含まれるため、両版で稼働中と帰路の限界をそれぞれ集計した。自宅に着いた最後の1分で限界に達すると、強制記録が付かず帰路限界のみに入る。起床値は睡眠を終えた各回の平均をシード間で平均した。');
  table(['方針','版','自主','自動','強制率','稼働中限界','帰路限界','起床時身体','精神','蓄積','眠気'],
    both(x=>[x.voluntary,x.automatic,percent(x.forcedPct),x.forcedBeforeReturn,x.returnLimit,x.wakeBody,x.wakeMind,x.wakeDebt,x.wakeSleepy]));
  write('## 移動と待機');
  write('移動は地区移動コマンドによる空車時間。空車合計は地区移動と帰宅で、受諾後の店舗への移動は配達に含めた。時間は稼働日あたりの分数、受信・受諾は3試行合計。移動中の受信密度は移動1時間あたり。');
  table(['方針','版','待機','移動','帰宅','空車合計','km/日','移動中受信','受諾','受信/h'],
    both(x=>[x.idlePerDay,x.movePerDay,x.returnPerDay,x.emptyPerDay,x.kmPerDay,x.movingOffers,x.movingTaken,x.offersPerMoveHour]));
  write('## 0.5で一つの判断を変える');
  write('移動中オフは積極移動、深夜移動オフは深夜攻略で、移動中の受信を切る。食事なし・臨時に登録・推奨目標・余力を残すは通し稼働から変更した。推奨は日'+money(preset.goals[0])+'円、週'+money(preset.goals[1])+'円。余力を残す方針では稼働5時間以降、画面に出る継続可能時間が帰宅予想＋45分以内なら帰る。');
  table(['方針','資産純増','時給','満足度','週達成','10h以上','強制率','起床時蓄積','空車分/日'],
    [move,off,night,direct,b,...updated.summary.slice(length+2)].map(x=>[x.name,money(x.net),money(x.hourly),x.sat,x.goalWeeks+'/'+x.weeks,percent(x.longPct),percent(x.forcedPct),x.wakeDebt,x.emptyPerDay]));
  write('## クエスト');
  write('GO達成は週間報酬を得た週数。臨時参加には自動参加も含む。臨時完走は最終段階まで達成した回数、臨時報酬は途中段階の受取分も含む。件数は3試行合計、金額は56日の3試行平均。');
  table(['方針','GO達成','臨時参加','臨時完走','臨時報酬','全クエスト報酬'],
    updated.summary.map(x=>[x.name,x.weeklyWins+'/'+x.weeks,x.joined,x.completed,money(Math.round(x.specialPaid/seeds.length)),money(x.bonus)]));
  write('## 各社の提示と配達中の収益');
  write('基本8方針を合算。通常提示は追加を除く1組単位。提示/hは4社の待機と受信オンの地区移動の合計1時間あたり。提示額と距離は10・50・90パーセンタイル。越境は1組内に受取店と届け先が異なる地区の注文が1件でもあった割合。');
  const apps=row=>[...gen(4,previous.apps.byApp,row),...gen(5,updated.apps.byApp,row)];
  const three=d=>[d.p10,d.p50,d.p90].join(' / ');
  table(['サービス','版','提示組','提示/h','受諾率','提示額','距離 km','2km以下','6km以上','越境'],
    apps(x=>[x.offers,x.perOnlineHour,percent(x.acceptPct),three(x.fares),three(x.km),percent(x.nearPct),percent(x.farPct),percent(x.crossPct)]));
  write('以下の時給は最初の受諾から完了・打ち切りまでの配達中に限定。追加分や調理待ち、無報酬で終わった時間を含む。通常分にはチップや単価に含まれる手当を含む。待機・空車・固定費は特定の会社に割り振っていない。');
  table(['サービス','版','通常分/h','クエスト込/h','燃料控除後/h','追加提示','追加受諾'],
    apps(x=>[x.hourlyBase,x.hourlyTotal,x.hourlyAfterFuel,x.addons,x.acceptedAddons]));
  const matrix=(group,title,keys)=>{
    write('### '+title);
    table([title,...updated.apps.byApp.map(x=>x.name)],keys.map(k=>[k,...updated.apps.byApp.map(x=>{
      const c=x[group][k];
      return c?.minutes?`${money(c.hourlyAfterFuel)}（${c.taken}）`:'—';
    })]));
  };
  write('0.5のセルはクエスト込み・燃料控除後の配達中時給と、括弧内に通常受諾組数。最初に受けた時点の時間帯と地区にまとめた。依頼の出方や選別が違い、少数の受諾での上振れもある。');
  matrix('byPeriod','時間帯',['早朝','朝ピーク','昼ピーク','アイドルタイム','夜ピーク','夜間','深夜']);
  matrix('byZone','地区',[...new Set(updated.apps.byApp.flatMap(x=>Object.keys(x.byZone)))]);
  write('## 読み取り上の制約');
  write('同じシードでも配達先や立ち回りが変わると以後の抽選と生活履歴が分岐する。3試行の差は攻略の仮説。意図的に稼働枠や休養日が異なるため、収益だけによる優劣の判定はできない。とくに一週間の必要額は比較用に共通化した。実際の推奨日程・目標での達成率は異なる。');
  write('試験ではプレイヤーの判断時間、手動の途中経路変更、キャンセルによる選別を扱っていない。最終日終了時に進行中の配達はその時点の既払い分と経過時間まで集計し、帰宅回数には含めない。シード別結果と両版の地区・時間帯別内訳は同梱の `balance5.json` に収録。');
  return lines.join('\n');
}

