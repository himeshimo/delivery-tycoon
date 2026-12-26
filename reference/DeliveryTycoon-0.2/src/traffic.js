'use strict';
(() => {
 const D=globalThis.DT, C=D.config;
 const modes={time:'最速',distance:'最短距離',quiet:'混雑回避',gentle:'坂・踏切回避',vehicle:'車両優先'};
 const roads={fast:'都市間道路',main:'幹線道路',secondary:'補助幹線',local:'生活道路',alley:'裏道'};
 const cfg={
   // Bike, e-bike, moped, trike, motorcycle, car. Multipliers to free-flow speed.
   speed:{
     fast:[.91,.94,1.17,1.27,1.29,1.31], main:[1,1,1,1,1,1],
     secondary:[1.02,1.02,.98,.92,.95,.91],local:[.98,.97,.9,.77,.83,.68],
     alley:[1,1,.82,.53,.72,.41]
   },
   flow:{fast:.68,main:1.13,secondary:.82,local:.64,alley:.32},
   trafficLoss:.64,gradeLoss:.54,rainLoss:.055,worksLoss:.39,
   rail:{day:.16,rush:.23,night:.03,normal:[2,6],west:[3,10]},
   signalChance:.14,jamChance:.15,worksChance:.22,congested:.58,
   avoidance:{jam:3.7,hill:5,crossing:9}
 };
 // Read this in both the atlas and the route solver. A district's traffic index
 // is not the speed penalty on every road: access lanes can stay free in a jam.
 function street(e,markets,minute){
   const a=markets[D.nodes[e.a].z], b=markets[D.nodes[e.b].z];
   const works=(a.works||b.works)&&['fast','main','secondary'].includes(e.kind);
   const closed=e.gate!=null&&!!markets[e.gate].closed;
   const pulse=.085*Math.sin(e.id*7.1+minute/24);
   const pressure=(a.traffic+b.traffic)*.5;
   const jam=D.clamp(pressure*cfg.flow[e.kind]+pulse+(e.bridge?.08:0)+(e.urban&&e.signal?.07:0),0,1);
   return {jam,closed,works};
 }
 function metrics(ctx,e){
   const {markets,minute,vehicle:i,v,rain,speed}=ctx;
   const {jam,closed,works}=street(e,markets,minute);
   const roll=speed * cfg.speed[e.kind][i] * (1-e.slope*cfg.gradeLoss*(1-v.hill)) * (1-rain*cfg.rainLoss*(i===5?.4:1));
   const travel=kmh=>Math.max(1,e.km*60/Math.max(4,kmh));
   const open=travel(roll),moving=roll*(1-jam*cfg.trafficLoss*(1-.8*v.traffic));
   const traffic=travel(moving),base=works?travel(moving*(1-cfg.worksLoss)):traffic;
   const signal=e.signal?cfg.signalChance+jam*.2:0;
   const crossing=cfg.rail[(D.nodes[e.a].z===4||D.nodes[e.b].z===4)?'west':'normal'];
   const minutes=base+(e.cross?ctx.crossChance*(crossing[0]+crossing[1])/2:0)
      +signal+jam*cfg.jamChance*2+(works?cfg.worksChance*2:0);
   const comfort=i<2 ? e.slope*.72+(e.kind==='fast'?.75:e.kind==='main'?.32:0)
     : i===3||i===5 ? e.kind==='alley'?1.5:e.kind==='local'?.72:e.kind==='secondary'?.22:jam*.16
     : e.kind==='alley'?.36:e.kind==='local'?.18:jam*.36;
   return {e,jam,closed,works,signal,base,open,traffic,crossing,time:minutes,distance:e.km,
      quiet:minutes*(1+cfg.avoidance.jam*jam*jam)+(works?2:0),
      gentle:minutes+cfg.avoidance.hill*e.slope*e.slope*e.km+(e.cross?cfg.avoidance.crossing:0),
      vehicle:minutes*(1+comfort)+signal+e.slope*(1-v.hill)*1.8
   };
 }
 const count=D.nodes.length;
 // Precompute a static distance lower bound for A*. Independent of the rider,
 // time and road closures, incl. the map's compressed intercity stretches.
 const lower=D.nodes.map((_,i)=>{
   const row=new Float64Array(count).fill(Infinity);row[i]=0;
   for(const {to,e} of D.adj[i])row[to]=e.km;
   return row;
 });
 for(let k=0;k<count;k++)for(let i=0;i<count;i++){
   const ik=lower[i][k];if(ik===Infinity)continue;
   const a=lower[i],b=lower[k];
   for(let j=0;j<count;j++)if(ik+b[j]<a[j])a[j]=ik+b[j];
 }
 const cache=new WeakMap();
 function context(s){
   const efficiency=D.life.efficiency(s),m=s.market;
   let c=cache.get(s);
   if(!c||c.t!==s.t||c.m!==m||c.rev!==m.rev||c.rain!==s.rain||c.vehicle!==s.vehicle||c.efficiency!==efficiency){
     const markets=D.zones.map(z=>D.market.read(s,z.id)),v=D.life.vehicles[s.vehicle];
     const speed=v.speed*efficiency,h=s.minute/60;
     const crossChance=h>=23.5||h<5?cfg.rail.night:(h>=7&&h<10||h>=17&&h<20)?cfg.rail.rush:cfg.rail.day;
     const fastest=Math.max(...Object.values(cfg.speed).map(a=>a[s.vehicle]));
     c={markets,m,t:s.t,minute:s.minute,vehicle:s.vehicle,v,speed,efficiency,rain:s.rain,rev:m.rev,crossChance,
        weights:[],paths:new Map(),closed:markets.some(x=>x.closed),floor:60/Math.max(4,speed*fastest)};
     cache.set(s,c);
   }
   return c;
 }
 const edgeCost=(c,e)=>c.weights[e.id]??(c.weights[e.id]=metrics(c,e));
 const blank=()=>({crossings:0,signals:0,bridges:0,hillKm:0,jamKm:0,alleyKm:0,worksKm:0,detour:false,detourMinutes:0});
 function add(ex,w,d=w.e.km){
   const {e}=w;
   if(e.cross)ex.crossings++;
   if(e.signal)ex.signals++;
   if(e.bridge)ex.bridges++;
   if(e.slope>=.5)ex.hillKm+=d;
   if(w.jam>=cfg.congested)ex.jamKm+=d;
   if(w.works)ex.worksKm+=d;
   if(e.kind==='alley')ex.alleyKm+=d;
 }
 // Keep a small frontier, ending the search as soon as the requested node
 // wins. A candidate is evaluated in policy units but reported in minutes.
 function search(c,from,to,mode,ignore=false,avoid=null){
   const dist=new Float64Array(count).fill(Infinity),prev=[],todo=[from];
   const left=lower[to],scale=mode==='distance'?1:c.floor;
   dist[from]=0;
   while(todo.length){
     let p=0,lo=Infinity;
     for(let i=0;i<todo.length;i++){
       const x=todo[i],value=dist[x]+left[x]*scale;
       if(value<lo){p=i;lo=value}
     }
     const at=todo[p];todo[p]=todo[todo.length-1];todo.pop();
     if(at===to)break;
     for(const {to:n,e} of D.adj[at]){
       if(avoid?.includes(n))continue;
       const w=edgeCost(c,e);
       if(w.closed&&!ignore)continue;
       const next=dist[at]+w[mode];
       if(next+1e-9>=dist[n])continue;
       if(dist[n]===Infinity)todo.push(n);
       dist[n]=next;prev[n]=w;
     }
   }
   if(dist[to]===Infinity)return null;
   let km=0,minutes=0,blocked=false;
   const nodes=[to], exposure=blank();
   for(let n=to;n!==from;){
     const w=prev[n],e=w.e;
     add(exposure,w);km+=e.km;minutes+=w.time;blocked||=w.closed;
     n=n===e.a?e.b:e.a;nodes.push(n);
   }
   return {km,minutes,nodes:nodes.reverse(),exposure,blocked};
 }
 function route(c,a,b,mode,trail){
   if(!Object.hasOwn(modes,mode))mode='time';
   const key=mode+':'+(a*count+b);
   let result=c.paths.get(key);
   if(!result){
     const normal=search(c,a,b,mode,c.closed);
     result=normal;
     if(normal.blocked){
       result=search(c,a,b,mode);
       result.exposure.detour=true;
       result.exposure.detourMinutes=Math.max(0,result.minutes-normal.minutes);
       // Attribute only time actually spent on a bypass. A closure ahead
       // may clear before the rider reaches the junction where routes split.
       let i=1;
       while(result.nodes[i]===normal.nodes[i])i++;
       const join=result.nodes.slice(i).find(n=>normal.nodes.includes(n));
       let free=0,zone;
       for(let k=i;normal.nodes[k-1]!==join;k++){
         const e=D.adj[normal.nodes[k-1]].find(x=>x.to===normal.nodes[k]).e;
         const w=edgeCost(c,e);
         free+=w.open;
         if(w.closed)zone=e.gate;
       }
       result.bypass={start:normal.nodes[i-1],join,allowance:Math.round(free),zone};
     }
     c.paths.set(key,result);
   }
   // Do not oscillate between intersections on small traffic fluctuations.
   // A newly closed street may leave only the way back out of a cul-de-sac.
   if(Array.isArray(trail)&&trail.includes(result.nodes[1])){
     const forward=search(c,a,b,mode,false,trail);
     if(forward)return forward;
   }
   return result;
 }
 function path(s,a,b,mode=s.routeMode){return route(context(s),a,b,mode)}
 function position(s){
   if(!s.leg)return D.nodes[s.loc];
   const {from,to,remaining,total}=s.leg,a=D.nodes[from],b=D.nodes[to],u=1-remaining/total;
   return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
 }
 function itinerary(s,steps,mode=s.routeMode){
   let n=s.leg?.to??s.loc,km=0,minutes=0;
   const nodes=[],exposure=blank(),c=context(s);
   if(s.leg){
     const l=s.leg;
     minutes+=l.remaining+l.delay;km+=l.km*l.remaining/l.total;nodes.push(l.to);
     add(exposure,edgeCost(c,D.adj[l.from].find(x=>x.to===l.to).e),km);
   }
   for(const step of steps){
     const part=route(c,n,step.node,mode,step===steps[0]?step.trail:null);
     minutes+=part.minutes;km+=part.km;nodes.push(...part.nodes.slice(1));
     minutes+=D.events?.estimate?.(step)??step.remaining??step.wait??0;
     for(const k in exposure)if(k!=='detour')exposure[k]+=part.exposure[k];
     exposure.detour||=part.exposure.detour||step===steps[0]&&!!step.bypass;
     n=step.node;
   }
   return {km,minutes:Math.max(1,Math.ceil(minutes)),nodes,exposure};
 }
 function home(s,mode=s.routeMode){
   if(!s.leg&&s.loc===C.home)return {km:0,minutes:0,nodes:[],exposure:blank()};
   return itinerary(s,s.mode==='return'?s.steps:[{node:C.home,type:'move',ids:[]}],mode);
 }
 // Cheapest feasible insertion. Never reorder a stop once service has begun.
 function plan(s,orders,mode=s.routeMode){
   let steps=s.steps.map(x=>({...x,ids:x.ids.slice()}));
   const fixed=steps[0]?.remaining!=null?1:0;
   const base=itinerary(s,steps,mode);
   for(const o of orders){
    const shop=D.market.stores[o.store],pick={node:shop.node,type:'pickup',store:o.store,ids:[o.id],wait:o.prep},
      drop={node:o.to,type:'drop',ids:[o.id],wait:C.handoff};
    let best=Infinity,chosen;
    const same=steps.findIndex((x,i)=>i>=fixed&&x.type==='pickup'&&x.store===o.store);
    for(let i=same<0?fixed:same;i<=(same<0?steps.length:same);i++){
     const ps=steps.slice();
     if(same<0)ps.splice(i,0,pick);
     else ps[i]={...ps[i],ids:[...ps[i].ids,o.id],wait:Math.max(ps[i].wait,o.prep)};
     for(let j=i+1;j<=ps.length;j++){
      const candidate=ps.slice();candidate.splice(j,0,drop);
      const summary=itinerary(s,candidate,mode);
      const score=summary.minutes+summary.km*.7;
      if(score<best){chosen=candidate;best=score}
     }
    }
    steps=chosen;
   }
   // A fresh approach to the original destination is legal if an add-on
   // introduces a new stop before it. Do not inherit the old approach.
   for(let i=1;i<steps.length;i++){delete steps[i].trail;delete steps[i].bypass}
   const trip=itinerary(s,steps,mode);
   return {steps,...trip,extraKm:Math.max(0,trip.km-base.km),extraTime:Math.max(1,trip.minutes-(s.steps.length?base.minutes:0))};
 }
 function startLeg(s,step){
   const c=context(s), trip=route(c,s.loc,step.node,s.routeMode,step.trail);
   const to=trip.nodes[1],e=D.adj[s.loc].find(a=>a.to===to).e;
   const {jam,works,signal,base,traffic,open,crossing}=edgeCost(c,e);
   if(!Array.isArray(step.trail)||step.trail.includes(to))step.trail=[];
   step.trail.push(s.loc);
   if(trip.bypass?.start===s.loc&&!step.bypass){
     step.bypass={...trip.bypass};
     const place=D.zones[step.bypass.zone]?.name??D.zones[D.nodes[step.node].z].name;
     D.log(s,place+'の駅前通りが通行止め。迂回路に入りました。','warn');
   }
   let delay=0,reason='';
   if(e.cross&&D.rand(s)<c.crossChance){
     delay=crossing[0]+Math.floor(D.rand(s)*(crossing[1]-crossing[0]+1));reason='踏切待ち';
   }
   else if(works&&D.rand(s)<cfg.worksChance){delay=1+Math.floor(D.rand(s)*3);reason='車線規制'}
   else if(D.rand(s)<jam*cfg.jamChance){delay=1+Math.floor(D.rand(s)*3);reason='渋滞'}
   else if(e.signal&&D.rand(s)<signal){delay=1;reason='信号待ち'}
   if(delay>=2)D.log(s,roads[e.kind]+'・'+reason+'で '+delay+' 分の足止め','warn');
   // Apply the same micro-variation and stochastic rounding to the observed
   // segment, free flow and traffic alone. Each elapsed minute is charged once.
   const speedNoise=.91+D.rand(s)*.18,round=D.rand(s);
   const duration=t=>Math.max(1,Math.floor(t*speedNoise+round));
   const total=duration(base),normal=duration(open),busy=duration(traffic);
   const cause=works?'工事徐行':jam>=cfg.congested?'渋滞':e.slope>=.5?'坂道':step.bypass?'通行止め迂回':'';
   s.leg={from:s.loc,to,km:e.km,total,remaining:total,delay,reason,slope:e.slope,kind:e.kind,road:roads[e.kind],
     cause,speedKmh:60*e.km/total,workMinutes:total-busy,jamMinutes:busy-normal};
 }
 function accrue(s,key){
   if(!s.job||!key)return;
   const ledger=s.job.delays??={};
   ledger[key]=(ledger[key]||0)+1;
 }
 function moveMinute(s){
   const step=s.steps[0];
   if(!s.leg&&s.loc===step.node)return null;
   if(!s.leg)startLeg(s,step);
   const l=s.leg;
   if(l.delay>0){l.delay--;accrue(s,l.reason);return {km:0,slope:0}}
   if(l.remaining<=l.workMinutes)accrue(s,'工事徐行');
   else if(l.remaining<=l.workMinutes+l.jamMinutes)accrue(s,'渋滞');
   else if(step.bypass?.allowance>0)step.bypass.allowance--;
   else if(step.bypass)accrue(s,'通行止め迂回');
   if(--l.remaining===0){
     s.loc=l.to;s.leg=null;
     if(step.bypass?.join===s.loc)delete step.bypass;
   }
   return {km:l.km/l.total,slope:l.slope};
 }
 D.traffic={cfg,modes,roads,street,path,plan,position,itinerary,home,moveMinute};
})();
