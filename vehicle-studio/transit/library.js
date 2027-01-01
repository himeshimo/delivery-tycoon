'use strict';
(()=>{
 const T=THREE,$=id=>document.getElementById(id),canvas=$('viewport');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 const world=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.055,16000);
 world.background=new T.Color(0xccdbdf);world.fog=new T.FogExp2(0xccdbdf,.0008);
 const hemi=new T.HemisphereLight(0xf3f8ff,0x998d79,.78),sun=new T.DirectionalLight(0xffe7c5,2.35);
 const sunOffset=new T.Vector3(-29,42,-31);
 sun.position.copy(sunOffset);world.add(hemi,sun,sun.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{near:.5,far:160,left:-35,right:35,top:35,bottom:-35});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00015;sun.shadow.normalBias=.018;
 const sky=TransitLighting(renderer,world);
 let shadowAge=1,shadowPosition=new T.Vector3(Infinity,Infinity,Infinity),shadowDoors=-1;
 const saloonLights=Array.from({length:3},()=>new T.PointLight(0xfff0d8,0,5,2));
 world.add(...saloonLights);
 const cache=new Map(),grounds=new Map(),routeFor=TransitGrounds.track;
 const pos=new T.Vector3(),aim=new T.Vector3(),eye=new T.Vector3(),point=new T.Vector3(),look=new T.Vector3();
 let mode='bus',vehicle,route,view='outside',low=false,run=false,manualDoor=false,night=false,paint=0,dest=0,paired=false,second=null;
 const trailers=new Map(),ride=TransitBusRide();let walkPose=null,pressedButton='',pressUntil=0;
 let time=0,distance=0,velocity=0,doors=0,phase='',angle=-.95,elev=.24,zoom=1,pan=0,tilt=0,last=performance.now(),lastStatus=0,frames=[],boarding=0,boardStart=null;
 const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=128;
 const context=contactCanvas.getContext('2d'),gradient=context.createRadialGradient(64,64,8,64,64,64);
 gradient.addColorStop(0,'rgba(16,27,26,.76)');gradient.addColorStop(.68,'rgba(16,27,26,.45)');gradient.addColorStop(1,'rgba(16,27,26,0)');
 context.fillStyle=gradient;context.fillRect(0,0,128,128);
 const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(contactCanvas),transparent:true,depthWrite:false}));
 contact.rotation.x=-Math.PI/2;world.add(contact);
 const variants={bus:'',air:'',rail:''};
 const choices={bus:[['','十勝バス 1601'],...Object.entries(TransitFleet.buses).map(([id,s])=>[id,s.name+' '+s.number])],air:[['','AIRDO 737-700'],['jal','JAL 737-800'],['ana','ANA 737-800']],rail:[['','キハ261系1000番台']]};
 const formationCache=new Map();
 let consist=[];
 function removeConsist(){for(const car of consist)world.remove(car.root);consist=[]}
 function buildConsist(){
  removeConsist();
  if(!formationCache.has(low))formationCache.set(low,TransitFleet.tokachiConsist.slice(1).map(car=>TransitModels.rail(low,car.kind)));
  consist=formationCache.get(low);for(const car of consist)world.add(car.root)
 }
 function getVehicle(key,level,variant=variants[key]){
  const id=[key,variant,level].join("/");if(!cache.has(id)){const obj=TransitModels[key](level,variant);obj.root.rotation.order='YXZ';cache.set(id,obj)}
  return cache.get(id)
 }
 function buttons(){
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  $('play').setAttribute('aria-pressed',String(run));$('play').textContent=run?'一時停止':'自動運行';
  $('light').setAttribute('aria-pressed',String(night));$('door').setAttribute('aria-pressed',String(manualDoor));
  $('door').disabled=run||velocity>.05;$('door').textContent=manualDoor?'扉を閉じる':'扉を開く';
  $('dest').textContent=dest?'行先 B':'行先 A';
 }
 function setView(v){
  if((v==='aisle'||v==='marking')&&!vehicle.meta.cameras[v])return;
  view=v;pan=tilt=0;boardStart=null;$('inspect').value=mode==='bus'&&vehicle.meta.layout.views[v]?v:'';
  camera.fov=v==='aisle'?(vehicle.meta.aisleFov||53):v==='marking'?(vehicle.meta.markingFov||36):42;
  if(mode==='bus')camera.fov=vehicle.meta.layout.views[v]?.fov||(v==='passenger'?65:v==='driver'?65:camera.fov);
  camera.updateProjectionMatrix();buttons()
 }
 function select(key){
  const previous=mode;mode=key;pressedButton='';pressUntil=0;const legacy=key==='road';ride.reset();walkPose=null;$('bus-tools').hidden=key!=='bus';
  for(const id of ['scene','panel','note'])$(id).hidden=legacy;
  $('legacy').hidden=!legacy;
  if(legacy){if(!$('legacy').getAttribute('src'))$('legacy').src='index.html';buttons();return}
  $('fleet').replaceChildren(...choices[key].map(([id,name])=>new Option(name,id)));$('fleet').value=variants[key];$('fleet-choice').hidden=key==='rail';
  if(key==='bus')$('monitor-profile').value=variants.bus;
  removeConsist();formation.hidden=key!=='rail';formation.setAttribute('aria-pressed','false');
  if(previous==='road')$('legacy').removeAttribute('src');
  if(vehicle)world.remove(vehicle.root);
  if(second)world.remove(second.root);second=null;paired=false;
  for(const ground of grounds.values())ground.visible=false;
  if(!grounds.has(key)){const ground=TransitGrounds.build(key);ground.traverse(o=>{if(o.isMesh)o.receiveShadow=true});grounds.set(key,ground);world.add(ground)}
  grounds.get(key).visible=true;
  shadowDoors=-1;vehicle=getVehicle(key,low);world.add(vehicle.root);
  const air=key==='air';camera.far=air?20000:4000;camera.updateProjectionMatrix();world.fog.density=air?.00015:.0013;
  route=routeFor(key);time=distance=velocity=doors=0;run=manualDoor=false;paint=dest=0;
  const colors=vehicle.meta.liveries||vehicle.meta.liveryNames||['実車参考色','試験塗装'];
  $('paint').replaceChildren(...colors.map(label=>new Option(label)));$('paint').selectedIndex=0;angle=-.99;elev=.17;zoom=1;
  $('caption').textContent={bus:'BUS  /  '+(variants.bus||'tokachi').toUpperCase(),rail:'RAIL  /  HOKKAIDO',air:'AIR  /  OBIHIRO'}[key];$('name').textContent=vehicle.meta.name;
  $('ref').href='transit/'+key+'.md';
  document.querySelector('[data-view="platform"]').textContent=air?'展望デッキ':key==='rail'?'ホーム':'停留所';
  for(const v of ['driver','passenger'])document.querySelector('[data-view="'+v+'"]').hidden=air;
  for(const v of ['aisle','marking'])document.querySelector('[data-view="'+v+'"]').hidden=!vehicle.meta.cameras[v];
  $('door').hidden=$('dest').hidden=air;
  $('board').hidden=$('leave').hidden=air;$('pair').hidden=key!=='rail';$('pair').setAttribute('aria-pressed','false');$('seek').hidden=false;
  const front=key==='bus'&&TransitFleet.buses[variants.bus]?.frontEntry;board.textContent=key==='bus'?(front?'前扉から乗車':'中扉から乗車'):'乗車実演';leave.textContent=key==='bus'?(front?'中扉から降車':'前扉から降車'):'降車実演';
  setView('outside');resize();advance(0);render()
 }
 function reset(){time=distance=velocity=0;run=manualDoor=false;doors=0;boardStart=null;ride.reset();walkPose=null;if(mode==='bus')setView('platform');buttons()}
 function setLight(){night=!night;sky.apply(night);hemi.intensity=night?.25:.78;sun.intensity=night?.13:2.35;
  sun.color.set(night?0xc6ddff:0xffe7c5);renderer.toneMappingExposure=night?1.12:1.04;shadowDoors=-1;world.background.set(night?0x465467:0xccdbdf);world.fog.color.copy(world.background);buttons()}
 function damping(x,to,dt,max){return x+Math.sign(to-x)*Math.min(Math.abs(to-x),dt*max)}
 // Integrated cosine ramps start and finish at rest at the platform once per lap.
 function groundMotion(t){
  if(mode==='bus')return ride.motion(t,route.total);
  const hold=7,v=17,ramp=6,cruise=route.total/v-ramp,period=hold+ramp*2+cruise;
  const lap=Math.floor(t/period),local=t-lap*period,q=local-hold;
  let s=0,speed=0;
  if(q>0&&q<ramp){const a=Math.PI*q/ramp;speed=v*(1-Math.cos(a))/2;s=v*(q-ramp*Math.sin(a)/Math.PI)/2}
  else if(q>=ramp&&q<ramp+cruise){speed=v;s=v*(q-ramp/2)}
  else if(q>=ramp+cruise){const u=q-ramp-cruise,a=Math.PI*u/ramp;speed=v*(1+Math.cos(a))/2;s=v*(ramp/2+cruise+(u+ramp*Math.sin(a)/Math.PI)/2)}
  return {distance:s+lap*route.total,speed,door:local<hold?Math.min(1,local,hold-local):0,phase:local<hold?'停車・乗降':q<ramp?'発車':q<ramp+cruise?'走行':'減速'}
 }
 function railPose(s){
  const a=route.sample(s+7.2),b=route.sample(s-7.2);
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw:Math.atan2(b.x-a.x,b.z-a.z),curve:(a.curve+b.curve)/2}
 }
 function advance(dt){
  if(mode==='road')return;
  if(run){if(mode!=='bus')time+=dt;else{const m=groundMotion(time),d=ride.state;
   if(!ride.hold(m)&&!(m.atStop&&m.local>=6.9&&(d.frontDoor>.035||d.middleDoor>.035)))time+=dt}}
  walkPose=null;
  let pose,gear=1,steer=0;
  if(mode==='air'){pose=TransitFlight(time);velocity=pose.speed;distance=pose.distance;gear=pose.gear;phase=pose.phase}
  else{
   const m=groundMotion(time);distance=m.distance;velocity=m.speed;pose=mode==='rail'?railPose(distance):route.sample(distance);phase=m.phase;
  const target=run?m.door:manualDoor&&velocity<.05?1:0;
   doors=run?m.door:damping(doors,target,dt,1.6);
   if(mode==='bus'){ride.tick(dt,m,run,manualDoor,dest,TransitFleet.buses[variants.bus]);const d=ride.state;doors=Math.max(d.frontDoor,d.middleDoor)}
   steer=Math.atan((mode==='bus'?vehicle.meta.wheelbase:7.2)*pose.curve);
  }
  vehicle.root.position.set(pose.x,pose.y||0,pose.z);vehicle.root.rotation.set(pose.pitch||0,pose.yaw,pose.roll||0,'YXZ');
  const inputs={time,speed:velocity,distance,steer:-steer,doors,lights:night,livery:paint,destination:dest,gear,platformSide:-1};
  if(mode==='bus')Object.assign(inputs,ride.state,{pressedStopButton:performance.now()<pressUntil?pressedButton:''});
  if(mode==='bus'&&$('monitor-profile').value){
   const english={'帯広駅バスターミナル':'Obihiro Station','中札内':'Nakasatsunai','大樹コスモール前':'Taiki Cosmall','広尾営業所前':'Hiroo Depot'};
   inputs.busService={...inputs.busService,monitorProfile:$('monitor-profile').value,
    nextStopEn:english[inputs.busService.nextStop],clock:'12:'+String(Math.floor(time/60)%60).padStart(2,'0'),
    departureMinutes:ride.state.atStop?0:null,fares:[{ticket:1,amount:240},{ticket:2,amount:200},{ticket:3,amount:180}]};
  }
  vehicle.update(inputs);
  if(paired&&second){
   const tail=railPose(distance-vehicle.meta.length),h=vehicle.meta.length*.5;
   const linkX=pose.x+h*Math.sin(pose.yaw),linkZ=pose.z+h*Math.cos(pose.yaw);
   second.root.position.set(linkX+h*Math.sin(tail.yaw),0,linkZ+h*Math.cos(tail.yaw));
   second.root.rotation.y=tail.yaw+Math.PI;
   second.update({...inputs,distance:-distance,steer:Math.atan(7.2*tail.curve),platformSide:1})
  }
  let preceding=pose,along=distance,precedingHalf=vehicle.meta.length/2;
  consist.forEach((car,i)=>{
   const half=car.meta.length/2,reversed=TransitFleet.tokachiConsist[i+1].reverse;along-=precedingHalf+half;const tail=railPose(along);
   tail.x=preceding.x+precedingHalf*Math.sin(preceding.yaw)+half*Math.sin(tail.yaw);
   tail.z=preceding.z+precedingHalf*Math.cos(preceding.yaw)+half*Math.cos(tail.yaw);
   car.root.position.set(tail.x,0,tail.z);car.root.rotation.y=tail.yaw+(reversed?Math.PI:0);
   car.update({...inputs,distance:reversed?-distance:distance,steer:(reversed?1:-1)*Math.atan(7.2*tail.curve),platformSide:reversed?1:-1});preceding=tail;precedingHalf=half;
  });
  bridge.visible=mode==='air';if(bridge.visible)bridge.userData.place(time,pose,vehicle.meta);
  contact.position.set(pose.x,mode==='rail'?.015:.018,pose.z);contact.rotation.z=pose.yaw;
  contact.scale.set(vehicle.meta.width*1.65,vehicle.meta.length*1.22,1);contact.material.opacity=mode==='air'?Math.max(0,.86-(pose.y||0)/18):.85;
  vehicle.root.updateMatrixWorld(true);
  if(mode==='bus'&&ride.walking){walkPose=ride.pose(dt,vehicle.root,vehicle.meta.layout);if(walkPose?.done&&walkPose.exit&&view==='passenger')setView('platform')}
  const rail=mode==='rail';
  saloonLights.forEach((light,i)=>{
   light.intensity=mode==='air'?0:night?(rail?7:4.5):(rail?3.5:2);
   light.color.setHex(rail?0xffefd7:0xf3f7ff);
   light.distance=rail?6.5:4.3;
   light.position.set(0,rail?3.12:2.52,(i-1)*vehicle.meta.length*.285);
   vehicle.root.localToWorld(light.position)
  });
  shadowAge+=dt;
  if(shadowDoors<0||Math.abs(shadowDoors-doors)>.1||shadowAge>.08&&shadowPosition.distanceToSquared(vehicle.root.position)>.04){
   sun.target.position.copy(vehicle.root.position);sun.position.copy(vehicle.root.position).add(sunOffset);
   renderer.shadowMap.needsUpdate=true;shadowAge=0;shadowDoors=doors;shadowPosition.copy(vehicle.root.position)
  }
 }
 // Fit projected corners in both dimensions. A long bus viewed broadside fills
 // a wide window, while its roof and mirrors stay inside a narrow viewport.
 function overviewDistance(m,centreY){
  const sx=Math.sin(angle),cx=Math.cos(angle),se=Math.sin(elev),ce=Math.cos(elev);
  const yExtent=Math.tan(camera.fov*Math.PI/360)*.85,xExtent=yExtent*camera.aspect*.90;
  let radius=0;
  for(let i=0;i<8;i++){
   const x=(i&1?.5:-.5)*m.width,y=(i&2?m.height:0)-centreY,z=(i&4?.5:-.5)*m.length;
   const planar=x*sx-z*cx,depth=planar*ce+y*se;
   radius=Math.max(radius,depth+Math.abs(x*cx+z*sx)/xExtent,depth+Math.abs(y*ce-planar*se)/yExtent)
  }
  return radius
 }
 function render(){
  const m=vehicle.meta,r=vehicle.root,air=mode==='air',centreY=m.height*(air?.39:.49);
  r.localToWorld(aim.set(0,centreY,0));
  if(view==='outside'){
   const radius=overviewDistance(consist.length?{...m,length:m.length*4}:m,centreY)*zoom;
   r.localToWorld(pos.set(Math.sin(angle)*Math.cos(elev)*radius,centreY+Math.sin(elev)*radius,-Math.cos(angle)*Math.cos(elev)*radius));
   if(consist.length){const offset=point.copy(consist[2].root.position).sub(r.position).multiplyScalar(.5);pos.add(offset);aim.add(offset)}
   camera.position.copy(pos);camera.lookAt(aim)
  }else if(view==='platform'){
   pos.set(air?-123:mode==='rail'?-4:-4.6,air?12:mode==='rail'?2.53:1.77,air?155:-8);
   if(mode==='bus'&&ride.curb)pos.copy(ride.curb);
   camera.position.copy(pos);camera.lookAt(aim);
   camera.rotateY(pan);camera.rotateX(tilt)
  }else{
   const sample=mode==='bus'?m.layout.views[view]:null;
   const a=sample?.eye||m.cameras[view];eye.fromArray(a);r.localToWorld(eye);
   const direction=sample?sample.look:view==='passenger'?(m.passengerLook||m.cameras.passengerLook):m.cameras[view+'Look'];
   if(Array.isArray(direction))point.fromArray(direction);else point.set(a[0]-(view==='passenger'?.85:0),a[1]-.1,a[2]-3.4);
   r.localToWorld(point);
   if(boardStart){boarding=T.MathUtils.clamp((performance.now()-boardStart.started-700)/4200,0,1);
    const u=boarding*boarding*(3-2*boarding);boardStart.curve.getPointAt(u,eye);if(boarding===1){if(boardStart.exit)setView('platform');boardStart=null}}
   if(walkPose&&view==='passenger'){eye.copy(walkPose.eye);point.copy(walkPose.aim)}
   camera.position.copy(eye);camera.lookAt(point);camera.rotateY(pan);camera.rotateX(tilt)
  }
  renderer.render(world,camera)
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 const board=document.createElement('button');board.id='board';board.textContent='乗車実演';$('door').after(board);
 const leave=document.createElement('button');leave.id='leave';leave.textContent='降車実演';board.after(leave);
 const pair=document.createElement('button');pair.id='pair';pair.textContent='2両連結試験';$('reset').after(pair);
 const formation=document.createElement('button');formation.id='formation';formation.textContent='とかち 基本4両';pair.after(formation);
 formation.onclick=()=>{if(paired)pair.click();if(consist.length)removeConsist();else buildConsist();formation.setAttribute('aria-pressed',String(!!consist.length));advance(0);render()};
 const bridge=TransitFleet.createBridge();world.add(bridge);
 pair.onclick=()=>{removeConsist();formation.setAttribute('aria-pressed','false');shadowDoors=-1;paired=!paired;if(paired){if(!trailers.has(low))trailers.set(low,TransitModels.rail(low));second=trailers.get(low);world.add(second.root)}else{world.remove(second.root);second=null}pair.setAttribute('aria-pressed',String(paired));advance(0)};
 const seek=document.createElement('button');seek.id='seek';seek.textContent='次の運行区間';$('reset').after(seek);
 function walk(exit){if(mode==='bus'){if(ride.start(exit,vehicle.meta.layout)){manualDoor=false;setView('passenger')}return}if(velocity>.05||run)return;manualDoor=true;setView('passenger');
  const entry=new T.Vector3(-vehicle.meta.width/2,0,-vehicle.meta.length*.32);
  const anchor=mode==='bus'?(exit?'Alighting_Front':'Boarding_Middle'):(exit?'Boarding_Left_2':'Boarding_Left_1');
  const node=vehicle.root.getObjectByName(anchor);if(node)vehicle.root.worldToLocal(node.getWorldPosition(entry));
  const seat=new T.Vector3().fromArray(vehicle.meta.cameras.passenger),height=seat.y+.32;
  const pts=[new T.Vector3(-vehicle.meta.width/2-1.35,mode==='rail'?2.5:1.72,entry.z),new T.Vector3(-vehicle.meta.width/2,height,entry.z),new T.Vector3(0,height,entry.z),new T.Vector3(0,height,seat.z),seat];
  pts.forEach(p=>vehicle.root.localToWorld(p));if(exit)pts.reverse();
  boardStart={exit,curve:new T.CatmullRomCurve3(pts),started:performance.now()};boarding=0;buttons()}
 board.onclick=()=>walk(false);leave.onclick=()=>walk(true);
 seek.onclick=()=>{if(mode==='bus'&&(ride.walking||doors>.035||ride.hold(groundMotion(time))))return;const getPhase=mode==='air'?TransitFlight:groundMotion,old=getPhase(time).phase;let t=time;while(t<time+1200&&getPhase(t).phase===old)t+=.25;time=t;advance(0)};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>select(b.dataset.mode));
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
 $('fleet').onchange=e=>{variants[mode]=e.target.value;select(mode)};
 $('monitor-profile').onchange=()=>{if(mode==='bus'&&!ride.walking){setView('passenger');advance(0);render()}};
 $('inspect').onchange=e=>{if(e.target.value)setView(e.target.value)};
 function pressStop(id){
  if(!ride.request())return;
  if(!id){const eye=vehicle.meta.layout.views.seated.eye;
   const points=vehicle.meta.stopButtons;let best=0;
   points.forEach((p,i)=>{const d=q=>Math.hypot(q[0]-eye[0],q[1]-eye[1],q[2]-eye[2]);if(d(p)<d(points[best]))best=i});
   id='Stop_Request_'+String(best+1).padStart(2,'0')}
  pressedButton=id;pressUntil=performance.now()+260;
 }
 $('request-stop').onclick=()=>pressStop();$('bus-audio').onclick=e=>e.currentTarget.setAttribute('aria-pressed',String(ride.toggleAudio()));
 $('door').onclick=()=>{manualDoor=!manualDoor;buttons()};
 $('paint').onchange=e=>paint=e.target.selectedIndex;$('dest').onclick=()=>{dest=1-dest;buttons()};$('light').onclick=setLight;
 $('detail').onchange=e=>{
  low=!!e.target.selectedIndex;world.remove(vehicle.root);
  vehicle=getVehicle(mode,low);world.add(vehicle.root);
  if(consist.length)buildConsist();
  if(paired){world.remove(second.root);if(!trailers.has(low))trailers.set(low,TransitModels.rail(low));second=trailers.get(low);world.add(second.root)}
  shadowDoors=-1;advance(0);render()
 };$('play').onclick=()=>{run=!run;manualDoor=false;if(!run&&doors>.5)manualDoor=true;buttons()};$('reset').onclick=reset;
 let drag=null,origin=null;canvas.onpointerdown=e=>{origin=[e.clientX,e.clientY];drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;const dx=(e.clientX-drag[0])*.007,dy=(e.clientY-drag[1])*.007;drag=[e.clientX,e.clientY];if(view==='outside'){angle-=dx;elev=T.MathUtils.clamp(elev+dy,.025,1.45)}else{pan-=dx;tilt=T.MathUtils.clamp(tilt-dy,-1,1)}};
 canvas.onpointerup=e=>{if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<6&&mode==='bus'&&view!=='outside'){
   const b=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);
   const hit=ray.intersectObject(vehicle.root,true).find(h=>h.object.isMesh&&h.object.visible);
   for(let n=hit?.object;n;n=n.parent)if(n.userData.role==='stopRequest'){pressStop(n.name);break}
  }drag=origin=null};canvas.onpointercancel=()=>{drag=origin=null};canvas.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.38,4) };
 new ResizeObserver(resize).observe(canvas);
 function frame(now){requestAnimationFrame(frame);const ms=now-last;last=now;if(mode==='road'||document.hidden)return;
  frames.push(ms);if(frames.length>90)frames.shift();advance(Math.min(.12,ms/1000));render();
  $('board').disabled=$('leave').disabled=$('door').disabled=run||velocity>.05;
  if(mode==='bus'){const d=ride.state;board.disabled=!ride.canWalk(false);leave.disabled=!ride.canWalk(true);$('door').disabled=run||!d.atStop||ride.walking;seek.disabled=ride.walking||doors>.035||ride.hold(groundMotion(time));$('request-stop').disabled=d.passenger!=='seated'||d.stopRequested;
   const status=({outside:'停留所',boarding:'乗車中',seated:'着席',alighting:'降車中'})[d.passenger]+'　次は '+d.busService.nextStop+(d.stopRequested?'　● 次とまります':'');if($('ride-state').textContent!==status)$('ride-state').textContent=status;
  }else seek.disabled=false;
  if(now-lastStatus>350){lastStatus=now;const avg=frames.reduce((a,b)=>a+b,0)/frames.length;$('stats').textContent=(run?phase:time?'一時停止':'展示')+'　'+Math.round(velocity*3.6)+' km/h　'+Math.round(1000/avg)+' FPS'}
 }
 select('bus');window.TransitStudio={select,setView,getVehicle,renderer,world,camera,get state(){return {mode,view,low,run,time,distance,velocity,doors,phase,night,paint,dest,...(mode==='bus'?ride.state:{})}},get active(){return vehicle}};
 requestAnimationFrame(frame)
})();
