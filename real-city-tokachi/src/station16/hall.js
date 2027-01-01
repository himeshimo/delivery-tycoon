// Obihiro concourse. Share the existing u,v frame, floor, ticket office and escalators.
// The turnstiles consume the same geometry metadata as the Nambu walker.
const Hall16=(()=>{
 const root=new T.Group(),axis=.553889,station=local(null,149.01,188.42,axis);
 const banks=[],leds=[],clocks=[],velocity=new T.Vector3(),foot=new T.Vector3();
 const lanes=[-1.075,0,1.075,1.975],labels=['入場','両方向','出場','入場'];
 let saved=null,south=false,exit=false,slot=1,mode='gate',walking=false,stage='ready';
 let distance=0,elapsed=0,minute=-1,wait=0,passed=null,hidden=false;
 let trackSide=-1,turn=0;
 const turnstiles=new Turnstiles16(root,(ok,lane)=>{
  GateAudio16.play(ok);
  if(saved){
   passed=ok;
   note(ok?'読み取りました　お通りください':(exit?'入場専用です':'出場専用です')+'　ほかの通路をお選びください',ok?'ok':'warn');
  }else notify(ok?'乗車券を確認しました':'逆方向です。隣の通路をご利用ください')
 });
 function frame(u,v,a=axis){
  const [x,z]=station.point(u,v);
  const c=cos(a),s=sin(a);
  return {...local(null,x,z,a),angle:a,project(X,Z){return [(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]}}
 }
 function place(F,m,x,y,z,angle=0){
  const [X,Z]=F.point(x,z);
  m.position.set(X,ground(X,Z)+y,Z);m.rotation.y=-F.angle+angle;root.add(m);return m
 }
 function screen(F,id,x,y,z,w,h,angle=0){
  const m=Led16.create(id,w,h);
  leds.push(place(F,m,x,y,z,angle))
 }
 const metal=new T.MeshStandardMaterial({color:0x455058,roughness:.46,metalness:.26});
 const housing=(F,x,y,z,w,h,d)=>place(F,new T.Mesh(new T.BoxGeometry(w,h,d),metal),x,y,z);
 function overhead(F,id,x,y,z,ceiling,w,h){
  housing(F,x,y,z,w+.092,h+.086,.178);
  for(const i of [-1,1]){
   const bar=ceiling-y-h*.5;
   housing(F,x+i*w*.36,ceiling-bar*.5,z,.042,bar,.05);
   screen(F,id,x,y,z+i*.095,w,h,i<0?pi:0)
  }
 }
 function clock(){
  const face=canvas(384,384),map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
  const {u,y,w,h,offset,depth}=East16.board;
  const frame0=frame(u,17.25,axis-pi/2);
  const clockFace=new T.MeshBasicMaterial({map,toneMapped:false,transparent:true});
  for(const t of [-1,1]){
   const plane=new T.Mesh(new T.PlaneGeometry(.369,.369),clockFace);
   place(frame0,plane,0,y,t*depth*.512,t<0?pi:0);
   for(const j of [-1,1]){
    screen(frame0,j>0?'east':'west',j*offset,y,t*depth*.515,w,h,t<0?pi:0)
   }
  }
  // The platform pairs share the live dial texture with the hall.
  for(const v of [10.1,24.3]){
   const platform=frame(66.1,v,axis-pi/2);
   housing(platform,0,12.26,0,4.55,.574,.215);
   for(const t of [-1,1]){
    housing(platform,1.72*t,13.017,0,.059,.984,.059);
    housing(platform,.244*t,12.26,0,.021,.535,.228);
    const dial=new T.Mesh(new T.PlaneGeometry(.409,.409),clockFace);
    place(platform,dial,0,12.26,t*.113,t<0?pi:0);
    for(const side of [-1,1]){
     const track=(v<17?1:3)+(side>0?1:0);
     screen(platform,track,-side*1.25,12.26,t*.112,1.957,.45,t<0?pi:0)
    }
   }
  }
  clocks.push(map)
 }
 function setTime(){
  const current=floor(Led16.minutes());
  if(current===minute)return;
  minute=current;
  $('railClock').textContent=[floor(current/60)%24,current%60].map(v=>String(v).padStart(2,'0')).join(':');
  for(const map of clocks){
   const p=map.image.getContext('2d');p.save();p.fillStyle='#fffef7';p.beginPath();p.roundRect(0,0,384,384,46);p.fill();p.translate(192,192);
   p.fillStyle='#152634';
   for(let i=0;i<60;i++){const w=i%5?2:6;p.fillRect(-w/2,-172,w,i%5?7:21);p.rotate(pi/30)}
   for(const [period,h,w] of [[720,104,14],[60,146,9]]){
    p.save();p.rotate(tau*(minute%period)/period);p.fillRect(-w/2,-h,w,h+21);p.restore()
   }
   p.restore();map.needsUpdate=true
  }
  dirty=true
 }
 // Phone held over the reader. Its screen faces down. No encoded ticket data.
 const phone=new T.Group();
 function handset(){
  for(const [w,h,d,y,z,color] of [[.079,.012,.158,0,0,0x141d29],[.075,.004,.155,.006,0,0x455569],[.03,.003,.035,.009,-.052,0x111824]]){
   const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,metalness:.28,roughness:.35}));
   part.position.set(0,y,z);phone.add(part)
  }
  phone.visible=false;root.add(phone)
 }
 let installed=false;root.visible=false;
 function install(){
  if(installed)return;
  installed=true;
  root.name='帯広駅　改札・発車案内';
  for(const j of [-1,1]){
   const front=frame(37.2,17.25+j*4.25,axis+(j>0?pi:0));
   banks.push(front);
   place(front,Wickets16.build(),0,.19,0);
   overhead(front,j<0?12:34,0,3.262,-5.94,4.188,2.34,.716);
  }
  StationWalk18R.install(root);
  clock();handset();world.add(root);
  turnstiles.update(0,null,velocity);
  setTime()
 }
 function visible(){
  root.visible=hypot(S.x-171,S.z-223)<255&&S.h<85;
  if(root.visible&&!installed)install()
 }
 const current=()=>banks[+south];
 const aim=(F,x,y,z,X,Y,Z)=>pose(...eye(F,x,y,z),...eye(F,X,Y,Z));
 function eye(F,x,y,z){const [X,Z]=F.point(x,z);return [X,y,Z]}
 const note=(s,t='')=>{const el=$('railNote');el.textContent=s;el.dataset.state=t};
 function toggle(id,value){
  $(id).classList.toggle('on',value);$(id).setAttribute('aria-pressed',String(value))
 }
 function clear(){
  walking=false;stage='ready';passed=null;turn=0;phone.visible=false;
  turnstiles.update(1,null,velocity);
  $('continueWalk').hidden=true;
  $('walkGate').disabled=false;$('walkGate').textContent='通過する →'
 }
 function reset(){
  clear();dirty=fullRender=true;
  const F=current();
  toggle('south',south);toggle('north',!south);
  for(const m of ['gate','hall','board','platform'])toggle(m+'View',mode===m||m==='board'&&mode==='inner');
  $('passControls').hidden=mode!=='gate';
  $('panelControls').hidden=mode==='gate';
  $('switchPanel').textContent=mode==='platform'?(south?trackSide<0?'4 番線へ':'3 番線へ':trackSide<0?'2 番線へ':'1 番線へ'):mode==='inner'?'東通りの発車標':'改札内の電光掲示板';
  if(mode==='hall'){
   const [x,y,z,X,Y,Z]=East16.camera;
   if(trackSide>0)aim(station,33.63,1.81,17.25,41.67,2.5,17.25);
   else aim(station,x,y,z,X,Y,Z);
   $('switchPanel').textContent=trackSide>0?'東側から見る':'西側から見る';
   note(trackSide>0?'西側から東向き　｜　左 1・2 番線　右 3・4 番線':'東通りから西向き　｜　左 3・4 番線　右 1・2 番線')
  }else if(mode==='inner'){
   aim(F,0,1.78,-2.51,0,3.23,-5.94);
   note('改札内の電光掲示板　｜　表示例')
  }else if(mode==='board'){
   const b=East16.board,v=17.25+(south?1:-1)*b.offset*.93;
   const dist=clamp(1.98*innerHeight/innerWidth*1.38,1.98,4.99);
   aim(station,b.u+dist,1.88,v,b.u,b.y-.039,v);
   note('発車案内は表示例です　日本語と英語が自動で切り替わります')
  }else if(mode==='platform'){
   const y=south?24.3:10.1;
   const plat=frame(66.1,y,axis-pi/2);
   // Look from the escalator landing. The station nameplate at u=67
   // and the column behind it must stay behind the departure board.
   const d=clamp(4.67*innerHeight/innerWidth,2.92,5.9);
   aim(plat,-trackSide*.71,11.03,-d,-trackSide*.21,12.04,0);
   note((south?trackSide<0?'3 番線　新得方面':'4 番線　札幌方面':trackSide<0?'1 番線　釧路方面':'2 番線　池田方面')+'　｜　表示例')
  }else{
   distance=exit?-4.77:4.08;
   aim(F,lanes[slot],1.78,distance,lanes[slot],exit?1.41:1.495,exit?0:-.8);
   $('reverseGate').textContent=exit?'出場 ⇄':'入場 ⇄';
   [...$('lanes').children].forEach((b,i)=>{toggle(b.id,i===slot);b.style.order=exit?3-i:i});
   note((south?'南改札':'北改札')+'　'+(exit?'出場':'入場')+'　｜　← → で通路を選択　W で進む　乗車券は自動読取')
  }
  S.area=mode==='platform'?58:mode==='hall'||mode==='board'?55:56;
  S.look=0;S.v=0;
  refresh(false)
 }
 function enter(other=false){
  Seats19R2.reset();
  install();root.visible=true;
  if(saved)return;
  saved={pose:{...S},free:freeMoved,hud:$('hud').hidden,caption:$('caption').style.display};
  keys.clear();freeMoved=false;drag=null;
  Object.assign(S,{cab:false,air:false,drive:false,run:false,v:0});
  $('hud').hidden=true;$('caption').style.display='none';$('places').hidden=true;
  $('hall').hidden=hidden=false;
  south=!!other;trackSide=-1;exit=false;slot=1;mode='gate';reset();refresh(true,true);
  $('walkGate').focus({preventScroll:true})
 }
 function leave(){
  if(!saved)return;
  clear();keys.clear();Object.assign(S,saved.pose);freeMoved=saved.free;
  $('hall').hidden=true;$('hud').hidden=saved.hud;$('caption').style.display=saved.caption;saved=null;
  refresh(true,true)
 }
 function walk(){
  if(mode!=='gate'||walking)return;
  GateAudio16.unlock();
  if(stage!=='ready'){exit=stage==='done'?!exit:exit;reset()}
  walking=true;stage='moving';$('walkGate').disabled=true;
  $('walkGate').textContent='通過中';
  note('スマホ定期券をかざします　｜　体験用');

  S.yaw=current().angle+(exit?pi/2:-pi/2);
  S.pitch=-.04
 }
 function finish(allowed){
  walking=false;stage=allowed?'done':'refused';
  if(allowed)note((exit?'出場':'入場')+'しました　｜　通過後、扉は自動で閉まります','ok');
  $('continueWalk').hidden=exit||!allowed;
  $('walkGate').disabled=false;$('walkGate').textContent=allowed?'折り返す ⇄':'もう一度';
 }
 // W and the UI use this same pedestrian path. The eye slows down at the pad.
 function step(dt){
  if(stage==='done'&&turn<1){
   turn=min(1,turn+dt*.81);
   const t=clamp((turn-.15)/.85,0,1),blend=t*t*(3-2*t);
   S.yaw=current().angle+(exit?pi/2:-pi/2)+pi*blend;
   S.pitch=-.06-.092*blend;
   dirty=true;
  }
  if(!walking)return;
  if(stage==='refusing'){
   wait-=dt;
   if(wait<=0)finish(false);
   return
  }
  const direction=exit?1:-1,approach=exit?-1.33:.27;
  const near=Math.abs(distance-approach);
  const pace=turnstiles.slow ? .91 : 1.86;
  distance+=direction*pace*dt;
  const end=exit?3.45:-4.05;
  if(direction*(distance-end)>0)distance=end;
  [S.x,S.z]=current().point(lanes[slot],distance);
  const target=-.055-.765*clamp(1-near/1.63,0,1);
  S.pitch=mix(S.pitch,target,1-Math.exp(-dt*7));
  dirty=true;
  if(distance===end&&passed)finish(true)
 }
 // A swept test against the housings and closed blades. Transform the player
 // into the actual lane's local axes. Reject a blocked direction before the flap.
 function constrain(X,Z){
  for(const F of banks){
   const [x,z]=F.project(S.x,S.z);
   if(x< -1.75||x>2.72||z< -1.58||z>.51)continue;
   const [u,d]=F.project(X,Z);
   const k=lanes.findIndex((a,i)=>abs(a-x)<(i===1?.32:.184));
   const contacts=turnstiles.closed(S.x,S.z);
   const blocked=k<0||contacts.some(g=>abs(F.project(g.x,g.z)[0]-lanes[k])<.05);
   if(blocked||d<.51&&d> -1.58&&abs(x-u)>.2){
    S.x=X;S.z=Z;S.v=0;
    if(walking&&stage==='moving'){stage='refusing';wait=.64;distance=d;if(passed===null)note('通路を選び直してください','warn')}
    return false
   }
  }
  return true
 }
 function trace(dt,X,Z){
  const x=S.x,z=S.z,dx=x-X,dz=z-Z;
  const count=Math.max(1,Math.ceil(hypot(dx,dz)/.075));
  velocity.set(dx,0,dz).multiplyScalar(1/Math.max(.001,dt));
  let previousX=X,previousZ=Z;
  for(let j=1;j<=count;j++){
   S.x=X+dx*j/count;S.z=Z+dz*j/count;
   foot.set(S.x,ground(S.x,S.z)+.19,S.z);
   turnstiles.update(dt/count,foot,velocity);
   if(!constrain(previousX,previousZ))break;
   previousX=S.x;previousZ=S.z
  }
 }
 function closeBy(){return !S.drive&&!S.cab&&!S.air&&S.h<3&&hypot(S.x-171,S.z-223)<18}
 function pan(x,z){if(closeBy()||!S.drive&&!S.cab&&!S.air&&S.h<3&&hypot(x-171,z-223)<18)trace(1/60,x,z)}
 function tick(dt,x,z){
  if(!root.visible)return;
  if(!S.drive&&hypot(S.x-171,S.z-223)<125){
   elapsed+=dt;
   if(Led16.update(elapsed))dirty=true;
   setTime()
  }
  const wasTapping=phone.visible;
  for(const gate of turnstiles.lanes.values())if(gate.turn>0&&(!gate.open||gate.turn<1)||gate.used&&gate.hold>0)dirty=true;
  if(closeBy())trace(dt,x,z);
  else turnstiles.update(dt,null,velocity);
  if(turnstiles.tap&&saved){
   const reach=clamp((Math.abs(distance-(exit?-1.33:.27))-.11)/.62,0,1);
   const angle=-current().angle+(exit?pi:0);
   phone.visible=true;
   phone.position.copy(turnstiles.tap);
   phone.position.y+=.035+.108*reach;
   phone.position.x+=sin(angle)*reach*.164;
   phone.position.z+=cos(angle)*reach*.164;
   phone.rotation.set(.32-.3*reach,angle,0,'YXZ')
  }else phone.visible=false;
  if(wasTapping!==phone.visible)dirty=true;
  if(walking&&passed===false&&stage==='moving'){stage='refusing';wait=.7}
 }
 function pick(i){slot=(i+4)%4;mode='gate';reset()}
 function reverse(){exit=!exit;mode='gate';reset()}
 function key(k){
  if(k==='KeyF'){mode='hall';trackSide=-1;reset();return}
  if(k==='KeyG'||k==='Escape'){if(saved)leave();else enter();return}
  if(k==='KeyH')$('hall').hidden=hidden=!hidden;
  if(k==='KeyR')reverse();
  if(k==='Space'||k==='KeyW'||k==='ArrowUp')walk();
  if(k==='KeyA'||k==='ArrowLeft')pick(slot+(exit?1:-1));
  if(k==='KeyD'||k==='ArrowRight')pick(slot+(exit?-1:1))
 }
 function controls(){
  const next=document.createElement('button');
  next.id='continueWalk';next.hidden=true;next.textContent='ホームへ歩く';
  $('passControls').appendChild(next);
  next.onclick=()=>{
    if(exit||stage!=='done'||!saved)return;
    // End the demonstration in place instead of restoring the old viewpoint.
    clear();keys.clear();Mobility17.stop();saved=null;
    $('hall').hidden=true;$('hud').hidden=false;$('caption').style.display='none';
    freeMoved=true;S.yaw=axis+pi;S.pitch=.015;
    refresh(false);
    notify('正面は階段、反対側はエスカレーターです');
  };
  $('gates').onclick=()=>enter();$('leaveGate').onclick=leave;
  for(const m of ['gate','hall','board','platform'])$(m+'View').onclick=()=>{mode=m;trackSide=-1;reset()};
  $('switchPanel').onclick=()=>{
   if(mode==='platform'||mode==='hall')trackSide*=-1;
   else mode=mode==='board'?'inner':'board';
   reset()
  };
  $('north').onclick=()=>{south=false;if(mode==='hall')mode='gate';reset()};$('south').onclick=()=>{south=true;if(mode==='hall')mode='gate';reset()};
  $('reverseGate').onclick=reverse;$('walkGate').onclick=walk;
  labels.forEach((name,i)=>{
   const b=document.createElement('button');b.id='lane'+i;b.textContent=(i+1)+' '+name;
   b.onclick=()=>pick(i);$('lanes').appendChild(b)
  });
  const sound=()=>{$('railAudio').textContent=GateAudio16.muted?'音 OFF':'音 ON';$('railAudio').setAttribute('aria-pressed',String(!GateAudio16.muted))};
  sound();$('railAudio').onclick=()=>{GateAudio16.setMuted(!GateAudio16.muted);sound()}
 }
 return {install,visible,controls,enter,tick,step,pan,key,unlock(){if(closeBy())GateAudio16.unlock()},
  get active(){return !!saved},get status(){return {stage,south,slot,exit,mode,distance,elapsed,minute,passed}},
  banks,leds,turnstiles}
})();
