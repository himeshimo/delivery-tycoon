// Fixed furniture adapter. Original code sections from Himeyama/nambu-simulator
// af340cc3f68aa757d06a76080041c7ba3a898880 under author permission.
// See seats19r2/README.md for the source mapping and coordinate contract.
const Seats19R2=(()=>{
 const rows=new Map();
 let button,label,context,last,active=null;
 const EYES=1.61, SEAT=1.58-1.13; // Tokachi standing eye, Nambu cabin.js seat datum
 function register({id,title,origin:[x,z],yaw,count,pitch,floor,height,
                    base,valid,both=false,offset=0,clearance=.92}){
  const places=Array.from({length:count},(_,i)=>(i-(count-1)*.5)*pitch);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  rows.set(id,{id,title,x,z,c,s,yaw,floor,height,base,valid,both,offset,clearance,
   radius:Math.hypot(count*pitch*.5+.4,clearance+.7),rows:[{places}],
   point:(d,u)=>[x+d*s+u*c,z-d*c+u*s]});
  last=null;
 }

 // Nambu app/cabin.js. The row's local X points towards the seat back,
 // so the sign of X distinguishes the two faces of an island bench.
 const cabin={
  plan:row=>row,angle:row=>row.yaw,
  nearest(car, x, z, reach = 0.75) {
    let best = null;
    for (const { places } of this.plan(car).rows) for (const at of places) {
      const far = Math.abs(at - z);
      if (far < reach) { reach = far; best = { side: x < 0 ? -1 : 1, z: at }; }
    }
    return best;
  }
 };
 // app/walker.js Walker.pose, restricted to sitting. No straps, vehicle
 // movement or avatar orbit. Use the real chair depth and aisle clearance.
 class FixedWalker {
  constructor(row,x,z){
   this.cabin=cabin;
   this.ride={car:row,at:new T.Vector3(x,row.floor,z),pose:null,seat:null};
   this.sit=0;
  }
  pose(kind) {
    const { ride, cabin } = this;
    if (!ride) return;
    const seat = kind && cabin.nearest(ride.car, ride.at.x, ride.at.z);
    if (kind && !seat) return;
    if (!kind && ride.pose === "sit") ride.at.x = ride.seat.side * ride.car.clearance;
    ride.pose = kind;
    ride.seat = seat;
    if (!kind) return;
    const { side, z } = seat, out = cabin.angle(ride.car) + (side * Math.PI) / 2;
    ride.vx = ride.vz = ride.rise = 0;
    this.grounded = true;
    ride.at.set(side * ride.car.offset, ride.car.floor, z);
    this.face = out + Math.PI;
  }
  ease(dt){
   // app/avatar.js Avatar.update. Same time constant on both transitions.
   const seat=this.ride.seat,lerp=mix;
   const ease = 1 - Math.exp(-dt * 7);
   this.sit = lerp(this.sit, seat === null ? 0 : 1, ease);
   if(this.sit>.982&&seat)this.sit=1;
   if(this.sit<.018&&!seat)this.sit=0;
  }
 }
 function near(){
  if(S.drive||S.cab||S.air||Hall16.active)return null;
  if(last&&last.x===S.x&&last.z===S.z&&last.h===S.h)return last.choice;
  let choice=null,distance=Infinity;
  for(const row of rows.values()){
   const dx=S.x-row.x,dz=S.z-row.z;
   if(Math.abs(dx)>row.radius||Math.abs(dz)>row.radius||Math.abs(S.h-EYES-row.floor)>.4)continue;
   const x=dx*row.s-dz*row.c,z=dx*row.c+dz*row.s;
   if(!row.both&&x>=0||Math.abs(x)<Math.max(.33,row.clearance-.57)||Math.abs(x)>row.clearance+.66)continue;
   const seat=cabin.nearest(row,x,z,.57);
   if(!seat||row.valid&&!row.valid(S.x,S.z))continue;
   const d=Math.hypot(x-seat.side*row.offset,z-seat.z);
   if(d<distance){choice={row,x,z};distance=d}
  }
  last={x:S.x,z:S.z,h:S.h,choice};
  return choice
 }
 function safe(row,[x,z]){
  if(row.valid)return row.valid(x,z);
  const y=ground(x,z)+row.floor;
  return Math.abs(y-roadElevation(x,z)-stationRamp12(x,z)-row.floor)<.35&&Mobility17.canStand(x,y,z)
 }
 function toggle(){
  if(modal()||Hall16.active)return;
  if(active){
   if(!active.ride.pose)return;
   const {car}=active.ride;
   if(!safe(car,active.aisle)){notify('前がふさがっています。少し待ってからお試しください');return}
   active.pose(null);
   const {x,z}=active.ride.at;
   active.from=car.point(x,z);
   // Allow a second press even while lowering the camera. Reverse from
   // the current position, rather than snapping sideways to the exit.
   if(active.sit>0){
    active.to=[active.from[0]+(S.x-active.from[0])/active.sit,
               active.from[1]+(S.z-active.from[1])/active.sit];
   }
  }else{
   const pick=near();
   if(!pick)return;
   const {row,x,z}=pick,walker=new FixedWalker(row,x,z);
   walker.pose('sit');
   const {at,seat}=walker.ride;
   walker.aisle=row.point(seat.side*row.clearance,at.z);
   if(!safe(row,walker.aisle)){notify('正面の通路が広い席をご利用ください');return}
   walker.to=row.point(at.x,at.z);
   walker.from=[S.x,S.z];
   walker.facing=Math.atan2(Math.sin(walker.face-S.yaw),Math.cos(walker.face-S.yaw));
   walker.tilt=-.052-S.pitch;
   active=walker;
   S.look=0;S.h=row.floor+EYES;
  }
  Mobility17.stop();keys.clear();dirty=freeMoved=true;
  show()
 }
 function reset(){
  if(active){
   [S.x,S.z]=active.aisle;
   active=null;
   Mobility17.stop();keys.clear();dirty=true
  }
  last=null;
  if(button)button.hidden=true
 }
 function key(e){
  if(e.code==='KeyE'){
   if(!e.repeat)toggle();
   e.preventDefault();return true
  }
  if(!active)return false;
  if(e.code.startsWith('Arrow')){keys.add(e.code);e.preventDefault();return true}
  if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)){e.preventDefault();return true}
  return false
 }
 function tick(dt){
  if(active){
   const w=active,t=w.sit;
   w.ease(dt);
   if(t!==w.sit){
    S.x=mix(w.from[0],w.to[0],w.sit);
    S.z=mix(w.from[1],w.to[1],w.sit);
    if(w.ride.pose){
     S.yaw+=w.facing*(w.sit-t);S.pitch+=w.tilt*(w.sit-t)
    }
    dirty=true
   }
   const turn=keys.has('ArrowRight')-keys.has('ArrowLeft');
   const tilt=keys.has('ArrowUp')-keys.has('ArrowDown');
   if(turn||tilt){
    S.yaw+=turn*dt*1.88;S.pitch=clamp(S.pitch+tilt*dt*1.08,-1.45,1.4);
    dirty=true
   }
   if(!w.ride.pose&&!w.sit)reset()
  }
  show()
 }
 function eyeOffset(){
  if(!active)return 0;
  const {base,height}=active.ride.car;
  const y=base??ground(S.x,S.z);
  // Walker's 35 cm lowering for a 45 cm seat, adjusted for the authored height.
  return active.sit*(height-SEAT-.35+y-roadElevation(S.x,S.z)-stationRamp12(S.x,S.z))
 }
 let shown;
 function show(){
  const row=active?active.ride.car:near()?.row;
  const next=!row||active&&!active.ride.pose?null:active||row;
  if(shown===next&&button.hidden===!next)return;
  shown=next;button.hidden=!next;
  if(!next)return;
  label.textContent=active?'立ち上がる':'座る';
  context.textContent=active?'右ドラッグ・矢印で見回す':row.title;
 }
 function controls(){
  button=document.createElement('button');
  button.id='seatAction';button.hidden=true;button.type='button';
  button.className='panel';button.setAttribute('aria-keyshortcuts','E');
  button.innerHTML='<kbd>E</kbd><b></b><span></span>';
  label=button.querySelector('b');context=button.querySelector('span');
  button.onclick=()=>{button.blur();toggle()};
  $('hud').append(button)
 }
 return {register,controls,reset,eyeOffset,tick,key,get active(){return !!active},
  status(){return {id:active?.ride.car.id??null,pose:active?.ride.pose??null,
    progress:active?.sit??0,offset:eyeOffset(),rows:rows.size,
    // Two faces sharing a backless slab are one seat, not two.
    seats:[...rows.values()].reduce((n,r)=>n+r.rows[0].places.length*(r.both&&r.offset?2:1),0),
    directions:[...rows.values()].reduce((n,r)=>n+r.rows[0].places.length*(r.both?2:1),0)}}};
})();
