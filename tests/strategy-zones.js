'use strict';
// Compare the actual decision "Where should I begin this shift?" independently
// of the historical ledger's pickup-area/travel-area attribution convention.
// Run from the 0.3 package: node tests/strategy-zones.js
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {assertLedger}=require('./balance.js');
const current=globalThis.DT;
for(const name of ['base','market','life','traffic','events','game'])
  require('../reference/DeliveryTycoon-0.2/src/'+name+'.js');
const prev=globalThis.DT;
globalThis.DT=current;
assert.equal(prev.config.version,2);assert.equal(current.config.version,4);
const slots=[['朝',390],['昼',660],['午後',870],['夜',1050],['深夜',1380]];
const seeds=[77123,334455,8812],days=14,duration=180;
const fixed=v=>+v.toFixed(1);
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const results=[];
function run(D,zone,minute,seed){
  const G=D.game,s=G.create(seed),initial=s.cash+s.savings;
  let quotes=0,addons=0,reluctance=0,commute=0,idle=0;
  const act=(a,v)=>assert.ok(G.act(s,a,v),[zone,minute,seed,s.t,s.mode,a,v].join('/'));
  function homeUntil(t,mode){
    while(s.t<t){
      assert.equal(s.mode,'home');
      act(mode,Math.min(1440,t-s.t));
      const start=s.t;
      while(s.mode!=='home')assert.ok(G.skip(s,t-s.t)>0);
      assert.ok(s.t>start&&s.t<=t);
    }
  }
  // The first day is setup. The first measured shift starts on day 1. Each
  // slot has the same planned waking time relative to departure (two hours).
  for(let d=1;d<=days;d++){
    const start=d*1440+minute,end=start+duration;
    assert.ok(s.t<=start-660);
    homeUntil(start-660,'wait');
    homeUntil(start-120,'sleepMin');
    homeUntil(start,'wait');
    act('depart',zone);
    if(s.prompt==='reluctant'){reluctance++;act('resolve','push')}
    assert.ok(s.session);
    let limit=0;
    while(s.session){
      assert.ok(++limit<1500,'stalled at '+s.t);
      if(s.prompt){assert.equal(s.prompt,'incident');act('resolve','wait');continue}
      if(s.offer){
        if(s.offer.addon)addons++;else quotes++;
        act(s.t<end?'accept':'reject',s.offer.id);continue;
      }
      if(s.mode==='idle'&&s.t>=end){act('return');continue}
      const mode=s.mode,t=G.skip(s,s.mode==='idle'?end-s.t:600);
      assert.ok(t>0||s.prompt==='incident');
      if(mode==='idle')idle+=t;
      if(mode==='move'||mode==='return')commute+=t;
    }
    assert.equal(s.mode,'home');assert.equal(s.loc,D.config.home);
    assert.equal(s.sessions.at(-1).start,start);
  }
  assert.equal(s.sessions.length,days);
  assertLedger(s,initial);
  return {seed,quotes,addons,reluctance,commute,idle,
    minutes:sum(s.sessions,q=>q.work),gross:sum(s.sessions,q=>q.gross),bonus:sum(s.sessions,q=>q.bonus),
    fuel:sum(s.sessions,q=>q.fuel),count:sum(s.sessions,q=>q.count),
    empty:s.sessions.filter(q=>q.count===0).length};
}
function measure(D,z,t){
  const runs=seeds.map(seed=>run(D,z,t,seed));
  const n=days*seeds.length,all=k=>sum(runs,r=>r[k]);
  const gross=all('gross'),minutes=all('minutes'),fuel=all('fuel'),bonus=all('bonus');
  assert.ok(minutes>0);
  return {runs,shifts:n,netHourly:Math.round(60*(gross-fuel)/minutes),
    netHourlyExQuest:Math.round(60*(gross-fuel-bonus)/minutes),operatingPerShift:Math.round((gross-fuel)/n),
    meanMinutes:fixed(minutes/n),commute:fixed(all('commute')/n),idle:fixed(all('idle')/n),
    meanOffers:fixed(all('quotes')/n),meanDrops:fixed(all('count')/n),empty:all('empty')};
}
for(const [slot,start] of slots){
  for(const z of current.zones){
    const before=measure(prev,z.id,start),after=measure(current,z.id,start);
    results.push({slot,start,zone:z.id,name:z.name,before,after});
  }
  console.log('PASS',slot,results.filter(x=>x.slot===slot).map(x=>x.name+' '+x.before.netHourly+'→'+x.after.netHourly).join(' / '));
}
assert.equal(results.length,slots.length*9);
const dir=path.join(__dirname,'results');
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'strategy-zones.json'),JSON.stringify({
  description:[
    '初日の準備後、各シードで14日連続、毎日9時間睡眠・起床2時間後に自宅から50cc原付で指定地区へ。全社・標準GOクエスト。毎回同じ出発地と時間帯、開始地区を変えた別試行。受注後に別地区へ抜けても引き返さず現地待機。',
    '出発後180分未満に来た提示・追加は全部受ける。到達した時点で新規受諾を止め、受注残を終えて帰宅。深夜は0時で切らず一連の勤務として集計。出発拒否時は出発を選ぶ。',
    'netHourly は42回の合計（売上−走行費）÷実稼働時間。通勤・帰宅・待機を含む。家賃・生活費は除外。netHourlyExQuest は週間報酬も除外。commute は移動と帰宅の合計分、idle は未受注待機分（各シフト平均）。empty は配達ゼロのシフト数。'
  ],slots,seeds,days,duration,results
},null,2)+'\n');
