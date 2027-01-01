import {mountBankSetting} from './camera-bank.js'
import {selector} from './selector.js'
import * as T from 'three'
import {RearViews} from './rear.js'
import {RideAudio} from './ride-audio.js'
const defaults={quality:'standard',engine:.75,road:.62,ambient:.70}
const storeKey='delivery-tycoon:kawasaki:ride:pcx2r'
const bound=x=>Math.max(-1,Math.min(1,x))

export function setupRide({walker:w,bike,world,camera,renderer,scene,sound,streetcars,terrain}){
  const settings={...defaults}
  try{
    const raw=JSON.parse(localStorage.getItem(storeKey))
    if(['off','light','standard','high'].includes(raw?.quality))settings.quality=raw.quality
    for(const k of ['engine','road','ambient'])if(raw?.[k]>=0&&raw[k]<=1)settings[k]=+raw[k]
  }catch{}
  let mirrors=new RearViews(bike.bike,bike.drive.spec.mirrors)
  const panel=document.createElement('dialog')
  panel.id='ride-settings'
  panel.innerHTML=`<form method="dialog">
    <header><div><small>PCX 125</small><h2>走行設定</h2></div><button aria-label="閉じる">×</button></header>
    <label>ミラー画質<select name="quality"><option value="high">高品質</option><option value="standard">標準</option><option value="light">軽量</option><option value="off">OFF</option></select></label>
    <div data-bank></div>
    <section>音量 <span>上部の音声ボタンで一括切替</span></section>
    <label>エンジン<input type="range" name="engine"><output></output></label>
    <label>走行音<input type="range" name="road"><output></output></label>
    <label>環境音<input type="range" name="ambient"><output></output></label>
    <section>運転操作</section><p>W　加速　／　S　制動・再押下で後退<br>Space　ブレーキ　／　Shift　低速モード<br>Z・X・C　左折・解除・右折<br>B　ホーン　／　L　ハイビーム</p>
    <a href="./course.html" target="_blank" rel="noopener">専用試験路を開く ↗</a></form>`
  document.body.append(panel)
  const style=document.createElement('style')
  style.textContent=`#ride-settings{padding:0;background:#12202b;color:#f1f6f6;width:min(370px,91vw);border:1px solid #405361;border-radius:16px;box-shadow:0 18px 70px #0007;font:14px system-ui}
  #ride-settings::backdrop{background:#080f1688}#ride-settings form{padding:24px}
  #ride-settings header,#ride-settings label,#ride-settings section{display:flex;align-items:center;justify-content:space-between;gap:10px}
  #ride-settings h2{font-size:22px;margin:2px 0 14px}#ride-settings small,#ride-settings a{color:#8ce4d2;font-weight:700}
  #ride-settings button,#ride-settings select{color:white;background:#233947;border:1px solid #4e6572;border-radius:8px;padding:7px 12px;cursor:pointer}
  #ride-settings button{font-size:19px}#ride-settings label{min-height:40px}
  #ride-settings section{margin:16px 0 8px;border-top:1px solid #38505a;padding-top:14px;color:#8ce4d2}
  #ride-settings span{font-size:11px;color:#bcced7}#ride-settings input{accent-color:#78dcca;margin-left:auto;width:44%}
  #ride-settings output{width:40px;text-align:right;font-variant-numeric:tabular-nums}
  #ride-settings p{line-height:1.9;font-size:13px;color:#d6e4ee}#ride-settings a{font-size:13px}`
  document.head.append(style)
  const btn=document.createElement('button')
  btn.id='ride-menu';btn.textContent='走行設定';document.querySelector('#noise').after(btn)
  btn.onclick=()=>{w.keys.clear();bike.drive.horn=false;btn.blur();panel.showModal()}
  for(const el of panel.querySelectorAll('input[type=range],select[name=quality]')){
    const isQ=el.name==='quality'
    el.value=isQ?settings.quality:Math.round(settings[el.name]*100)
    const label=()=>{if(!isQ)el.nextElementSibling.value=el.value+'%'}
    label()
    el.oninput=()=>{
      settings[el.name]=isQ?el.value:el.valueAsNumber/100
      label()
      try{localStorage.setItem(storeKey,JSON.stringify(settings))}catch{}
    }
  }
  mountBankSetting(panel.querySelector('[data-bank]'))
  let d=bike.drive
  w.rcTraffic=streetcars
  const mirrorSets=new Map([[bike,mirrors]])
  const vanKey=selector(panel,btn,w,()=>bike,next=>{
    const newSet=mirrorSets.get(next)||new RearViews(next.bike,next.drive.spec.mirrors)
    mirrorSets.set(next,newSet)
    mirrors.update(renderer,scene,performance.now(),'off',d,camera)
    newSet.town=mirrors.town
    bike.pause=false
    w.selectVehicle(next)
    bike=next;bike.pause=true
    d=api.drive=bike.drive;mirrors=api.mirrors=newSet
    lastY=null;scan=surfaceAt=-1
  })
  const key=e=>{
    if(panel.open){e.stopPropagation();return}
    if(w.riding&&bike.van&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['KeyJ','KeyK','KeyY','KeyO','KeyI'].includes(e.code)){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.type==='keydown'&&!e.repeat)vanKey(d,e.code)
      return
    }
    if(!w.riding||e.altKey||e.ctrlKey||e.metaKey||!['KeyZ','KeyX','KeyC','KeyB','KeyL'].includes(e.code))return
    e.stopPropagation();e.preventDefault()
    if(e.code==='KeyB')d.horn=e.type==='keydown'
    else if(e.type==='keydown'&&!e.repeat){
      if(e.code==='KeyL')d.beam=!d.beam
      else d.turn=({KeyZ:'left',KeyC:'right',KeyX:'off'})[e.code]
    }
  }
  window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true)
  window.addEventListener('blur',()=>{d.horn=false;w.keys.clear()})
  const eye=new T.Vector3(),right=new T.Vector3()
  const traffic={level:0,pan:0,speed:0}
  const listener={on:false,mode:'',distance:0,pan:0,traffic,road:'asphalt',bump:0}
  const pan=(x,z)=>bound(((x-eye.x)*right.x+(z-eye.z)*right.z)/Math.max(1,Math.hypot(x-eye.x,z-eye.z)))
  let lastY=null,scan=-1,surfaceAt=-1
  function nearestCar(){
    traffic.level=traffic.pan=traffic.speed=0
    let closest=42*42
    for(let i=0;i<streetcars.cars.length;i++){
      const car=streetcars.cars[i]
      if(car.gone)continue
      const box=streetcars.lanes[car.lane]?.box
      if(!box||Math.abs(box[0]-eye.x)>box[2]+42||Math.abs(box[1]-eye.z)>box[2]+42)continue
      const pt=streetcars.point(car,car.s),dx=pt[0]-eye.x,dz=pt[1]-eye.z
      const r2=dx*dx+dz*dz
      if(r2>=closest)continue
      closest=r2
      const dist=Math.sqrt(r2),speed=Math.abs(car.speed??car.v??0)
      traffic.level=(1-dist/42)**2*(.35+.65*Math.min(1,speed/10))
      traffic.pan=bound((dx*right.x+dz*right.z)/Math.max(1,dist))
      traffic.speed=speed
    }
  }
  const api={settings,mirrors,drive:d,audio:null,muteTest:false,disconnected:false,
    update(mode,now){
      mirrors.update(renderer,scene,now,mode==='driver'&&w.riding?settings.quality:'off',d,camera)
      if(api.muteTest!==api.disconnected){
        api.audio?.setMuted(api.muteTest)
        api.disconnected=api.muteTest
      }
      if(!sound.ready||api.muteTest){
        lastY=null;scan=surfaceAt=-1
        return
      }
      if(!api.audio)api.audio=new RideAudio(sound)
      const target=bike.root.position
      const changed=listener.mode!==mode||listener.on!==w.riding
      const spatial=mode!=='driver'&&mode!=='follow'
      listener.on=w.riding
      listener.mode=mode
      if(changed||now>=scan||(spatial&&api.audio.connected)){
        eye.copy(camera.position).sub(world.position).applyAxisAngle(T.Object3D.DEFAULT_UP,-world.rotation.y)
        right.set(1,0,0).applyQuaternion(camera.quaternion).applyAxisAngle(T.Object3D.DEFAULT_UP,-world.rotation.y)
        if(changed||now>=scan){
          scan=now+110
          nearestCar()
        }
        listener.pan=spatial?pan(target.x,target.z):0
        listener.distance=spatial?eye.distanceTo(target):0
      }
      if(w.riding&&(changed||now>=surfaceAt)){
        const road=terrain.roadAt(w.at.x,w.at.z)
        listener.road=w.at.y>(road??(terrain.at(w.at.x,w.at.z)-.6))+.38?'deck':road==null?'rough':'asphalt'
        surfaceAt=now+60
      }
      listener.bump=lastY===null?0:Math.abs(target.y-lastY-Math.sin(bike.contact.grade)*d.travel)
      lastY=w.riding?target.y:null
      api.audio.update(d,settings,listener)
    }}
  return api
}
