const keys=new Set(),$on=(id,f)=>$(id).onclick=f,modal=()=> $("vMenu").open||AirLink18.blocked()||$('connectHelp').open||$('guide').open||$('atlas').open||$('directory').open;
let msgTimer,lastHUD=-100,mapAt=[0,0,1],drag,freeMoved=false;
function notify(s){
 $('msg').textContent=s;$('msg').hidden=false;
 clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('msg').hidden=true,2300)
}
function hideUI(h,caption=true){
 $('hud').hidden=h;$('caption').style.display=h&&caption?'block':'none';hud(true)
}
function selectSpot(i,air=S.air){freeMoved=false;$('places').hidden=true;jump(i,air,true);fullRender=true}
function resetTourView(){
 S.look=S.tilt=S.slide=S.forward=0
}
function changeMode(air){
 V20.leave();
 Seats19R2.reset();
 if(S.drive){resetTourView();S.air=air;setTourPose();refresh(true,true);return}
 if(!freeMoved){selectSpot(S.area,air);return}
 let [x,z]=focus();S.air=air;S.v=0;S.look=0;
 if(air){S.h=125;S.pitch=-.81;S.x=x-119*cos(S.yaw);S.z=z-119*sin(S.yaw)}
 else{let near=closest(x,z);if(near)[S.x,S.z]=near;S.h=1.92;S.pitch=.02}
 refresh(true,true)
}
function sampleRoute(s){
 s=clamp(s,0,pathLength);let i=1;while(i<route.length-1&&route[i][2]<s)i++;
 let a=route[i-1],b=route[i],t=(s-a[2])/(b[2]-a[2]);
 return [mix(a[0],b[0],t),mix(a[1],b[1],t)]
}
function setTourPose(){
 let s=S.s,[x,z]=sampleRoute(s),p=sampleRoute(s-3),q=sampleRoute(s+(S.air?32:7));
 S.yaw=atan2(q[1]-p[1],q[0]-p[0]);let offset=Routes18.active?Routes18.offset(s):1.54*clamp((s-151)/9,0,1)*clamp((24580-s)/10,0,1);
 S.x=x+sin(S.yaw)*offset;S.z=z-cos(S.yaw)*offset;
 if(S.air){S.x-=cos(S.yaw)*82;S.z-=sin(S.yaw)*82;S.pitch=-.738;S.h=79}
 else{S.h=1.84;S.pitch=.018+clamp((roadElevation(...q)-roadElevation(...p))/max(1,dst(p,q)),-.12,.12)}
 dirty=true
}
function beginTour(s=0,play=true,air=false){
 V20.leave();
 Seats19R2.reset();
 resetTourView();
 Object.assign(S,{drive:true,run:play,air,s:clamp(s,0,pathLength),v:0,look:0});
 setTourPose();fullRender=true;refresh(true,true)
}
function leaveTour(){
 S.run=S.drive=false;S.v=0;resetTourView();dirty=true;freeMoved=true;S.area=nearArea(...focus());sync()
}
function pause(){
 if(!S.drive){Mobility17.stop();dirty=true;return}
 if(S.s>=pathLength-1){beginTour(0,true,S.air);return}
 S.run=!S.run;resetTourView();setTourPose();sync()
}
function speedAt(s){
 if(Routes18.active)return Routes18.speed(s);
 return (s<154||s>24575)?16:(s<420||s>24100)?31:(s<5500||abs(s-15634)<130||abs(s-18054)<120)?44:60
}
function travelName(){
 if(Routes18.active)return Routes18.label(S.s);
 let d=S.s;
 if(d>pathLength-.01)return '空港 到着';
 return d<151?'駅前ロータリー':d<412?'駅前通り':d<15634?'国道236号':d<18054?'道道62・109号':d<24584?'新帯広空港線':d<24684?'空港構内':'降車レーン'
}
function nearArea(x,z){
 let a=0,d=1e8;stops.forEach((s,i)=>{let v=hypot(x-s[2][3],z-s[2][5]);if(v<d){d=v;a=i}});return a
}
function closest(x,z){
 let dist=Infinity,P;
 for(let [a,b,r] of links){
  let u=b[0]-a[0],v=b[1]-a[1],t=clamp(((x-a[0])*u+(z-a[1])*v)/(u*u+v*v),0,1);
  let X=a[0]+t*u,Z=a[1]+t*v,d=(X-x)**2+(Z-z)**2;if(d<dist){dist=d;P=[X,Z,atan2(v,u)]}
 }
 return P
}
function mapMove(e,id,at){
 let m=$(id),B=m.getBoundingClientRect(),w=min(B.width/m.width,B.height/m.height)*m.width,h=w*m.height/m.width;
 let x=at[0]+((e.clientX-B.left-B.width/2)/w)*m.width/at[2],z=at[1]+((e.clientY-B.top-B.height/2)/h)*m.height/at[2],p=closest(x,z);
 if(!p||dst([x,z],p)>1200){$('atlas').close();notify('この位置は走行範囲の外です');return}
 moveToRoad17(p)
}
function moveToRoad17(p){
 V20.leave();
 Seats19R2.reset();
 $('atlas').close();freeMoved=true;S.area=nearArea(...p);S.drive=S.run=false;S.v=0;S.look=0;
 let d=S.air?max(50,min(320,S.h)):0;S.yaw=S.air?-pi/2:p[2];S.pitch=S.air?-pi/4:.025;
 Air18.resetTrip();S.x=p[0];S.z=p[1]+d;S.h=S.air?d:1.92;refresh(true,true)
}
function paintMap(el,cx,cz,scale){
 const p=el.getContext('2d'),w=el.width,h=el.height;
 p.setTransform(1,0,0,1,0,0);p.fillStyle='#e2e8dd';p.fillRect(0,0,w,h);p.lineJoin='round';p.lineCap='round';
 let px=x=>w/2+(x-cx)*scale,pz=z=>h/2+(z-cz)*scale;
 function chain(q,fill,stroke,width){
  p.beginPath();for(let [x,z] of q)p.lineTo(px(x),pz(z));
  if(fill){p.fillStyle=fill;p.fill()}if(stroke){p.lineWidth=width;p.strokeStyle=stroke;p.stroke()}
 }
 function background(t,f){
  if(t===6||t===1||t===2)chain(unpack(f),t===6?'#95c6d5':'#b7d4aa')
 }
 const cellsNear=[],rx=w/(2*scale)+350,rz=h/(2*scale)+350;
 for(let i=floor((cx-rx)/TILE);i<=floor((cx+rx)/TILE);i++)
 for(let j=floor((cz-rz)/TILE);j<=floor((cz+rz)/TILE);j++){
  const c=cells.get(i*2000+j);
  if(c&&abs(c.x-cx)<rx&&abs(c.z-cz)<rz)cellsNear.push(c)
 }
 cellsNear.sort((a,b)=>a.order17-b.order17);
 for(const c of cellsNear)for(const a of c.l)background(...a);
 chain(airportOutline,'#bcd3bb');
 for(let c of cellsNear){
  for(let [a,b,r] of c.r)if(r[1]>0&&!(scale<.045&&r[1]<3)){
   let main=r[1]>=3;let pieces=r[1]===1&&typeof cutAisle12==='function'?cutAisle12(a,b,r):null;for(let ends of pieces||[[a,b]])chain(ends,null,main?'#fffef8':'#fcfcfa',max(main?2:1,scale*r[2]+(main?2:.45)))
  }
  for(let [a,b] of c.t)chain([a,b],null,'#8e9690',2)
 }
 chain(route,null,'#fffdf8',7);chain(route,null,'#dc753b',4);
 let [x,z]=focus();
 p.fillStyle='#173d42';p.font='bold 19px sans-serif';p.fillText('N',w-34,31);p.fillRect(w-28,39,2,19);
 p.font='bold 16px sans-serif';p.fillText('100 m',14,h-21);p.fillRect(14,h-15,scale*100,3)
 p.save();p.translate(px(x),pz(z));p.rotate(S.yaw+S.look);
 p.beginPath();p.moveTo(19,0);p.lineTo(-13,12);p.lineTo(-8,0);p.lineTo(-13,-12);p.closePath();p.strokeStyle='#fff';p.lineWidth=5;p.stroke();p.fillStyle='#006e64';p.fill();p.restore()
}
function sync(){
 $('air').classList.toggle('on',S.air);$('road').classList.toggle('on',!S.air&&!S.cab);$('cab').classList.toggle('on',!S.air&&S.cab);
 document.body.classList.toggle('riding',!S.air&&S.cab);
 for(let b of $('places').querySelectorAll('button'))b.classList.toggle('on',+b.dataset.index===S.area&&!S.drive);
 $('tourCard').classList.toggle('running',S.drive);
 $('go').textContent=S.drive?(S.run?'Ⅱ 停止':S.s>=pathLength?'↻ 最初から':'▶ 再開'):'▶ 空港へ自動走行';
 $('rate').textContent=S.rate+'×';hud(true)
}
let lastMapYaw17;
function hud(force=false){
 let [x,z]=focus(),name=stops[S.area],out=freeMoved&&!S.drive&&hypot(x-name[2][3],z-name[2][5])>800;
 const address=Address17.lookup(x,z), label=$('address');
 if(label.textContent!==address)label.textContent=address;
 if(force)$('addressMode').textContent=S.air?'注視点':'現在地';
 if(force)label.title=(S.air?'注視点':'現在地')+'の町丁・大字の目安';
 let t=performance.now();if(!force&&t-lastHUD<105)return;lastHUD=t;AirLink18.hud();
 $('current').textContent=S.drive?travelName():out?'自由移動':name[0];
 $('english').textContent=S.drive?'OBIHIRO   →   OBO':out?'TOKACHI  /  FREE VIEW':name[1];
 $('height').textContent=S.air?'高度 '+round(S.h)+' m':S.cab?'運転席':'地上';
 const {origin,scale}=Geography17.frame;
 $('latlon').textContent=(origin[1]+z/scale[1]).toFixed(3)+'° '+(origin[0]+x/scale[0]).toFixed(3)+'°  /  標高 '+ground(x,z).toFixed(1)+' m';
 $('speed').hidden=S.air||(!S.drive&&abs(S.v)<.1);$('speed').textContent=(S.drive?(S.run?speedAt(S.s):0):round(S.v*3.6))+' km/h';
 if(S.drive){$('seek').value=round(S.s);$('km').textContent=(S.s/1000).toFixed(2)+' / '+(pathLength/1000).toFixed(2)+' km';$('roadName').textContent=travelName()}
 const scaleMap=S.air?.48:.82;
 if(force||x!==mapAt[0]||z!==mapAt[1]||scaleMap!==mapAt[2]||S.yaw+S.look!==lastMapYaw17){
  mapAt=[x,z,scaleMap];lastMapYaw17=S.yaw+S.look;paintMap($('map'),...mapAt)
 }
 if($('hud').hidden)$('caption').innerHTML='<small>REAL CITY　 /　 TOKACHI　0.2.1</small>'+$('current').textContent+'　'+(S.air?'俯瞰':S.cab?'運転席':'地上視点')
}
function advanceTokachi17(dt){
 if(!modal()){
  if(S.air||S.drive)Air18.resetTrip();
  const lastX=S.x,lastZ=S.z;
  Lift18R.tick(dt);V20.step(dt);
  if(Hall16.active)Hall16.step(dt);
  else if(S.drive&&S.run){
   S.s=min(pathLength,S.s+dt*S.rate*speedAt(S.s)/3.6);setTourPose();
   if(S.s>=pathLength){S.run=false;sync();notify('とかち帯広空港の降車レーンに到着しました')}
  }else if(!S.drive&&!S.air){
   if(!Seats19R2.active&&!V20.riding()&&Mobility17.move(dt)){Bus20.guard(lastX,lastZ);dirty=freeMoved=true}
  }else if(!S.drive){
   const k=(a,b)=>keys.has(a)||keys.has(b)?1:0,b=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),u=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft');
   if(u||b){
    let a=S.yaw,v=clamp(S.h*.9,36,350)*dt;
    S.x+=(b*cos(a)-u*sin(a))*v;S.z+=(b*sin(a)+u*cos(a))*v;
    S.x=clamp(S.x,-6900,5350);S.z=clamp(S.z,-3600,22500);dirty=freeMoved=true
   }
  }
  if(!Seats19R2.active&&!S.drive&&!S.air&&S.z>20650)Air18.resolve(lastX,lastZ,dt);
  Hall16.tick(dt,lastX,lastZ);
  Mobility17.tick(dt);
  Seats19R2.tick(dt);
  Boarding3.update(dt);
 }

}
function controls(){
 Routes18.controls();AirLink18.controls();
 Hall16.controls();Seats19R2.controls();Boarding3.controls();
 stops.forEach((s,i)=>{let b=document.createElement('button');b.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>'+s[0];b.dataset.index=i;b.onclick=()=>selectSpot(i,i>=firstSeat19R2&&i<firstSeat19R2+2?false:S.air);$('places').appendChild(b)});
 $on('place',()=>{
  let options=$('places');options.hidden=!options.hidden;
  if(!options.hidden)options.querySelector('.on')?.scrollIntoView({block:'nearest'})
 });
 $on('air',()=>changeMode(true));$on('road',()=>mode12(false));$on('cab',()=>mode12(true));$on('nextView',cycle12);sync();
 $on('help',()=>{$('places').hidden=true;$('guide').showModal()});
 Atlas17R.install();
 $on('map',e=>mapMove(e,'map',mapAt));
 for(let el of document.querySelectorAll('.close'))el.onclick=()=>el.parentElement.close();
 $on('data',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(OSM)],{type:'application/json'}));a.download='tokachi-osm-ODbL.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)});
 $on('go',()=>{if(S.drive)pause();else beginTour()});$on('exit',leaveTour);
 $on('rate',()=>{S.rate=({1:2,2:4,4:8,8:16,16:1})[S.rate];sync()});
 $('seek').oninput=()=>{S.s=+$('seek').value;if(S.s>=Math.round(pathLength))S.s=pathLength;S.run=false;resetTourView();setTourPose();refresh(false);sync()};
 $('seek').onchange=()=>{fullRender=true;refresh(true,true);$('seek').blur()};
 $on('quality',()=>{low=!low;renderer.shadowMap.enabled=!low;mat.needsUpdate=true;engine17.quality();refresh(true,true);$('quality').textContent=low?'標準表示に切替':'軽量表示に切替';$('guide').close()});
 window.onblur=()=>{Bus20.held.clear();keys.clear();Mobility17.stop();endDrag();dirty=true};
 window.addEventListener('keydown',e=>{
  if(modal())return;
  let k=e.code;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(V20.key(e)){e.preventDefault();return}
  if(k==='KeyE'&&!e.repeat&&!Seats19R2.active&&Boarding3.interact()){e.preventDefault();return}
  if(Seats19R2.key(e))return;
  if(k==='KeyG'||Hall16.active){
   if(!e.repeat)Hall16.key(k);
   if(k!=='Tab'&&k!=='Enter')e.preventDefault();
   return
  }
  if(k==='KeyW'||k==='ArrowUp')Hall16.unlock();
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;
  if(/^Digit[1-9]$/.test(k))selectSpot(+k.slice(-1)-1);
  if(k==='KeyI'){
   const index=S.area-airportFirst19,n=TERMINAL_VIEWS.length;
   const next=index>=0&&index<n?(index+(e.shiftKey?n-1:1))%n:e.shiftKey?n-1:0;
   selectSpot(airportFirst19+next,false);
   notify('空港内見　'+(next+1)+' / '+n+'　'+TERMINAL_VIEWS[next][0]);
   return
  }
  if(k==='KeyJ'){
   const index=S.area-104;
   const next=index>=0&&index<20?(index+(e.shiftKey?19:1))%20:e.shiftKey?19:0;
   selectSpot(104+next,false);
   notify('街路巡り　'+(next+1)+' / 20　'+stops[104+next][0]);
   return
  }
  if(k==='KeyC')mode12(S.air||!S.cab);if(k==='KeyN')cycle12();if(k==='KeyV')changeMode(!S.air);if(k==='KeyH')hideUI(!$('hud').hidden,false);
  if(k==='KeyM')$('openMap').click();if(k==='KeyR')selectSpot(S.area);
  if(k==='Space')pause();if(k==='Escape'){if(S.drive)leaveTour();$('places').hidden=true;hideUI(false)}
  if(!Mobility17.key(k,true))keys.add(k)
 });
 window.addEventListener('blur',()=>Rail20.held.clear());
 window.onkeyup=e=>{Rail20.held.delete(e.code);Bus20.held.delete(e.code);if(!Mobility17.key(e.code,false))keys.delete(e.code);if(S.cab)dirty=true};
 dom.oncontextmenu=e=>e.preventDefault();
 function endDrag(e){
  if(!drag||e&&e.pointerId!==drag.id)return;
  const id=drag.id;drag=null;
  if(dom.hasPointerCapture(id))dom.releasePointerCapture(id)
 }
 dom.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0&&e.button!==2)return;
  dom.setPointerCapture(e.pointerId);
  // Retain one-finger look on touch screens. Only the mouse mapping changes.
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.button===0&&e.pointerType!=='touch',mask:e.button===2?2:1};
  $('places').hidden=true
 };
 dom.onpointerup=dom.onpointercancel=dom.onlostpointercapture=endDrag;
 dom.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!(e.buttons&drag.mask)||modal()){endDrag(e);return}
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.x=e.clientX;drag.y=e.clientY;
  if(!dx&&!dy)return;
  if(drag.pan){
   if(Hall16.active||Seats19R2.active||V20.riding())return;
   const oldX=S.x,oldZ=S.z;
   // Grab the map in screen coordinates without changing yaw, pitch or eye height.
   const scale=(S.air?S.h:10)/dom.clientHeight;
   if(S.drive){
    const limit=S.air?100:5;
    S.slide=clamp(S.slide+scale*(dx*cos(S.look)+dy*sin(S.look)),-limit,limit);
    S.forward=clamp(S.forward+scale*(dy*cos(S.look)-dx*sin(S.look)),-limit,limit)
   }else{
    S.x=clamp(S.x+scale*(dx*sin(S.yaw)+dy*cos(S.yaw)),-6900,5350);
    S.z=clamp(S.z+scale*(-dx*cos(S.yaw)+dy*sin(S.yaw)),-3600,22500);
    S.v=0;freeMoved=true
   }
   Air18.resetTrip(true);Hall16.pan(oldX,oldZ);
   if(!S.air&&!S.drive&&S.z>20650)Air18.resolve(oldX,oldZ);
  }else if(S.drive){
   S.look=clamp(S.look+dx*(S.air?-.004:.004),-pi,pi);
   S.tilt=clamp(S.pitch+S.tilt-dy*(S.air?.004:.003),S.air?-1.55:-1.45,S.air?-.26:1.4)-S.pitch
  }else if(S.air){
   let [x,z]=focus();
   S.yaw-=dx*.004;S.pitch=clamp(S.pitch-dy*.004,-1.55,-.26);
   let [a,b]=focus();S.x+=x-a;S.z+=z-b
  }else{
   S.yaw+=dx*.004;S.pitch=clamp(S.pitch-dy*.003,-1.45,1.4)
  }
  dirty=true
 };
 dom.onwheel=e=>{
  if(!S.air||S.drive)return;let [x,z]=focus();S.h=clamp(S.h*Math.exp(e.deltaY*.0012),12,1750);
  let [a,b]=focus();S.x+=x-a;S.z+=z-b;dirty=true
 }
}
function startInterface17(){
 controls();V20.install();setupFinder();
 const query=new URLSearchParams(location.hash.slice(1)),place=Number(query.get('place'));
 if(query.get('gate3')==='left'){
   const lane=stops.findIndex(s=>s[0]==='搭乗口3・左レーン');
   if(lane>=0){S.cab=false;selectSpot(lane,false);draw();return}
 }
 if(query.has('place')&&Number.isInteger(place)&&place>=0&&place<overviewCount12){
   S.cab=query.get('view')==='c';selectSpot(place,query.get('view')==='a');draw()
 }
 if(query.get('gate')){
  Hall16.enter(query.get('gate')==='south');
  if(query.get('gate')==='east')Hall16.key('KeyF')
 }
}
