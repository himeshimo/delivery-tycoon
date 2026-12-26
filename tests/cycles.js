'use strict';
/*
 * Matched observations of the same city seeds, calendar and event draws.
 * node tests/cycles.js --src reference/DeliveryTycoon-0.2/src --json
 * node tests/cycles.js --json
 *
 * Read the entire market each minute. On every sixth sampled day we additionally
 * price EVERY dispatch with the real route planner to retain consecutive offers.
 * These are opportunities for a waiting player, not attainable monthly income.
 */
const path=require('node:path'),assert=require('node:assert/strict');
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const source=path.resolve(__dirname,'..',arg('--src','src'));
for(const mod of ['base','market','life','traffic'])require(path.join(source,mod+'.js'));
const D=globalThis.DT,M=D.market,T=D.traffic;
const seeds=arg('--seeds','77123,334455,8812').split(',').map(Number);
const days=Number(arg('--days',56)),stride=Number(arg('--stride',6));
assert.ok([days,stride].every(n=>Number.isSafeInteger(n)&&n>0)&&seeds.every(Number.isSafeInteger));
// Evaluate both builds by the same net-rate rule without modifying the old source.
let score=M.value;
if(!score){
 require('../src/market.js');
 score=D.market.value;
 D.market=M;
}
const round=x=>Math.round(x*100)/100;
const pct=(n,d)=>round(100*n/Math.max(1,d));
function stats(values){
 const v=values.slice().sort((a,b)=>a-b);
 const q=p=>round(v[Math.floor(p*(v.length-1))]||0);
 return {n:v.length,mean:round(v.reduce((a,b)=>a+b,0)/Math.max(1,v.length)),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99)};
}
function player(seed){
 const s={seed,rng:seed,t:660,minute:660,day:0,loc:49,enabled:[true,true,true,true],logs:[],steps:[],leg:null,mode:'idle',routeMode:'time',session:{start:660},idleMin:0};
 D.life.init(s);M.init(s);return s;
}
function clock(s,t){s.t=t;s.day=Math.floor(t/1440);s.minute=t%1440;}
function regress(){
 const s=player(77123);
 // Time, not face value, can change the verdict. Charge only the detour on additions.
 const fare={pay:1720,km:15,eta:27};
 assert.equal(score(s,fare).hot,false);
 assert.equal(score(s,{pay:1999,km:1}).hot,false);
 assert.equal(score(s,{pay:670,eta:10,km:2}).hot,true);
 assert.equal(score(s,{pay:670,eta:10,km:2},{extraTime:24,extraKm:2}).hot,false);
 assert.equal(score(s,{pay:670,eta:10,km:2},{extraTime:8,extraKm:1}).rate,4980);
 if(!M.observe)return;
 const seen=(s,t,kind)=>{
  clock(s,t);M.force(s,kind,5);
  const before=JSON.stringify(s),row=M.read(s,5);
  assert.deepEqual(M.read(s,5),row);
  assert.equal(JSON.stringify(s),before);
  const event=M.observe(s);
  assert.equal(M.observe(s),null,'duplicate at same minute');
  return event;
 };
 assert.equal(seen(s,660,'rush').key,'surge');
 const restored=JSON.parse(JSON.stringify(s));
 const cool=seen(s,670,'slump');
 assert.equal(cool.key,'cool');
 assert.match(cool.text,/\d+%→\d+%/);
 assert.deepEqual(cool,seen(restored,670,'slump'));
 const rally=seen(s,714,'rush');
 assert.equal(rally.key,'surge');
 assert.match(rally.text,/再上昇/);
 s.enabled[2]=false;assert.equal(seen(s,724,'slump'),null,'do not compare different wait lists');
 s.session=null;assert.equal(M.observe(s),null);assert.equal(s.market.evidence,undefined);
 clock(s,2820);s.market.waves=[];s.session={start:s.t};
 M.observe(s);
 const original=JSON.stringify(s);
 for(const {id} of D.zones)M.read(s,id);
 assert.equal(JSON.stringify(s),original);
 const clone=JSON.parse(original);
 for(const {id} of D.zones)assert.deepEqual(M.read(s,id),M.read(clone,id));
 for(const {id} of D.zones)assert.deepEqual(M.generate(s,id),M.generate(clone,id));
 s.market.evidence[5].samples=[null,{},42,'old'];clock(s,2821);assert.doesNotThrow(()=>M.observe(s));
}
regress();
const blank=()=>({n:0,f:0,price:0});
const add=(bucket,m)=>{bucket.n++;bucket.f+=m.frequency;bucket.price+=m.price};
const meals=()=>({slots:0,miss:0,activity:[]});
const lunch=meals(),dinner=meals();
const peak=(sample,record)=>{
 if(sample.n!==90)return;
 const f=sample.f/90,p=sample.price/90;
 record.slots++;record.miss+=f<.18&&p<1;
 record.activity.push(60*f);
};
const summary=m=>({slots:m.slots,failed:m.miss,failurePct:pct(m.miss,m.slots),offersPerHour:stats(m.activity)});
const episodes=[],daily=[],opps=[],spreads=[],dailyPay=[];
let early=0,cools=0,rebound=0,earlyRebound=0,overlap=0;
const quotes=()=>({count:0,hot:0,both:0,pairs:0,pay:0,netRate:0});
const all=quotes(),high=quotes(),ordinary=quotes();
const observations={surge:0,cool:0,withinPeak:0,rebound:0};
const quoteSummary=b=>({sample:b.count,avgFare:round(b.pay/Math.max(1,b.count)),avgNetQuoteRate:round(b.netRate/Math.max(1,b.count)),hot:b.hot,hotPct:pct(b.hot,b.count),consecutivePairs:b.pairs,bothHot:b.both,bothHotPct:pct(b.both,b.pairs)});
for(const seed of seeds){
 const s=player(seed);
 const local=D.zones.map(()=>({run:null,bucket:blank(),prior:null,cool:-999,last:null,proof:null,idle:0,observedCool:-999}));
 const start=1440+240,stop=start+1440*days;
 for(let t=s.t;t<stop;t++){
  clock(s,t);if(t!==660)M.tick(s);
  if(t<start)continue; // first full operational day at 04:00 after the shared intro
  const day=Math.floor((t-start)/1440),m=s.minute;
  if(m===240)for(const area of local){
   area.daily=blank();area.lunch=blank();area.dinner=blank();area.offers=0;area.pay=0;
  }
  const priceDay=day%stride===0;
  for(const {id:z} of D.zones){
   s.loc=z*9+4;
   const row=M.read(s,z),a=local[z],o=M.generate(s,z);
   add(a.daily,row);
   if(m>=690&&m<780)add(a.lunch,row);
   if(m>=1095&&m<1185)add(a.dinner,row);
   if(m===780)peak(a.lunch,lunch);
   if(m===1185)peak(a.dinner,dinner);
   if(row.surge&&a.run===null)a.run=t;
   if(!row.surge&&a.run!==null){
    if(a.run>start)episodes.push({t:a.run,minutes:t-a.run});
    a.run=null;
   }
   // A fixed retrospective detector, deliberately independent of 0.3 HUD alerts.
   add(a.bucket,row);
   if(m%10===9){
    const f=a.bucket.f/10,p=a.bucket.price/10,was=a.prior;
    if(was&&t-a.cool>=50&&was.f>=.24&&was.p>=1&&f<=was.f*.55&&p<=was.p-.14){
     a.cool=t;a.early=row.peak>=.44;a.recovered=false;
     cools++;early+=a.early;
    }
    if(!a.recovered&&t-a.cool<=180&&f>=.15&&p>=1.285){
     rebound++;earlyRebound+=a.early;a.recovered=true;
    }
    a.prior=a.middle;a.middle={f,p};a.bucket=blank();
   }
   // Each district has an independent watcher with the same enabled services.
   if(M.observe){
    s.market.evidence=a.proof;s.idleMin=a.idle=o?0:a.idle+1;
    const event=M.observe(s);
    if(event){
     observations[event.key]++;
     if(event.key==='cool'){
      observations.withinPeak+=row.peak>=.44;
      a.observedCool=t;
     }else if(t-a.observedCool<=180){
      observations.rebound++;a.observedCool=-999;
     }
    }
    a.proof=s.market.evidence;
   }
   if(row.dispatch?.some(x=>x<.45)&&row.dispatch.some(x=>x>1.3))overlap++;
   if(!priceDay||!o)continue;
   o.orders.forEach((order,i)=>order.id=i+1);
   const route=T.plan(s,o.orders,'time');
   o.pay=M.pay(s,o,route.extraKm,route.extraTime);
   const value=score(s,o,route);
   for(const b of [all,row.surge?high:ordinary]){
    b.count++;b.hot+=value.hot;b.pay+=o.pay;b.netRate+=value.rate;
    if(a.last&&t-a.last.t<=5){
     b.pairs++;b.both+=value.hot&&a.last.hot;
    }
   }
   a.offers++;a.pay+=o.pay;a.last={t,hot:value.hot};
  }
  if(m===239){
   const sample=local.map(a=>60*a.daily.f/a.daily.n);
   daily.push(sample.reduce((x,y)=>x+y,0)/sample.length);
   spreads.push(Math.max(...sample)-Math.min(...sample));
   opps.push(...sample);
   if(priceDay)dailyPay.push(local.reduce((n,a)=>n+a.pay,0)/local.reduce((n,a)=>n+a.offers,0));
  }
 }
}
const result={
 protocol:{version:D.config.version,seeds,days,stride,
  scope:'Full 04:00–04:00 days after opening day; continuous idle sampling in all nine districts; all four services enabled. No shift costs or acceptance gaps.',
  peakFailure:'District mean dispatch probability below 18% per minute and mean price below x1.00 in 11:30–13:00 / 18:15–19:45.',
  cooling:'10-minute mean dispatch probability falls to 55% or less of a baseline >=24% starting 20 minutes earlier, and price falls >=0.14 from a baseline >=1.00. At most once per 50 minutes. Early when meal factor >=0.44.',
  rebound:'Same district returns to a 10-minute mean price >=1.285 and dispatch chance >=15% within 180 min of a cooling, before another cooling.',
  episode:'Continuous run of district price >=1.285. Runs cut off by either study boundary excluded.',
  opportunities:'Every offer on each sampled day, 50cc fastest route; quote minus variable per-km cost, excludes tips, rank, quest, gaps and return. Hot at >=3000 JPY/h and >=390 JPY net, also >=133 JPY/km for 6+ km. Consecutive = successive offers at most five minutes apart, bucketed by the second.',
  observations:'0.4 actual local alerts for independent always-idle observers; rebound is a surge notice within 180 min of most recent cool notice. Distinct from the fixed detector.'},
 districtDays:opps.length,cityOffersPerHour:stats(daily),districtOffersPerHour:stats(opps),bestMinusWorstDistrictPerHour:stats(spreads),
 lunch:summary(lunch),dinner:summary(dinner),
 surge:{durationMin:stats(episodes.map(e=>e.minutes)),perDistrictDay:round(episodes.length/opps.length),atLeast30:episodes.filter(e=>e.minutes>=30).length,atLeast90:episodes.filter(e=>e.minutes>=90).length,
  starts14to17:episodes.filter(e=>e.t%1440>=840&&e.t%1440<1020).length,
  acrossMidnight:episodes.filter(e=>e.t%1440+e.minutes>1440).length},
 cooling:{count:cools,early,rebound,reboundPct:pct(rebound,cools),earlyRebound,earlyReboundPct:pct(earlyRebound,early)},
 quotes:{dailyMeanFare:stats(dailyPay),all:quoteSummary(all),surge:quoteSummary(high),ordinary:quoteSummary(ordinary)},
 observedAlerts:M.observe?observations:null,
 simultaneousLocalBrandBonusAndLullMinutes:overlap
};
if(days>=14&&seeds.length>=2&&stride<=days){
 assert.ok(rebound>0&&earlyRebound>0);
 assert.ok(episodes.some(e=>e.minutes>90));
 assert.ok(lunch.miss>0&&dinner.miss>0);
 assert.ok(result.quotes.surge.bothHotPct>result.quotes.ordinary.bothHotPct);
 if(M.observe)assert.ok(observations.cool>0&&observations.rebound>0&&overlap>0);
}
console.log(JSON.stringify(result,null,2));
