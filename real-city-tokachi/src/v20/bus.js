// Tokachi Bus 1601 · a non-revenue test loop. Metres in the Tokachi OSM frame.
// 161647446 → 1445380361 → 24275147 → 174716923 → 1371933860 →
// 1445380359 → 1354881037 → 1445380361/2 → 161647446. Left lane.
// The successive stop offsets are retained on straight sections, never turns.
const Bus20=(()=>{
 const nodes=[
  [291.1,157.15,0],[338.2,153.5,12],[332.25,92.5,2],[320.14,-37.1,13],
  [457.7,-50.55,15],[470.3,81.15,14],[335.8,94.12,13],[348.55,221.96,9],
  [336,234.52,7],[267.7,185.4,8],[266.2,166.4,7],[269.1,162.1,3],[277.4,158.9,3]
 ];
 const stopNames=['帯広駅バスターミナル','駅前北・試験停留所','国道236号・試験停留所','駅前東・試験停留所'];
 const offset=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
 const pts=[];
 let length=0;
 function add(...p){
   if(pts.length)length+=dst(pts.at(-1),p);
   pts.push([p[0],p[1],length])
 }
 for(let i=0;i<nodes.length;i++){
   const here=nodes[i],a=nodes[(i+nodes.length-1)%nodes.length],b=nodes[(i+1)%nodes.length];
   if(!here[2]){add(here[0],here[1]);continue}
   const edge=p=>offset(here,p,min(.48,here[2]/dst(here,p)));
   const u=edge(a),v=edge(b);
   for(let j=0;j<=16;j++){const t=j/16;add(...offset(offset(u,here,t),offset(here,v,t),t))}
 }
 add(...nodes[0]);
 function along(d){
   d=(d%length+length)%length;
   let a=0,b=pts.length-1;
   while(b>a+1){let k=(a+b)>>1;if(pts[k][2]<=d)a=k;else b=k}
   return offset(pts[a],pts[b],(d-pts[a][2])/(pts[b][2]-pts[a][2]))
 }
 function course(d){const a=along(d-3),b=along(d+3);return atan2(b[1]-a[1],b[0]-a[0])}
 const stops=[[291.1,157.15],[326.36,29],[463,-.1],[344,181]].map(([x,z])=>{
   let best=Infinity,at=0;
   for(let i=0;i<length;i+=.1){const p=along(i),d=hypot(x-p[0],z-p[1]);if(d<best){best=d;at=i}}
   return at
 });
 const ride=TransitBusRide(),held=new Set(),p=new T.Vector3();
 const sides=[
   ['southBus','南口・駅前道路',100,282, .666],
   ['bus38','国道38号・柏林台',-2845,-1035.6,-.094],
   ['busShira','白樺通',-4150,206.2,-.103],
   ['busYayoi','弥生通',-389,2380.85,-.098]
 ];
 // Reuse a single low-detail Studio unit for the nearest non-boarding scene.
 const choices=[['bus','帯広駅から乗る'],['busFront','1601号車を眺める'],...sides.map(e=>e.slice(0,2))];
 let hi,lo,unit,other,cabin,route=0,clock=1.4,forceHi=false;
 let at=0,motion=null,dir=0,walkZ=0,seat=null,standing=false,press=0,button="";
 let time=0,visual=0,readyToExit=false,linger=0;
 let seatEase=1;
 const onboard=()=>ride.state.passenger!=='outside';
 const parked=()=>motion?.atStop&&motion.local<6.2;
 const toWorld=(v)=>cabin.toMap(0,new T.Vector3(...v));
 function sample(i){
   const k=i%4,next=stops[k+1]??length;
   const a=ride.motion(clock,2*(next-stops[k]));
   return {...a,index:i,distance:stops[k]+a.distance}
 }
 function forward(d,amt){return Math.atan2(Math.sin(course(d+amt)-course(d)),Math.cos(course(d+amt)-course(d)))}
 let shadow;
 function contact(u){
   if(!shadow){
     const cn=document.createElement('canvas');cn.width=80;cn.height=256;
     const cx=cn.getContext('2d');cx.filter='blur(6px)';cx.fillStyle='#130e0b91';cx.fillRect(12,15,56,226);
     shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(cn),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
   }
   const patch=new T.Mesh(new T.PlaneGeometry(3.8,12.7),shadow);
   patch.rotation.x=-pi/2;patch.position.y=.025;u.root.add(patch);
   return u
 }
 function signal(u){
   contact(u);
   // Separate the factory's paired LED material by its authored lateral sign.
   const lamps=[];
   u.root.traverse(o=>{
     if(!o.isMesh||Array.isArray(o.material))return;
     const m=o.material;
     if(m.name==='Tail_Lamps')u.brake=m;
     if(m.name!=='Indicator')return;
     const a=m.clone(),b=m.clone(),g=o.geometry.clone(),idx=g.index;
     if(!idx)return;
     const l=[],r=[];
     for(let i=0;i<idx.count;i+=3){
       const j=idx.getX(i);
       (g.attributes.position.getX(j)<0?l:r).push(j,idx.getX(i+1),idx.getX(i+2))
     }
     g.setIndex(l.concat(r));g.clearGroups();g.addGroup(0,l.length,0);g.addGroup(l.length,r.length,1);
     o.geometry=g;o.material=[a,b];a.emissive.setHex(0xff8b0e);b.emissive.copy(a.emissive);
     lamps.push([a,b])
   });
   u.flash=(turn,braking)=>{
     for(const [a,b] of lamps){
       a.emissiveIntensity=turn<0?2.1:0;b.emissiveIntensity=turn>0?2.1:0
     }
     if(u.brake)u.brake.emissiveIntensity=braking?2.3:.22
   };
   return u
 }
 function place(root,x,z,yaw){
   const u=cos(yaw)*3,v=sin(yaw)*3;
   const a=roadElevation(x-u,z-v),b=roadElevation(x+u,z+v);
   root.position.set(x,roadElevation(x,z)+.102,z);
   root.rotation.set(atan2(b-a,6),-pi/2-yaw,0,'YXZ');
   root.updateMatrix()
 }
 function stopSide(){
   if(!unit||onboard()||!parked()||S.air||S.cab||S.drive||Hall16.active||Seats19R2.active)return false;
   const loc=cabin.toLocal(0,p.set(S.x,S.h+roadElevation(S.x,S.z),S.z));
   return loc.x<-.91&&loc.x> -4.9&&abs(loc.z-.59)<2.6&&abs(loc.y-1.63)<1
 }
 function locate(v){
   S.x=v.x;S.z=v.z;S.h=v.y-roadElevation(v.x,v.z);S.v=0;
   S.cab=S.air=S.drive=false;freeMoved=true;dirty=true
 }
 function chairFor(z){
   const seats=unit.meta.layout.seats;
   let result,best=1.07;
   const face=sin(S.yaw-dir);
   for(const a of seats){
     if(!a.usable||a.position[2]< -2.5||abs(a.position[0])>.9&&a.position[2]<4.9)continue;
     const gap=abs(a.eye[2]-z)+(face*a.eye[0]<-.12?.16:0)+.06*abs(a.eye[0]);
     if(gap<best){best=gap;result=a}
   }
   return result
 }
 function toggleSeat(){
   if(ride.state.passenger!=='seated')return;
   if(standing){
     const next=chairFor(walkZ);
     if(!next){notify('座席の横まで通路を移動してください');return}
     seat=next;S.yaw=dir;S.pitch=-.075
   }else walkZ=clamp(seat.eye[2],-3.86,4.47);
   standing=!standing;held.clear()
 }
 function push(e){
   if(!onboard()||!unit||e.button!==0)return;
   const ray=new T.Raycaster(),rect=dom.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
   ray.far=2.3;
   for(const hit of ray.intersectObject(unit.root)){
     for(let o=hit.object;o;o=o.parent)if(o.userData.role==='stopRequest'){request(o.name);return}
     if(!hit.object.material?.transparent)break
   }
 }
 function request(name=''){
   if(ride.request()){
     press=.33;button=name;Studio20.bell();notify('降車を受け付けました　次の停留所で前扉が開きます')
   }
 }
 function safeCurb(){
   for(const x of [-2.46,-2.1,-2.85,-3.18]){
     const foot=toWorld([x,0,-4.84]),y=roadElevation(foot.x,foot.z);
     if(abs(y-foot.y)>.48||!Mobility17.canStand(foot.x,y,foot.z))continue;
     return [x,1.61+y-foot.y,-4.84]
   }
   return null
 }
 function action(){
   const r=ride.state;
   if(stopSide()){
     const layout=unit.meta.layout;
     const start=cabin.toLocal(0,p.set(S.x,S.h+roadElevation(S.x,S.z),S.z)).clone();
     if(ride.start(false,{...layout,boardPath:[start.toArray(),...layout.boardPath.slice(1)]})){
       keys.clear();Mobility17.stop();Seats19R2.reset();held.clear();
       standing=false;seat=layout.seats.find(o=>o.id===layout.boardingSeat);
       linger=0;seatEase=1;readyToExit=false;clock=4.4;S.pitch=-.07
     }
   }else if(r.passenger==='seated'){
     if(readyToExit&&r.frontDoor>.96){
       const layout=unit.meta.layout;
       const from=cabin.toLocal(0,p.set(S.x,S.h+roadElevation(S.x,S.z),S.z)).clone();
       const join=layout.exitPath[3],path=[from.toArray(),[-.02,from.y,from.z]];
       for(let z=from.z-.15;z>join[2];z-=.15)path.push([-.02,floor(z)+1.53,z]);
       const curb=safeCurb();
       if(!curb){notify("降車先が塞がれています。再操作で確認してください");return}
       const out=layout.exitPath.slice(from.z< -2.4?5:3,-1).concat([curb]);
       if(ride.start(true,{...layout,exitPath:[...path,...out]}))held.clear()
     }else toggleSeat()
   }
 }
 function floor(z){
   let h=.35;
   for(const a of unit.meta.layout.floorProfile)h+=(a.y-h)*T.MathUtils.smoothstep(z,a.z-.15,a.z+.15);
   return h
 }
 function passenger(dt,turn){
   if(ride.walking){
     const v=ride.pose(dt,unit.root,unit.meta.layout);
     if(!v)return;
     locate(v.eye);
     const target=atan2(v.aim.z-v.eye.z,v.aim.x-v.eye.x);
     S.yaw+=atan2(sin(target-S.yaw),cos(target-S.yaw))*(1-Math.exp(-dt*10));
     if(v.done){
       S.pitch=-.06;
       if(v.exit){readyToExit=false;clock=4.3;S.yaw=dir-pi/2;Mobility17.stop();notify('降車しました　徒歩で移動できます')}
       else{S.yaw=dir;walkZ=seat.eye[2];notify('着席しました　B で次の停留所を予約')}
       sync()
     }
     return
   }
   if(!seat||!onboard())return;
   S.yaw+=turn;
   const move=Number(held.has('KeyW'))-Number(held.has('KeyS'));
   if(standing&&move)walkZ=clamp(walkZ-move*dt*1.45*cos(S.yaw-dir),-3.86,4.47);
   // The same Nambu Avatar.update exponential response as Seats19R2.
   const ease = 1 - Math.exp(-dt * 7);
   seatEase=mix(seatEase,standing?0:1,ease);
   const eye=seat.eye,z=mix(walkZ,eye[2],seatEase);
   locate(toWorld([mix(-.022,eye[0],seatEase),mix(floor(walkZ)+1.53,eye[1],seatEase),z]))
 }

 function service(i){
   return {routeNumber:'試',via:['駅前北','国道236号'],destination:'駅前試験循環',destinationEn:'TEST LOOP',currentStop:stopNames[i%4],nextStop:stopNames[(i+1)%4]}
 }
 function outposts(dt){
   const a=sides.find(a=>hypot(S.x-a[2],S.z-a[3])<125);
   if(!a){if(other)other.root.visible=false;return}
   const [id,label,x,z,yaw]=a;
   if(!other)other=contact(Studio20.make('bus',true));
   if(other.offsite!==id||!other.root.visible){
     other.offsite=id;other.root.visible=true;
     place(other.root,x,z,yaw);
     other.update({lights:true,busService:{...service(0),via:['回送','試験'],destination:'回送',destinationEn:'NOT IN SERVICE'}});
     dirty=true
   }
 }
 function step(dt,t){
   time=t;
   outposts(dt);
   const aboard=onboard();
   if(!aboard&&hypot(S.x-360,S.z-105)>465){
     if(unit)unit.root.visible=false;
     unit=null;forceHi=false;linger=0;return
   }
   motion=sample(route);
   if(linger>0&&!aboard)linger-=dt;
   else if(!ride.hold(motion)){
     clock+=dt;
     if(clock>=motion.period){clock-=motion.period;route++}
     motion=sample(route)
   }
   at=motion.distance;
   const [x,z]=along(at),d=hypot(S.x-x,S.z-z);
   if(!aboard&&d>265){if(unit)unit.root.visible=false;unit=null;forceHi=false;return}
   if(unit?.root.visible&&d>115&&(visual+=dt)<.085)return;
   dt+=max(0,visual-dt);visual=0;
   if(d>76&&!aboard)forceHi=false;
   const next=aboard||forceHi||d<(unit===hi?57:39)
      ? hi??=signal(Studio20.make('bus',false)) : lo??=signal(Studio20.make('bus',true));
   if(next!==unit){
     if(unit)unit.root.visible=false;
     unit=next;cabin=new VehicleCabin20(world,unit.root)
   }
   unit.root.visible=true;
   const yaw=course(at),change=atan2(sin(yaw-dir),cos(yaw-dir));
   dir=yaw;
   place(unit.root,x,z,dir);
   ride.tick(dt,motion,true,false,0);
   const r=ride.state,steer=forward(at,6),turn=motion.atStop?-1:forward(at,17);
   readyToExit=motion.atStop&&r.requested!==null&&route>=r.requested;
   press-=dt;
   unit.update({time:t,pressedStopButton:press>0?button:"",speed:motion.speed,distance:at,steer:clamp(-steer,-.55,.55),lights:true,
     busService:service(route),frontDoor:r.frontDoor,middleDoor:r.middleDoor,stopRequested:r.stopRequested});
   unit.flash(t%1<.54&&abs(turn)>.19?Math.sign(turn):0,motion.atStop||motion.phase==='減速');
   Studio20.sound('bus',x,z,motion.speed,max(r.middleDoor,r.frontDoor));
   if(aboard)passenger(dt,change);
   dirty=true
 }
 function leave(){
   if(onboard()||linger>0){ride.reset();seat=null;standing=false;readyToExit=false;linger=0}
   forceHi=false;held.clear()
 }
 function visit(id){
   S.cab=false;jump(0,false,true);
   const a=sides.find(e=>e[0]===id);
   if(!a){
     ride.reset();route=0;clock=1.4;linger=23;forceHi=true;
     pose(291,1.6,154,291,1.6,157);
     step(0,time);
     ride.tick(1,motion,true,false,0);
     const front=id==='busFront';
     const v=toWorld(front?[-4.28,1.52,-10.65]:[-3.75,1.6,.59]),w=toWorld(front?[0,1.49,-.45]:[-.87,1.47,.35]);
     pose(v.x,v.y-roadElevation(v.x,v.z),v.z,w.x,w.y-roadElevation(w.x,w.z),w.z)
   }else{
     const [,,x,z,yaw]=a;
     pose(x+11*cos(yaw)+7*sin(yaw),1.66,z+11*sin(yaw)-7*cos(yaw),x,1.32,z)
   }
   freeMoved=true;refresh(true,true)
 }
 function guard(x,z){
   if(S.air||S.drive||S.cab||!unit||onboard()||!motion.atStop||S.h>3.1)return;
   const q=cabin.toLocal(0,p.set(S.x,S.h+roadElevation(S.x,S.z),S.z));
   if(abs(q.x)<1.39&&abs(q.z)<5.8){
     const r=cabin.toLocal(0,p.set(x,S.h+roadElevation(x,z),z));
     if(abs(r.x)>=1.39||abs(r.z)>=5.8){S.x=x;S.z=z}
   }
 }
 function status(){
   const r=ride.state;
   return {near:stopSide(),visible:!!unit,other:other?.root.visible?other.offsite:null,
     passenger:r.passenger,seat:seat?.id,standing,walkZ,ready:readyToExit,requested:r.requested,
     front:r.frontDoor,mid:r.middleDoor,stop:route,current:stopNames[route%4],next:stopNames[(route+1)%4],
     speed:motion?.speed,at,phase:motion?.phase,position:unit?.root.position.toArray(),length,stops}
 }
 return {visit,step,leave,push,status,choices,onboard,action,request,held,guard,stopSide}
})();
