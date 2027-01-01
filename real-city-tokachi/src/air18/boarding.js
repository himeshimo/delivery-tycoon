// Airport adaptation of Himeyama/nambu-simulator app/passage.js (f55cace).
// Local metres. Two independent readers and swept collision checks at every
// Air18 substep. Station turns become telescoping panels driven by the same turn.
const Boarding3=(()=>{
 const plane=-32.44, floor=4.68, SWING=.42, REACH=1.56;
 const lanes=[40.72,43.28].map((x,i)=>({x,i,ends:[{x,z:plane+.87,y:floor},{x,z:plane-.87,y:floor}],
   wide:.30,pass:[true,true],turn:0,open:false,used:false,hold:0,failed:0,age:0,crossed:false}));
 const sound=name=>{if(typeof BoardingAudio!=='undefined')BoardingAudio.play(name)};
 const redraw=()=>{if(typeof dirty!=='undefined')dirty=true};
 const nearFloor=h=>Math.abs(h-floor)<.15;
 let rig,live=false,button,note,view='',error='',active=null;
 function locate(){
   if(S.air||S.drive||S.cab||S.z<20750||!nearFloor(S.h-1.61))return;
   const [x,z]=Air18.uv();
   if(Math.abs(x-42)>3.65||Math.abs(z-plane)>5.6)return;
   return {x,z,y:S.h-1.61}
 }
 function nearest(x){return lanes[+(x>42)]}
 function show(lane){
   const state=lane.failed?'error':lane.crossed?'passing':lane.used?'ok':'ready';
   if(rig&&!(lane.last===state&&lane.rendered===lane.turn)){
     const t=lane.turn;
     rig.update(lane.i,t*t*(3-2*t),state);
     lane.last=state;lane.rendered=t;redraw()
   }
 }
 function mount(newRig){rig=newRig;for(const lane of lanes){lane.last=null;show(lane)}}
 function reset(){
   if(!live&&!active)return;
   for(const lane of lanes){
     Object.assign(lane,{turn:0,open:false,used:false,hold:0,failed:0,age:0,crossed:false,closing:false});
     show(lane)
   }
   live=false;active=null;error='';hud(null)
 }
 function passable(x,z,h){
   if(!nearFloor(h)||Math.abs(x-42)>4.05)return true;
   if(z> -33.8&&z< -31.43&&Math.abs(x-42)>2.11&&Math.abs(x-42)<3.89)return false;
   if(z> -32.1&&z< -30.96&&Math.abs(x-39.86)<.34)return false;
   if(z> -31.99&&z< -30.98&&Math.abs(x-39.355)<.57)return false;
   if(z<plane-1.13||z>plane+1.13)return true;
   // Advance only in a lane, including on the jetway side. Preserve the windows
   // as a continuous barrier across the two thin strips beside the opening.
   if(Math.abs(x-42)>2.64)return z> -32.81;
   const lane=nearest(x);
   if(Math.abs(x-lane.x)>lane.wide)return false;
   return Math.abs(z-plane)>.48||lane.turn>=.997
 }
 function errorAt(lane,reason){
   if(!lane.failed){
     lane.failed=.87;error=reason;sound('error');live=true;show(lane)
   }
 }
 function interact(){
   const at=locate();
   if(!at||Math.abs(at.z-plane)>2.55||Math.abs(at.x-42)>2.55)return false;
   const lane=nearest(at.x);
   if(typeof BoardingAudio!=='undefined')BoardingAudio.unlock();
   if(lane.used||lane.turn>0)return true;
   if(Math.abs(at.x-lane.x)>lane.wide){
     errorAt(lane,'レーン中央で再度読み取り');hud(at);return true
   }
   const end=at.z<plane?1:0;
   for(const other of lanes)if(other.failed){
     other.failed=0;
     if(other!==lane)show(other)
   }
   // Nambu tap and permissions, with a deliberate action instead of auto-tap.
   Object.assign(lane, { used: true, end, hold: 0.32, open: lane.pass[end] });
   lane.age=0;lane.crossed=false;error='';live=true;
   sound('ok');show(lane);hud(at);return true
 }
 function step(px,pz,x,z,h){
   if(!nearFloor(h)||Math.abs(x-42)>2.13)return false;
   const lane=nearest(x);
   if(!lane.used||!lane.open||Math.abs(x-lane.x)>lane.wide||lane.turn<.997)return false;
   if((pz>plane&&z<=plane)||(pz<plane&&z>=plane)){
     lane.crossed=(z<=plane)!==!!lane.end;
     show(lane)
   }
   return lane.crossed&&!lane.end
 }
 function update(dt){
   if(!live&&!active&&S.z<20750)return;
   const at=locate();
   if(!at&&!live&&!active)return;
   live=false;
   for(const lane of lanes){
     if(!lane.used&&!lane.turn&&!lane.failed)continue;
     lane.failed=Math.max(0,lane.failed-dt);
     const [a,b]=lane.ends;
     let inside=false;
     // Nambu Turnstiles.update, projected onto the airside lane axis.
     if (at && Math.abs(at.x - a.x) < 5 && Math.abs(at.z - a.z) < 5 && Math.abs(at.y - a.y) < 1) {
       const long = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / long, dz = (b.z - a.z) / long, l = (at.x - a.x) * dx + (at.z - a.z) * dz, w = (at.z - a.z) * dx - (at.x - a.x) * dz;
       inside = Math.abs(w) < lane.wide + 0.15 && l > -REACH - 0.2 && l < long + REACH + 0.2;
       const end=lane.end;
       if (lane.used && lane.open && (end ? -l : l - long) > 0.4) lane.open = false;
       if(lane.age>7.5&&Math.abs(at.z-plane)>.65)lane.open=false;
     }
     if (!inside && lane.used) lane.open = lane.used = false;
     lane.age+=dt;
     lane.hold=Math.max(0,lane.hold-dt);
     const to = lane.open ? 1 : 0;
     if (lane.turn !== to && (!to||lane.hold<.223)) {
       if(!to&&!lane.closing){sound('close');lane.closing=true}
       if(to&&!lane.turn)sound('open');
       lane.turn=Math.min(1,Math.max(0,lane.turn+Math.sign(to-lane.turn)*(dt/SWING)))
     }
     if(!lane.turn&&!lane.open)lane.closing=lane.crossed=lane.used=false;
     show(lane);
     live=live||Boolean(lane.used||lane.turn||lane.failed)
   }
   hud(at)
 }
 function hud(at){
   active=at;
   if(!button)return;
   const lane=at&&nearest(at.x);
   const label=lane?lane.failed?error:lane.used||lane.turn?
     !lane.open?'閉扉中':lane.crossed?'通過しました':lane.turn<1?'認証完了　開扉中':lane.end?'待合室へお戻りください':'搭乗橋へお進みください':
     Math.abs(at.z-plane)>2.55||Math.abs(at.x-42)>2.55?'左右どちらかの端末へ':
     Math.abs(at.x-lane.x)>lane.wide?'レーンの中央へ':at.z<plane?'待合室へ戻る':'搭乗口 3　認証':'';
   const press=!!(lane&&Math.abs(at.z-plane)<=2.55&&Math.abs(at.x-42)<=2.55&&!lane.used&&!lane.turn);
   const key=label+(press?'e':'');
   if(view===key)return;
   view=key;button.hidden=!press;note.hidden=!at;
   if(!at)return;
   button.textContent=at.z<plane?'E　戻る':'E　読み取る';
   note.textContent=label
 }
 function controls(){
   button=$('gate3Tap');note=$('gate3Note');
   button.onclick=()=>{button.blur();interact()}
 }
 return {passable,interact,step,update,reset,controls,mount,
   state:()=>lanes.map(({turn,used,open,crossed,failed})=>({turn,used,open,crossed,failed}))}
})();
