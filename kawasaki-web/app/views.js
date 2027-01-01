import {cameraRoll} from './vehicle/camera-bank.js'
import { createAtlas } from './views-map.js'

// Keep station walking, rail boarding, avatar collision and movement in Walker.
// Additional views are composed after the native, collision-aware camera is solved.
export function createViews(r) {
  const {THREE:T, camera, walker:w, world, terrain, renderer, places}=r
  const $=id=>document.getElementById(id), canvas=renderer.domElement
  const modes=['wide','district','ground','follow','driver','free']
  const presets={wide:[940,1.22],district:[135,.92]}
  const hints={wide:'ドラッグで移動　右ドラッグで旋回　ホイールで高度調整',district:'ドラッグで移動　右ドラッグで旋回　ホイールで高度調整',free:'WASD 移動　Q 下降　E 上昇　Shift 加速　ドラッグで見回し',driver:'W 加速　S 減速　A D 操舵　Space ブレーキ'}
  const keys=new Set(), offset=new T.Vector3(), position=new T.Vector3()
  const forward=new T.Vector3(), target=new T.Vector3(), up=new T.Vector3(0,1,0)
  const start=new T.Vector3(), rotation=new T.Quaternion()
  const modeButtons=[...document.querySelectorAll('[data-perspective]')]
  const clamp=T.MathUtils.clamp
  const aerial=()=>!!presets[mode], detached=()=>aerial() || mode==='free'
  let mode='ground', yaw=0, pitch=0, radius=0, height=0, drag=null, transition=0
  let fromFov=50, lastAddress='', lastRide=w.riding, tipTimer=0
  const address=({x,z})=>places.at(x,z)||'町名データなし'
  function refresh(){
    const addr=address(w.at)
    if(lastAddress!==addr){
      $('rc-address').textContent=lastAddress=addr
      $('rc-address').title=addr+'（町名は約20mの格子から取得）'
    }
  }
  function label(){
    for(const b of modeButtons)b.setAttribute('aria-pressed',String(b.dataset.perspective===mode))
    const hint=$('rc-view-tip')
    clearTimeout(tipTimer)
    hint.hidden=!hints[mode]
    hint.textContent=hints[mode]||''
    tipTimer=setTimeout(()=>{hint.hidden=true},4400)
  }
  function reset(){
    offset.set(0,0,0);height=0;transition=0;mode='ground';keys.clear();drag=null
    if(camera.fov!==50){camera.fov=50;camera.updateProjectionMatrix();r.light.resize()}
    const mini=r.getMap()
    if(mini)mini.pan={x:0,z:0}
    label()
  }
  function set(id) {
    if(!modes.includes(id))throw new RangeError('視点がありません '+id)
    if(r.current().busy)return false
    if(!w.on)return r.startWalk().then(()=>w.on && set(id))
    if(id==='driver' && !w.riding){
      r.rideScooter()
      if(!w.riding)return false
    }
    if(id==='ground' && w.riding)r.rideScooter()
    if(id==='follow' && !w.riding && w.ride){r.say('降車後に追従視点を使えます');return false}
    const previous=mode
    if(detached() || presets[id] || id==='free')w.keys.clear()
    keys.clear();drag=null;w.drag=null
    start.copy(camera.position);rotation.copy(camera.quaternion);fromFov=camera.fov
    transition=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1
    if(presets[id]){
      if(!aerial()){yaw=Math.PI;offset.set(0,0,0)}
      ;[radius,pitch]=presets[id]
    }else if(id==='free'){
      // Free flight is independent of avatar orientation, including when a train turns.
      position.copy(camera.position).sub(world.position).applyAxisAngle(up,-world.rotation.y)
      camera.getWorldDirection(forward).applyAxisAngle(up,-world.rotation.y)
      yaw=Math.atan2(forward.x,forward.z);pitch=-Math.asin(clamp(forward.y,-1,1))
      if(!detached())position.y+=2
    }else{
      offset.set(0,0,0)
      w.far=w.near=id==='follow'?(w.riding?(w.scooter.van?6.6:5.8):4.2):.35
      if(id==='driver'){w.yaw=w.face;w.pitch=w.scooter.pitch}
      else if(previous!==id)w.pitch=id==='follow'?.22:.1
    }
    mode=id;lastRide=w.riding;label()
    return true
  }
  function toggle(){return set(mode==='follow'?(w.riding?'driver':'ground'):'follow')}
  function focus(){
    if(!detached() || !w.on)return null
    if(mode==='free')return {x:position.x,z:position.z}
    return {x:w.at.x+offset.x,z:w.at.z+offset.z}
  }
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  function aerialFrame(dt){
    const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')
    const fly=mode==='free', p=fly?position:offset
    const step=(fly?Math.max(8,height*.44):radius*.54)*(fast?3:1)*dt
    yaw+=axis('ArrowLeft','ArrowRight')*dt*1.5
    pitch=clamp(pitch+axis('ArrowDown','ArrowUp')*dt,fly?-1.47:.47,1.53)
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const advance=axis('KeyW','KeyS')*step,side=axis('KeyA','KeyD')*step
    p.x+=sin*advance+cos*side;p.z+=cos*advance-sin*side
    if(fly){
      position.y+=axis('KeyE','KeyQ')*step
      const floor=terrain.at(p.x,p.z)
      position.y=clamp(position.y,floor+.7,floor+1160)
      height=position.y-floor
      target.set(sin*Math.cos(pitch),-Math.sin(pitch),cos*Math.cos(pitch)).add(position)
    }else{
      const x=w.at.x+p.x,z=w.at.z+p.z
      target.set(x,terrain.at(x,z),z)
      height=radius*Math.sin(pitch)
      position.set(x-sin*radius*Math.cos(pitch),target.y+height,z-cos*radius*Math.cos(pitch))
    }
    camera.position.copy(position).applyMatrix4(world.matrixWorld)
    camera.lookAt(target.applyMatrix4(world.matrixWorld))
    w.avatar.root.visible=true
  }
  function film(dt,now) {
    if(lastRide!==w.riding){
      lastRide=w.riding
      if(!detached())set(w.riding?'follow':'ground')
    }
    if(detached())aerialFrame(dt)
    else if(mode==='driver' && w.riding){
      // Rider's eye behind the original handlebar. Keep the moving front assembly and mirrors.
      const a=w.yaw,b=clamp(w.pitch+w.tilt,-.7,1.18)
      w.scooter.eye(position)
      camera.position.copy(position).applyMatrix4(world.matrixWorld)
      target.set(Math.sin(a)*Math.cos(b),-Math.sin(b),Math.cos(a)*Math.cos(b)).add(position)
      camera.lookAt(target.applyMatrix4(world.matrixWorld))
      camera.rotateZ(cameraRoll(w.lean,.17))
      w.avatar.root.visible=false
    }
    let fov=mode==='driver'?w.scooter.fov:mode==='wide'?56:50
    const cabin=w.riding&&w.scooter.van&&mode==='driver'
    const clip=cabin?.04:.2
    if(camera.near!==clip){camera.near=clip;camera.updateProjectionMatrix()}
    if(cabin)transition=0
    if(transition>0){
      transition=Math.max(0,transition-dt/.7)
      const t=transition*transition*(3-2*transition)
      camera.position.lerp(start,t);camera.quaternion.slerp(rotation,t)
      fov=T.MathUtils.lerp(fov,fromFov,t)
    }
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();if(!transition)r.light.resize()}
    refresh();atlas.update(now)
  }
  const atlas=createAtlas(r,set,address)
  const consume=e=>{e.preventDefault();e.stopImmediatePropagation()}
  canvas.addEventListener('pointerdown',e=>{
    if(!detached())return
    consume(e);canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,orbit:e.button===2||e.shiftKey}
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(!detached()||!drag)return
    consume(e)
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY
    if(drag.orbit || mode==='free'){
      yaw-=dx*.005;pitch+=dy*.004
    }else{
      const scale=2*radius*Math.tan(camera.fov*Math.PI/360)/Math.max(1,canvas.clientHeight)
      const f=dy/Math.max(.45,Math.sin(pitch)),s=Math.sin(yaw),c=Math.cos(yaw)
      offset.x+=scale*(dx*c+f*s);offset.z+=scale*(-dx*s+f*c)
    }
  },true)
  for(const action of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(action,()=>{drag=null},true)
  canvas.addEventListener('contextmenu',e=>{if(detached())consume(e)})
  canvas.addEventListener('wheel',e=>{
    if(!detached())return
    consume(e)
    if(aerial())radius=clamp(radius*Math.exp(clamp(e.deltaY,-300,300)*.0016),18,1250)
    else position.y-=e.deltaY*Math.max(.012,height*.001)
  },{capture:true,passive:false})
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||$('licenses').open)return
    if($('rc-atlas').open){
      if(e.code==='KeyU' && e.target!==$('rc-search')){consume(e);if(!e.repeat)atlas.close()}
      else e.stopImmediatePropagation()
      return
    }
    if(e.target.closest?.('select,input,textarea')){e.stopImmediatePropagation();return}
    if(e.code==='KeyU'){consume(e);if(!e.repeat){keys.clear();atlas.open()}return}
    const key=/^Digit([1-6])$/.exec(e.code)
    if(key){consume(e);if(!e.repeat)set(modes[Number(key[1])-1]);return}
    if(detached() && /^(?:Key[WSADQE]|ShiftLeft|ShiftRight|Space|Arrow(?:Left|Right|Up|Down))$/.test(e.code)){
      consume(e);keys.add(e.code)
    }
  },true)
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>{keys.clear();drag=null})
  modeButtons.forEach(b=>b.onclick=()=>{b.blur();set(b.dataset.perspective)})
  $('rc-atlas-open').onclick=()=>{keys.clear();atlas.open()}
  function state() {
    const {x,y,z}=w.at
    const origin=camera.position.clone().sub(world.position).applyAxisAngle(up,-world.rotation.y)
    return {mode,x,y,z,address:address(w.at),riding:w.riding,onTrain:!!w.ride,changing:transition>0,
      focus:focus()||{x,z},heading:detached()?yaw:w.yaw,eye:origin.toArray(),
      altitude:detached()?height:origin.y-terrain.at(origin.x,origin.z),...atlas.state()}
  }
  label()
  return {mode:()=>mode,film,focus,reset,toggle,altitude:()=>detached()&&!transition?height:0,
    api:{set,state,openMap:atlas.open,closeMap:atlas.close,pick:atlas.pick,visit:atlas.visit}}
}
