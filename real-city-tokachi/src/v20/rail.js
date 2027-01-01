// KiHa 261-1200 pilot. All spatial queries use the very Junctions instance
// which rendered the rail heads. Positions are in metres, times in seconds.
const Rail20=(()=>{
const choices=[
 ['rail','帯広駅　キハ261系'],
 ['railBoard','帯広駅　ホームから乗車'],
 ['railFast','特急試験　柏林台通過'],
 ['railCab','キハ261系　客室通路'],
 ['railSeat','キハ261系　座席 7B'],
 ['railOld','帯広駅　旧塗装（特別）'],
 ['railNishi','西帯広駅　試験列車'],
 ['railHaku','柏林台駅　試験列車'],
 ['railSatsu','札内駅　試験列車']
];
// Himeyama/nambu-simulator af340cc3 app/motion.js. Only drop the ES export.
// 時刻や停車駅から、列車がいつどこを走っているかを求める。
/**
 * stops: [{ s, dep?, dwell? }]。s は進むにつれて増える位置 (m)、dep は発車時刻 (秒)、dwell は停車秒数。
 * 時刻表は分単位なので、無理な速さになる区間だけ、停車時間を削って間に合わせる。
 */
class Journey {
  constructor(stops, { start = 0, top = 25, rate = 0.8 }) {
    this.legs = [];
    let leave = stops[0].dep ?? start;
    this.begin = leave - (stops[0].dwell ?? 0);
    this.stops = stops;
    this.first = leave;
    for (let i = 1; i < stops.length; i++) {
      const { dep, dwell = 30 } = stops[i], from = stops[i - 1].s, length = stops[i].s - from;
      const quickest = length < (top * top) / rate ? 2 * Math.sqrt(length / rate) : length / top + top / rate;
      const time = Math.max(quickest, dep === undefined ? 0 : dep - dwell - leave);
      // 台形の速度：加速 → 一定 → 減速。所要時間に合う速さを解く
      const pace = Math.min(top, (rate * time - Math.sqrt(Math.max(0, (rate * time) ** 2 - 4 * rate * length))) / 2);
      const arrive = leave + time;
      this.legs.push({ from, length, leave, arrive, pace, rise: pace / rate, rate, index: i });
      leave = Math.max(dep ?? 0, arrive + (dep === undefined ? dwell : 18));
      this.legs.at(-1).next = leave;
    }
    this.end = this.legs.at(-1).next;
  }

  /** 時刻 t の位置、速さ (m/s)、停まっている駅の番号（走っていれば -1）。 */
  at(t) {
    if (t < this.first) return { s: this.stops[0].s, v: 0, stop: 0, left: this.first - t };
    for (const leg of this.legs) {
      if (t >= leg.next) continue;
      if (t >= leg.arrive) return { s: leg.from + leg.length, v: 0, stop: leg.index, left: leg.next - t, since: t - leg.arrive };
      const go = t - leg.leave, rest = leg.arrive - t;
      if (go < leg.rise) return { s: leg.from + (leg.rate * go * go) / 2, v: leg.rate * go, stop: -1 };
      if (rest < leg.rise) return { s: leg.from + leg.length - (leg.rate * rest * rest) / 2, v: leg.rate * rest, stop: -1 };
      return { s: leg.from + (leg.pace * leg.rise) / 2 + leg.pace * (go - leg.rise), v: leg.pace, stop: -1 };
    }
    const last = this.legs.at(-1);
    return { s: last.from + last.length, v: 0, stop: last.index, left: 0 };
  }
}

// The transfer onto track 15 uses the two existing switch toes. One end of
// track 0 then joins the west-facing track 1. No straight chord through town.
function runningLine(j){
 const entry=j.toes.find(p=>p.host===0&&p.branch===15&&!p.end);
 const exit=j.toes.find(p=>p.host===0&&p.branch===15&&p.end);
 const east=j.toes.find(p=>p.host===1&&p.branch===0&&p.end);
 if(!entry||!exit||!east)throw Error('Nemuro track graph changed');
 const main=j.tracks[0],loop=j.tracks[15];
 const start=entry.t,back=start+loop.length,cross=back+main.length-exit.t;
 const at=s=>{
   let p;
   if(s<start)p=j.at(0,s);
   else if(s<back)p=j.at(15,s-start);
   else if(s<cross)p=j.at(0,exit.t+s-back);
   else{
     p=j.at(1,east.t-(s-cross));
     p.u[0]*=-1;p.u[1]*=-1;
   }
   return p
 };
 // Fit centres to the station frames in stations011, districts and obihiro.
 // X increases monotonically over the four platforms, all to the south of our
 // track. Stop west of the pedestrian crossing at Satsunai.
 const stations=[
   ['西帯広','Nishi-Obihiro',7,-6036],
   ['柏林台','Hakurindai',2,-2899],
   ['帯広','Obihiro',0,214],
   ['札内','Satsunai',8,4495]
 ].map(([name,en,place,x])=>{
   let a=0,b=cross+east.t;
   for(let i=0;i<32;i++){
     const m=(a+b)/2;
     if(at(m).p[0]<x)a=m;else b=m;
   }
   return {name,en,place,s:(a+b)*.5}
 });
 return {at,stations,joins:[start,back,cross]}
}
function diagram(route,fast=false){
 const events=(fast?[0,2,3,2,0]:[0,1,2,3,2,1,0]).map((id,k)=>({id,dwell:id===2?24:16,s:0}));
 for(let k=1;k<events.length;k++){
   const prev=events[k-1],here=events[k];
   here.s=prev.s+Math.abs(route.stations[here.id].s-route.stations[prev.id].s);
 }
 // The first departure follows the previous cycle's dwell at Nishi-Obihiro.
 const service=new Journey(events,{top:fast?28:22,rate:.68});
 function at(t){
   const c=service.at(t),k=c.stop<0?service.legs.find(l=>l.arrive>t).index:c.stop;
   const stop=c.stop<0?-1:events[k].id,dir=(c.stop<0?events[k].id>events[k-1].id:stop<3&&(stop===0||events[k+1].id>stop))?1:-1;
   const since=c.since??0;
   const gate=stop<0?0:Math.min(1,Math.max(0,Math.min(since-.45,c.left-1)/1.42));
   const s=route.stations[events[k].id].s+(c.s-events[k].s)*dir;
   return {s,stop,next:stop<0?events[k].id:events[(k+1)%events.length||1].id,dir,v:c.v,left:c.left??0,
     doors:gate*gate*(3-2*gate)}
 }
 function moveTo(id){return service.legs[events.findIndex((e,k)=>k>0&&e.id===id)-1].arrive+2.25}
 return {at,moveTo,period:service.end,legs:service.legs}
}

// Himeyama/nambu-simulator af340cc3 app/trains.js Formation.place.
// Each shell sits on its own two bogies. The source's +Z lead and 20 m
// motor cars become opposite facing cabs on the 21.67 m Studio datum.
const tilt=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion(),front=new T.Vector3(),rear=new T.Vector3();
const eye=new T.Vector3(),look=new T.Vector3();
const cars=[0,1].map(i=>({base:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),i?0:Math.PI),
  near:null,far:null,model:null}));
function place(route,center){
 const point=(s,out)=>{
   const p=route.at(s).p;
   return out.set(p[0],p[1]+.015,p[2]);
 };
 for(const [i,car] of cars.entries()){
   const {model,base}=car,node=model.root,m=model.meta;
   const s=center+(.5-i)*m.length;
   point(s+m.bogieCentres[1],front);
   point(s+m.bogieCentres[0],rear);
   node.position.addVectors(front, rear).multiplyScalar(0.5);
   front.sub(rear);
   tilt.set(-Math.asin(front.y / front.length()), Math.atan2(front.x, front.z), 0);
   node.quaternion.copy(turn.setFromEuler(tilt)).multiply(base);
   const a=route.at(s+7.2).u,b=route.at(s-7.2).u;
   car.steer=(i?-1:1)*Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1])*.5;
 }
}

let route,plan,t=0,state,visible=false,viewing=false,livery=0,skip=0,lead=0;
const follow=()=>viewing;
let express=false,aisle=-.466,leaving=false;
const held=new Set();
let seated=false,sit=0,animationWait=0;
function ready(){
 if(!plan){
   if(!railwater17.rails?.junctions)return false;
   route=runningLine(railwater17.rails.junctions);
   plan=diagram(route);t=plan.moveTo(2);
 }
 return true
}
// Generate one Studio rig per LOD. Re-evaluate that exact rig with the
// reverse car's controls, copy the animated degrees of freedom, then pose
// the first car last. Both bodies use the original geometry and paint maps.
const pairs=[];
function prepare(far,i){
 const k=Number(far);
 if(!pairs[k]){
   const unit=Studio20.make('rail',far),root=unit.root.clone(true);
   unit.root.parent.add(root);
   const joints=[],paint=[],sources=[];
   unit.root.traverse(o=>sources.push(o));
   let n=0;
   root.traverse(o=>{
     const src=sources[n++];
     if(/^(Door_|SaloonDoor_|Bogie_|Wheelset_)/.test(o.name)&&!o.isMesh)joints.push([o,src]);
     if(!o.isMesh)return;
     paint.push([o,src]);
     if(/^(Headlight|Tail_lens|Cabin_light)$/.test(o.material.name))o.material=o.material.clone();
   });
   let scheme;
   function update(input){
     unit.update(input);
     for(const [o,src] of joints){
       o.position.copy(src.position);
       o.quaternion.copy(src.quaternion)
     }
     if(scheme!==input.livery+2*Number(input.lights)){
       scheme=input.livery+2*Number(input.lights);
       for(const [o,src] of paint){
         o.visible=src.visible;
         if(/^(ServiceDisplay_|Saloon_information)/.test(o.name))o.material=src.material;
         if(/^(Headlight|Cabin_light)$/.test(o.material.name))o.material.emissiveIntensity=src.material.emissiveIntensity;
       }
     }
   }
   pairs[k]=[unit,{root,meta:unit.meta,update}];
 }
 const model=pairs[k][i];
 // Let 0.4-R3 retain control of the painted bands, headlight, sliding
 // shutters and axles. Only the printed service names differ for this trial.
 const boards=[],tail=[];
 model.root.traverse(o=>{
   if(!o.isMesh)return;
   if(/^(ServiceDisplay_|Saloon_information)/.test(o.name))boards.push(o);
   if(o.material.name==='Tail_lens')tail.push(o.material);
 });
 return Object.assign(model,{boards,tail});
}
function signs(model,head){
 const key=express+':'+livery+':'+state.dir+':'+state.next+':'+Number(state.stop>=0);
 if(model.railKey===key)return;
 model.railKey=key;
 const destination=route.stations[state.dir===1?3:0],next=route.stations[state.next];
 const seen=new Set();
 for(const board of model.boards){
   const map=board.material.map;
   if(!map||seen.has(map))continue;
   seen.add(map);
   const inside=board.name.startsWith('Saloon');
   const cn=map.image,ctx=cn.getContext('2d');
   const station=inside?next:destination;
   const lines=[(inside?'次は　':express?'試験特急　':'各停試験　')+station.name,(inside?'NEXT  ':express?'EXP TEST  ':'LOCAL TEST  ')+station.en.toUpperCase()];
   // Transit Studio rail.js board, scriptable destination canvas.
   ctx.fillStyle='#19201f';ctx.fillRect(0,0,cn.width,cn.height);
   ctx.fillStyle=inside?'#ff835d':livery?'#ffc781':'#f6d981';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='600 63px "Yu Gothic", sans-serif';ctx.fillText(lines[0],256,45,494);
   ctx.font='500 28px sans-serif';ctx.fillText(lines[1],256,100,482);
   map.needsUpdate=true;
 }
 for(const m of model.tail){m.emissive.setHex(0xff1406);m.emissiveIntensity=head?0:1.9}
}
// Join the existing Studio rear vestibule on both cars. Its framing runs
// from z=10.46 to 10.6465. The two body ends rotate independently so bridge
// the rear diaphragms by their actual world corners even through the turnouts.
let link;
function bellows(a,b){
 if(!link){
   const rubber=a.children.find(o=>o.material?.name==='Rubber').material;
   const material=rubber.clone();material.side=T.DoubleSide;material.flatShading=true;
   const geometry=new T.BufferGeometry(),index=[];
   for(let ring=0;ring<8;ring++)for(let i=0;i<4;i++){
     const n=ring*4+i,j=ring*4+(i+1)%4;
     index.push(n,j,n+4,n+4,j,j+4)
   }
   const xyz=new T.BufferAttribute(new Float32Array(9*4*3),3).setUsage(T.DynamicDrawUsage);
   geometry.setIndex(index);geometry.setAttribute('position',xyz);
   geometry.boundingSphere=new T.Sphere(new T.Vector3(),2);
   link=new T.Mesh(geometry,material);link.name='Rail20_Diaphragm';a.parent.add(link)
 }
 const xyz=link.geometry.attributes.position;
 link.visible=true;
 link.position.addVectors(a.position,b.position).multiplyScalar(.5);
 link.position.y+=2;
 for(let i=0;i<4;i++){
   const x=i===0||i===3?-.541:.541,y=i<2?1.146:3.046;
   front.set(x,y,10.615).applyQuaternion(a.quaternion).add(a.position).sub(link.position);
   rear.set(-x,y,10.615).applyQuaternion(b.quaternion).add(b.position).sub(link.position);
   for(let j=0;j<=8;j++){
     const p=j/8,k=j%2?1.042:1;
     xyz.setXYZ(j*4+i,k*(front.x*(1-p)+rear.x*p),k*(front.y*(1-p)+rear.y*p),k*(front.z*(1-p)+rear.z*p))
   }
 }
 xyz.needsUpdate=true
}
const seatedAxis=new T.Vector3();
// Door and passenger positions use the same articulated car frame as the Studio rig.
function doorway(car,z,x){
 const node=car.model.root;
 return new T.Vector3(x,2.61,z).applyQuaternion(node.quaternion).add(node.position)
}
function boarding(){
 if(!visible||viewing||S.air||S.drive||S.cab||state?.stop<0||state?.doors<.98||state?.left<2)return null;
 for(const [i,car] of cars.entries()){
   for(const z of car.model.meta.doorCentres){
     const p=doorway(car,z,i?-2.55:2.55);
     if(Math.hypot(S.x-p.x,S.z-p.z)<1.32&&Math.abs(S.h+roadElevation(S.x,S.z)-p.y)<1.15)return {i,z}
   }
 }
 return null
}
function focusDoor(i,z){
 const car=cars[i],side=i?-1:1,p=doorway(car,z,side*3.2),b=doorway(car,z,0);
 Mobility17.stop();
 pose(p.x,p.y-roadElevation(p.x,p.z),p.z,b.x,b.y-roadElevation(b.x,b.z),b.z);
 S.v=0;dirty=freeMoved=true
}
function alight(){
 if(!viewing||state.stop<0||state.doors<.98||state.left<1.5)return false;
 seated=false;leaving=true;held.clear();return true
}
function action(){
 if(!viewing){
   const enter=boarding();
   if(!enter)return false;
   lead=enter.i;aisle=enter.z;seated=leaving=false;sit=0;
   Mobility17.stop();held.clear();viewing=true;step(0);followCab(true);
   if(aisle<0)S.yaw+=Math.PI;
   return true
 }
 if(Math.abs(aisle)>6.62)return alight();
 leaving=false;seated=!seated;
 if(seated)aisle=-6.12+Math.max(0,Math.min(13,Math.round((aisle+6.12)/.96)))*.96;
 return true
}
function walk(dt){
 if(!viewing||seated||sit>.06)return;
 const side=aisle<0?-1:1;
 if(leaving){
   if(state.stop<0||state.doors<.98){leaving=false;return}
   const door=cars[lead].model.meta.doorCentres[side<0?0:1];
   aisle+=T.MathUtils.clamp(door-aisle,-2*dt,2*dt);
   if(Math.abs(door-aisle)<.01){
     viewing=leaving=false;held.clear();focusDoor(lead,door);refresh(true,true)
   }
 }else{
   const up=held.has('KeyW')||held.has('ArrowUp'),down=held.has('KeyS')||held.has('ArrowDown');
   const axis=front.set(0,0,1).applyQuaternion(cars[lead].model.root.quaternion);
   const sign=axis.x*Math.cos(S.yaw)+axis.z*Math.sin(S.yaw)>=0?1:-1;
   aisle=T.MathUtils.clamp(aisle+(Number(up)-Number(down))*sign*dt*1.55,-7.06,7.22)
 }
}
function followCab(first,dt=0){
 const model=cars[lead].model,root=model.root,c=model.meta.cameras;
 // Same seating ease as Seats19R2 / Nambu app/avatar.js. Move sideways
 // at row seven rather than cutting through the pair of seats in front.
 const ease=1-Math.exp(-dt*7);
 sit=T.MathUtils.lerp(sit,seated?1:0,ease);
 if(sit>.982&&seated)sit=1;
 if(sit<.018&&!seated)sit=0;
 const [x,y]=c.passenger,z=aisle;
 eye.set(T.MathUtils.lerp(c.aisle[0],x,sit),T.MathUtils.lerp(c.aisle[1],y,sit),z)
   .applyQuaternion(root.quaternion).add(root.position);
 seatedAxis.fromArray(model.meta.passengerLook).sub(front.fromArray(c.passenger)).normalize();
 look.fromArray(c.aisleReverseLook).sub(front.fromArray(c.aisleReverse)).normalize()
   .lerp(seatedAxis,sit).applyQuaternion(root.quaternion).add(eye);
 const yaw=Math.atan2(look.z-eye.z,look.x-eye.x);
 const pitch=Math.atan2(look.y-eye.y,Math.hypot(look.x-eye.x,look.z-eye.z));
 if(first){
   pose(eye.x,eye.y-roadElevation(eye.x,eye.z),eye.z,look.x,look.y-roadElevation(eye.x,eye.z),look.z);
 }else{
   const diff=yaw-followCab.yaw;
   S.yaw+=Math.atan2(Math.sin(diff),Math.cos(diff));
   S.pitch=T.MathUtils.clamp(S.pitch+pitch-followCab.pitch,-1.45,1.42);
   S.x=eye.x;S.z=eye.z;S.h=eye.y-roadElevation(eye.x,eye.z);
 }
 followCab.yaw=yaw;followCab.pitch=pitch;
}
function step(dt){
 if(!ready())return;
 t=(t+dt)%plan.period;
 if(!viewing&&skip>0&&(skip-=dt)>0)return;
 state=plan.at(t);
 const {p:[x,,z]}=route.at(state.s),distance=viewing?0:Math.hypot(S.x-x,S.z-z);
 const yaw=S.yaw+S.look;
 const behind=distance>175&&!S.air&&!S.drive&&
   (x-S.x)*Math.cos(yaw)+(z-S.z)*Math.sin(yaw)<-.6*distance;
 if(link&&distance>145)link.visible=false;
 if(distance>825||behind){
   if(visible)for(const c of cars)c.model.root.visible=false;
   visible=false;
   skip=behind?0:(distance>1400?.35:.12);
   return
 }
 visible=true;
 const first=state.dir>0?0:1;
 for(const [i,car] of cars.entries()){
   const detail=viewing?i===lead:(distance<(car.near&&car.model===car.near?82:64)&&!low);
   const model=detail?(car.near??=prepare(false,i)):(car.far??=prepare(true,i));
   if(car.model!==model&&car.model)car.model.root.visible=false;
   car.model=model;model.root.visible=true;
 }
 place(route,state.s);
 if(distance<=145)bellows(cars[0].model.root,cars[1].model.root);
 // Always pose the clone before the shared source. Keep cars smooth even
 // when axle, headlight and door updates are throttled at long range.
 animationWait-=dt;
 const animate=distance<240||dt===0||animationWait<=0;
 if(animate)animationWait=.1;
 for(let i=1;animate&&i>=0;--i){
   const car=cars[i],head=i===first;
   car.model.update({distance:(state.s-route.stations[0].s)*(i?-1:1),steer:car.steer,
     platformSide:i?-1:1,doors:state.doors,livery,lights:head,destination:0});
   signs(car.model,head)
 }
 if(viewing){walk(dt);if(viewing)followCab(false,dt);dirty=freeMoved=true}
 if(distance<400)dirty=true
 Studio20.sound('rail',x,z,state.v,state.doors);
}
function platform(i){
 const station=route.stations[i],s=station.s+(i===3?-1:1)*28;
 const {p:[x,y,z],u:[dx,dz]}=route.at(s);
 const offset=[3.84,4.22,3.84,3.66][i];
 const X=x-dz*offset,Z=z+dx*offset;
 const [a,h,b]=route.at(station.s+(i===3?-1:1)*18).p;
 const g=roadElevation(X,Z);
 S.area=station.place;S.air=false;S.cab=false;S.drive=false;
 Mobility17.stop();
 pose(X,y+2.61-g,Z,a,h+2.14-g,b);
}
function leave(){
 held.clear();leaving=false;
 if(!viewing)return;
 viewing=false;
 const d=station=>Math.abs(station.s-state.s);
 const nearest=route.stations.reduce((best,item)=>d(best)<d(item)?best:item);
 platform(route.stations.indexOf(nearest));
 refresh(true,true)
}
function visit(id){
 if(!ready())return;
 const station=({railNishi:0,railHaku:1,railSatsu:3})[id]??2;
 viewing=false;livery=Number(id==='railOld');aisle=-.466;leaving=false;held.clear();
 express=id==='railFast';plan=diagram(route,express);
 jump(route.stations[station].place,false,true);
 t=plan.moveTo(station);
 platform(station);skip=0;step(0);
 if(id==='railBoard'||id==='railFast')focusDoor(0,7.22);
 if(id==='railCab'||id==='railSeat'){
   lead=0;viewing=true;seated=id==='railSeat';sit=Number(seated);
   followCab(true)
 }
 refresh(true,true);
}
function status(){
 if(!state)return {visible:false};
 return {visible,express,aisle,leaving,left:state.left,following:viewing,seated:viewing&&seated,livery,model:'KiHa261-1200',station:route.stations[state.stop]?.name||'',
    next:route.stations[state.next]?.name||'',speed:state.v,doors:state.doors,s:state.s,dir:state.dir,
    cars:visible?cars.map(c=>({position:c.model.root.position.toArray(),detail:c.model===c.near})):[]};
}
function departure(){
 if(!visible||state?.stop!==2)return null;
 const dest=route.stations[state.dir>0?3:0],sec=Math.ceil(state.left);
 return {key:[express,state.dir,sec].join('/'),to:dest.name,en:dest.en.toUpperCase(),track:state.dir>0?1:4,
   remaining:'0:'+String(sec).padStart(2,'0'),express}
}
function prime(){
 if(!ready())return;
 step(0);
 for(let i=0;i<cars.length;i++)cars[i].far??=prepare(true,i)
}
return {choices,step,departure,held,boarding,alight,visit,leave,action,prime,status,following:follow};
})();
