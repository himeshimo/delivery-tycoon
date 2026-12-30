// Join the Himeyama line equipment to the existing two OSM tracks.
// Native constructors, materials, animation, detection and audio are in the
// separately loaded NambuRail dependency. See docs/signals-direct.md.
(function(root){
'use strict';
const {abs,cos,sin,hypot,max,min}=Math;

// The upstream point format is decimetre deltas in east/south coordinates.
function road(c){
 const out=[1,c.width*10,0,0,0,0],p=c.road.p;
 let x=0,z=0;
 for(let j=0;j<p.length;j+=2){
  const nx=Math.round(p[j]*10),nz=Math.round(-p[j+1]*10);
  out.push(nx-x,nz-z);x=nx;z=nz
 }
 return out
}
function alignment(t,sites){
 // In the native system s advances towards Kawasaki, with the other line
 // (way -1) travelling in our existing train's direction. End - d preserves
 // the station intervals and the position of each train axle.
 const end=t.path.distance;
 function pair(s){
  const down=t.path.at(end-s),up=t.other.project(down.x,down.y);
  const offset=(up.x-down.x)*cos(down.yaw)-(up.y-down.y)*sin(down.yaw);
  return {down,up,offset}
 }
 const route={
  end,crossings:sites.map(c=>end-c.railD),
  at(s){
   const {down,up,offset}=pair(s);
   return {x:down.x+cos(down.yaw)*offset,z:-down.y+sin(down.yaw)*offset,h:up.h,deck:0}
  },
  angle:s=>-t.path.at(end-s).yaw
 };
 const stations=t.stops.map(q=>{
  const jr=q.name==='宿河原'||q.name==='JR登戸';
  const platforms=jr?root.NambuRail.STATIONS[q.name.replace(/^JR/,'')].platforms:
   [{from:-q.r,to:q.r,left:['up',1.6],right:['down',-1.6]}];
  return {middle:end-q.center,platforms}
 }).reverse();
 const lines={
  stations,cars:t.spec.cars,stock:{long:t.len/t.spec.cars},
  downAt:s=>-pair(s).offset,
  riseAt(s){const {down,up}=pair(s);return down.h-up.h},
  covered:s=>t.stops.some(q=>abs(end-s-q.center)<q.r+2),
  // All additional OSM rails are supplied as surveyed tracks to Clearance,
  // not approximated as analytical sidings.
  sidings:[],settle(){},
  edge(spec,s){
   if(typeof spec==='number')return spec;
   const [id,a,b]=spec;
   return id==='up'?a:id==='down'?a-pair(s).offset:a+b
  }
 };
 return {route,lines}
}

// The existing road deck is ~0.2 m below rail head. The native moulds use
// 0.60 m. Set each complete pedestal on the local verge, without changing
// the geometry order or the baked-shade vertex correspondence.
function place(c,unit,H,segments){
 c.fittings=[];
 unit.group.updateWorldMatrix(true,true);
 for(const half of unit.group.children){
  const bar=half.children.find(child=>unit.booms.includes(child));
  const point=(x,z)=>{
   const p=bar.position.clone().set(x,0,z).applyMatrix4(half.matrixWorld);
   return {x:p.x,y:-p.z}
  };
  const base=point(bar.position.x+.36,bar.position.z),post=point(bar.position.x+.36,bar.position.z-.62);
  const turn=half.rotation.y===0?0:1,way=half.scale.z*(turn?-1:1);
  const [from,to]=unit.spans[turn],wide=to-from;
  const feet=[{...base,radius:.41,type:'actuator'},{...post,radius:.36,type:'signal'}];
  // Move the entire native assembly to the nearest unobstructed verge.
  // The two foundations belong to one mould. Do not separate their meshes.
  let cost=Infinity,fit;
  const step=i=>Math.ceil(i/2)*.08*(i%2?1:-1);
  for(let k=0;k<=70;k++){
   const dx=step(k);
   if(dx*dx>cost)break;
   for(let j=0;j<=70;j++){
    const dz=step(j),penalty=dx*dx+dz*dz;
    if(penalty>cost)break;
    const ex=cos(unit.angle)*dx+sin(unit.angle)*dz,ny=sin(unit.angle)*dx-cos(unit.angle)*dz;
    let gap=Infinity;
    for(const f of feet){
     const x=f.x+ex,y=f.y+ny;
     for(const s of segments){
      const a=x-s.x,b=y-s.y,t=max(0,min(1,(a*s.u+b*s.v)/s.den));
      gap=min(gap,hypot(a-t*s.u,b-t*s.v)-s.offset-f.radius)
     }
     for(const n of c.fittings)gap=min(gap,hypot(x-n.x,y-n.y)-f.radius-n.radius-.11)
    }
    const score=penalty+max(0,.018-gap)*1000;
    if(score<cost){cost=score;fit={dx,dz,ex,ny,gap}}
   }
  }
  half.position.x+=fit.dx;half.position.z+=fit.dz;
  half.position.y=H(base.x+fit.ex,base.y+fit.ny)+.6-unit.group.position.y;
  // Adjust only the local length for the surveyed verge and narrow footpaths.
  const reach=unit.booms.length>2?wide/2-.1:min(6.95,wide+.38);
  bar.scale.z=max(.18,(reach-fit.dz*way)/6.95);
  for(const f of feet)c.fittings.push({...f,x:f.x+fit.ex,y:f.y+fit.ny,clearance:fit.gap})
 }
 c.arms=unit.booms;
 unit.group.name='Crossings / '+c.id;
 unit.group.updateMatrixWorld(true)
}

function create(ctx){
 const {group,osm,H,railHeight,trains,crossings}=ctx;
 const {Clearance,Crossings,Signals,Sound,STATIONS}=root.NambuRail||{};
 if(!Clearance||!Crossings||!Signals||!Sound||!STATIONS)
  throw Error('踏切・信号の原実装がありません。NambuRail を確認してください。');
 const units=new Map();
 const systems=trains.map(t=>{
  const sites=crossings.filter(c=>c.t===t),{route,lines}=alignment(t,sites);
  const ids=new Set([...t.spec.route,...t.spec.other].map(id=>'w'+abs(id)));
  const neighbours=osm.rails.filter(r=>!ids.has(r.id)).map(r=>{
   const v=[];
   for(let i=0;i<r.p.length;i+=2){
    const x=r.p[i],y=r.p[i+1];
    v.push(x,railHeight(r,x,y,H),-y)
   }
   return v
  });
  const clear=new Clearance(route,lines,neighbours);
  const gates=new Crossings(group,route,lines,sites.map(road),clear);
  const signals=new Signals(group,route,lines,clear);
  signals.way=-1;
  gates.list.forEach((g,i)=>units.set(sites[i],g));
  for(const q of signals.list)q.group.name='Signals / '+t.spec.name+' '+q.kind;
  // Convert the native detector's release distance into an ETA, including
  // time spent at platforms. This only feeds the road router, never the gate.
  const releases=sites.map(c=>{
   const plan=t.journey?.plan;
   if(!plan)return null;
   const target=c.railD+max(120,t.len)+30-t.len/2;
   let a=0,b=plan.end;
   for(let k=0;k<44;k++){
    const m=(a+b)/2;
    if(plan.at(m).s<target)a=m;else b=m
   }
   return b
  });
  return {t,sites,gates,signals,route,releases}
 });
 function update(cam,dt,reset=false,approach=null){
  for(const {t,sites,gates,signals,route,releases} of systems){
   const obs=route.end-(cam?t.path.project(cam.position.x,-cam.position.z).d:t.d);
   // Traffic stores the train centre as negative distance from our origin.
   const service=t.journey?.traffic.list[0];
   const center=route.end+(service?.center??(t.len/2-t.d));
   const way=service?.way??-1,head=center+way*t.len/2;
   const passing=[{way,head}];
   // Preserve native opening 150 m after the head of a six-car train.
   // Longer consists also report the front of their trailing 120 m section.
   if(t.len>120)passing.push({way,head:head-way*(t.len-120)});
   if(reset){
    gates.clock=0;
    gates.list.forEach((q,i)=>q.down=sites[i]===approach?0:null)
   }
   gates.update(obs,dt,passing);
   signals.update(obs,[{way,center,half:t.len/2}]);
   for(const [i,g] of gates.list.entries()){
    const c=sites[i],gap=c.railD-t.d;
    c.remaining=gap;c.signal=g.closed;c.gate=g.down??Number(g.closed);
    c.train=gap<=c.span&&gap+t.len>=-c.span;
    // Keep cars behind the stop line until the bar is fully up.
    c.closed=c.signal||c.gate>0;
    c.state=c.train?'通過':!c.signal&&c.gate>0?'上昇':c.gate>=1?'遮断':c.gate>0?'下降':c.signal?'警報':'開放';
    c.nativeWait=c.gate*5;
    if(c.signal)c.nativeWait=releases[i]!=null?max(0,releases[i]-t.journey.time)+5:
     t.v>.1?max(0,(gap+max(120,t.len)+30)/t.v)+5:null
   }
  }
 }
 const bells=new Sound();
 bells.setLevel('run',0);
 const sound={
  unlockAudio(){
   if(!root.AudioContext)return false;
   bells.set(true).catch(()=>{});return true
  },
  active:()=>bells.ready,
  update(cam,dt,volume){
   if(!bells.ready)return;
   let crossing=Infinity;
   if(volume&&cam)for(const c of crossings)if(c.signal){
    const p=cam.position;
    crossing=min(crossing,hypot(p.x-c.x,p.z+c.y,p.y-H(c.x,c.y)-2))
   }
   if(bells.levels.crossing!==volume)bells.setLevel('crossing',volume);
   bells.update({crossing,speed:0,position:0,force:0,moved:0,dt})
  }
 };
 function stats(){
  return systems.map(({t,signals,gates})=>({
   line:t.spec.name,signals:signals.list.map(q=>({kind:q.kind,s:q.s,way:q.way,aspect:q.aspect})),
   crossings:gates.list.map(q=>({s:q.s,down:q.down,closed:q.closed,booms:q.booms.length}))
  }))
 }
 return {systems,update,sound,stats,fit:(c,segments)=>place(c,units.get(c),H,segments)}
}
root.NambuSignalsDirect=create;
})(typeof window==='undefined'?globalThis:window);
