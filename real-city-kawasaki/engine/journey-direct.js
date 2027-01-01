// Adapter for the project's original Himeyama motion.js and trains.js modules.
// Train positions in Railway are head distances (m) along the local OSM route.
(function(root){
'use strict';
root.JourneyDirect=function(train,source=root.NambuRail){
 const {Journey,Traffic,STATIONS,SPECS}=source||{};
 if(typeof Journey!=='function'||typeof Traffic?.prototype?.update!=='function'||typeof Traffic?.prototype?.add!=='function')
  throw Error('駅停車の原実装を読み込めません。motion.js / trains.js を確認してください。');
 const {stops,path,spec}=train;
 // The through-running convention used in app/rails.js: start and brake
 // beyond the visible strip. The preview models one train per direction in use.
 const dwell=34,half=train.len/2;
 const calls=stops.map(({name,d})=>{
  // The two local services use the original modules' "down" track. Traffic
  // expects the consist centre rather than the head distance used by Railway.
  const jr=name==='宿河原'||name==='JR登戸';
  const label=name.replace(/^(JR|小田急)/,'');
  const data=jr?STATIONS?.[label]:SPECS?.odakyu.stations.find(([n])=>n===label)?.[2];
  const platforms=data?.platforms;
  if(!platforms)throw Error('駅のホームデータがありません。stations-data.js / rides.js / '+label);
  return {s:d-half,dwell,station:{name:label,platforms}};
 });
 const plan=new Journey([{s:-700-half,dwell:0},...calls,{s:path.distance+700-half,dwell:0}],
  {top:spec.speed,rate:.8});
 const period=plan.end;
 if(!Number.isFinite(period)||period<=0)throw Error('Invalid train interval: '+spec.name);
 // Traffic renders on a separate branch here. Its native schedule dispatch,
 // local train list and opening map run with the regional Journey as one row.
 const lines={stations:calls.map(call=>call.station).reverse(),ups:[],timetable:[]};
 const traffic=new Traffic(null,null,lines);
 traffic.tables[-1].push(plan);
 train.spec={...spec,dwell};
 train.doorOpenings=traffic.openings;
 train.doors={side:0,open:0};
 let clock=0;
 function setTime(time,dt=0){
  clock=time;
  traffic.update(0,clock,dt);
  const {center,speed,side,open}=traffic.list[0];
  const state=plan.at(clock);
  train.d=half-center;train.v=speed;
  train.station=stops[state.stop-1]?.name??null;
  train.wait=train.station?state.left:0;
  train.next=0;
  while(train.next<stops.length&&clock>=plan.legs[train.next].arrive)train.next++;
  // The native route axis runs opposite the direction of travel.
  train.doors.side=side?-side:0;
  train.doors.open=open;
 }
 function advance(dt){
  const t=clock+dt;
  train.cycles+=Math.floor(t/period);
  setTime(t%period,dt)
 }
 function seek(d){
  // Only used on scene cuts. Invert the actual Journey rather than assuming
  // an acceleration profile or force-setting an inconsistent speed.
  let low=0,high=period;
  for(let i=0;i<54;i++){
   const mid=(low+high)/2;
   if(plan.at(mid).s+half<d)low=mid;else high=mid
  }
  setTime(high)
 }
 function approach(index,seconds){setTime(plan.legs[index].arrive-seconds)}
 function departures(index){
  const first=plan.legs[index].next-clock;
  const time=first>0?first:first+period;
  return [time,time+period]
 }
 return {plan,traffic,get time(){return clock},advance,seek,approach,departures}
};
})(globalThis);
