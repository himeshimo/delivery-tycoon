'use strict';
// Independent read-only observer shared by v0.2 and v0.3. G.skip stops on
// changes of activity. Civil dates split at midnight, duty follows main sleep.
const assert=require('node:assert/strict');
const sum=(arr,fn=x=>x)=>arr.reduce((a,x)=>a+fn(x),0);
const fixed=(x,n=1)=>+x.toFixed(n);
const pct=(k,n)=>n?fixed(100*k/n,2):null;
function stats(xs){
  const n=xs.length;
  if(!n)return {n:0};
  assert.ok(xs.every(Number.isFinite));
  const a=xs.slice().sort((a,b)=>a-b),m=sum(xs)/n;
  const sd=Math.sqrt(sum(xs,v=>(v-m)**2)/n);
  const q=p=>fixed(a[Math.ceil(n*p)-1]);
  return {n,mean:fixed(m),sd:fixed(sd),cvPct:pct(sd,m),p10:q(.1),p50:q(.5),p90:q(.9),max:q(1)};
}
function journal(D){
  const hits=new Map(),forced=[],wakes=[],rests=[],voluntary=[],activeReturn=[],acceptedAfter=new Set();
  let moves=0,changed=0,coolingStops=0;
  const day=t=>Math.floor(t/1440);
  const snapshot=s=>[s.body,s.mind,s.sleepy,s.motivation,s.debt,s.sleepDeficit].map(x=>fixed(x,2));
  const afterAct=(s,a,v)=>{
    if(a==='return'){
      const d=s.history[s.day];
      voluntary.push([s.day,d.work,d.gross]);
      if(s.marketCoolUntil>s.t)coolingStops++;
    }
    if(a==='move')moves++;
    if(a==='reroute'&&v==='change')changed++;
    if(a==='accept'&&s.history[s.day].met[0])acceptedAfter.add(s.day);
  };
  function beforeSkip(s){
    const start=s.t,mode=s.mode,oldForce=s.alerts.forced;
    const rest=mode==='break'||mode==='nap',before=rest&&snapshot(s);
    const label=rest?(D.life.breaks?.[s.breakStyle]?.name||mode):null;
    return ()=>{
      if(mode==='sleep'&&s.mode==='home'&&s.lastSleep>=D.life.cfg.mainSleep)
        wakes.push([s.day,s.lastSleep,...snapshot(s)]);
      if(rest){
        const current=snapshot(s);
        rests.push([label,s.t-start,...before.slice(0,4).map((x,i)=>fixed((i===3?-1:1)*(x-current[i]),2))]);
      }
      if(s.alerts.forced!==oldForce){
        assert.equal(s.alerts.forced,s.t);
        forced.push([s.day,s.dutyMin,s.body>=100?'身体':'眠気']);
      }
      if(mode==='return')for(let d=day(start);d<=s.day;d++)
        activeReturn[d]=(activeReturn[d]||0)+Math.min(s.t,(d+1)*1440)-Math.max(start,d*1440);
      if(mode==='delivery')for(let d=day(start);d<=s.day;d++){
        const h=s.history[d];
        if(h.met[0]&&!hits.has(d)){
          const e=s.logs.find(l=>l.t>start&&day(l.t)===d&&l.text.includes('日次の売上目標を達成'));
          assert.ok(e,'missing achievement timestamp '+d);
          // The entire tail of this skip remains in delivery mode.
          const work=h.work-(Math.min(s.t,(d+1)*1440)-e.t);
          if(s.flow){
            const stamp=s.flow.find(x=>x.type==='goal'&&x.data.index===0&&x.t===e.t);
            assert.ok(stamp);assert.equal(stamp.data.work,work);
          }
          hits.set(d,{work,priorReturn:activeReturn[d]||0});
        }
      }
    };
  }
  function result(s){
    const calendar=s.history.slice(0,s.day),target=s.goals;
    const days=calendar.map(h=>{
      const d=h.day,hit=hits.get(d);
      assert.equal(h.met[0],!!hit);assert.equal(h.met[0],h.gross>=target[0]);
      const after=hit?h.work-hit.work:null;
      const discretionary=hit?after-((activeReturn[d]||0)-hit.priorReturn):null;
      if(hit)assert.ok(after>=discretionary&&discretionary>=0);
      return [h.work,h.gross,after,discretionary,+acceptedAfter.has(d),fixed(h.sat),h.expenses];
    });
    const weeks=[];
    for(let i=0;i+7<=days.length;i+=7){
      const gross=sum(days.slice(i,i+7),d=>d[1]);
      assert.equal(calendar[i].met[1],gross>=target[1]);
      weeks.push(gross);
    }
    const hours=calendar[0].hours.map((_,i)=>{
      const rows=calendar.map(h=>h.hours[i]);
      return [sum(rows,x=>x.minutes),sum(rows,x=>x.gross),sum(rows,x=>x.count)];
    });
    assert.equal(sum(hours,x=>x[0]),sum(days,d=>d[0]));
    assert.equal(sum(hours,x=>x[1]),sum(calendar,h=>h.gross-h.bonus));
    return {target,days,weeks,hours,voluntary,forced,rests,wakes,moves,changed,coolingStops,
      sessionWork:s.sessions.map(q=>q.work),openWork:s.session?.work||0,
      platforms:calendar[0].platforms.map((_,i)=>{
        const a=calendar.map(h=>h.platforms[i]);
        return [sum(a,p=>p.gross),sum(a,p=>p.minutes),sum(a,p=>p.count)];
      })};
  }
  return {beforeSkip,afterAct,result};
}
const fields={
  target:'日・週・月の目標額。円、時間単位は分。0日目は初日の起床以降、末日は翌0時手前まで。時給の分母は休憩を除き、待機・移動・帰宅を含む。',
  days:'暦日順 [稼働分,売上,日次達成後の稼働分,同帰路除外,達成後受諾あり,満足度,経費]。未達の達成後分数は null。帰路除外にも引受済み案件の残りは含む。',
  weeks:'完結した7暦日ごとの売上。目標達成は入金日で判定。ボーナスを含む。',
  voluntary:'帰宅指示別 [暦日,その日の累積稼働分,売上]。自主帰宅未達日は未達稼働日のうち自分で帰宅操作をした日（延べ回数と区別）。',
  forced:'強制帰宅別 [暦日,主睡眠以降の累積稼働分,上限に達した指標]。帰路は発動時間に含めない。',
  rests:'勤務中休憩別 [種別,分,身体回復,精神回復,眠気低下,意欲上昇]。実測差、負は悪化。自宅休養を除外。',
  wakes:'主睡眠終了別 [暦日,睡眠分,身体,精神,眠気,意欲,蓄積疲労,睡眠不足h]。休日を含む。夜型も実際の起床時。',
  hours:'0〜23時順 [滞在稼働分,受取時刻に帰属する売上（ボーナスなし）,完了件数]。時間帯をまたぐため時給は参考値。',
  platforms:'GO, DELIPORT, FLASH, NEX順 [ボーナス込み売上,受注中の稼働分,完了件数]。待機・帰宅を含まない。',
  sessionWork:'終了した出発〜帰宅の稼働分。openWork は期間末に継続中の分、集計対象外。',
  stats:'各方針3試行をプール。sd は母標準偏差、cvPct は変動係数%、p10/50/90 は最近順位。日別主集計は1分以上稼働した暦日。日跨ぎの短い断片を除く120分以上の日も別記。'
};
function pool(rows){
  const p=rows.map(r=>r.detail.profile);
  for(const x of p)assert.deepEqual(x.target,p[0].target);
  const all=k=>p.flatMap(r=>r[k]),days=all('days'),weeks=all('weeks'),work=days.filter(d=>d[0]>0);
  const achieved=work.filter(d=>d[2]!=null),roll=all('sessionWork'),rests=all('rests'),wakes=all('wakes'),forced=all('forced');
  const miss=all('voluntary').filter(x=>x[2]<p[0].target[0]);
  const endingShort=sum(p,x=>new Set(x.voluntary.filter(([d])=>x.days[d]?.[0]>0&&x.days[d][2]==null).map(a=>a[0])).size);
  const tally=(k,a)=>stats(a.map(x=>x[k]));
  const hr=arr=>stats(arr.map(([t,g])=>g*60/t));
  const longDays=work.filter(d=>d[0]>=600).length;
  const band=(k,list)=>list.length?fixed(sum(list,a=>a[k])/list.length,2):null;
  const effect=list=>({n:list.length,duration:band(1,list),body:band(2,list),mind:band(3,list),sleepy:band(4,list),motivation:band(5,list)});
  const wake=list=>({...effect(list),debt:band(6,list),sleepDeficitHours:band(7,list)});
  return {
    target:p[0].target,calendarDays:days.length,workingDays:work.length,dayOff:days.length-work.length,
    dailyGross:tally(1,work),dailyHourly:hr(work),dailyHourly120:hr(work.filter(d=>d[0]>=120)),
    weeklyGross:stats(weeks),dailyHits:achieved.length,workdayHitPct:pct(achieved.length,work.length),
    calendarHitPct:pct(achieved.length,days.length),weeklyHits:weeks.filter(g=>g>=p[0].target[1]).length,
    weekHitPct:pct(weeks.filter(g=>g>=p[0].target[1]).length,weeks.length),
    workMinutes:tally(0,work),atLeast10hDays:longDays,atLeast10hDayPct:pct(longDays,work.length),
    sessionMinutes:stats(roll),atLeast10hSessionPct:pct(roll.filter(t=>t>=600).length,roll.length),
    afterGoalMin:tally(2,achieved),afterGoalNoReturnMin:tally(3,achieved),
    acceptedAfterGoalPct:pct(sum(achieved,x=>x[4]),achieved.length),
    voluntaryMissDays:endingShort,voluntaryMissDayPct:pct(endingShort,work.length),voluntaryMissWork:tally(1,miss),
    openSessionsAtEnd:sum(p,x=>+(x.openWork>0)),forcedDuty:tally(1,forced),
    forcedPctOfStarts:pct(forced.length,sum(rows,r=>r.starts)),forcedSleep:forced.filter(x=>x[2]==='眠気').length,
    restsPerWorkday:fixed(rests.length/work.length,2),recovery:effect(rests),
    recoveryByType:Object.fromEntries([...new Set(rests.map(x=>x[0]))].map(k=>[k,effect(rests.filter(x=>x[0]===k))])),
    wake:wake(wakes),wakePostLong:wake(p.flatMap(x=>x.wakes.filter(([d])=>x.days[d-1]?.[0]>=600))),
    wakeWeek1:wake(wakes.filter(([d])=>d<7)),wakeLastWeek:wake(p.flatMap(x=>x.wakes.filter(([d])=>d>=x.days.length-7))),
    weeklyWakeDebt:p[0].weeks.map((_,i)=>band(6,wakes.filter(([d])=>Math.floor(d/7)===i))),
    moves:sum(p,x=>x.moves),reroutes:sum(p,x=>x.changed),coolingStops:sum(p,x=>x.coolingStops),
    hours:p[0].hours.map((_,i)=>{
      const a=p.map(x=>x.hours[i]),m=sum(a,x=>x[0]),g=sum(a,x=>x[1]);
      return {hour:i,minutes:m,gross:g,count:sum(a,x=>x[2]),hourly:m?Math.round(g*60/m):null};
    }),
    platforms:p[0].platforms.map((_,i)=>{
      const a=p.map(x=>x.platforms[i]),g=sum(a,x=>x[0]),m=sum(a,x=>x[1]),n=sum(a,x=>x[2]);
      return {gross:g,minutes:m,count:n,offers:sum(rows,r=>r.detail.offersByBrand[i]),perDrop:n?Math.round(g/n):null,deliveryHourly:m?Math.round(60*g/m):null};
    })
  };
}
module.exports={journal,fields,pool};
