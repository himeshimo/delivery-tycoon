'use strict';
// node tests/drive71.js 6 28 1,2,3,6 turn  (6 selects the 0.7 reference)
// node tests/drive71.js 7 28 1,2,3,6 risk  (7 selects current 0.7.1)
// Read-only observation hooks surround regular player actions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const policy=process.argv[5]||'risk';
const results={time:[],wait:[],questions:0,retry:0,turns:0,km:0,fuel:0,gross:0,minutes:0};
// Only the public endpoints and the cost of going farther. If there is no
// range in an old save, use the point estimate that was visible at the time.
const adapt=r=>{
 if(!r.ranges)return r.saved>=3||r.extraKm<.36;
 const [a,b]=r.ranges;
 return .4*(a[0]-b[0])+.6*(a[1]-b[1])>=1+Math.max(0,r.extraKm)*2.5;
};
const seeds=[77123,334455,8812,71601,51211,94183];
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
styles.push({...allDay,name:'好調日重視',flex:true,off:[],minRate:1500,buffer:35},
 {...allDay,name:'早期撤退',earlyOut:true,buffer:30});
function engine(v){
 for(const name of ['base','market','life','traffic','events','special','living','trips','game'])
  require((v===7?'../src/':'../reference/DeliveryTycoon-0.7/src/')+name+'.js');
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
      if(!s.job){results.time.push(s.t-j.start);results.wait.push(Object.entries(j.delays).reduce((n,[k,v])=>n+(/踏切|渋滞|信号|規制|工事/.test(k)?v:0),0))}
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
    for(const h of calendar){
      results.km+=h.km;results.fuel+=h.costs.fuel;results.gross+=h.gross;results.minutes+=h.work;
    }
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
  const G=D.game,track=recorder(D,table),v5=D.config.version>=5;
  let s=G.create(seed);collector.start(style,seed);if(D.config.version===7)s.market.openingWaves=true;
  const relocateAfter=style.afterSilence;
  const until = 1440*days, initial = s.cash+s.savings;
  let assigned=-1, visited=new Set(), end=0, midday=false, fun=false, relocated=false;
  let starts=0, incidents=0, refused=0, declined=0, accepted=0, extra=0, multi=0, overtime=0, trip=0;
  let endedAt=-1;
  let minFunds=s.cash, peakDebt=0, safety=0;
  const act = (name,v) => {
    if(name==='accept'||name==='reject')collector.offer(s);
    track.beforeAct(s,name,v);
    assert.ok(G.act(s,name,v), [style.name, s.day, s.minute, s.mode, name, v].join(' '));
  };
  const skip = (minutes=1440) => {
    const start=s.t;
    const finish=track.beforeSkip(s);
    G.skip(s,Math.min(minutes,until-start),x=>!!x.reroute||x.lastPulse?.interrupt&&x.lastPulse.t===x.t);
    finish();
    assert.ok((s.t>start || (s.t===start && s.prompt==='incident')) && s.t<=until, 'time skip stalled/overran at '+start+' '+s.mode);
  };
  if(v5){
    act('style',style.id);
    // Keep the baseline template fixed for the comparison and sensitivity runs.
    if(D.config.version===7&&style.id===5&&!style.updated)act('schedule',{wake:510,start:675,pause:0,resume:0,end:855,bed:1410});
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
    if(s.reroute){
      results.questions++;results.retry+=+!!s.reroute.retry;
      const turn=policy==='turn'||policy==='risk'&&adapt(s.reroute);
      results.turns+=+turn;G.act(s,'reroute',turn?'change':'keep');if(!s.reroute)continue}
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
      if(D.config.version===7&&style===allDay&&seed===seeds[0]&&days===56&&s.day===39&&m>=480&&m<650&&!collector.snapshot){
        collector.snapshot=true;
        const sample=G.decode(G.encode(s));
        G.act(sample,'transfer',150000);G.act(sample,'benchmarks',{reserve:250000,budget:12000,hourly:1700});
        fs.writeFileSync(path.join(__dirname,'../examples/Review-40.json'),G.encode(sample));
      }
      if (s.weekCounts[0]===0 && s.quest!==style.quest) act('quest',style.quest);
      const slots=style.off.includes(s.day%7)?[]:style.slots;
      const i=slots.findIndex(([a,b],j)=>m>=a && m<b && !visited.has(j));
      if(i!==-1) {
        visited.add(i);
        end=s.day*1440+slots[i][1];
        if(style.flex){
          const r=D.market.read(s,zone(D,s));
          if(r.frequency<.055&&r.price<1.05&&!s.rain)continue;
          if(r.price>1.17&&r.frequency>.18)end+=60;
        }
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
      const q=s.session;
      if((style.flex||style.earlyOut)&&q.work>=105&&q.work*1350>q.gross*60&&end-s.t>=90){
        collector.early++;act('return');continue;
      }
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
  collector.finish(s,calendar,style);
  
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

const version=Number(process.argv[2]||7),D=engine(version),days=Number(process.argv[3]||56),market=D.market;
const collector={
  records:[],picks:[],prices:[],observed:[],runs:[],
  start(style,seed){this.style=style;this.seed=seed;this.early=0;this.last=null;this.streak=0;this.index={};this.cross={};this.k=null},
  offer(s){
    const o=s.offer;
    if(!o.addon)this.prices.push([period(D,s.t),o.pay,s.lastWait,+market.value(s,o).hot,o.p,o.km,o.eta]);
  },
  tick(s){
    const t=s.t-1,h=s.history[Math.floor(t/1440)];
    const d=s.day,r=s.history[d];
    // Attribute handoffs by settlement minute, including incentives. Work uses [t,t+1).
    if(this.last!==null){
      const paid=h.gross-this.last;
      const tag=period(D,t);
      (this.bands[tag]??={work:0,idle:0,gross:0}).gross+=paid;
    }
    this.last=r.gross;
    if(s.session&&s.mode!=='break'&&s.mode!=='nap'){
      const band=period(D,t);
      const row=this.bands[band]??={work:0,idle:0,gross:0};
      row.work++;if(s.mode==='idle'||s.mode==='move'&&s.moveOnline)row.idle++;
    }
    if(this.k&&this.k.b.spent!=null&&this.k.b.remaining===0){
      const a=this.k;this.picks.push([a.p,a.b.spent-1,a.store,a.travel,this.style.name]);this.k=null;
    }
    if(h.gross>=s.goals[0])this.cross[h.day]??=h.work;
    if(s.minute%10===0&&this.style===allDay){
      const r=market.read(s,5);this.observed.push([this.seed,s.day,s.minute,+r.surge,+r.frequency.toFixed(4),+r.price.toFixed(3),r.peakName]);
    }
  },
  bands:{},
  finish(s,calendar,style){
    for(const h of calendar){

      this.records.push([style.name,this.seed,h.day,h.work,h.gross,h.sat,h.bodyCost,h.mindCost,this.cross[h.day]||0,h.work? h.work-total(style.slots.map(([a,b])=>b-a)):null]);
    }
    this.runs.push({name:style.name,seed:this.seed,early:this.early});
  }
};
const tick=market.tick,arrive=D.events.arrive;
market.tick=s=>{tick(s);collector.tick(s)};
D.events.arrive=(s,b,o)=>{
 if(b.type==='pickup')collector.k={p:period(D,s.t),store:market.stores[b.store].name,travel:s.t-(o.acceptedAt??s.job.start),b};
 return arrive(s,b,o);
};
const variants=['variants','light','evening','final'].includes(process.argv[4]);
if(variants){
 const [morning,peaks,duty,evening,night,rest]=styles;
 styles.splice(0,styles.length,
  {...duty,preset:true,name:'通し・新目標'},
  {...peaks,preset:true,name:'二部制・新規'},
  {...peaks,preset:true,name:'二部制・移動',afterSilence:10},
  {...evening,preset:true,name:'夕方・待機'},
  {...evening,preset:true,name:'夕方・移動',afterSilence:10},
  {...rest,preset:true,name:'生活・昼のみ',slots:[[675,855]]}
 );
 if(process.argv[4]==='final')styles.splice(0,styles.length,
   {...rest,preset:true,updated:true,name:'生活優先・変更後',slots:[[1035,1305]]},
   {...rest,preset:true,updated:true,name:'生活優先・変更後と移動',slots:[[1035,1305]],afterSilence:10}
 );
 if(process.argv[4]==='evening')styles.splice(0,styles.length,
   {...rest,preset:true,name:'夜4時間半',slots:[[1035,1305]]},
   {...rest,preset:true,name:'夜4時間半・移動',slots:[[1035,1305]],afterSilence:10},
   {...rest,preset:true,name:'夜4時間・移動',slots:[[1020,1260]],afterSilence:10}
 );
 if(process.argv[4]==='light')styles.splice(0,styles.length,
  {...rest,preset:true,name:'昼4時間',slots:[[645,885]]},
  {...rest,preset:true,name:'夜3時間45分',slots:[[1035,1260]]},
  {...rest,preset:true,name:'夜4時間',slots:[[1020,1260]]}
 );
}
const main=serviceTable(D),summary=[],which=days<14?seeds.slice(0,1):seeds;
for(const style of styles){
 if(!variants&&process.argv[4]&&!process.argv[4].split(',').includes(String(styles.indexOf(style))))continue;
 const runs=which.map(seed=>simulate(D,main,style,days,seed));
 const a=summarize(runs);summary.push(a);
 console.log(style.name,'week',a.week,a.goalWeeks+'/'+a.weeks,'hourly',a.hourly,'fatigue',a.wakeDebt,'force',a.forcedPct,'sat',a.sat);
}
const out={version:version===7?'0.7.1':'0.7',policy,days,seeds:which,summary,apps:main.report().byApp.map(({byPeriod,byZone,...a})=>a),results};
fs.writeFileSync(path.join(__dirname,'results/v71-'+out.version+'-'+policy+'.json'),JSON.stringify(out));
