'use strict';
// One-time archival capture with the unmodified 0.2 checkout:
//   node tests/benchmark.js --capture reference/DeliveryTycoon-0.2
// Replay against the included, checked baseline: node tests/benchmark.js
//   --matched runs just the fifteen 56-day campaigns, skipping stress/vehicle runs.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {pool,fields}=require('./days.js');
const {styles,alternatives,simulate}=require('./balance.js');
const current=globalThis.DT;
assert.equal(current.config.version,4);
const dataDir=path.join(__dirname,'results');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const save=(name,value)=>fs.writeFileSync(path.join(dataDir,name+'.json'),JSON.stringify(value,null,2)+'\n');
const sum=(xs,fn=x=>x)=>xs.reduce((a,x)=>a+fn(x),0);
const fix=(x,digits=1)=>+x.toFixed(digits);
const params=process.argv.slice(2);
const capture=params.indexOf('--capture');
const seeds=[77123,334455,8812];
const days=56;
fs.mkdirSync(dataDir,{recursive:true});

function loadOld(dir) {
  // Each module registers its API on the namespace created by base.js.
  try {
    for (const name of ['base','market','life','traffic','events','game'])
      require(path.join(dir,'src',name+'.js'));
    assert.equal(globalThis.DT.config.version,2);
    return globalThis.DT;
  } finally {globalThis.DT=current}
}
function run(style,n,seed,engine=current,extra={}) {
  const r=simulate(style,n,seed,{instrument:true,engine,...extra});
  const d=r.detail;
  assert.equal(d.profile.forced.length,d.forced,'observed limits');
  assert.equal(sum(d.profile.rests,r=>r[1]),d.breaks,'accounted rest time');
  assert.equal(sum(d.profile.sessionWork)+d.profile.openWork,sum(d.activeWeatherMins),'session minutes');
  assert.equal(sum(d.profile.days,r=>r[0]),sum(d.activeWeatherMins),'calendar minutes');
  assert.equal(d.offerCount+d.addonCount,r.accepted+r.declined);
  assert.equal(sum(d.regularBundle),d.offerCount);
  assert.equal(sum(d.perArea,x=>x.offers),d.offerCount);
  assert.equal(sum(d.perArea,x=>x.idle),d.idleMins);
  assert.equal(sum(d.perArea,x=>x.gross)+r.bonus,r.gross);
  assert.ok(d.activeWeatherMins.filter(Boolean).length>=2,'insufficient weather coverage');
  assert.equal(sum(d.perArea,x=>x.minutes),sum(d.activeWeatherMins));
  assert.equal(fix(sum(d.activeWeatherMins)/60),r.hours);
  assert.ok(d.waitMin.p10>=1);
  assert.ok(d.tripCount>0 && d.meanDayPeakBody>0 && d.meanDayPeakMind>0);
  console.error('v0.'+engine.config.version, n+'日',seed,r.style,d.vehicle,'¥'+r.hourly+'/h','純収支 ¥'+r.net,'GO '+d.offerShare[0]+'%','待機 P90 '+d.waitMin.p90+'分');
  return r;
}
function matched(engine) {
  return seeds.flatMap(seed=>styles.map(style=>run(style,days,seed,engine)));
}
if(capture!==-1) {
  assert.ok(params[capture+1],'provide the path to the 0.2 checkout');
  const dir=path.resolve(params[capture+1]);
  const original=read(path.join(dir,'tests','results','multiple-seeds.json'));
  const prior=matched(loadOld(dir));
  // Fail before writing anything unless all fields from 0.2 are identical.
  for(const [i,{detail:{profile,...detail},...row}] of prior.entries())assert.deepEqual({...row,detail},original[i]);
  assert.equal(prior.length,original.length);
  save('v02-benchmark',prior);
  console.log('All '+original.length+' records exactly match the supplied 0.2 results.');
  process.exit(0);
}

function aggregate(rows) {
  const avg=fn=>fix(sum(rows,fn)/rows.length);
  const details=rows.map(r=>r.detail);
  const ratio=(f,g)=>fix(100*sum(details,f)/sum(details,g),2);
  const metric=(k,p)=>avg(r=>r.detail[k][p]);
  const total=fn=>sum(details,fn);
  const offers=total(d=>d.offerCount);
  const mins=total(d=>sum(d.activeWeatherMins));
  const delay={};
  for(const d of details)for(const [key,m] of Object.entries(d.delayMins))delay[key]=fix((delay[key]||0)+m,2);
  return {
    profile:pool(rows),
    runs:rows.length,meanGrossHourly:avg(r=>r.hourly),meanNet:avg(r=>r.net),meanHours:avg(r=>r.hours),
    meanWeeklyGross:avg(r=>r.weeklyGross),meanSatisfaction:avg(r=>r.sat),meanDeliveries:avg(r=>r.count),
    meanBonus:avg(r=>r.bonus),meanFuel:avg(r=>r.fuel),meanDebtPeak:avg(r=>r.peakDebt),meanLowestCash:avg(r=>r.minFunds),
    negativeClosingBalances:rows.filter(r=>r.assets<0).length,
    operatingHourly:fix(60*sum(rows,r=>r.gross-r.fuel)/mins),
    grossPerDropExBonus:fix(sum(rows,r=>r.gross-r.bonus)/sum(rows,r=>r.count)),
    offers,addonCount:total(d=>d.addonCount),
    offerShare:details[0].offersByBrand.map((_,i)=>ratio(d=>d.offersByBrand[i],d=>d.offerCount)),
    bundleShare:details[0].regularBundle.map((_,i)=>ratio(d=>d.regularBundle[i],d=>d.offerCount)),
    meanOfferP10:metric('offerYen','p10'),meanOfferP50:metric('offerYen','p50'),meanOfferP90:metric('offerYen','p90'),
    meanInterval:metric('offerIntervalMin','mean'),meanIntervalP90:metric('offerIntervalMin','p90'),avgMoveMin:avg(r=>r.detail.moveMins),
    meanWait:metric('waitMin','mean'),meanWaitP90:metric('waitMin','p90'),meanWaitP95:metric('waitMin','p95'),
    longestWait:Math.max(...details.map(d=>d.waitMin.max)),
    within1Pct:ratio(d=>d.within1,d=>d.offerCount),quiet15Pct:ratio(d=>d.quiet15,d=>d.offerCount),
    quiet30Pct:ratio(d=>d.quiet30,d=>d.offerCount),idlePct:fix(100*total(d=>d.idleMins)/mins),
    avgShopService:fix(total(d=>d.shopWaitMins)/total(d=>d.pickVisits),2),delays:delay,
    avgSegment:metric('continuousMin','mean'),avgLongestSegment:metric('continuousMin','max'),
    forcedTotal:total(d=>d.forced),avgBodyPerHour:avg(r=>r.detail.bodyPerHour),avgMindPerHour:avg(r=>r.detail.mindPerHour),
    avgDayPeakBody:avg(r=>r.detail.meanDayPeakBody),avgDayPeakMind:avg(r=>r.detail.meanDayPeakMind),
    avgStartBody:metric('bodyAtStart','mean'),avgStartMind:metric('mindAtStart','mean'),
    avgBreakMin:avg(r=>r.detail.breaks),avgRefusals:avg(r=>r.refused)
  };
}
function areas(rows){
  const cost=rows[0].detail.kmCost;
  assert.ok(rows.every(r=>r.detail.kmCost===cost));
  return current.zones.map((z,i)=>{
    const a=rows.map(r=>r.detail.perArea[i]);
    assert.ok(a.every(x=>x.name===z.name||x.name===["遠野市","青葉台","川見","東都心","生坂","桜町","新川中央","南野","港南市"][i]));
    const gross=sum(a,x=>x.gross),mins=sum(a,x=>x.minutes),km=sum(a,x=>x.km);
    return {name:z.name,minutes:mins,completed:sum(a,x=>x.completed),offers:sum(a,x=>x.offers),
      gross,operatingHourly:mins?fix(60*(gross-km*cost)/mins):null,idlePct:mins?fix(100*sum(a,x=>x.idle)/mins):null};
  });
}
const before=read(path.join(dataDir,'v02-benchmark.json'));
const after=matched(current);
const keys=xs=>xs.map(r=>[r.style,r.days,r.seed,r.detail.vehicle]);
assert.deepEqual(keys(before),keys(after));
save('multiple-seeds',after);
const multi=r=>r.style!==styles[2].name;
const comparison={
  fields,
  description:[
    '0.2 と同一 3 シード・各 56 暦日・50cc 原付。毎回同じ方針で判断。0.2 は当時の全出力と一致確認済み。',
    '金額は円。時給は売上÷全稼働時間、operatingHourly は走行原価差引後。net は家賃・生活費等も控除。',
    'mean / avg は試行結果の算術平均。割合・地域・件数合計は全観測を合算。P10/P50/P90 は各試行の分位点を平均。',
    '通常提示額は複数件を含む総額。追加は別集計。社順は GO / DELIPORT / FLASH / NEX。束は 1 / 2 / 3 件の順。',
    '待機は通常提示に至った連続したオンライン待機分数。中断分も idlePct に含む。移動・配達・休憩を除く。',
    'meanInterval は同じ稼働セッション内で通常提示から次の通常提示までの経過時間。配達・休憩・移動時間を含む。',
    '地域は店舗所在地に基本売上、実際の滞在地に稼働時間と走行原価を配賦。クエスト等のボーナスは除外。',
    '連続稼働は帰宅または休憩で区切った区間。疲労ピークはスキップ停止時の観測、天候は同区間の開始時。',
    'delays は完了した一連の配達の要因別累計分数。shopService は引渡し手続き込み。',
    '休憩・生活・エリアは選択結果を含む。車両試験は別集計で購入費のみ免除。'
  ],
  styles:styles.map(({name})=>({
    name,before:aggregate(before.filter(r=>r.style===name)),after:aggregate(after.filter(r=>r.style===name))
  })),
  multiPlatform:{before:aggregate(before.filter(multi)),after:aggregate(after.filter(multi))},
  areasMultiPlatform:{before:areas(before.filter(multi)),after:areas(after.filter(multi))}
};
// Detect regressions in the campaign as players actually experience it.
// Avoid fixed targets for pay or an equal division between services.
const {after:next}=comparison.multiPlatform;
const archive=read(path.join(__dirname,'../reference/DeliveryTycoon-0.2/tests/results/comparison.json'));
const base=archive.multiPlatform.before; // preserve 0.1 → 0.2 thresholds
assert.deepEqual(before.map(r=>r.seed),seeds.flatMap(seed=>styles.map(()=>seed)));
assert.ok(next.offerShare.every(p=>p>0) && next.offerShare[0]<base.offerShare[0]);
assert.ok(next.within1Pct>0 && next.quiet15Pct>0 && next.quiet30Pct>0);
assert.ok(next.meanOfferP90>2*next.meanOfferP10);
assert.ok(next.delays['調理待ち']>0 && next.delays['渋滞']>0 && next.delays['踏切待ち']>0);
assert.ok(comparison.styles[0].after.avgDayPeakBody>archive.styles[0].before.avgDayPeakBody);
assert.ok(comparison.styles.every(x=>x.after.meanNet>0),'a strategy is insolvent on average');
assert.ok(comparison.areasMultiPlatform.after.every(a=>a.offers && a.completed && Number.isFinite(a.operatingHourly)));
save('comparison',comparison);
console.table(comparison.styles.map(({name,before:a,after:b})=>({
  style:name,oldYenHr:a.meanGrossHourly,newYenHr:b.meanGrossHourly,net:b.meanNet,oldGO:a.offerShare[0],newGO:b.offerShare[0],
  wait:a.meanWait+' → '+b.meanWait,bodyPeak:a.avgDayPeakBody+' → '+b.avgDayPeakBody,
  forced:a.forcedTotal+' → '+b.forcedTotal
})));
if(!params.includes('--matched')){
  const extras=seeds.flatMap(seed=>alternatives.map(style=>run(style,days,seed)));
  const policies=[...styles,...alternatives].map(style=>{
    const a=[...after,...extras].filter(r=>r.style===style.name);
    assert.equal(a.length,seeds.length);
    return {style,...aggregate(a)};
  });
  assert.ok(policies[5].profile.acceptedAfterGoalPct===0&&policies[0].profile.acceptedAfterGoalPct>0,'daily stop policy');
  assert.ok(policies[8].profile.dayOff>policies[0].profile.dayOff,'weekly rest missing');
  assert.ok(policies[6].profile.coolingStops>0,'cooling response missing');
  assert.ok(policies[7].profile.restsPerWorkday>policies[0].profile.restsPerWorkday);
  assert.ok(policies[9].profile.moves>0,'relocation not exercised');
  assert.ok(policies.every(q=>q.meanNet>0&&q.negativeClosingBalances===0));
  save('strategies',{fields,seeds,days,
    description:[
      '先頭5方針の試行別詳細は multiple-seeds.json。追加5方針はこのファイルの extras。調整画面を使わず通常のアクションで営業、14日ごとにセーブを復元。新規準備・週替わりの選択は同じコースを継続する自動試行モード。',
      '通し稼働を基準に1ルールずつ変更。日次・週間達成、終息通知（稼働180分以降）は追加を取らず受注済みの完了後に帰宅。週間達成後は次週まで休養。',
      '疲労で休憩は固定休憩を置換。残り65分以上、連続205分または連続115分かつ疲労・眠気54以上で、状態と所持金から小休憩・コーヒー・食事・長めを選択。',
      '積極移動は10分無音から地区の受信率・単価・移動時間を比較（night-relocation.json と同式）。',
      'profile は3試行をプール。その他の平均や地域・額の定義は comparison.json。全方針共通で稼働中に受注した分は完了を待ち、帰宅時間・経費を計上。'
    ],policies,extras});
  console.table(policies.map(({style,profile:p,meanGrossHourly,meanNet,meanSatisfaction})=>({
    style:style.name,meanGrossHourly,meanNet,meanSatisfaction,day:p.workdayHitPct,
    week:p.weekHitPct,'10h':p.atLeast10hDayPct,forced:p.forcedDuty.n,post:p.afterGoalMin.mean,rests:p.restsPerWorkday
  })));
  const vehicles=current.life.vehicles.map((_,vehicle)=>run(styles[0],14,seeds[0],current,{vehicle,routeMode:'vehicle'}));
  save('vehicles',vehicles);
  const relocated=seeds.map(seed=>run(styles[4],days,seed,current,{afterSilence:25}));
  const stay=after.filter(r=>r.style===styles[4].name);
  save('night-relocation',{
    description:'深夜遠征・潮路中央出発は共通。無音25分以上かつ終了45分以上前なら、各地区を単価倍率÷（移動分＋受信率の逆数＋配達想定15分）で評価。現地区の115%を超え、移動後25分超を確保できる最高値の地区へ移動。',
    stay:aggregate(stay),relocate:aggregate(relocated),relocated
  });
  const night=run(styles[4],364,7654);
  assert.ok(night.overnight>0 && night.net>0 && night.minFunds>=0,'night campaign failed');
  save('364days-night',night);
}

