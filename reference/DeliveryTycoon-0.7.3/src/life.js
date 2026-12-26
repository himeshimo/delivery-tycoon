// Rider, recovery and household accounts. One call to tick equals one game minute.
(() => {
  'use strict';
  const D = globalThis.DT;
  const cfg = {
    wallet: 50000, reserve: 20000, rent: 1800, living: 2200, hobby: 600,
    incident: { friend: 0.18, repair: 0.046, expense: 0.045, comfort: 0.08, wind: .065, service: .053 },
    coldStart: 19, coldEnd: 9, overwork: 72,
    // Hourly changes. The order is body, mind, motivation, sleepiness.
    home: [-0.9, -0.5, 0, 4.6], rest: [-11, -7.5, 5, -5],
    break: [-10, -7, 4, -2], hobbyRate: [-4, -9.5, 7.5, 3.5],
    sleep: [-7.5, -2.85, 1.2, -11.8],
    work: { idle: 6.1, wait: 5.45, road: 4.8, drive: -2.8, sleepy: 4.6 },
    sleepSoftCap: 540, hobbySoftCap: 120, departureRelief: 0.56,
    satRate: 0.085, weatherPenalty: [0, 0.14, 0.30, 0.5],
    longDay: 480, longRun: 5, busyDay: 420, streakRisk: .068, goalSat: .53,
    sleepHours: 7.5, mainSleep: 180, debtMax: 48, rhythmLearning: .44,
    // Times are minutes. Carryover accrues while working, even past midnight.
    load: {
      continuousStart:150, continuousRate:.00175, continuousMax:.61,
      dutyStart:320, dutyRate:.00215, dutyMax:1.18,
      breakCap:60, breakRelief:.23, awakeStart:720, awakeRate:.0007,
      stressStart:210, stressHour:2.1, overtimeHour:3.9, lossHour:.54,
      calendarDebt:35, forecastStep:15, coldStartC:12, coldFullC:5,
      breakDecay:110, sleepRepair:2.15, nightPressure:480,
      lateEffort:1.75, lateDrowsy:2.6
    },
    spirit:{
      goalMind:[4,6,8],goalSat:[.55,1.1,1.65],release:[9,5,7],
      quietStart:10,quietPeak:38,offerFloor:1250,weakRate:1450,strongRate:2400,
      expectedHourly:1900,cashCushion:5,closeQuest:4,goalStart:.76,
      restCheck:190,offerMemory:16,homePull:62,breakPull:42
    },
    anticipation:{weight:32,minChance:.12,maxOutlook:.38,tight:.14,behind:.07},
    rainResponse:{quietMind:.9,quietDrive:2.1,wetAdvice:6,briskRelief:.55,hotRelief:.42},
    riskBands:[0,25,46,67,83,95],
    riskNames:['好調','通常','疲労蓄積中','強い疲労','限界に近い','稼働継続困難']
  };
  // kmCost includes energy and consumables. traffic/hill are resilience, 1 = best.
  const vehicles = [
    { name:'シティサイクル', price:0, speed:16, kmCost:0, hill:.12, traffic:.99, upkeep:25, effort:11.2, shelter:0,
      desc:'燃料費ゼロ。混雑した駅前に強いが、坂では体力を消耗。' },
    { name:'電動自転車', price:68000, speed:22, kmCost:1, hill:.75, traffic:.96, upkeep:58, effort:7.9, shelter:0,
      desc:'坂の多い街の短距離向き。渋滞に強く、電気代も軽い。' },
    { name:'50cc 原付', price:98000, speed:29, kmCost:6, hill:.67, traffic:.71, upkeep:135, effort:6.6, shelter:.04,
      desc:'小回りが利き、住宅街と駅前を往復しやすい。雨や寒さに弱い。' },
    { name:'三輪ミニカー', price:174000, speed:34, kmCost:9, hill:.70, traffic:.46, upkeep:230, effort:5.75, shelter:.66,
      desc:'屋根で風雨を軽減。住宅街から幹線道路への移動が得意。' },
    { name:'125cc バイク', price:216000, speed:42, kmCost:7, hill:.92, traffic:.61, upkeep:205, effort:6.1, shelter:.08,
      desc:'坂道や郊外の長距離に強い。天候への対策は別途必要。' },
    { name:'軽自動車', price:358000, speed:46, kmCost:16, hill:.98, traffic:.08, upkeep:560, effort:4.25, shelter:.98,
      desc:'風雨と疲れに強く、遠征向き。街中の渋滞と維持費が重い。' }
  ];
  const gear = [
    { name:'防寒ジャケット', price:8600, desc:'12℃未満の冷えによる負担を80%軽減。強風時の消耗も抑える。' },
    { name:'レインスーツ', price:12000, desc:'雨による心身の追加負担を65%軽減。' },
    { name:'高性能スマホ', price:36000, desc:`経路案内で移動効率＋5ポイント。オファーの判断時間も${D.config.phoneSeconds}秒延長。` },
    { name:'高反発マットレス', price:27800, desc:'自宅での睡眠の質が改善。身体回復に20%、精神回復に30%加算。' },
    { name:'音楽機材', price:19800, desc:'趣味の精神回復が40%向上。日々の満足感も増える。' },
    { name:'部屋の防音改修', price:51000, desc:'自宅での休養・待機の精神回復が35%向上。長期の満足度も改善。' }
  ];
  // Hourly rates. Effects accrue while resting, so a cancelled break cannot
  // grant a full recovery. A paid break is purchased at the counter.
  const breaks=[
    {name:'小休憩',minutes:15,cost:0,desc:'一度降りて身体を伸ばす。連続稼働をリセット。',rates:[-11,-7.5,5,-2],joy:0},
    {name:'コーヒー休憩',minutes:20,cost:240,desc:'眠気を和らげて気分転換。身体の回復は控えめ。',rates:[-7,-15,11,-16],joy:.36},
    {name:'食事休憩',minutes:40,cost:620,desc:'座ってひと息。体力と意欲を回復し満足度も上がる。',rates:[-15,-9,8,-1],joy:.54},
    {name:'長めの休憩',minutes:75,cost:0,desc:'身体と気持ちをゆっくり休める。蓄積疲労には睡眠を。',rates:[-10,-8,5,-3],joy:.08}
  ];
  const cap = x => D.clamp(x, 0, 100);
  const owns = (s,i) => s.gear.includes(i);
  const yen = x => '¥' + x.toLocaleString('ja-JP');

  function init(s) {
    Object.assign(s, {
      body:8, mind:14, motivation:76, sleepy:9, sat:68, debt:0,
      cash:cfg.wallet, savings:cfg.reserve, vehicle:2, owned:[0,2], gear:[],
      expected:0, actual:0, invited:false, fuelResidue:0, dailyUpkeep:0,
      sleepRun:0, hobbyMins:0, departures:0, lastCheck:-1000, reluctant:false, streak:0,
      sleepDeficit:0, cycleNeed:0, vigil:0, sleepQuality:96, qualitySum:0,
      rhythm:s.minute ?? 660, rhythmSpan:cfg.sleepHours*60, rhythmSamples:0,
      lastWake:s.t ?? 660, lastSleep:cfg.sleepHours*60, lastNap:false, wind:false
    });
  }

  function daily(s, prev) {
    const event = D.rand(s), odds = cfg.incident;
    const service = event >= 1 - odds.service;
    const maintenance = service ? 0 : Math.max(s.dailyUpkeep, vehicles[s.vehicle].upkeep);
    const fixed = cfg.living + cfg.rent + maintenance;
    D.expense(s, cfg.rent, 'rent');
    D.expense(s, cfg.living, 'living');
    D.expense(s, maintenance, 'repair');
    D.log(s, '日次精算　家賃・生活費・車両維持費 ' + yen(fixed), s.cash < 0 ? 'warn' : 'info');
    // Asset purchases and transfers are not evidence of poor working conditions.
    const minutes = prev.work || 0;
    const leisure = prev.free || 0;
    const surplus = (prev.gross || 0) - fixed - (prev.costs?.fuel ?? prev.fuel ?? 0);
    const security = D.clamp((s.cash + s.savings) / 18000, -8, 6)
                   + D.clamp(surplus / 1450, -4, 6);
    const balance = (minutes === 0 ? 9 : 0) + Math.min(7, leisure / 30)
                  - Math.max(0, minutes - 450) / 13;
    // Light days gradually break a run of heavy shifts. A full day off clears it.
    s.streak = minutes >= 240 ? s.streak + 1 : minutes ? Math.max(0, s.streak - 1) : 0;
    if (s.streak === cfg.longRun + 1) {
      D.log(s, '連勤で疲れが残り始めた。短い稼働日や全休を挟むと楽になる。', 'warn');
    }
    const overtime = Math.max(0, minutes - cfg.longDay);
    s.mind = cap(s.mind + overtime / 23);
    s.debt = cap(s.debt + overtime / cfg.load.calendarDebt
      + Math.min(10, Math.max(0, s.streak - cfg.longRun) * 2));
    const aim = 57 + security + balance + (owns(s,5) ? 7 : 0) - s.debt * .17;
    s.sat = cap(s.sat + (aim - s.sat) * cfg.satRate);
    if (minutes === 0) {
      s.mind = cap(s.mind - 7);
      s.motivation = cap(s.motivation + 6);
      s.debt = cap(s.debt - 16);
    }
    if (s.cash < 0) {
      s.mind = cap(s.mind + 3);
      D.log(s, s.savings > 0 ? '手元資金が不足。資産画面で貯金を引き出せます。'
                              : '手元資金が不足。追加の借入操作なしで稼働・休養できます。', 'warn');
    }
    s.dailyUpkeep = 0;
    s.hobbyMins = 0;
    s.departures = 0;
    s.invited = false;
    s.wind = false;
    if (event < odds.friend) {
      s.invited = true;
      D.log(s, '友人からのお誘い。今日の「趣味」は無料で、気分転換の効果も大きい。', 'good');
    } else if (event < odds.friend + odds.repair) {
      if (minutes > 120 && s.cash >= 6000) {
        const cost = 600 + maintenance * 5;
        D.expense(s, cost, 'repair');
        D.log(s, '消耗部品を交換。整備費 ' + yen(cost), 'warn');
      }
    } else if (event < odds.friend + odds.repair + odds.expense) {
      if (s.cash >= 6000) {
        const cost = 1200 + Math.floor(D.rand(s)*14) * 100;
        D.expense(s, cost, 'living');
        D.log(s, 'キッチンの水漏れを修理。臨時出費 ' + yen(cost), 'warn');
      }
    } else if (event < odds.friend + odds.repair + odds.expense + odds.comfort) {
      s.mind = cap(s.mind - 6);
      s.motivation = cap(s.motivation + 9);
      D.log(s, 'お気に入りの新曲を発見。少し気持ちが軽くなった。', 'good');
    } else if (service) {
      D.log(s, '街の整備店で無料点検。今回の車両維持費はゼロ。', 'good');
    } else if (event >= 1 - odds.service - odds.wind) {
      s.wind = true;
      D.log(s, '今日は強風。防寒ジャケットや屋根付き車両が体力の消耗を抑える。', 'warn');
    }
  }

  function exposure(s) {
    const hour = s.minute / 60, v = vehicles[s.vehicle];
    const temp = s.market && D.market?.temperature?.(s);
    const cold = Number.isFinite(temp)
      ? D.clamp((cfg.load.coldStartC - temp) / (cfg.load.coldStartC - cfg.load.coldFullC), 0, 1.7)
      : +(hour < cfg.coldEnd || hour >= cfg.coldStart);
    return (1 - v.shelter) * (cold * .13 * (owns(s,0) ? .2 : 1)
      + (s.wind ? (s.vehicle < 2 ? .24 : .15) * (owns(s,0) ? .42 : 1) : 0)
      + (cfg.weatherPenalty[s.rain] ?? 0) * (owns(s,1) ? .35 : 1));
  }

  // Circular phase: a 00:10 wake after 23:50 shifts the clock by 20 minutes.
  const wrap = t => (t % 1440 + 1440) % 1440;
  const delta = (a,b) => wrap(a - b + 720) - 720;
  function sleepMinute(s) {
    const nap = s.mode === 'nap';
    if (!s.sleepRun) s.qualitySum = 0;
    const shift = Math.abs(delta(s.minute - s.sleepRun, s.rhythm - s.rhythmSpan));
    const offCycle = s.rhythmSamples < 2 || nap ? 0 : D.clamp((shift - 120) / 40, 0, 12);
    const quality = D.clamp((nap ? 72 - exposure(s)*25 :
      96 + (owns(s,3) ? 5 : 0) + (owns(s,5) ? 3 : 0)) - offCycle
      - .16*s.debt - .11*Math.max(0, s.mind-45), 38, 100);
    s.qualitySum += quality;
    s.sleepQuality = Math.round(s.qualitySum / ++s.sleepRun);
    const factor = quality / 96 * (s.sleepRun <= cfg.sleepSoftCap ? 1 :
      s.sleepRun <= 720 ? .65 : .25);
    // Never store excess sleep as credit. Naps pay off prior debt first.
    const payment = factor / 60;
    s.cycleNeed = Math.max(0, s.cycleNeed - Math.max(0, payment - s.sleepDeficit));
    s.sleepDeficit = Math.max(0, s.sleepDeficit - payment);
    s.vigil = Math.max(0, s.vigil - factor * (24 - cfg.sleepHours)/cfg.sleepHours);
    return factor;
  }

  function awakeMinute(s) {
    // 16.5 h awake generates 7.5 h of sleep pressure regardless of civil time.
    s.vigil = Math.min(36*60, s.vigil + 1);
    s.cycleNeed += cfg.sleepHours / (24 - cfg.sleepHours) / 60;
    if (s.cycleNeed > cfg.sleepHours) {
      s.sleepDeficit = Math.min(cfg.debtMax, s.sleepDeficit + s.cycleNeed - cfg.sleepHours);
      s.cycleNeed = cfg.sleepHours;
    }
    const phase = wrap(s.minute - s.rhythm);
    const start = 1440 - s.rhythmSpan - 80;
    const biologicalNight = s.rhythmSamples && phase > start ?
      2.5*Math.sin(Math.PI*(phase-start)/(1440-start)) : 0;
    return biologicalNight + Math.min(5,s.sleepDeficit*.34)
      + D.clamp((s.vigil/60-12)*.52,-.5,6);
  }

  function wake(s, mode) {
    if (!s.sleepRun) return;
    const nap = mode === 'nap', main = !nap && s.sleepRun >= cfg.mainSleep;
    s.lastWake = s.t;
    s.lastSleep = s.sleepRun;
    s.lastNap = nap;
    if (main) {
      D.living?.wake(s);
      const updated = s.rhythmSamples ? s.rhythm +
        delta(s.minute, s.rhythm) * cfg.rhythmLearning : s.minute;
      s.rhythm = wrap(Math.round(updated));
      s.rhythmSpan = Math.round(.7*s.rhythmSpan + .3*D.clamp(s.sleepRun, 300, 600));
      s.rhythmSamples++;
      s.sleepDeficit = Math.min(cfg.debtMax, s.sleepDeficit + s.cycleNeed);
      s.cycleNeed = 0;
      // Restoring a regular, long sleep schedule brings even exhausted runs back
      // into play. Acute wake strain and longer-term debt recover separately.
      const repair = D.clamp((s.lastSleep - 390) / 270, 0, .5) * s.sleepQuality / 100;
      s.sleepDeficit *= 1 - repair;
      if (s.sleepDeficit < .01) s.sleepDeficit = 0;
      s.vigil = Math.min(s.vigil, Math.max(0, (cfg.sleepHours*60 - s.lastSleep) * 2.2));
      s.sleepy = Math.max(s.sleepy, Math.min(32, s.sleepDeficit * 1.7));
      const restored=D.clamp((s.lastSleep-300)/180,0,1)*s.sleepQuality/100;
      s.motivation=cap(s.motivation+(78+.2*(s.sat-66)-s.motivation)*restored*.35
        -Math.min(4,s.sleepDeficit*.44));
    }
    s.sleepRun = 0;
    D.log(s, (nap ? '仮眠' : '睡眠') + ' ' + s.lastSleep + '分　質 ' + s.sleepQuality
      + '%　睡眠不足 ' + s.sleepDeficit.toFixed(1) + 'h', s.sleepDeficit >= 5 ? 'warn' : 'info');
  }

  // The same formulas drive the simulation and the short, read-only forecast.
  // No calendar reset, reward or change of vehicle erases duty since main sleep.
  function load(s) {
    const c=cfg.load, streak=s.streakMin ?? s.session?.work ?? 0;
    const duty=s.dutyMin ?? s.history?.[s.day]?.work ?? 0;
    const rested=D.clamp((s.breakMin??0)/c.breakCap,0,1);
    const continuous=D.clamp((streak-c.continuousStart)*c.continuousRate,0,c.continuousMax);
    const total=D.clamp((duty-c.dutyStart)*c.dutyRate,0,c.dutyMax)*(1-c.breakRelief*rested);
    const awake=D.clamp((s.vigil-c.awakeStart)*c.awakeRate,0,.28);
    const longRun=D.clamp((streak-c.stressStart)/180,0,1.3);
    const overtime=D.clamp((duty-c.dutyStart)/240,0,1.5)*(1-c.breakRelief*rested);
    // A long shift across midnight does not suddenly get easier. Late in a
    // shift physical workload, prior debt and sleep affect resistance.
    const late=D.clamp((duty-c.nightPressure)/180,0,1.8);
    const wear=longRun*c.stressHour+overtime*c.overtimeHour+late*.9;
    return {continuous,total,awake,wear,late};
  }

  function workRates(s, movement, steepness, outside) {
    const v=vehicles[s.vehicle], rate=cfg.work;
    const {continuous,total,awake,wear,late}=load(s);
    const strain=1+.006*Math.max(0,s.sleepy-55)+.002*s.debt
      + Math.min(.2,s.sleepDeficit*.012)+awake;
    const grade=movement*steepness*.64*(1-v.hill);
    const motion=movement+(1-movement)*(s.mode==='idle'?.48:.68);
    const focus=D.clamp(1.11-.0014*s.motivation-.0007*s.sat,.90,1.11);
    const db=(v.effort*(motion+grade)*(1+continuous+total)+cfg.load.lateEffort*late)
        *(1+outside)*strain*focus;
    const stress=movement*rate.road+(1-movement)*(s.mode==='idle'?rate.idle:rate.wait);
    const dm=stress*(1+outside*.86)*(1.29-.0045*s.sat)
      *(1.14-.002*s.motivation)*strain*(1+continuous*.63+total*.88);
    const dv=rate.drive*(1+outside+Math.max(0,s.mind-55)/48+continuous*.62+total)
      -late*3.5-Math.max(0,s.body-58)*.07;
    const ds=rate.sleepy+(s.body>75?.9:0)+continuous*1.3+total*1.4+cfg.load.lateDrowsy*late;
    const pressure=Math.max(s.body,s.sleepy,s.mind);
    const debt=wear*(.86+.14*strain)*(1+outside*.4)+Math.max(0,pressure-cfg.overwork)*60/95;
    const hungry=D.living?.strain(s)??0;
    if(hungry>0){
      const p=D.living.cfg;
      return {db:db*(1+hungry*p.pressureBody),dm:dm*(1+hungry*p.pressureMind),
        dv:dv-hungry*p.pressureDrive,ds,debt,loss:wear*cfg.load.lossHour/6};
    }
    return {db,dm,dv,ds,debt,loss:wear*cfg.load.lossHour/6};
  }

  function riskMetric(s) {
    const x=load(s);
    // The mind can signal a need for rest but cannot trigger physical collapse.
    const physical=Math.max(s.body,s.sleepy);
    const mental=Math.min(90,s.mind*.91+Math.max(0,40-s.motivation)*.28);
    const base=Math.max(physical,mental);
    const score=physical>=95?physical:Math.min(94,base+
      Math.min(21, x.continuous*15+x.total*13+x.awake*24+s.debt*.085+s.sleepDeficit*.37+x.late*5));
    return Math.floor(cap(score));
  }

  function band(score) {
    let i=0;
    while(i+1<cfg.riskBands.length && score>=cfg.riskBands[i+1])i++;
    return i;
  }

  function riskLevel(s) { return band(riskMetric(s)); }

  // A typical delivery mix, current district and weather held constant.
  // Integrate in coarse steps with no RNG or access to future traffic/events.
  function estimate(s) {
    const z=D.nodes?.[s.loc]?.z;
    const slope=z===4?.8:(z===1||z===7)?.4:.18;
    const f={...s,mode:'delivery',streakMin:s.streakMin??s.session?.work??0,
      dutyMin:s.dutyMin??s.history?.[s.day]?.work??0};
    const outside=exposure(s),step=cfg.load.forecastStep;
    for(let t=0;t<1440;t+=step){
      if(f.body>=100||f.sleepy>=100)return t;
      f.streakMin+=step;f.dutyMin+=step;f.vigil+=step;
      f.minute=wrap(f.minute+step);
      const dr=workRates(f,.6,slope,outside);
      const phase=wrap(f.minute-f.rhythm),start=1440-f.rhythmSpan-80;
      const phaseLoad=f.rhythmSamples && phase>start ? 2.5*Math.sin(Math.PI*(phase-start)/(1440-start)):0;
      const extra=phaseLoad+Math.min(5,f.sleepDeficit*.34)+D.clamp((f.vigil/60-12)*.52,-.5,6);
      const remaining=Math.min((100-f.body)*60/dr.db,(100-f.sleepy)*60/(dr.ds+extra));
      if(remaining<=step)return Math.max(1,Math.round((t+remaining)/5)*5);
      f.body+=dr.db*step/60;
      f.mind=cap(f.mind+dr.dm*step/60);
      f.motivation=cap(f.motivation+dr.dv*step/60);
      f.sleepy+=(dr.ds+extra)*step/60;
      f.debt=cap(f.debt+dr.debt*step/60);
    }
    return 1440;
  }

  function risk(s) {
    const score=riskMetric(s),level=band(score);
    const cost=s.debt+s.sleepDeficit*2.5+Math.max(0,s.body-55)*.45+Math.max(0,s.mind-52)*.27;
    const carry='翌日への負担 '+(cost>=32?'大':cost>=12?'中':'小');
    const reason=s.sleepy>=75&&s.sleepy>s.body?'眠気':
      s.body>=80?'身体疲労':s.mind>=80?'精神疲労':
      (s.streakMin??0)>=240?'連続稼働':(s.dutyMin??0)>=420?'累計稼働':
      s.sleepDeficit>=4?'睡眠不足':s.debt>=24?'蓄積疲労':
      s.body>=s.mind&&s.body>=s.sleepy?'身体疲労':s.sleepy>=s.mind?'眠気':'精神疲労';
    return {score,level,label:cfg.riskNames[level],mins:estimate(s),carry,reason};
  }

  // Observed conditions only. Queries are safe for the HUD and never roll dice.
  function outlook(s){
    const c=cfg.spirit, z=D.nodes[s.loc]?.z;
    const market=s.market && s.enabled && z!=null ? D.market?.read(s,z) : null;
    const cooling=s.marketCoolUntil>s.t || s.market?.evidence?.[z]?.coolUntil>s.t;
    const hot=!!market?.surge || (market?.price>1.17 && market?.frequency>.25);
    const silence=D.clamp(((s.idleMin||0)-c.quietStart)/(c.quietPeak-c.quietStart),0,1);
    const slow=(!hot && (cooling||!!market?.quiet||market?.frequency<.065)) || silence>.54;
    const today=s.history?.[s.day], prior=s.history?.[s.day-1];
    const goal=s.goals?.[0]||0, progress=goal ? (today?.gross||0)/goal : 0;
    const met=progress>=1, near=progress>=c.goalStart&&!met;
    const q=D.market?.quests?.[s.quest], left=q?.count-(s.weekCounts?.[0]||0);
    const chase=left>0 && left<=c.closeQuest && s.enabled?.[0]!==false;
    const tight=s.cash+s.savings < (cfg.rent+cfg.living)*c.cashCushion;
    let behind=false;
    if(s.goals?.[1] && s.history){
      let earned=0;
      for(let i=s.day-s.day%7;i<=s.day;i++)earned+=s.history[i]?.gross||0;
      // One full workday of slack at the start of a week. By the final day
      // the entire target is visible as a reason to put in extra time.
      behind=earned<s.goals[1]*(s.day%7+(s.day%7===6?1:0))/7;
    }
    const qWork=s.session?.work||0;
    const weak=qWork>=85 && ((s.session.gross-s.session.fuel)*60/qWork)<c.weakRate;
    const pinched=(prior?.work>c.restCheck && prior?.free<60) || s.sat<46;
    const well=Math.max(s.body,s.mind,s.sleepy)<40 && s.sleepDeficit<2 && s.sat>=62;
    const duty=s.dutyMin||0, streak=s.streakMin||0;
    const loaded=D.clamp((duty-300)/240,0,1.5);
    const pull=1.1*hot + Number(chase) + .92*tight + .57*behind + .35*well;
    return {hot,slow,silence,met,near,goal,chase,tight,behind,weak,pinched,well,duty,streak,loaded,pull};
  }

  function shiftMood(s){
    const a=outlook(s), b=s.steps?.[0];
    const delayed=(s.leg?.delay>0 || (b?.spent>=b?.wait && b?.remaining>0));
    const desire=a.loaded*(a.pinched?2:1)+(a.met?1.3:0);
    const wet=s.rain?exposure(s):0,p=cfg.rainResponse;
    const friction=8*delayed + 5*a.silence + 1.5*a.weak + .7*a.slow + .6*a.pinched;
    const reasons=4*a.pull + 2.5*a.near + Math.max(0,s.sat-64)*.055;
    const dv=reasons*D.clamp((92-s.motivation)/45,0,1)-desire-friction-wet*a.silence*p.quietDrive;
    const dm=wet*a.silence*p.quietMind+friction*.43+desire*.45+Math.max(0,40-s.motivation)*.065;
    return {dv,dm};
  }

  // One crossing per period is enforced by the game ledger. Moving a target
  // down to a token amount scales down both relief and the sense of closure.
  function achievement(s,i){
    if(!s.goals?.[i]||!Number.isInteger(i)||i<0||i>2)return;
    const a=outlook(s), c=cfg.spirit;
    const weight=Math.min(1,s.goals[i]/D.config.goals[i]*1.25);
    const release=c.release[i]*(1+.35*a.loaded+.2*a.slow);
    const delta=D.clamp(release*(a.pull-.99),-18,3);
    s.mind=cap(s.mind-c.goalMind[i]*weight);
    s.sat=cap(s.sat+c.goalSat[i]*weight);
    s.motivation=cap(s.motivation+weight*delta);
  }

  function offerMood(s,o){
    const c=cfg.spirit;
    const value=D.market?.value?.(s,o)??{rate:60*(o.pay-o.km*vehicles[s.vehicle].kmCost)/Math.max(1,o.eta)};
    const recent=(s.inbox||[]).filter(x=>x.id!==o.id&&s.t-x.t<=c.offerMemory);
    // Receiving an offer can be encouraging. The larger, repeatable payoff
    // requires actually completing an efficient trip.
    if(value.hot || value.rate>c.strongRate){
      const gain=(value.hot?2.8:1)*D.clamp((86-s.motivation)/35,0,1)/(1+recent.length);
      s.motivation=cap(s.motivation+gain);
    }else if(value.rate<c.offerFloor && recent.length>=2 &&
        recent.slice(0,2).every(x=>Number.isFinite(x.rate)?x.rate<c.offerFloor:x.pay/x.n<520)){
      s.motivation=cap(s.motivation-Math.min(1,s.motivation/45)*.8);
    }
  }

  function startBreak(s,i){
    const item=breaks[i];
    if(!Number.isInteger(i)||!item||!s.session||s.mode!=='idle'||s.job||s.prompt)return false;
    if(i===2&&D.living&&s.hunger<D.living.cfg.minimumHunger)return false;
    if(item.cost){
      if(s.cash<item.cost)return false;
      D.expense(s,item.cost,'living');
    }
    D.log(s,item.name+'　'+item.minutes+'分'+(item.cost?'　'+yen(item.cost):''));
    return true;
  }

  function advice(s,backMinutes=0){
    const c=cfg.spirit, a=outlook(s), risk=riskMetric(s);
    const early=['朝','昼夜'].includes(s.plan?.[(s.day+1)%7]) && s.minute>=18*60;
    const far=backMinutes>=40, tired=s.motivation<36;
    const wet=s.rain?exposure(s)*cfg.rainResponse.wetAdvice:0;
    const home=wet+risk*.45+a.loaded*17+Math.max(0,50-s.motivation)*.42
      + 24*a.met + 11*a.slow + 6*a.weak + 8*a.pinched + 9*early
      + D.clamp(backMinutes*.26,0,19)+Math.min(9,s.debt*.38)-a.pull*8;
    const rest=wet+risk*.55 + Math.min(23,a.streak*.105) + 8*a.slow
      + 12*a.silence + 8*tired + 3*a.weak;
    if(risk>=86 || s.mind>=92 || home>=c.homePull){
      const text=risk>=95?'もう集中が続かない。帰るだけで精一杯だ。':
        far?'家まであと約'+Math.ceil(backMinutes)+'分。帰りの体力を残して切り上げようか。':
        wet>1.2&&a.slow?'雨の中で待つのも疲れた。帰路の分だけ体力を残したい。':
        early?'明日の出発に備えて、今夜は早めに帰りたい。':
        a.met?'今日の目標は達成した。帰って自分の時間を楽しみたいな。':
        a.slow?'街も落ち着いてきたし、疲れも出てきた。今日はここまでにしようか。':
        a.goal?'目標はまだ先だけど、疲れてきた。明日に回してもいいかな。':
        'ずいぶん長く走ったな。疲れを残さないうちに帰りたい。';
      return {kind:'home',text};
    }
    const plan=D.living?.advice(s);
    if(plan)return plan;
    if(a.streak>=c.restCheck || (a.streak>=60 && rest>=c.breakPull)){
      const text=s.sleepy>=62?'まぶたが重い。仮眠を取りたいな。':
        wet>1.2?'雨で肩に力が入っている。屋根のあるところでひと息つこうか。':
        a.silence>.35||a.slow?'少し静かになった。今のうちにひと息つこうか。':
        a.weak||tired?'思うように稼げないな。コーヒーでも飲んで気分を変えたい。':
        s.body>=50?'脚も肩も重い。少し長めに休みたい。':
        'そろそろ集中力が切れそう。少し休んでから次を狙おうか。';
      return {kind:'rest',text};
    }
    const text=a.hot?'いい単価が出ている。もう少し様子を見たい。':
      a.chase?'今週のクエストまであと少し。短い案件を狙おうか。':
      a.met?'目標を超えて気持ちが楽になった。あとは無理せず走ろう。':
      a.near?'目標まであとひと息。もう少し頑張れそうだ。':
      a.silence>.3||a.weak?'今日は売上が伸びない。待ち場所を変えてみようかな。':
      tired||s.mind>65?'気持ちが乗らない。次の案件は慎重に選ぼう。':
      a.well?'身体が軽い。今日は積極的に狙えそうだ。':
      '今のところは自分のペースで走れている。';
    return {kind:'mood',text};
  }

  function tick(s, { km = 0, slope = 0 } = {}) {
    const v = vehicles[s.vehicle];
    // Carry sub-yen energy costs across legs, orders, days and save files.
    if (km > 0) {
      s.fuelResidue += km * v.kmCost;
      const cost = Math.floor(s.fuelResidue + 1e-8);
      if (cost > 0) {
        s.fuelResidue = Math.max(0, s.fuelResidue - cost);
        D.expense(s, cost, 'fuel');
      }
    }
    const activity=D.living?.tick(s,{km,slope});
    const recovery = .79 + .0036 * s.sat;
    // Repeated roadside stops have a finite recovery budget per waking cycle.
    // They never erase the carryover, even if the driver keeps taking naps.
    const recess = s.mode==='break'||s.mode==='nap';
    const restFactor = recess ? Math.exp(-Math.max(0,(s.breakMin||0)-cfg.load.breakCap)/cfg.load.breakDecay)
      *(1-.003*s.debt) : 1;
    let db, dm, dv, ds;
    const sleeping = s.mode === 'sleep' || s.mode === 'nap';
    const alertnessPenalty = sleeping ? 0 : awakeMinute(s);
    if (!sleeping) s.sleepRun = 0;
    if (sleeping) {
      const homeSleep = s.mode === 'sleep';
      const quality = sleepMinute(s) * (1 - .003 * s.debt);
      [db,dm,dv,ds] = cfg.sleep;
      db *= quality * (homeSleep && owns(s,3) ? 1.20 : 1);
      dm *= quality * recovery * (homeSleep && owns(s,3) ? 1.30 : 1);
      dv *= quality;
      ds *= Math.max(.6, quality) * (homeSleep ? (owns(s,3) ? 1.1 : 1) : 1.3);
      if(homeSleep)s.debt=cap(s.debt-cfg.load.sleepRepair*(1+Math.min(.25,s.debt/240))/60);
    } else if (s.mode === 'hobby') {
      [db,dm,dv,ds] = cfg.hobbyRate;
      const novelty = ++s.hobbyMins <= cfg.hobbySoftCap ? 1 : .25;
      dm *= recovery * (owns(s,4) ? 1.4 : 1) * novelty;
      dv *= novelty;
      s.sat = cap(s.sat + (owns(s,4) ? .64 : .4) * novelty / 60);
      s.debt = cap(s.debt - 1.2 / 60);
    } else if (s.mode === 'rest' || s.mode === 'break' || s.mode === 'home') {
      const kind=s.mode==='break'?breaks[s.breakStyle]:null;
      [db,dm,dv,ds] = activity?.rates??kind?.rates??cfg[s.mode];
      dm *= recovery * (s.mode !== 'break' && owns(s,5) ? 1.35 : 1);
      if (s.mode==='rest'){
        // A full afternoon on the sofa helps, but does not replace sleep.
        const scale=activity?.scale??1;
        db*=scale;dm*=scale;dv*=scale;
        ds=ds*scale+cfg.home[3]*(1-scale);
        s.debt=cap(s.debt-1.35*scale/60);
      }
      if (kind)s.sat=cap(s.sat+kind.joy*restFactor/60);
    } else {
      s.dailyUpkeep = Math.max(s.dailyUpkeep, v.upkeep);
      const rates=workRates(s,+(km>0),slope,exposure(s));
      ({db,dm,dv,ds}=rates);
      if(s.session && s.mode!=='return'){
        const mood=shiftMood(s);
        dv+=mood.dv;dm+=mood.dm;
      }
      s.debt=cap(s.debt+rates.debt/60);
      s.sat=cap(s.sat-rates.loss/60);
    }
    if(activity){
      dv+=activity.drive;
      s.sat=cap(s.sat+activity.joy*restFactor/60);
    }
    if(recess){db*=restFactor;dm*=restFactor;dv*=restFactor;ds*=restFactor}
    s.body = cap(s.body + db / 60);
    s.mind = cap(s.mind + dm / 60);
    s.motivation = cap(s.motivation + dv / 60);
    s.sleepy = cap(s.sleepy + (ds + (ds > 0 ? alertnessPenalty : 0)) / 60);
  }

  // Intention is a forecast at the door. It never debits the persistent mood.
  function departure(s){
    const weather=exposure(s),p=cfg.anticipation;
    const current=D.market.read(s,D.nodes[s.loc].z),a=outlook(s);
    const outlookBonus=s.enabled.some(Boolean)&&current.frequency>=p.minChance
      ?D.clamp((current.price-.95)*.65+current.frequency*.35,0,p.maxOutlook):0;
    const friction=weather*p.weight*D.clamp(1+(s.mind-42)*.004+(58-s.sat)*.003-
      (s.rain?(outlookBonus+(a.tight?p.tight:0)+(a.behind?p.behind:0)):0),.38,1.46);
    const score=s.mind*.47+s.body*.21+s.sleepy*.18+(100-s.motivation)*.23+friction+Math.max(0,50-s.sat)*.2;
    const prior=s.history?.[s.day-1]?.work||0;
    const inertia=D.clamp(s.streak-1,0,4)*D.clamp((prior-cfg.busyDay)/230,0,1.2)*cfg.streakRisk+s.debt*.0015;
    const chance=s.mind>=95?1:D.clamp(Math.max(0,(score-29)/60)+inertia+Math.max(0,s.mind-65)/125,0,.96);
    return {chance,friction,expected:D.clamp(Math.round(score/9),1,10),outlookBonus,
      intention:cap(s.motivation-friction),sheltered:owns(s,1)||vehicles[s.vehicle].shelter>=.6};
  }
  function depart(s) {
    if(s.t===s.lastCheck&&s.mind<95)return s.reluctant;
    s.lastCheck=s.t;
    const {chance,expected}=departure(s);
    s.expected=expected;
    s.reluctant = s.mind >= 95 || (chance > 0 && D.rand(s) < chance);
    return s.reluctant;
  }

  function start(s, choice) {
    D.living?.depart(s);
    const lighter = D.rand(s) < cfg.departureRelief;
    const diff = lighter ? -(1 + Math.floor(D.rand(s)*3)) : Math.round(D.rand(s)*2);
    s.actual = D.clamp(s.expected + diff - (choice === 'short' ? 1 : 0), 1, 10);
    if (choice === 'push') {
      s.mind = cap(s.mind + 4);
      s.motivation = cap(s.motivation - 4);
    }
    if (++s.departures === 1 && s.actual < s.expected) {
      s.mind = cap(s.mind - (s.expected - s.actual) * 2);
      s.motivation = cap(s.motivation + 5);
    }
    s.reluctant = false;
    D.log(s, (s.actual < s.expected ? '出てみると案外軽い。' : '走り出しの感覚。')
      + ' 予想 ' + s.expected + '/10　実感 ' + s.actual + '/10', s.actual < s.expected ? 'good' : 'info');
  }

  function reward(s,amount,count) {
    const j=s.job, elapsed=Math.max(1,s.t-(j?.start??s.t-20));
    const km=Math.max(0,(s.session?.km??0)-(j?.startKm??0));
    const rate=(amount-km*vehicles[s.vehicle].kmCost)*60/elapsed;
    const boost=D.clamp((rate-cfg.spirit.expectedHourly)/680,0,2.35);
    const quest=!!j?.bonus;
    const streak=s.last?.count&&s.t-s.last.at<=32&&s.last.earned*60/Math.max(1,s.last.minutes)>=cfg.spirit.strongRate;
    const rainy=s.rain?cfg.rainResponse.hotRelief*Math.min(1,boost/1.5):0;
    const quality=boost*(1+Math.min(2,Math.max(0,count-1))*.1)+(streak&&boost>0?cfg.rainResponse.briskRelief:0)+rainy;
    s.mind=cap(s.mind-quality-(quest?5:0));
    s.motivation=cap(s.motivation+quality*D.clamp((92-s.motivation)/40,0,1)+(quest?4:0));
    if(quest)s.sat=cap(s.sat+cfg.goalSat);
  }

  function efficiency(s) {
    return D.clamp(1 + (owns(s,2) ? .05 : 0) - .0028*Math.max(0,s.mind-45)
      - .003*Math.max(0,s.sleepy-62) - .0022*Math.max(0,s.body-72), .7, 1.05);
  }

  function action(s, mode) {
    if (mode === 'hobby') {
      if (s.invited) {
        s.invited = false;
        s.sat = cap(s.sat + 1.5);
        s.mind = cap(s.mind - 7);
        s.motivation = cap(s.motivation + 6);
        D.log(s, '友人とコーヒーを飲みながら近況報告。今日はごちそうになった。', 'good');
      } else if (s.cash >= cfg.hobby) {
        D.expense(s, cfg.hobby, 'fun');
        D.log(s, 'お気に入りの豆でコーヒーを淹れ、音楽を聴く。' + yen(cfg.hobby));
      } else {
        D.log(s, '手元のプレイリストでのんびり。出費はゼロ。', 'good');
      }
    } else if (mode === 'sleep' || mode === 'nap') {
      s.sleepRun = 0;
      s.qualitySum = 0;
    }
    return true;
  }

  function buy(s, type, id) {
    if (s.mode !== 'home' || !Number.isInteger(id) || id < 0) return false;
    if (type !== 'vehicle' && type !== 'gear') return false;
    const isVehicle = type === 'vehicle';
    const list = isVehicle ? s.owned : s.gear;
    const item = (isVehicle ? vehicles : gear)[id];
    if (!item) return false;
    if (list.includes(id)) {
      if (!isVehicle || s.vehicle === id) return false;
      s.vehicle = id;
      D.log(s, item.name + ' に乗り換え。');
      return true;
    }
    if (s.cash < item.price) return false;
    D.expense(s, item.price, 'buy');
    list.push(id);
    if (isVehicle) s.vehicle = id;
    s.sat = cap(s.sat + (!isVehicle && id >= 3 ? 2.5 : 1));
    D.log(s, item.name + ' を購入。' + yen(item.price), 'good');
    return true;
  }

  function transfer(s, amount) {
    if (!Number.isSafeInteger(amount) || !amount) return false;
    if (amount > 0 ? s.cash < amount : s.savings < -amount) return false;
    s.cash -= amount;
    s.savings += amount;
    D.log(s, (amount > 0 ? '貯金へ預け入れ ' : '貯金から引き出し ') + yen(Math.abs(amount)));
    return true;
  }
  D.life = { exposure, departure, cfg, init, daily, tick, breaks, startBreak, advice, offerMood, achievement, risk, riskLevel, depart, start, reward, efficiency, action, wake, buy, transfer, vehicles, gear };
})();
