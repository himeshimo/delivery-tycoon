'use strict';
/* Collect observations at the same boundaries as player actions. These observations
   read the save only and do not alter the random streams. See benchmark.js for units. */
const sum=(arr,fn=x=>x)=>arr.reduce((a,v)=>a+fn(v),0);
const round=(n,d=1)=>+n.toFixed(d);
const dist=(xs,d=1)=>{
  const n=xs.length;
  if(!n)return {n};
  const ordered=[...xs].sort((a,b)=>a-b);
  const q=p=>round(ordered[Math.ceil(p*n)-1],d);
  return {n,mean:round(sum(xs)/n,d),p10:q(.1),p50:q(.5),p90:q(.9),p95:q(.95),max:q(1)};
};
const rates=xs=>{
  const n=sum(xs);
  return xs.map(x=>n?round(100*x/n,2):0);
};
function telemetry(D){
  const daily=require("./days.js").journal(D);
  const brands=()=>D.market.platforms.map(()=>0);
  const offers=brands(),addons=brands(),bundle=[0,0,0],pay=[],orderPay=[],gaps=[],interrupts=[],intervals=[],segments=[],startBody=[],startMind=[];
  const byRegion=D.zones.map(()=>({offers:0,gaps:[],idle:0})),weather=[0,0,0,0],delays={},routeCounts={};
  let silence=0,idle=0,streak=0,forced=0,maxDebt=0,worstBody=0,worstMind=0,breakMins=0,tripCount=0;
  let lastDelivery=-1,partial=0,previousOffer=null,moveMins=0;
  const playedDays=new Map();
  const interrupt=()=>{
    if(silence){interrupts.push(silence);partial+=silence;silence=0}
  };
  function observe(s){
    if(s.offer){
      const o=s.offer;
      if(o.addon){addons[o.p]++;return}
      if(previousOffer!==null)intervals.push(s.t-previousOffer);
      previousOffer=s.t;
      offers[o.p]++; bundle[o.orders.length-1]++;pay.push(o.pay);orderPay.push(o.pay/o.orders.length);
      const region=byRegion[D.nodes[s.loc].z];
      gaps.push(silence);region.gaps.push(silence);region.offers++;
      silence=0;
    }
  }
  function beforeSkip(s){
    const record=daily.beforeSkip(s);
    const mode=s.mode, start=s.t, zone=D.nodes[s.loc].z;
    const on=!!s.session&&!['break','nap'].includes(mode),rain=s.rain;
    const prior=s.logs[0];
    if(mode!=='idle')interrupt();
    return ()=>{
      record();
      const mins=s.t-start;
      if(mode==='move')moveMins+=mins;
      if(mode==='idle'){
        silence+=mins;idle+=mins;byRegion[zone].idle+=mins;
      }
      if(on){
        streak+=mins;
        weather[rain]+=mins;
        worstBody=Math.max(worstBody,s.body);worstMind=Math.max(worstMind,s.mind);
        maxDebt=Math.max(maxDebt,s.debt);
        const d=Math.floor(start/1440);
        let day=playedDays.get(d);
        if(!day)playedDays.set(d,day={day:d,body:0,mind:0,debt:0,streak:0});
        day.body=Math.max(day.body,Math.round(s.body));day.mind=Math.max(day.mind,Math.round(s.mind));
        day.debt=Math.max(day.debt,Math.round(s.debt));day.streak=Math.max(day.streak,streak);
        if(s.mode==='home'&&streak){segments.push(streak);streak=0}
      }
      if(['nap','break'].includes(mode)){
        if(streak){segments.push(streak);streak=0}
        breakMins+=mins;
      }
      if(on&&s.logs[0]!==prior){
        for(const e of s.logs){
          if(e===prior)break;
          if(/疲労限界|強制帰宅/.test(e.text))forced++;
        }
      }
      if(s.last&&s.last.at!==lastDelivery){
        lastDelivery=s.last.at;
        tripCount++;
        const r=s.routeMode||'time';
        routeCounts[r]=(routeCounts[r]||0)+1;
        for(const [label,m] of Object.entries(s.last.delays||{}))delays[label]=(delays[label]||0)+m;
      }
    };
  }
  function begin(s){
    previousOffer=null;
    if(s.session){startBody.push(s.body);startMind.push(s.mind)}
  }
  function afterAct(s,name,v){
    daily.afterAct(s,name,v);
    if(s.mode!=='idle')interrupt();
    if(s.mode==='home'&&streak){segments.push(streak);streak=0}
  }
  function result(s){
    interrupt();if(streak)segments.push(streak);
    const minutes=sum(s.history,h=>h.work);
    const visits=sum(s.history,h=>sum(Object.values(h.stores),r=>r.count));
    const shopMinutes=sum(s.history,h=>sum(Object.values(h.stores),r=>r.wait));
    const perArea=byRegion.map((v,i)=>{
      const values=s.history.map(h=>h.areas[i]);
      const gross=sum(values,x=>x.gross),count=sum(values,x=>x.count),time=sum(values,x=>x.minutes),km=sum(values,x=>x.km);
      return {name:D.zones[i].name,offers:v.offers,completed:count,gross,minutes:time,km:round(km,3),
        hourly:time?Math.round(60*gross/time):null,
        operatingHourly:time?Math.round(60*(gross-km*D.life.vehicles[s.vehicle].kmCost)/time):null,
        idle:v.idle,wait:dist(v.gaps)};
    });
    const peaks=[...playedDays.values()];
    return {
      profile:daily.result(s),
      offerCount:sum(offers),offersByBrand:offers,offerShare:rates(offers),addonCount:sum(addons),addonsByBrand:addons,
      regularBundle:bundle,offerYen:dist(pay),offerYenPerDrop:dist(orderPay),waitMin:dist(gaps),
      within1:gaps.filter(x=>x<=1).length,quiet15:gaps.filter(x=>x>=15).length,quiet30:gaps.filter(x=>x>=30).length,
      idleMins:idle,interruptedIdle:partial,interruptedWaitMin:dist(interrupts),offerIntervalMin:dist(intervals),moveMins,idlePct:minutes?round(idle*100/minutes):0,
      activeWeatherMins:weather,vehicle:D.life.vehicles[s.vehicle].name,kmCost:D.life.vehicles[s.vehicle].kmCost,perArea,
      pickVisits:visits,shopWaitMins:shopMinutes,shopMean:visits?round(shopMinutes/visits,2):null,
      tripCount,routeCounts,delayMins:Object.fromEntries(Object.entries(delays).map(([k,v])=>[k,round(v,2)])),
      breaks:breakMins,continuousMin:dist(segments),forced,
      maxDebt:round(maxDebt),maxBody:round(worstBody),maxMind:round(worstMind),
      bodyPerHour:round(60*sum(s.history,h=>h.bodyCost)/minutes,2),
      mindPerHour:round(60*sum(s.history,h=>h.mindCost)/minutes,2),
      bodyAtStart:dist(startBody),mindAtStart:dist(startMind),
      meanDayPeakBody:dist(peaks.map(day=>day.body)).mean,meanDayPeakMind:dist(peaks.map(day=>day.mind)).mean,
      firstDays:peaks.slice(0,7),lastDays:peaks.slice(-7)
    };
  }
  return {observe,beforeSkip,begin,afterAct,result};
}
module.exports={telemetry};

