'use strict';
(() => {
 const D=globalThis.DT, C=D.config;
 const modes={time:'最速',distance:'最短距離',quiet:'混雑回避',gentle:'坂・踏切回避',vehicle:'車両優先',auto:'おすすめ'};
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
   queue:{period:26,duration:11,base:.035,pressure:.16,minimum:3,range:5},
   dynamics:{after:4,rail:{cap:13,slow:.22,break:.21},works:{cap:10,slow:.18,break:.25},jam:{cap:15,slow:.19,break:.29}},
   reroute:{minimum:2,cooldown:12,slip:3},
   avoidance:{jam:3.7,hill:5,crossing:9},
   // Signal starts, narrow streets and steep gradients have different costs
   // for each vehicle. A moped can cut through quieter local streets.
   fit:{
     fast:[.72,.5,.08,0,0,0],main:[.35,.31,.16,.07,.06,.06],
     secondary:[.10,.08,.02,.24,.18,.28],local:[.02,.02,0,.85,.43,.93],
     alley:[0,0,.15,1.65,.84,1.95],stop:[.48,.35,.28,.56,.37,.64]
   }
 };
 // Read this in both the atlas and the route solver. A district's traffic index
 // is not the speed penalty on every road: access lanes can stay free in a jam.
 function street(e,markets,minute){
   const a=markets[D.nodes[e.a].z], b=markets[D.nodes[e.b].z];
   const arterial=e.kind==='main'||e.kind==='secondary'||e.kind==='fast';
   const works=(a.works||b.works)&&arterial;
   const closed=e.gate!=null&&!!markets[e.gate].closed;
   const pulse=.085*Math.sin(e.id*7.1+minute/24);
   const pressure=(a.traffic+b.traffic)*.5;
   // A temporary queue forms at an individual bottleneck. Both the renderer
   // and the rider observe the same disruption without advancing the PRNG.
   let queue=0;
   if(arterial&&!closed){
     const q=cfg.queue,phase=minute+e.id*13%23,age=phase%q.period;
     if(age<q.duration){
       let hash=(a.roadDay??0)^Math.imul(e.id+1,0x9e3779b1)^Math.imul(Math.floor(phase/q.period),0x85ebca6b);
       hash=Math.imul(hash^(hash>>>16),0x7feb352d);
       hash=Math.imul(hash^(hash>>>15),0x846ca68b);
       hash=(hash^(hash>>>16))>>>0;
       if(hash/4294967296<q.base+q.pressure*pressure)
         queue=Math.min(q.duration-age,q.minimum+hash%q.range);
     }
   }
   const jam=D.clamp(pressure*cfg.flow[e.kind]+pulse+(e.bridge?.08:0)+(e.urban&&e.signal?.07:0),0,1);
   return {jam:queue?Math.max(.86,jam):jam,closed,works,queue};
 }
 function metrics(ctx,e){
   const {markets,minute,vehicle:i,v,rain,speed}=ctx;
   const {jam,closed,works,queue}=street(e,markets,minute);
   const roll=speed * cfg.speed[e.kind][i] * (1-e.slope*cfg.gradeLoss*(1-v.hill)) * (1-rain*cfg.rainLoss*(i===5?.4:1));
   const travel=kmh=>Math.max(1,e.km*60/Math.max(4,kmh));
   const open=travel(roll),moving=roll*(1-jam*cfg.trafficLoss*(1-.8*v.traffic));
   const traffic=travel(moving),base=works?travel(moving*(1-cfg.worksLoss)):traffic;
   const signal=e.signal?cfg.signalChance+jam*.2:0;
   const crossing=cfg.rail[(D.nodes[e.a].z===4||D.nodes[e.b].z===4)?'west':'normal'];
   const minutes=base+queue+(e.cross?ctx.crossChance*(crossing[0]+crossing[1])/2:0)
      +(queue?0:signal+jam*cfg.jamChance*2+(works?cfg.worksChance*2:0));
   const comfort=cfg.fit[e.kind][i]+e.slope*(1-v.hill)*.72+jam*(1-v.traffic)*.47;
   const stop=(e.signal?cfg.fit.stop[i]:0)+(works?cfg.worksChance*2:0);
   return {e,jam,closed,works,queue,signal,base,open,traffic,crossing,time:minutes,distance:e.km,
      quiet:minutes*(1+cfg.avoidance.jam*jam*jam)+(works?2:0),
      gentle:minutes+cfg.avoidance.hill*e.slope*e.slope*e.km+(e.cross?cfg.avoidance.crossing:0),
      vehicle:minutes*(1+comfort)+stop+e.km*v.kmCost/36,
      // Predicted time plus a small penalty for uneconomical or unreliable streets.
      auto:minutes*(1+.13*comfort+.06*jam*jam)+.12*stop+e.km*(.12+v.kmCost/80+e.slope*(1-v.hill)*.29)+(e.cross?.35:0)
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
 const blank=()=>({crossings:0,signals:0,bridges:0,hillKm:0,jamKm:0,alleyKm:0,worksKm:0,queue:0,detour:false,detourMinutes:0});
 function add(ex,w,d=w.e.km){
   const {e}=w;
   if(e.cross)ex.crossings++;
   if(e.signal)ex.signals++;
   if(e.bridge)ex.bridges++;
   if(e.slope>=.5)ex.hillKm+=d;
   if(w.jam>=cfg.congested)ex.jamKm+=d;
   if(w.works)ex.worksKm+=d;
   ex.queue+=w.queue;
   if(e.kind==='alley')ex.alleyKm+=d;
 }
 // Keep a small frontier, ending the search as soon as the requested node
 // wins. A candidate is evaluated in policy units but reported in minutes.
 function search(c,from,to,mode,ignore=false,avoid=null,blockedExit){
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
       if((at===from&&n===blockedExit)||avoid?.includes(n))continue;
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
 function route(c,a,b,mode,trail,blockedExit){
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
   if((blockedExit!=null&&blockedExit===result.nodes[1])||trail?.includes(result.nodes[1])){
     const forward=search(c,a,b,mode,false,trail,blockedExit);
     if(forward)return forward;
   }
   return result;
 }
 function path(s,a,b,mode=s.routeMode){return route(context(s),a,b,mode)}
 // District changes at the middle of a street. A delay at the entrance
 // never puts the rider in the next market before actually moving.
 function zone(s){return D.nodes[s.leg&&s.leg.remaining*2<=s.leg.total?s.leg.to:s.loc].z}
 function position(s){
   if(!s.leg)return D.nodes[s.loc];
   const {from,to,remaining,total}=s.leg,a=D.nodes[from],b=D.nodes[to],u=1-remaining/total;
   return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
 }
 // Store only the chosen streets. Reprice them each minute so waiting for
 // the jam to clear is a real choice, distinct from computing a fresh path.
 // Completed stops are dropped from the front by game.js.
 function refresh(s,avoid){
   if(!s.job||!s.steps.length)return false;
   const c=context(s),parts=[];
   let origin=s.leg?.to??s.loc;
   for(const [i,step] of s.steps.entries()){
     const p=route(c,origin,step.node,s.routeMode,i?null:step.trail,i?null:avoid);
     if(step.bypass&&!p.nodes.includes(step.bypass.join))delete step.bypass;
     const part={nodes:p.nodes.slice()};
     if(p.bypass)part.bypass={...p.bypass};
     parts.push(part);
     origin=step.node;
   }
   s.job.track={mode:s.routeMode,parts};
   const {minutes,exposure:x}=itinerary(s,s.steps);
   Object.assign(s.job.track,{eta:s.t+minutes,jam:x.jamKm,queue:x.queue,works:x.worksKm});
   return true;
 }
 function guided(s,c,from,i){
   const track=s.job?.track;
   if(!track||track.mode!==s.routeMode)return null;
   const part=track.parts[track.parts.length-s.steps.length+i];
   if(!part||part.nodes.at(-1)!==s.steps[i].node)return null;
   const start=part.nodes.indexOf(from);
   if(start<0)return null;
   const nodes=part.nodes.slice(start),exposure=blank();
   let km=0,minutes=0;
   for(let j=1;j<nodes.length;j++){
     const e=D.adj[nodes[j-1]].find(x=>x.to===nodes[j])?.e;
     if(!e)return null;
     const w=edgeCost(c,e);
     if(w.closed)return null;
     add(exposure,w);km+=e.km;minutes+=w.time;
   }
   if(part.bypass&&nodes.includes(part.bypass.start)){
     exposure.detour=true;
     const live=route(c,from,s.steps[i].node,s.routeMode);
     exposure.detourMinutes=Math.max(0,minutes-live.minutes+live.exposure.detourMinutes);
   }
   return {nodes,km,minutes,exposure,bypass:part.bypass};
 }
 function itinerary(s,steps,mode=s.routeMode,reuse=true,blockedExit){
   let n=s.leg?.to??s.loc,km=0,minutes=0;
   const nodes=[],exposure=blank(),c=context(s);
   if(s.leg){
     const l=s.leg;
     minutes+=l.remaining+l.delay;km+=l.km*l.remaining/l.total;nodes.push(l.to);
     add(exposure,edgeCost(c,D.adj[l.from].find(x=>x.to===l.to).e),km);
     exposure.queue=l.reason==='渋滞'?l.delay:0;
   }
   let firstKm=0,firstMinutes=0;
   const useTrack=reuse&&steps===s.steps&&mode===s.routeMode&&s.job?.track;
   for(const [i,step] of steps.entries()){
     const part=(useTrack&&guided(s,c,n,i))||route(c,n,step.node,mode,i?null:step.trail,i?null:blockedExit);
     minutes+=part.minutes;km+=part.km;nodes.push(...part.nodes.slice(1));
     if(!i){firstKm=km;firstMinutes=Math.ceil(minutes)}
     minutes+=D.events?.estimate?.(step)??step.remaining??step.wait??0;
     for(const k in exposure)if(k!=='detour')exposure[k]+=part.exposure[k];
     exposure.detour||=part.exposure.detour||step===steps[0]&&!!step.bypass;
     n=step.node;
   }
   // UI-only first-leg estimates must not alter route snapshots or save data.
   return Object.defineProperties({km,minutes:Math.max(1,Math.ceil(minutes)),nodes,exposure},
    {firstKm:{value:firstKm},firstMinutes:{value:firstMinutes}});
 }
 function home(s,mode=s.routeMode){
   if(!s.leg&&s.loc===C.home)return {km:0,minutes:0,nodes:[],exposure:blank()};
   return itinerary(s,s.mode==='return'?s.steps:[{node:C.home,type:'move',ids:[]}],mode);
 }
 // Cheapest feasible insertion. Never reorder a stop once service has begun.
 function plan(s,orders,mode=s.routeMode){
   // While relocating, a new dispatch replaces the destination. Only the
   // unfinished part of the current street carries into its pickup quote.
   const prior=!s.job&&(s.mode==='move'||s.mode==='return')?[]:s.steps;
   let steps=prior.map(x=>({...x,ids:x.ids.slice()}));
   const fixed=steps[0]?.remaining!=null?1:0;
   const base=prior.length?itinerary(s,prior,mode):{km:0,minutes:0};
   for(const o of orders){
    const shop=D.market.stores[o.store],pick={node:shop.node,type:'pickup',store:o.store,ids:[o.id],wait:o.off?Math.max(1,Math.round((o.prep-o.prepAdvance)*.55)):o.prep},
      drop={node:o.to,type:'drop',ids:[o.id],wait:C.handoff};
    let best=Infinity,chosen;
    const same=steps.findIndex((x,i)=>i>=fixed&&x.type==='pickup'&&x.store===o.store);
    for(let i=same<0?fixed:same;i<=(same<0?steps.length:same);i++){
     const ps=steps.slice();
     if(same<0)ps.splice(i,0,pick);
     else ps[i]={...ps[i],ids:[...ps[i].ids,o.id],wait:Math.max(ps[i].wait,pick.wait)};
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
   return {steps,...trip,extraKm:Math.max(0,trip.km-base.km),extraTime:Math.max(1,trip.minutes-base.minutes)};
 }
 // Once rolling the current street is indivisible. At a stationary gate
 // only, the rider can turn away while retaining every minute already spent.
 function canTurn(s){
   const l=s.leg;
   return !!(l&&l.remaining===l.total&&l.delay>=cfg.reroute.minimum);
 }
 function leaveQueue(s){
   const exit=s.leg.to;
   s.leg=null;
   const trail=s.steps[0].trail;
   if(trail?.at(-1)===s.loc)trail.pop();
   return exit;
 }
 // A restriction can start during a red light, including while the UI is
 // occupied by an add-on offer. Never roll onto that road from a standstill.
 function blockedAtEntry(s){
   const l=s.leg;
   if(!l||l.remaining!==l.total)return false;
   const c=context(s);
   if(!c.closed||!edgeCost(c,D.adj[s.loc].find(x=>x.to===l.to).e).closed)return false;
   leaveQueue(s);
   refresh(s);
   D.log(s,'待機中の道が通行止め。ここから迂回します。','warn');
   return true;
 }
 // Road capacity is a function of the street and the city clock. The same
 // minute has the same capacity regardless of the rider's route or save slot.
 function capacity(seed,edge,minute){
   let h=seed^Math.imul(edge+71,0x9e3779b1)^Math.imul(minute,0x85ebca6b);
   h=Math.imul(h^(h>>>16),0x7feb352d);
   h=Math.imul(h^(h>>>15),0x846ca68b);
   return ((h^(h>>>16))>>>0)/4294967296;
 }
 function reportRoad(s,code,elapsed=0){
   if(!s.job)return;
   const key={opens:'踏切が開きました',quick:'混雑が早めに解消しました',slow:'予想以上に混雑が長引きました',clear:'車列が動き始めました',worse:'車列が延びています',other:'迂回先でも混雑が発生',avoid:'混雑区間を避けて別の道へ'}[code];
   s.job.roadInfo={at:s.t,code,elapsed};
   D.log(s,key+(elapsed?' ・ 待機 '+elapsed+'分':''),['worse','slow','other'].includes(code)?'warn':'info');
 }
 // A queue is measured in units of one minute of normal throughput.
 // The public ETA is a rolling measurement, never the opening minute.
 function drain(s,l){
   const w=l.wave,age=s.t-w.start+1,rail=w.type==='rail',limit=cfg.dynamics[w.type];
   const slow=capacity(s.seed,w.edge,Math.floor(s.t/6))<limit.slow;
   const pulse=capacity(s.seed^0x115b,w.edge,s.t);
   const out=slow?.24:pulse<limit.break?limit.cap:.84+pulse*.48;
   const inflow=slow&&!rail?.42:0;
   w.load=Math.max(0,w.load+inflow-out);
   w.stalled=slow?w.stalled+1:0;
   if(w.load<=.05||age>=limit.cap){
     l.delay=0;
     if(w.kept!=null||age>=5)reportRoad(s,rail?'opens':age<=2?'quick':age>w.initial+2?'slow':'clear',age);
     delete l.wave;
     return;
   }
   if(!w.bad&&age>=cfg.dynamics.after&&w.stalled>=3){
     w.bad=true;
     if(w.kept!=null)reportRoad(s,'worse',age);
   }
   l.delay=Math.min(limit.cap-age,Math.max(1,Math.round(w.load+(w.bad&&slow?3:0))));
 }
 function forecast(s,p,exposed){
   const x=p.exposure,w=exposed&&s.leg?.wave;
   const variance=Math.sqrt(p.nodes.length+.18*p.minutes+1.6*x.crossings+.5*x.worksKm);
   const spread=Math.max(1,Math.ceil(variance*.87));
   const pressure=exposed?(w?s.leg.delay:Math.min(9,Math.max(2,x.queue,Math.ceil(x.jamKm)))):0;
   const tail=w?(w.type==='rail'?3:w.bad?6:5):exposed?4:2;
   return [Math.max(1,p.minutes-pressure-spread),p.minutes+spread+tail];
 }
 function ranges(s,r){
   return r.ranges||[forecast(s,r.current,true),forecast(s,r.alternative,false)];
 }
 function review(s){
   const j=s.job,step=s.steps[0];
   if(!j||!step||s.prompt||s.offer||s.reroute||s.incident)return null;
   if(blockedAtEntry(s))return null;
   if(!j.track||j.track.mode!==s.routeMode){refresh(s);return null}
   const c=context(s),track=j.track;
   if(c.closed&&s.steps.some((_,i)=>!guided(s,c,i?s.steps[i-1].node:(s.leg?.to??s.loc),i))){
     // A closed street is never offered as a selectable alternative.
     refresh(s);
     D.log(s,'進路が通行止め。通行できる道に自動変更しました。','warn');
     return null;
   }
   const wave=s.leg?.wave;
   const retry=!!(wave&&wave.bad&&wave.kept!=null&&!wave.again&&s.t-wave.kept>=cfg.dynamics.after&&canTurn(s));
   if(wave?.kept!=null&&!retry)return null;
   if(step.remaining!=null||(!s.leg&&s.loc===step.node)||s.t===j.start||
      !retry&&s.t-(j.advisedAt??-Infinity)<cfg.reroute.cooldown)return null;
   const current=itinerary(s,s.steps),x=current.exposure,turn=canTurn(s);
   const slip=s.t+current.minutes-track.eta;
   const reason=retry?s.leg.reason+'が長期化':turn?s.leg.reason:
     x.worksKm>track.works+.01?'工事による車線規制':
     x.queue>track.queue?'前方の渋滞':
     x.jamKm>track.jam+.45?'混雑区間が拡大':
     slip>=cfg.reroute.slip?'到着見込みが '+slip+' 分遅れ':'';
   if(!reason)return null;
   const toMode='time';
   let alternative=itinerary(s,s.steps,toMode,false),turnBack=false;
   if(turn){
     // Avoid just the blocked exit, not its far junction. The latter can
     // itself be a shop or a customer's doorstep reachable from another side.
     const detour=itinerary({...s,leg:null},s.steps,toMode,false,s.leg.to);
     if(detour.nodes[0]!==s.leg.to&&(detour.minutes<alternative.minutes||wave&&s.leg.delay>=3&&detour.minutes===alternative.minutes)){
       alternative=detour;turnBack=true;
     }
   }
   const saved=current.minutes-alternative.minutes;
   const gate=turnBack&&wave;
   if(saved<(gate?(s.leg.delay>=3?0:1):cfg.reroute.minimum)||current.nodes.join()===alternative.nodes.join())return null;
   const ranges=[forecast(s,current,true),forecast(s,alternative,false)];
   // No preference question for a dominated path. Do not skip any actual
   // minutes: refresh only replaces the untravelled path.
   if(gate&&alternative.minutes<=current.minutes-s.leg.delay&&alternative.km<=current.km){
     const avoid=leaveQueue(s);refresh(s,avoid);
     D.log(s,'混雑を避け、距離も短い道へ自動変更。');return null;
   }
   const extraKm=alternative.km-current.km;
   const pay=(j.total||0)-(j.orders||[]).reduce((a,o)=>a+(o.cancelled?o.pay:0),0);
   const rate=trip=>Math.round(60*pay/Math.max(1,s.t-(j.start??s.t)+trip.minutes));
   j.advisedAt=s.t;
   return {at:s.t,reason,ranges,retry,fromMode:s.routeMode,toMode,current,alternative,saved,extraKm,turnBack,
     currentRate:rate(current),alternativeRate:rate(alternative),extraCost:Math.round(extraKm*c.v.kmCost)||0};
 }
 function choose(s,r,change){
   if(!r||!s.job||s.job.handledAt===r.at||r.at!==s.t||r.fromMode!==s.routeMode||!Object.hasOwn(modes,r.toMode)||
      !s.steps.length||s.offer||s.prompt||r.turnBack&&!canTurn(s))return false;
   const j=s.job;
   j.handledAt=r.at;
   if(!change){
     if(s.leg?.wave){
       if(r.retry)s.leg.wave.again=true;
       s.leg.wave.kept=s.t;
     }
     D.log(s,'今の経路を継続。残り目安 '+ranges(s,r)[0].join('〜')+' 分。');
     return true;
   }
   const avoid=r.turnBack?leaveQueue(s):null;
   s.routeMode=r.toMode;
   j.switched=true;
   j.routeGain=(j.routeGain||0)+r.saved;
   refresh(s,avoid);
   j.divertedAt=s.t;
   reportRoad(s,'avoid');
   D.log(s,'迂回路へ。残り目安 '+ranges(s,r)[1].join('〜')+' 分。');
   return true;
 }
 function valid(s){
   const j=s.job,t=j?.track,r=s.reroute;
   const nonnegative=x=>Number.isFinite(x)&&x>=0;
   const node=n=>Number.isInteger(n)&&!!D.nodes[n];
   const trace=ns=>Array.isArray(ns)&&ns.length>0&&ns.length<=count&&new Set(ns).size===ns.length&&
     ns.every((n,i)=>node(n)&&(!i||D.adj[ns[i-1]].some(x=>x.to===n)));
   if(t&&(!Object.hasOwn(modes,t.mode)||![t.eta,t.jam,t.works,t.queue].every(nonnegative)||
      !Array.isArray(t.parts)||t.parts.length<s.steps.length||t.parts.length>2*C.maxOrders||
      !t.parts.every(p=>p&&trace(p.nodes)&&(!p.bypass||node(p.bypass.start)&&node(p.bypass.join)&&nonnegative(p.bypass.allowance)))))return false;
   if(j&&(j.handledAt!=null&&!nonnegative(j.handledAt)||j.advisedAt!=null&&!nonnegative(j.advisedAt)||j.routeGain!=null&&!nonnegative(j.routeGain)))return false;
   const w=s.leg?.wave;
   if(w!=null&&(!['rail','jam','works'].includes(w.type)||![w.start,w.edge,w.load,w.initial,w.stalled].every(nonnegative)||
     w.start>s.t||w.load>24||s.leg.remaining!==s.leg.total||D.adj[s.loc]?.find(x=>x.to===s.leg.to)?.e.id!==w.edge||
     (w.kept!=null&&!nonnegative(w.kept))))return false;
   if(s.appView!=null&&(!Number.isInteger(s.appView)||s.appView<0||s.appView>3))return false;
   if(!r)return true;
   if(r.ranges!=null&&(!Array.isArray(r.ranges)||r.ranges.length!==2||!r.ranges.every(a=>Array.isArray(a)&&a.length===2&&a.every(nonnegative)&&a[0]<=a[1])))return false;
   const trip=p=>p&&nonnegative(p.minutes)&&nonnegative(p.km)&&Array.isArray(p.nodes)&&p.nodes.every(node)&&
     p.exposure&&Object.keys(blank()).every(k=>k==='detour'?typeof p.exposure[k]==='boolean':nonnegative(p.exposure[k]));
   return !!(t&&r.at===s.t&&typeof r.reason==='string'&&r.fromMode===s.routeMode&&Object.hasOwn(modes,r.toMode)&&
     typeof r.turnBack==='boolean'&&(!r.turnBack||canTurn(s))&&trip(r.current)&&trip(r.alternative)&&
     Number.isFinite(r.extraKm)&&Number.isFinite(r.extraCost)&&[r.saved,r.currentRate,r.alternativeRate].every(nonnegative)&&
     r.saved===r.current.minutes-r.alternative.minutes&&!s.offer&&!s.prompt);
 }
 function startLeg(s,step){
   const c=context(s), trip=guided(s,c,s.loc,0)||route(c,s.loc,step.node,s.routeMode,step.trail);
   const to=trip.nodes[1],e=D.adj[s.loc].find(a=>a.to===to).e;
   const {jam,works,queue,signal,base,traffic,open,crossing}=edgeCost(c,e);
   if(!Array.isArray(step.trail)||step.trail.includes(to))step.trail=[];
   step.trail.push(s.loc);
   if(trip.bypass?.start===s.loc&&!step.bypass){
     step.bypass={...trip.bypass};
     const place=D.zones[step.bypass.zone]?.name??D.zones[D.nodes[step.node].z].name;
     D.log(s,place+'の駅前通りが通行止め。迂回路に入りました。','warn');
   }
   let delay=0,reason='';
   if(queue){delay=queue;reason='渋滞'}
   else if(e.cross&&D.rand(s)<c.crossChance){
     delay=crossing[0]+Math.floor(D.rand(s)*(crossing[1]-crossing[0]+1));reason='踏切待ち';
   }
   else if(works&&D.rand(s)<cfg.worksChance){delay=1+Math.floor(D.rand(s)*3);reason='車線規制'}
   else if(D.rand(s)<jam*cfg.jamChance){delay=1+Math.floor(D.rand(s)*3);reason='渋滞'}
   else if(e.signal&&D.rand(s)<signal){delay=1;reason='信号待ち'}
   if(delay>=2)D.log(s,roads[e.kind]+'・'+reason+'が発生','warn');
   // Apply the same micro-variation and stochastic rounding to the observed
   // segment, free flow and traffic alone. Each elapsed minute is charged once.
   const speedNoise=.91+D.rand(s)*.18,round=D.rand(s);
   const duration=t=>Math.max(1,Math.floor(t*speedNoise+round));
   const total=duration(base),normal=duration(open),busy=duration(traffic);
   const cause=works?'工事徐行':jam>=cfg.congested?'渋滞':e.slope>=.5?'坂道':step.bypass?'通行止め迂回':'';
   s.leg={from:s.loc,to,km:e.km,total,remaining:total,delay,reason,slope:e.slope,kind:e.kind,road:roads[e.kind],
     cause,speedKmh:60*e.km/total,workMinutes:total-busy,jamMinutes:busy-normal};
   if(delay>=3&&s.job&&!(s.market.legacyDemo&&s.day===0)){
     const type=reason==='踏切待ち'?'rail':works?'works':'jam';
     s.leg.wave={type,initial:delay,start:s.t,edge:e.id,load:delay,stalled:0};
     if(s.t-s.job.divertedAt<12&&!s.job.otherQueue){
       s.job.otherQueue=true;reportRoad(s,'other');
     }
   }
 }
 function accrue(s,key){
   if(!s.job||!key)return;
   const ledger=s.job.delays??={};
   ledger[key]=(ledger[key]||0)+1;
 }
 function moveMinute(s){
   const step=s.steps[0];
   if(!s.leg&&s.loc===step.node)return null;
   blockedAtEntry(s);
   if(!s.leg)startLeg(s,step);
   const l=s.leg;
   if(l.delay>0){if(l.wave)drain(s,l);else l.delay--;accrue(s,l.reason);return {km:0,slope:0}}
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
 D.traffic={cfg,ranges,modes,roads,street,path,plan,zone,distance:(a,b)=>lower[a][b],position,itinerary,home,moveMinute,refresh,review,choose,valid};
})();
