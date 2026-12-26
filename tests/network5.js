'use strict';
// Reproduce: node tests/network5.js --json > tests/results/network5.json
// No changes to archived builds. All averages are matched by seed, place and
// time. Offer rates exclude player decisions, quest payouts and time on jobs.
const assert=require('node:assert/strict');
function engine(version){
 const root=version===4?'../reference/DeliveryTycoon-0.4/src/':'../src/';
 for(const mod of ['base','market','life','traffic','events','game'])require(root+mod+'.js');
 if(version===5)require(root+'special.js');
 assert.equal(globalThis.DT.config.version,version===5?7:version);
 return globalThis.DT;
}
const old=engine(4),next=engine(5);
const seeds=[77123,334455,8812],hours=[8,12,15,19,23];
const quick=process.argv.includes('--quick'),days=quick?7:42,stride=11;
const round=x=>+x.toFixed(3);
const sum=a=>a.reduce((x,y)=>x+y,0);
const avg=a=>sum(a)/Math.max(1,a.length);
const pct=(a,b)=>round(100*a/Math.max(b,1));
const center=z=>z*9+4;
const far=z=>z===0||z===8;
const city=z=>[2,3,6].includes(z);
const pair=(a,b)=>Math.min(a,b)*10+Math.max(a,b);
const ring=new Set([12,14,15,25,26,45,47,56,57,67]);
const neighbor=(z,w)=>ring.has(pair(z,w))||[23,36].includes(pair(z,w));
function stats(a){
 const v=a.slice().sort((x,y)=>x-y);
 const q=f=>round(v[Math.floor(f*(v.length-1))]||0);
 return {n:v.length,mean:round(avg(v)),p10:q(.1),p50:q(.5),p90:q(.9),p99:q(.99)};
}
function rider(D,seed,hour,rain=0,v=2){
 const s=D.game.create(seed);
 s.minute=s.t=hour*60;
 s.vehicle=v;s.owned=[...new Set([...s.owned,v])];
 D.market.weather(s,rain);
 return s;
}
function send(D,s,a,v){assert.ok(D.game.act(s,a,v),a+' @'+s.t)}
function depart(D,s,z){
 send(D,s,'depart',z);
 if(s.prompt)send(D,s,'resolve','push');
}
function geography(D){
 const T=D.traffic;
 const groups={localShop:[],ring:[],adjacent:[],separateHub:[],remote:[],outerPair:[]};
 const pairs={},byWeather={};
 for(const seed of seeds)for(const hour of hours)for(const rain of [0,2]){
  const s=rider(D,seed,hour,rain),label=rain?'rain':'dry';
  const bins=byWeather[label]??=Object.fromEntries(Object.keys(groups).map(k=>[k,[]]));
  function add(k,x){bins[k].push(x);if(!rain)groups[k].push(x)}
  for(const shop of D.market.stores){
   const from=center(shop.z);
   if(shop.node!==from&&D.market.isOpen(s,shop))add('localShop',T.path(s,from,shop.node).minutes);
  }
  for(let z=0;z<9;z++)for(let w=z+1;w<9;w++){
   const r=T.path(s,center(z),center(w));
   assert.ok(r.minutes>0&&r.km>0&&r.nodes.length>1);
   if(!rain)(pairs[z+'-'+w]??=[]).push(r.minutes);
   if(ring.has(pair(z,w)))add('ring',r.minutes);
   if(far(z)&&far(w))add('outerPair',r.minutes);
   else if(far(z)||far(w))add('remote',r.minutes);
   else if(neighbor(z,w))add('adjacent',r.minutes);
   else if(city(z)||city(w))add('separateHub',r.minutes);
  }
 }
 const pack=o=>Object.fromEntries(Object.entries(o).map(([k,a])=>[k,stats(a)]));
 return {nodes:D.nodes.length,edges:D.edges.length,stores:D.market.stores.length,
   dry:pack(groups),rain:pack(byWeather.rain),dryPairMinutes:pack(pairs)};
}
// Time how long a full non-delivery transfer takes. For each policy use the
// same start conditions and several independent street-delay draws.
function routes(D){
 const {game:G,traffic:T}=D;
 const modes=Object.keys(T.modes),trials=quick?2:5;
 const names=D.life.vehicles.map(v=>v.name);
 const bucket=()=>({minutes:[],km:[],fuel:[],body:[],spread:[],jam:[],grade:[],gates:[],changed:0});
 const randomTrials=Array.from({length:trials},(_,i)=>Math.imul(i+173,0x9e3779b9)>>>0);
 const all=modes.map(bucket),fleet=names.map(()=>modes.map(bucket));
 const paths=[[5,2],[5,3],[5,4],[4,6],[1,7],[3,4],[5,0],[6,8]];
 for(let v=0;v<names.length;v++)for(const [from,to] of paths)for(const [i,seed] of seeds.entries()){
  const s=rider(D,seed,[8,15,18][i],i,v);
  depart(D,s);
  if(D===next)send(D,s,'moveOnline',false);
  s.loc=center(from);
  send(D,s,'move',to);
  const fast=T.path(s,s.loc,center(to)),short=T.path(s,s.loc,center(to),'distance');
  for(const [j,mode] of modes.entries()){
   const r=T.path(s,s.loc,center(to),mode);
   assert.ok(r.km>=short.km-1e-7&&r.minutes>=fast.minutes-1e-7);
   const times=[];
   for(const rng of randomTrials){
    const y=structuredClone(s);y.rng=rng;
    send(D,y,'route',mode);
    while(y.mode==='move'&&y.t-s.t<320){assert.equal(y.offer,null);G.tick(y)}
    assert.equal(y.mode,'idle');assert.equal(y.loc,center(to));
    times.push(y.t-s.t);
    for(const b of [all[j],fleet[v][j]]){
     b.minutes.push(y.t-s.t);b.km.push(y.session.km);b.fuel.push(y.session.fuel);
     b.body.push(y.body-s.body);
    }
   }
   for(const b of [all[j],fleet[v][j]]){
    b.spread.push(Math.max(...times)-Math.min(...times));
    b.changed+=+(r.nodes.join()!==fast.nodes.join());
    b.jam.push(r.exposure.jamKm);b.grade.push(r.exposure.hillKm);b.gates.push(r.exposure.crossings);
   }
  }
 }
 const pack=a=>Object.fromEntries(a.map((b,i)=>[modes[i],{
  trips:b.minutes.length,meanMinutes:round(avg(b.minutes)),meanKm:round(avg(b.km)),meanExpense:round(avg(b.fuel)),
  meanBodyGain:round(avg(b.body)),meanRangeMinutes:round(avg(b.spread)),differentFromFastPct:pct(b.changed,b.spread.length),
  previewJamKm:round(avg(b.jam)),previewHillKm:round(avg(b.grade)),previewRail:round(avg(b.gates))
 }]));
 return {trials,paths,all:pack(all),vehicles:Object.fromEntries(fleet.map((a,i)=>[names[i],pack(a)]))};
}
function band(m){
 if(m<300||m>=1320)return 'late';
 if(m<630)return 'morning';
 if(m<840)return 'lunch';
 if(m<1020)return 'lull';
 return 'dinner';
}
const bucket=()=>({n:0,km:[],minutes:[],pay:[],net:0,cross:0,nonadjacent:0,remote:0,home:0,hub:0,
  short:0,long:0,multi:0,hot:0,rateQualified:0,shortlistPay:0,shortlistMinutes:0});
function price(b,o){
 b.n++;b.minutes.push(o.eta);b.km.push(o.km);b.pay.push(o.pay);b.net+=o.net;
 b.cross+=o.cross;b.nonadjacent+=o.nonadjacent;b.remote+=o.remote;b.home+=o.home;b.hub+=o.hub;
 b.short+=+(o.km<=3);b.long+=+(o.km>=6);b.multi+=+(o.orders.length>1);b.hot+=+o.hot;
 if(o.rate>=2000){b.rateQualified++;b.shortlistPay+=o.net;b.shortlistMinutes+=o.eta}
}
function pack(b,n,detail=false){
 const p=k=>pct(b[k],b.n);
 const r={offers:b.n,perHour:round(b.n*60/n),meanPay:round(avg(b.pay)),meanKm:round(avg(b.km)),meanMinutes:round(avg(b.minutes)),
  netQuoteHourly:round(b.net*60/Math.max(1,sum(b.minutes))),crossPct:p('cross'),multiPct:p('multi'),
  qualifiedPct:p('rateQualified'),shortlistQuoteHourly:round(b.shortlistPay*60/Math.max(1,b.shortlistMinutes))};
 if(detail)Object.assign(r,{pay:stats(b.pay),km:stats(b.km),minutes:stats(b.minutes),upTo3KmPct:p('short'),atLeast6KmPct:p('long'),
  otherMarketPct:p('nonadjacent'),intercityPct:p('remote'),homewardPct:p('home'),toHubPct:p('hub'),hotPct:p('hot')});
 return r;
}
const sample=()=>({n:0,all:bucket(),apps:[0,1,2,3].map(bucket)});
function summarize(D,b){
 return {minutes:b.n,all:pack(b.all,b.n,true),
  apps:Object.fromEntries(b.apps.map((x,i)=>[D.market.platforms[i].name,pack(x,b.n,true)]))};
}
function market(D){
 const {market:M,traffic:T}=D;
 const data={all:sample()},matrix={},quadrants=[0,0,0,0];
 const pressure={n:0,supply:0,withSupply:0,frequency:0,withFrequency:0};
 for(const seed of seeds){
  const s=D.game.create(seed);
  depart(D,s);
  const last=s.t+days*1440;
  for(;s.t<last;s.t++){
   s.minute=s.t%1440;s.day=Math.floor(s.t/1440);
   if(s.t!==660){M.tick(s);D.special?.tick(s)}
   if((s.t-660)%stride)continue;
   const h=band(s.minute),calendar=M.holiday(s.day)?'holiday':s.day%7>=5?'weekend':'weekday';
   const control=D.special?{...s,special:null}:null;
   for(const {id:z,name} of D.zones){
    s.loc=center(z);
    // Each minute / district draw receives a common random number in both
    // engines. A different bundle never shifts tomorrow's draws.
    s.rng=(seed^Math.imul(s.t+1,0x85ebca6b)^Math.imul(z+11,0x9e3779b9))>>>0;
    const row=M.read(s,z);
    if(control&&row.questPressure.some(x=>x>0)){
     control.loc=s.loc;
     const base=M.read(control,z);
     assert.ok(row.supply>=base.supply&&row.frequency<=base.frequency+1e-9);
     assert.equal(row.demand,base.demand);
     pressure.n++;pressure.supply+=base.supply;pressure.withSupply+=row.supply;
     pressure.frequency+=base.frequency;pressure.withFrequency+=row.frequency;
    }
    if((row.demand>=1.4||row.demand<.75)&&(row.price>=1.2||row.price<.90))
     quadrants[(row.demand>=1.4?2:0)+(row.price>=1.2?1:0)]++;
    const bins=['all',name,h,calendar,row.surge?'surge':'normal',s.rain?'wet':'dry'].map(k=>data[k]??=sample());
    const local=matrix[name]??={};
    const cell=local[h]??=sample();
    bins.push(cell);
    for(const b of bins)b.n++;
    const o=M.generate(s,z);
    if(!o)continue;
    assert.ok(o.orders.length<3||row.busy);
    assert.ok(row.weights[o.p]>0);
    for(const [i,x] of o.orders.entries()){
      x.id=i+1;
      assert.ok(M.isOpen(s,x.store)&&x.to!==M.stores[x.store].node);
    }
    const trip=T.plan(s,o.orders,'time');
    o.km=trip.extraKm;o.eta=trip.extraTime;
    o.pay=M.pay(s,o,o.km,o.eta);
    const value=M.value(s,o,trip);
    o.net=o.pay-o.km*D.life.vehicles[s.vehicle].kmCost;
    o.rate=value.rate;o.hot=value.hot;
    const to=D.nodes[trip.steps.at(-1).node].z;
    o.cross=+(to!==z);
    o.remote=+(o.cross&&(far(z)||far(to)));
    o.nonadjacent=+(o.cross&&!o.remote&&!neighbor(z,to));
    o.home=+(o.cross&&to===5);o.hub=+(o.cross&&city(to));
    for(const b of bins){price(b.all,o);price(b.apps[o.p],o)}
   }
  }
 }
 assert.ok(quadrants.every(x=>x>0));
 const monthly=Object.fromEntries(Object.entries(data).map(([k,b])=>[k,summarize(D,b)]));
 const areaTime=Object.fromEntries(Object.entries(matrix).map(([k,t])=>[k,Object.fromEntries(Object.entries(t).map(([h,b])=>[h,pack(b.all,b.n)]))]));
 const delta=pressure.n?Object.fromEntries(Object.entries(pressure).map(([k,x])=>[k,k==='n'?x:round(x/pressure.n)])):null;
 return {quadrants,pressure:delta,totals:monthly,areaTime};
}
function moving(D,online){
 const {game:G}=D;
 const data={};
 for(const seed of seeds)for(const hour of hours)for(const z of [0,2,3,4,6,8]){
  const s=rider(D,seed,hour,0);
  if(D===next){send(D,s,'moveOnline',online);send(D,s,'homeOnline',online)}
  depart(D,s,z);
  for(const mode of ['move','return']){
   if(mode==='return')send(D,s,'return');
   const start=s.t;
   const bins=['all',mode,far(z)?'intercity':'city',band(s.minute)].map(k=>data[k]??={trips:0,minutes:0,offers:0,first:0,hit:0});
   let first=null;
   while(s.mode===mode){
    assert.ok(s.t-start<220);
    if(s.offer){
     assert.ok(online&&D===next&&!s.offer.addon&&s.offer.z===D.traffic.zone(s));
     first??=s.t-start;
     for(const b of bins)b.offers++;
     send(D,s,'reject',s.offer.id);
    }
    G.tick(s);
   }
   for(const b of bins){b.trips++;b.minutes+=s.t-start;b.first+=first??s.t-start;b.hit+=+(first!==null)}
   assert.equal(s.loc,mode==='move'?center(z):D.config.home);
  }
 }
 return Object.fromEntries(Object.entries(data).map(([k,b])=>[k,{trips:b.trips,minutes:b.minutes,offers:b.offers,
  perHour:round(60*b.offers/b.minutes),withOfferPct:pct(b.hit,b.trips),
  meanMinutes:round(b.minutes/b.trips),emptyUntilOfferOrArrival:round(b.first/b.trips)}]));
}
function run(D){
 const map=geography(D),policies=routes(D),stationary=market(D);
 return {map,policies,stationary,offline:moving(D,false),online:D===next?moving(D,true):null};
}
const before=run(old),after=run(next);
const years={before,after};
const protocol={seeds,days,stride,routeHours:hours,
 description:'Matched market probe every 11 minutes per district. One independent standby draw from every district center with all apps, 50cc and fastest route. No delivery downtime, tips, accepting strategy or quest payouts. Includes NPC quest pressure in v0.5.',
 offers:'Each dispatch is one batch. Cross uses the final doorstep, otherMarket excludes adjacent and intercity. Homeward ends in home district. Hub ends in 2/3/6. Hourly = sum of (fare − km cost) × 60 / sum of quote minutes. Qualified and shortlist use ¥2000/h net.',
 map:'One-way fastest estimates from district centers. Local excludes a store exactly at the center. Ring includes pairs 12/14/15/25/26/45/47/56/57/67; adjacent also includes 23/36. Other hubs are non-adjacent internal trips to or from 2/3/6. Remote excludes 0↔8. Dry/rain = 0/2.',
 policy:'Observed travel on eight paths, all six vehicles, hour/precipitation pairs 08/0,15/1,18/2. Mean range across repeated delay draws per matched trip. Exposures are departure estimates. No final arrival offer accepted.',
 pressure:'Same time, seed, district and backlog, without versus with active quest competitors. No counterfactual recomputation of earlier hours. 0.4 does not have this system.',
 moving:'Actual relocation from 5 to 0/2/3/4/6/8 then return. Dry, 50cc, decline every offer. EmptyUntilOfferOrArrival is the potential first decision time, not realized reduction of empty miles. 0.4 has no online mode.',
 quadrants:'Low/low, low/high, high/low, high/high. Demand low <0.75, high ≥1.4; price low <0.90, high ≥1.20.'};
const a=after.stationary.totals;
const apps=Object.values(a.all.apps);
assert.deepEqual([after.map.nodes,after.map.edges,after.map.stores],[177,396,57]);
assert.ok(after.map.dry.ring.mean<before.map.dry.ring.mean);
assert.ok(after.map.dry.remote.mean>30&&after.map.dry.remote.mean>before.map.dry.remote.mean);
assert.ok(after.map.dry.localShop.mean>=2&&after.map.dry.localShop.mean<=5);
assert.ok(after.map.dry.separateHub.mean>=15);
assert.ok(after.policies.all.quiet.previewJamKm<after.policies.all.time.previewJamKm);
assert.ok(after.policies.all.gentle.previewHillKm<after.policies.all.time.previewHillKm);
assert.ok(after.policies.all.distance.meanKm<after.policies.all.time.meanKm);
assert.ok(after.policies.all.vehicle.differentFromFastPct>10);
assert.ok(a.all.all.crossPct>before.stationary.totals.all.all.crossPct);
assert.ok(a.all.all.otherMarketPct>0&&a.all.all.homewardPct>0&&a.all.all.toHubPct>0);
assert.ok(apps[0].crossPct<apps[3].crossPct&&apps[3].crossPct<apps[1].crossPct&&apps[1].crossPct<apps[2].crossPct);
assert.ok(apps[0].multiPct>apps[2].multiPct&&apps[2].meanKm>2*apps[0].meanKm);
assert.ok(apps[2].meanPay>apps[1].meanPay&&apps[1].meanPay>apps[0].meanPay);
assert.ok(a.lunch.apps.DELIPORT.perHour>a.lull.apps.DELIPORT.perHour*5);
assert.ok(a['川見'].apps['NEX DELIVERY'].perHour>a['風待丘'].apps['NEX DELIVERY'].perHour);
assert.ok(a.surge.all.hotPct>a.normal.all.hotPct);
assert.ok(after.online.move.offers&&after.online.return.offers&&!after.offline.all.offers&&!before.offline.all.offers);
assert.ok(after.stationary.pressure.withSupply>after.stationary.pressure.supply);
if(process.argv.includes('--json'))console.log(JSON.stringify({protocol,...years},null,2));
else for(const [name,y] of Object.entries(years)){
 console.log(name);
 console.table(y.map.dry);
 console.table(y.policies.all);
 console.table(Object.fromEntries(Object.entries(y.stationary.totals.all.apps).map(([k,{pay,minutes,km,...o}])=>[k,o])));
 console.log(y.stationary.totals.all.all,y.stationary.pressure,y.online?.all);
}
