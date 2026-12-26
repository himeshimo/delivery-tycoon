'use strict';
/*
 * Market sampling without a player strategy. Probe each zone once per idle
 * minute, including midnight; no offer timeout, transit or acceptance gaps.
 * Equal time per district, identical weather/event seeds across versions.
 * Run "node tests/market-study.js --src reference/DeliveryTycoon-0.2/src --json"
 * for the archived 0.2 build or "node tests/market-study.js --json" for 0.4.
 * See cycles.js for full-day probabilities, surge durations and quote streaks.
 */
const path=require('node:path');
const assert=require('node:assert/strict');
const arg=(name,d)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:d;
const dir=path.resolve(__dirname,'..',arg('--src','src'));
for(const m of ['base','market','life','traffic'])require(path.join(dir,m+'.js'));
const D=globalThis.DT,M=D.market,T=D.traffic;
const days=Number(arg('--days',56)),seeds=arg('--seeds','77123,334455,8812').split(',').map(Number);
const stride=Number(arg('--stride',47));
assert.ok(Number.isSafeInteger(days)&&days>0&&Number.isSafeInteger(stride)&&stride>0&&seeds.every(Number.isSafeInteger),
  'Use positive integer --days and --stride values and comma-separated integer --seeds.');
const round=n=>Math.round(n*100)/100;
const sum=values=>values.reduce((a,b)=>a+b,0);
const sort=a=>a.sort((a,b)=>a-b);
const quantile=(arr,p)=>arr[Math.floor((arr.length-1)*p)]||0;
const avg=arr=>round(sum(arr)/Math.max(1,arr.length));
const frac=(a,b)=>round(100*a/Math.max(b,1));
const bucket=()=>({min:0,demand:0,supply:0,brand:[0,0,0,0],offer:0,batch:0,triple:0});
function update(b,m,o){
 b.min++;b.demand+=m.demand;b.supply+=m.supply;
 if(o){b.offer++;b.brand[o.p]++;b.batch+=o.orders.length>1;b.triple+=o.orders.length===3;}
}
function finish(b){
 return {minutes:b.min,demand:round(b.demand/b.min),supply:round(b.supply/b.min),offers:b.offer,offersPerHour:round(60*b.offer/b.min),sharePct:b.brand.map(v=>frac(v,b.offer)),multiPct:frac(b.batch,b.offer),triplePct:frac(b.triple,b.offer)};
}
const dist=()=>({pay:[],orders:0,km:[],time:[]});
function add(d,o,p,t){
 d.pay.push(p);d.orders+=o.orders.length;d.km.push(t.km);d.time.push(t.minutes);
}
function fares(d){
 const pay=sort(d.pay);
 return {sample:pay.length,avgKm:avg(d.km),avgMin:avg(d.time),avgPay:avg(pay),q10:quantile(pay,.10),q50:quantile(pay,.50),q90:quantile(pay,.90),q99:quantile(pay,.99),orders:d.orders,perOrder:round(sum(pay)/Math.max(1,d.orders)),under350Pct:frac(pay.filter(x=>x<350).length,pay.length),over1000Pct:frac(pay.filter(x=>x>=1000).length,pay.length)};
}
function waiting(a){
 sort(a);
 const timespan=sum(a);
 const silence=n=>frac(sum(a.filter(x=>x>n).map(x=>x-1)),timespan);
 return {n:a.length,mean:avg(a),p50:quantile(a,.50),p90:quantile(a,.90),p99:quantile(a,.99),longest:a.at(-1),backToBackPct:frac(a.filter(x=>x===1).length,a.length),silent10Count:a.filter(x=>x>10).length,silent20Count:a.filter(x=>x>20).length,minIn20minSilencesPct:silence(20)};
}
const brands=M.platforms.map(x=>x.name),Z=D.zones.length;
const all=bucket(),zone=D.zones.map(bucket),byTime={},calendar={},weather={},totals=dist(),faresByBrand=brands.map(dist);
const gaps=[],zoneGaps=D.zones.map(()=>[]),brandGaps=brands.map(()=>[]);
const quadrant=[0,0,0,0];
const pulses=brands.map(()=>({covered:0,noDispatch:0}));
const periods={},bands={},timeFares={};
let localDivergence=0;
let high=0,cold=0,warm=0,blank=0;
const band=m=> m<300 || m>=1320?'22-05':m>=420&&m<600?'07-10':m>=690&&m<810?'11:30-13:30':m>=1080&&m<1230?'18-20:30':m>=840&&m<1020?'14-17':'other';
for(const seed of seeds){
 const s={seed,rng:seed,t:660,minute:660,day:0,loc:49,enabled:[true,true,true,true],logs:[],steps:[],leg:null,mode:'idle',routeMode:'time'};
 D.life.init(s);M.init(s);
 const last=Array(Z).fill(0),lastBrand=Array.from({length:Z},()=>brands.map(()=>0));
 const upTo=s.t+days*1440;
 for(;s.t<upTo;s.t++){
  s.day=Math.floor(s.t/1440);s.minute=s.t%1440;
  if(s.t!==660)M.tick(s);
  const time=band(s.minute),cal=M.holiday(s.day)?'holiday':s.day%7>=5?'weekend':'weekday';
  // A local lull is strategically relevant if another district is active.
  let min=1,max=0;
  for(let z=0;z<Z;z++){
   s.loc=z*9+4;
   const m=M.read(s,z),o=M.generate(s,z,null,3);
   if(m.dispatch){
    // No brand campaign can bypass supply, availability or platform rollout.
    if(!M.hasNex(s,z))assert.equal(m.intensities[3],0);
    if(o)assert.ok(m.weights[o.p]>0 && o.orders.every(x=>M.isOpen(s,x.store)));
   }
   update(all,m,o);update(zone[z],m,o);update(byTime[time]??=bucket(),m,o);update(calendar[cal]??=bucket(),m,o);update(weather[s.rain]??=bucket(),m,o);
   if((m.demand>=1.4||m.demand<.75)&&(m.price>=1.2||m.price<.90))quadrant[(m.demand>=1.4?2:0)+(m.price>=1.2?1:0)]++;
   if(m.surge)high++;
   min=Math.min(min,m.frequency);max=Math.max(max,m.frequency);
   if(m.frequency<.074)cold++;
   for(let p=0;p<brands.length;p++){
    if(!m.open||p===3&&(!M.hasNex(s,z)||!m.openStores.some(a=>a.nex)))continue;
    pulses[p].covered++;
    if(!m.weights[p])pulses[p].noDispatch++;
   }
   if(m.frequency>.65)warm++;
   if(m.frequency<.01)blank++;
   if(!o)continue;
   assert.ok(m.busy||o.orders.length<3,'No triples outside elevated demand');
   if(last[z]){
    const d=s.t-last[z];
    gaps.push(d);zoneGaps[z].push(d);
    (periods[band(last[z]%1440)]??=[]).push(d);
   }
   if(lastBrand[z][o.p])brandGaps[o.p].push(s.t-lastBrand[z][o.p]);
   last[z]=lastBrand[z][o.p]=s.t;
   if(all.offer%stride)continue;
   o.orders.forEach((item,j)=>item.id=j+1);
   const plan=T.plan(s,o.orders,'time');
   const price=M.pay(s,o,plan.extraKm,plan.extraTime);
   add(totals,o,price,plan);add(faresByBrand[o.p],o,price,plan);
   add(timeFares[time]??=dist(),o,price,plan);
  }
  if(min<.03&&max>.35)localDivergence++;
 }
}
for(const time of Object.keys(byTime)){
 bands[time]={...finish(byTime[time]),gaps:waiting(periods[time]||[]),fares:fares(timeFares[time]||dist())};
}
const detail=(o)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,finish(v)]));
const result={protocol:{version:D.config.version,seeds,days,stride,vehicles:'50cc',brands,units:'minutes, km, JPY; conditional offers from zone centres with continuous idle probes; prices use fastest route and exclude tips, rank and weekly quest awards',
   definitions:{
    gaps:'minutes from one offer to the next, grouped by first offer; silent20 means >=20 intervening minutes without an offer',
    dispatchMinutes:'covered counts district-minutes with affiliated open stores; noDispatch counts covered minutes with zero platform intensity',
    divergentMinutes:'minutes with a district under 3% chance and another above 35% chance simultaneously',
    activity:'lowActivityMinutes and tinyChanceMinutes count district-minutes with <7.4% and <1% offer probability; intenseMinutes uses >65%',
    fares:'sample denotes offers, perOrder divides their total by delivered meals assuming full acceptance'
   }},
 all:finish(all),quadrant:{thresholds:'demand <0.75 vs >=1.40, price <0.90 vs >=1.20',lowLow:quadrant[0],lowHigh:quadrant[1],highLow:quadrant[2],highHigh:quadrant[3]},
 surgeMinutes:high,lowActivityMinutes:cold,tinyChanceMinutes:blank,intenseMinutes:warm,
 divergentMinutes:localDivergence,
 times:bands,weather:detail(weather),dates:detail(calendar),
 fares:fares(totals),gaps:waiting(gaps),brands:brands.map((name,i)=>({name,...fares(faresByBrand[i]),gaps:waiting(brandGaps[i]),dispatchMinutes:pulses[i]})),
 zones:zone.map((v,i)=>({zone:D.zones[i].name,...finish(v),gaps:waiting(zoneGaps[i])}))};
if(days>=14&&seeds.length>=2){
 assert.ok(quadrant.every(x=>x>0));
 assert.ok(result.times['18-20:30'].demand>result.times['11:30-13:30'].demand);
 assert.ok(result.times['11:30-13:30'].demand>result.times['07-10'].demand);
 assert.ok(result.gaps.silent20Count>0&&result.gaps.backToBackPct>0);
 // A very large user-selected stride can leave too few quotes for fare comparisons.
 const enoughQuotes=result.brands.every(b=>b.sample>=100);
 if(enoughQuotes)assert.ok(result.brands[2].avgKm>result.brands[0].avgKm*1.25);
 assert.ok(result.times['18-20:30'].sharePct[1]>result.times['14-17'].sharePct[1]*2);
 if(D.config.version>=2){
  assert.ok(result.all.sharePct[0]<46);
  assert.ok(result.times['18-20:30'].sharePct[1]>result.times['18-20:30'].sharePct[0]);
  assert.ok(result.zones[2].offersPerHour>2*result.zones[1].offersPerHour);
  if(enoughQuotes)assert.ok(result.brands[0].avgPay<result.brands[1].avgPay);
  assert.ok(result.gaps.p99>=30);
  assert.ok(pulses.every(x=>x.noDispatch>0&&x.noDispatch<x.covered*.20));
  assert.ok(localDivergence>0&&blank>0&&warm>0);
 }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2));
else {
 console.log(result.protocol,result.all,result.quadrant,result.fares,result.gaps);
 console.table(Object.entries(result.times).map(([time,{fares,gaps,...r}])=>({time,...r,avgPay:fares.avgPay,gapP99:gaps.p99})));console.table(result.dates);console.table(result.weather);
 console.table(result.brands.map(({gaps,...r})=>({...r,interval:gaps.mean,p99:gaps.p99})));
 console.table(result.zones.map(({gaps,...r})=>({...r,interval:gaps.mean,p99:gaps.p99,silent20:gaps.silent20Count})));
}
