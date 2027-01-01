'use strict';
// Passenger and service state on the closed demonstration course.
window.TransitBusRide=function busRide(){
 const stops=['帯広駅バスターミナル','中札内','大樹コスモール前','広尾営業所前'];
 let passenger,requested,front,middle,berth,service,walking,curb,atStop,index,muted=true,audio,lastDoor=0;
 function reset(){
  passenger='outside';requested=null;front=middle=0;berth=-1;walking=null;curb=null;atStop=true;index=0;lastDoor=0;
 }
 reset();
 const fold=i=>{const n=i%6;return n<4?n:6-n};
 function motion(t,total){
  const hold=7,ramp=4,v=9,cruise=total/(2*v)-ramp,period=hold+2*ramp+cruise;
  const i=Math.floor(t/period),local=t-i*period,q=local-hold;
  let d=0,speed=0;
  if(q>0&&q<ramp){const a=Math.PI*q/ramp;speed=v*(1-Math.cos(a))/2;d=v*(q-ramp*Math.sin(a)/Math.PI)/2}
  else if(q>=ramp&&q<ramp+cruise){speed=v;d=v*(q-ramp/2)}
  else if(q>=ramp+cruise){const u=q-ramp-cruise,a=Math.PI*u/ramp;speed=v*(1+Math.cos(a))/2;d=v*(ramp/2+cruise+(u+ramp*Math.sin(a)/Math.PI)/2)}
  return {index:i,local,period,distance:i*total/2+d,speed,atStop:local<hold,door:Math.max(0,Math.min(1,local,hold-local)),phase:local<hold?'停車・乗降':q<ramp?'発車':q<ramp+cruise?'走行':'減速'};
 }
 function request(){if(passenger!=='seated'||requested!==null)return false;requested=index+1;return true}
 function approach(a,b,dt){return a+Math.sign(b-a)*Math.min(Math.abs(b-a),dt*1.65)}
 function sound(open){
  if(muted||!audio||audio.state!=='running')return;
  const len=Math.ceil(audio.sampleRate*.37),buf=audio.createBuffer(1,len,audio.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain(),t=audio.currentTime;
  src.buffer=buf;filter.type='bandpass';filter.frequency.value=open?1650:980;filter.Q.value=.7;
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.035);gain.gain.exponentialRampToValueAtTime(.0001,t+.37);
  src.connect(filter).connect(gain).connect(audio.destination);src.start(t);
 }
 function tick(dt,m,run,manual,dest,spec){
  index=m.index;atStop=m.atStop;
  const selected=i=>(spec?.stops||stops)[dest?3-fold(i):fold(i)];
  const here=selected(index),next=selected(index+1),outward=(spec?.stops||stops).indexOf(next)>(spec?.stops||stops).indexOf(here);
  service={routeNumber:'60',via:outward?['中札内','大樹']:['大樹','中札内'],destination:outward?stops[3]:stops[0],nextStop:next,currentStop:here};
  if(spec)service={routeNumber:'試',via:outward?spec.stops.slice(1,3):spec.stops.slice(1,3).reverse(),destination:spec.stops[outward?3:0],nextStop:next,currentStop:here};
  if(berth!==index){berth=index;if(!muted&&window.speechSynthesis){const voice=speechSynthesis.getVoices().find(v=>v.localService&&/^ja/i.test(v.lang));
   if(voice){const u=new SpeechSynthesisUtterance('次は、'+next+'です');u.voice=voice;speechSynthesis.cancel();speechSynthesis.speak(u)}}}
  const requestedHere=requested!==null&&index>=requested;
  let f=0,b=0;
  if(atStop){
   if(walking){if(walking.exit)f=1;else b=1}
   else if(manual&&!run){f=b=1}
   else if(run){b=m.local>=6.75?0:m.door;f=requestedHere?b:0}
   if(requestedHere&&passenger==='seated')f=1;
  }
  if(spec?.frontEntry)[f,b]=[b,f];
  front=approach(front,f,dt);middle=approach(middle,b,dt);
  const level=Math.max(front,middle);if(level>.1&&lastDoor===0){sound(true);lastDoor=1}else if(level<.075&&lastDoor===1){sound(false);lastDoor=0}
 }
 function canWalk(exit){
  return atStop&&!walking&&(exit?passenger==='seated':passenger==='outside');
 }
 function start(exit,layout){
  if(!canWalk(exit))return false;
  const points=(exit?layout.exitPath:layout.boardPath).map(p=>new THREE.Vector3(...p));
  const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
  walking={exit,front:layout.frontEntry?!exit:exit,points,lengths,progress:0};passenger=exit?'alighting':'boarding';curb=null;return true;
 }
 function pose(dt,root,layout){
  if(!walking)return null;
  const w=walking;if((w.front?front:middle)>.96)w.progress=Math.min(1,w.progress+dt/(w.exit?6.1:4.0));
  const distance=w.progress*w.lengths.at(-1);
  function pointAt(d){let j=1;while(j<w.lengths.length-1&&d>w.lengths[j])j++;
   const a=w.lengths[j-1],b=w.lengths[j];return w.points[j-1].clone().lerp(w.points[j],THREE.MathUtils.clamp((d-a)/(b-a),0,1))}
  const eye=pointAt(distance),direction=pointAt(Math.min(w.lengths.at(-1),distance+.45)).sub(eye);direction.y*=.3;
  if(direction.lengthSq()<.0001)direction.copy(w.points.at(-1)).sub(w.points.at(-2));direction.normalize();
  const gaze=new THREE.Vector3(...layout.views.seated.look).sub(new THREE.Vector3(...layout.views.seated.eye)).normalize();
  if(!w.exit&&w.progress>.70)direction.lerp(gaze,(w.progress-.70)/.30).normalize();
  const aim=eye.clone().add(direction);
  if(w.progress===1){passenger=w.exit?'outside':'seated';if(w.exit){curb=root.localToWorld(eye.clone());requested=null}walking=null}
  return {eye:root.localToWorld(eye),aim:root.localToWorld(aim),done:w.progress===1,exit:w.exit};
 }
 return {motion,tick,reset,request,start,pose,canWalk,
  hold(m){return !!walking||(requested!==null&&m.index>=requested&&passenger==='seated'&&m.atStop&&m.local>2)},
  toggleAudio(){muted=!muted;if(!muted){audio=audio||new AudioContext();audio.resume()}else if(window.speechSynthesis)speechSynthesis.cancel();return !muted},
  get curb(){return curb},get walking(){return !!walking},get state(){return {passenger,stopRequested:requested!==null,requested,index,atStop,frontDoor:front,middleDoor:middle,busService:service}}
 };
};
