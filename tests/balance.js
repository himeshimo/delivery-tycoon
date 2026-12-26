'use strict';
// Reproduce with: node tests/balance.js [days] [seed] [--json]
// All decisions use the same actions as the UI. No developer overrides.
// Weather and market waves share a seed. Offers and household events may differ.
const assert = require('node:assert/strict');
for (const name of ['base','market','life','traffic','events','game']) require('../src/' + name + '.js');
const D = globalThis.DT;
const styles = [
  // Days are Monday=0. Times in minutes; trips already accepted run to completion.
  { name:'通し稼働', off:[1], slots:[[630,1290]], quest:2, minRate:0, body:96, pause:true },
  { name:'ピーク選別', off:[1], slots:[[660,840],[1050,1290]], quest:1, minRate:2250, body:88, select:true },
  { name:'GO 集中', off:[0,3], slots:[[630,1230]], quest:2, minRate:0, body:92, go:true, pause:true },
  { name:'生活優先', off:[0,3], slots:[[680,825],[1060,1240]], quest:0, minRate:1200, body:72, leisure:true },
  { name:'深夜遠征', off:[6], slots:[[1200,1650]], quest:1, minRate:850, body:91, night:true, hub:3 }
];
// Counterfactuals vary a single rule of the day-long shift. Keep the first
// five policies unchanged for exact replay of the archived 0.2 study.
const alternatives = [
  {...styles[0],name:'日次達成で帰宅',daily:true},
  {...styles[0],name:'市況終息で帰宅',cool:true},
  {...styles[0],name:'疲労で休憩',pause:false,adaptive:true},
  {...styles[0],name:'週間目標優先',weekly:true},
  {...styles[0],name:'積極移動',afterSilence:10}
];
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

function simulate(style, days, seed, opts={}) {
  // The matched replay keeps the original policy and game actions intact.
  const D = opts.engine || globalThis.DT, G = D.game;
  const track = opts.instrument ? require('./telemetry.js').telemetry(D) : null;
  let s = G.create(seed);
  const relocateAfter=opts.afterSilence||style.afterSilence;
  const stop=()=>style.daily&&s.history[s.day].gross>=s.goals[0] ||
    style.weekly&&G.period(s,7)>=s.goals[1] ||
    style.cool&&s.dutyMin>=180&&s.marketCoolUntil>s.t;
  const until = 1440*days, initial = s.cash+s.savings;
  let assigned=-1, visited=new Set(), end=0, midday=false, fun=false, relocated=false;
  let starts=0, incidents=0, refused=0, declined=0, accepted=0, extra=0, multi=0, overtime=0, trip=0;
  let minFunds=s.cash, peakDebt=0, safety=0;
  const act = (name,v) => {
    assert.ok(G.act(s,name,v), [style.name, s.day, s.minute, s.mode, name, v].join(' '));
    if(name==='depart'||(name==='resolve'&&['short','push'].includes(v)))track?.begin(s);
    track?.afterAct(s,name,v);
  };
  const skip = (minutes=1440) => {
    const start=s.t;
    const finish=track?.beforeSkip(s);
    G.skip(s,Math.min(minutes,until-start));
    finish?.();
    assert.ok((s.t>start || (s.t===start && s.prompt==='incident')) && s.t<=until, 'time skip stalled/overran at '+start+' '+s.mode);
  };
  // Separate vehicle trials only. Purchase price is excluded, maintenance/fuel are charged.
  if (opts.vehicle!=null && s.vehicle!==opts.vehicle) {
    if (!s.owned.includes(opts.vehicle)) s.owned.push(opts.vehicle);
    act('vehicle',opts.vehicle);
  }
  if (opts.routeMode) act('route',opts.routeMode);
  if (style.go) for (const p of [1,2,3]) act('platform',p);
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
      track?.observe(s);
      const o=s.offer, target=D.zones[D.nodes[o.orders.at(-1).to].z];
      const emptyReturn=target.type==='far'?24:target.type==='res'?5:0;
      const rate=(o.pay-o.km*D.life.vehicles[s.vehicle].kmCost)*60/Math.max(1,o.eta+emptyReturn);
      // Peak selection keeps short GO orders for the quest, but screens
      // other firms for deadheading and only diverts for efficient add-ons.
      const good=style.select
        ? (o.p===0 && target.type!=='far') ||
          (rate>=style.minRate*(o.addon?.65:1) && !['far','res'].includes(target.type))
        : rate>=style.minRate*(o.addon?.65:1);
      const take=!stop() && s.t<end && s.body<style.body && good &&
        !(style.go && target.type==='far') &&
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
    if (s.mode==='home') {
      if (s.weekCounts[0]===0 && s.quest!==style.quest) act('quest',style.quest);
      const slots=style.off.includes(s.day%7)||(style.weekly&&stop())?[]:style.slots;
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
      if(style.night){
        if(m<270){act('wait',270-m);continue;}
        if(m<540){act('sleepMin',780-m);continue;}
      }else{
        if(m>=1380) { act('sleep',9); continue; }
        if(m<360) { act('sleep',Math.max(4,Math.round((480-m)/60))); continue; }
      }
      const next=slots.find(([a])=>a>m)?.[0]??(style.night?1440:1380);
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
      if(stop() || s.t>=end || s.body>=style.body || s.sleepy>=95){
        if(s.t>=end+30) overtime++;
        act('return');
        continue;
      }
      if(style.adaptive&&end-s.t>=65&&s.streakMin>=115&&
        (s.streakMin>=205||Math.max(s.sleepy,s.body,s.mind)>=54)){
        const i=s.body>=66&&end-s.t>=105?3:s.body>=45?2:(s.sleepy>=42||s.mind>=40)?1:0;
        act('takeBreak',s.cash>=D.life.breaks[i].cost?i:0);
        continue;
      }
      if(style.pause && !midday && m>=900){
        act('break');
        midday=true;
        continue;
      }
      // Pay real repositioning time and fuel for the downtown play style.
      if(style.hub!=null && !relocated && D.nodes[s.loc].z!==style.hub){
        relocated=true;
        act('move',style.hub);
        continue;
      }
      // In the separate relocation trial a player reacts to the 25-minute
      // silence notice using only current visible offers/min, rate, and travel ETA.
      if(relocateAfter && s.idleMin>=relocateAfter && end-s.t>=45){
        const value=(z,travel)=>{
          const {frequency,price}=D.market.read(s,z);
          return price/(15+travel+1/Math.max(.001,frequency));
        };
        const here=D.nodes[s.loc].z;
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
  if(style.go) assert.equal(count,sum(calendar,h=>h.platforms[0].count));
  return {
    style:style.name,days,seed,restDays,hours:round(work/60),count,
    hourly:Math.round(gross*60/work),gross,costs,net:gross-costs,
    sat:round(sum(calendar,h=>h.sat)/days),
    assets:s.cash+s.savings,minFunds,peakDebt:round(peakDebt),
    fuel:sum(s.history,h=>h.costs.fuel),km:round(sum(calendar,h=>h.km)),
    bonus:sum(s.history,h=>h.bonus),accepted,declined,extra,multi,trip,refused,overtime,
    incidents,rank:s.rank?.level,starts,
    overnight:s.sessions.filter(q=>Math.floor(q.end/1440)!==Math.floor(q.start/1440)).length,
    mix:s.enabled.map((_,p)=>sum(calendar,h=>h.platforms[p].count)),
    weeklyGross:Math.round(7*gross/days),
    ...(track?{detail:track.result(s)}:{})
  };
}

if(require.main===module) {
  const args=process.argv.slice(2).filter(a=>!a.startsWith('--'));
  const days=Number(args[0]??56), seed=Number(args[1]??D.config.seed);
  assert.ok(Number.isSafeInteger(days) && days>=7 && days<=3650, 'days must be 7..3650');
  assert.ok(Number.isSafeInteger(seed) && seed>0 && seed<=0xffffffff, 'invalid seed');
  const results=[...styles,...alternatives].map(style=>simulate(style,days,seed));
  if(process.argv.includes('--json')) console.log(JSON.stringify(results,null,2));
  else {
    console.log('開始シード '+seed+' ／ '+days+' 日 ／ 初期車両 50cc 原付 ／ 金額は円');
    console.table(results.map(r=>({
      方針:r.style, 暦日全休:r.restDays, 日跨ぎ:r.overnight, 時間:r.hours, 件数:r.count, 時給:r.hourly,
      売上:r.gross, 経費:r.costs, 収支:r.net, 平均満足度:r.sat, 追加:r.extra, 出発拒否:r.refused
    })));
  }
}
module.exports={styles,alternatives,simulate,assertLedger};
