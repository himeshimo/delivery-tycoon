import {cameraRoll,mountBankSetting} from './camera-bank.js'
import * as T from 'three'
import {getVehicle} from './fleet.js'
import {RideAudio} from './ride-audio.js'
const $=id=>document.getElementById(id)
const bankPanel=document.createElement('div')
bankPanel.style.marginTop='10px'
$('sound').after(bankPanel)
mountBankSetting(bankPanel)
const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true})
const bike=await getVehicle(),drive=bike.drive,camera=new T.PerspectiveCamera(bike.fov,1,.04,850)
bankPanel.hidden=!!bike.van
document.querySelector('aside small').textContent='REAL CITY　/　'+bike.label+'　専用試験路'
document.body.append(renderer.domElement)
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();addEventListener('resize',resize)
scene.background=new T.Color(0xbdd9ef);scene.fog=new T.FogExp2(0xc4dded,.0045)
scene.add(new T.HemisphereLight(0xf3faff,0xa3957c,2.1),bike.root)
const sun=new T.DirectionalLight(0xfff0cd,2.2);sun.position.set(-6,12,-3);scene.add(sun)
const strip=new T.Group();scene.add(strip)
const box=new T.BoxGeometry()
function bars(color,poses){
 const mesh=new T.InstancedMesh(box,new T.MeshStandardMaterial({color}),poses.length)
 poses.forEach(([x,y,z,w,h,l],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,l).setPosition(x,y,z)))
 strip.add(mesh)
}
bars(0x656b70,[[0,-.1,1000,14,.2,2060]])
bars(0x889778,[[0,-.4,1000,800,.4,2200]])
const white=[],rail=[],orange=[]
for(let s of [-1,1]){
 white.push([s*6.2,.005,1000,.15,.01,2050])
 rail.push([s*6.95,.58,1000,.1,.36,2050])
 for(let j=0;j<=2000;j+=10){
  white.push([s*2,.005,j,.13,.01,4])
  rail.push([s*7,.4,j,.1,.8,.1])
  if(!(j%100))orange.push([s*6.6,1,j,.28,2,.25])
 }
}
bars(0xffffff,white);bars(0x9aa8b0,rail);bars(0xe76626,[...orange,[0,.8,2000,14,1.6,.4]])
const w={at:new T.Vector3(),velocity:new T.Vector3(),avatar:{root:new T.Group()},grounded:true}
const held=new Set(),eye=new T.Vector3(),lastAt=new T.Vector3()
let slope,peak,contact,elapsed,brakeAt,brakeEnd,blocked,auto=false,audio
const floor=(x,z)=>z*slope
function reset(g=+$('slope').value){
 slope=g;strip.rotation.x=-Math.atan(g);strip.scale.z=Math.hypot(1,g)
 w.at.set(0,0,0);Object.assign(w,{pace:0,face:0,lean:0,bend:0,tilt:-Math.atan(g)})
 drive.reset();bike.contact.grade=Math.atan(g);peak=elapsed=contact=0;blocked=false;brakeAt=brakeEnd=null
 bike.step(w,0,0,floor)
}
function step(dt,gas,brake,turn=0){
 if(blocked)return
 elapsed+=dt
 if(gas&&!brake)brakeAt=brakeEnd=null
 if(brake&&brakeAt===null)brakeAt=w.at.z
 bike.control(w,dt,gas?1:0,turn,false,brake)
 lastAt.copy(w.at)
 const parts=Math.max(1,Math.ceil(Math.abs(drive.distance)/.12))
 for(let j=0;j<parts;j++){
  const nx=w.at.x+w.velocity.x*dt/parts,nz=w.at.z+w.velocity.z*dt/parts
  if(Math.abs(nx)>6.45||nz>1999){w.pace=0;blocked=true;break}
  w.at.set(nx,floor(nx,nz),nz)
 }
 if(brake&&w.pace===0&&brakeEnd===null)brakeEnd=w.at.z
 const went=Math.hypot(w.at.x-lastAt.x,w.at.z-lastAt.z)
 if(blocked){drive.reset();w.lean=w.bend=0}
 bike.step(w,dt,blocked?0:went,floor)
 if(!bike.contact.valid)contact++
 peak=Math.max(peak,w.pace*3.6)
 if(audio)audio.update(drive,{engine:.75,road:.6,ambient:0},{on:!blocked,mode:'driver',distance:0,pan:0,traffic:{level:0,pan:0,speed:0},road:'asphalt',bump:0})
}
function draw(){
 bike.eye(eye);camera.position.copy(eye)
 const pitch=bike.pitch+w.tilt
 camera.lookAt(eye.x+Math.sin(w.face),eye.y-Math.tan(pitch),eye.z+Math.cos(w.face))
 camera.rotateZ(cameraRoll(w.lean,.16));renderer.render(scene,camera)
 $('speed').textContent=Math.round(w.pace*3.6);$('rpm').textContent=Math.round(drive.rpm)
 $('run').textContent=w.at.z.toFixed(1)+' m　／　最高 '+peak.toFixed(1)+' km/h　／　'+elapsed.toFixed(1)+' 秒'
 $('msg').textContent=blocked?'試験路の端に到達':brakeEnd!==null?'制動距離 '+(brakeEnd-brakeAt).toFixed(1)+' m':''
}
$('reset').onclick=$('slope').onchange=()=>reset()
$('sound').onclick=async()=>{
 if(!audio){
  const ctx=new AudioContext(),limiter=ctx.createDynamicsCompressor(),out=ctx.createGain()
  limiter.connect(ctx.destination);audio=new RideAudio({ctx,limiter,out})
  await ctx.resume()
 }else if(audio.ctx.state==='running')await audio.ctx.suspend();else await audio.ctx.resume()
 $('sound').textContent=audio.ctx.state==='running'?'音を切る':'音を入れる'
}
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'&&e.code==='Space')return;if(e.code==='KeyR')reset();held.add(e.code);if(e.code==='Space')e.preventDefault()})
addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>held.clear())
let last=performance.now()
addEventListener('visibilitychange',()=>{last=performance.now();held.clear()})
function frame(now){
 if(!auto&&!document.hidden){step(Math.max(0,Math.min(.25,(now-last)/1000)),held.has('KeyW'),held.has('Space'),Number(held.has('KeyD'))-Number(held.has('KeyA')));draw()}
 last=now;requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
if(location.search.includes('playtest'))window.runCourse=async(g,end,action)=>{
 auto=true;reset(g)
 const rows=[]
 let angle=0,lean=0
 for(let i=1;i<=60*90&&!blocked;i++){
  const cruising=peak>=end
  const steer=cruising&&action==='turn'?1:0
  step(1/60,!cruising||action==='barrier'||steer,cruising&&action==='brake',steer)
  if(Math.abs(w.bend)>Math.abs(angle))angle=w.bend
  if(Math.abs(w.lean)>Math.abs(lean))lean=w.lean
  if(i%30===0)rows.push([elapsed,w.pace*3.6,drive.rpm,w.at.z,w.lean,w.bend])
  if(i%120===0){draw();await new Promise(requestAnimationFrame)}
  if(brakeEnd!==null||cruising&&action==='coast'&&w.pace<.1||steer&&Math.abs(w.face)>.35)break
 }
 draw();return {peak,rows,contact,blocked,z:w.at.z,braking:brakeEnd===null?null:brakeEnd-brakeAt,
   meter:bike.bike.K.dial.userData.readout,lean,angle}
}
