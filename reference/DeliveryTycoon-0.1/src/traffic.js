'use strict';
(() => {
 const D=globalThis.DT, C=D.config;
 const cfg={fast:1.31,main:1,local:.84,bikeFast:.9,carLocal:.68,trafficLoss:.61,gradeLoss:.54,rainLoss:.055,worksLoss:.45,crossChance:.31};
 function metrics(s,e,markets) {
   const v=D.life.vehicles[s.vehicle], a=markets[D.nodes[e.a].z],b=markets[D.nodes[e.b].z];
   const jam=(a.traffic+b.traffic)*.5;
   let road=cfg[e.kind];
   if(e.kind==='fast' && s.vehicle<2)road=cfg.bikeFast;
   if(e.kind==='local' && s.vehicle===5)road=cfg.carLocal;
   const works=e.kind!=='local'&&(a.works||b.works);
   const speed=v.speed*road*(1-jam*cfg.trafficLoss*(1-.8*v.traffic))*(1-e.slope*cfg.gradeLoss*(1-v.hill))*(1-s.rain*cfg.rainLoss*(s.vehicle===5?.4:1))*D.life.efficiency(s)*(works?1-cfg.worksLoss:1);
   return {base:e.km*60/Math.max(4,speed),jam,works};
 }
 // A routing context lasts only for one offer, so weather, works and congestion are re-read at the next decision.
 function context(s){
  const markets=D.zones.map(z=>D.market.read(s,z.id)), cache=new Map(), weights=new Map();
  return (a,b)=>{
   if(a===b)return {nodes:[a],km:0,minutes:0};
   if(!cache.has(a)){
    let dist=D.nodes.map(()=>Infinity),prev=[],kms=[],todo=new Set([a]);dist[a]=0;kms[a]=0;
    while(todo.size){
     let k=-1,lo=Infinity;
     for(const j of todo)if(dist[j]<lo){lo=dist[j];k=j}
     todo.delete(k);
     for(const {to,e} of D.adj[k]){
      if(e.a%9===4&&e.b===e.a+1&&markets[D.nodes[e.a].z].closed)continue;
      if(!weights.has(e))weights.set(e,metrics(s,e,markets).base+(e.cross?1.55:0));
      const d=lo+weights.get(e);
      if(d<dist[to]){dist[to]=d;prev[to]=k;kms[to]=kms[k]+e.km;todo.add(to)}
     }
    }
    cache.set(a,{dist,prev,kms});
   }
   const {dist,prev,kms}=cache.get(a),nodes=[b];
   for(let k=b;k!==a;)nodes.unshift(k=prev[k]);
   return {km:kms[b],minutes:dist[b],nodes};
  };
 }
 const path=(s,a,b)=>context(s)(a,b);
 function position(s){
   if(!s.leg)return D.nodes[s.loc];
   const {from,to,remaining,total}=s.leg,a=D.nodes[from],b=D.nodes[to],u=1-remaining/total;
   return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
 }
 function itinerary(s,steps,get=context(s)){
   let n=s.leg?.to??s.loc,km=0,minutes=0;
   const nodes=[];
   if(s.leg){
    const l=s.leg;
    minutes+=l.remaining+l.delay;km+=l.km*l.remaining/l.total;nodes.push(l.to);
   }
   for(const step of steps){
    const part=get(n,step.node);
    minutes+=part.minutes;km+=part.km;nodes.push(...part.nodes.slice(1));
    minutes+=step.remaining??step.wait??0;
    n=step.node;
   }
   return {km,minutes:Math.max(1,Math.ceil(minutes)),nodes};
 }
 // Cheapest feasible insertion. Never reorder a stop once service has begun.
 function plan(s,orders){
   let steps=s.steps.map(x=>({...x,ids:x.ids.slice()}));
   const get=context(s),fixed=steps[0]?.remaining!=null?1:0;
   const base=itinerary(s,steps,get);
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
      const summary=itinerary(s,candidate,get);
      const score=summary.minutes+summary.km*.7;
      if(score<best){chosen=candidate;best=score}
     }
    }
    steps=chosen;
   }
   const trip=itinerary(s,steps,get);
   return {steps,...trip,extraKm:Math.max(0,trip.km-base.km),extraTime:Math.max(1,trip.minutes-(s.steps.length?base.minutes:0))};
 }
 function moveMinute(s){
   const step=s.steps[0];
   if(!s.leg&&s.loc===step.node)return null;
   if(!s.leg){
    const to=path(s,s.loc,step.node).nodes[1],e=D.adj[s.loc].find(a=>a.to===to).e;
    const {base,jam,works}=metrics(s,e,D.zones.map(z=>D.market.read(s,z.id)));
    let delay=0,reason='';
    if(e.cross&&D.rand(s)<cfg.crossChance){delay=4+Math.floor(D.rand(s)*9);reason='踏切待ち'}
    else if(D.rand(s)<jam*.1){delay=1+Math.floor(D.rand(s)*4);reason='渋滞'}
    else if(works&&D.rand(s)<.25){delay=3;reason='車線規制'}
    if(delay)D.log(s,reason+'で '+delay+' 分の足止め','warn');
    const total=Math.max(1,Math.round(base*(.89+D.rand(s)*.22)));
    s.leg={from:s.loc,to,km:e.km,total,remaining:total,delay,reason,slope:e.slope};
   }
   const l=s.leg;
   if(l.delay>0){l.delay--;return {km:0,slope:0}}
   if(--l.remaining===0){s.loc=l.to;s.leg=null}
   return {km:l.km/l.total,slope:l.slope};
 }
 D.traffic={cfg,path,plan,position,itinerary,moveMinute};
})();
