import * as T from 'three'
import {RearViews} from './rear.js'
import {RideAudio} from './ride-audio.js'
const defaults={quality:'standard',engine:.75,road:.62,ambient:.70}
const storeKey='real-city:kawasaki:ride:2'
const distanceTo=(x,z)=>Math.hypot(x,z)
const bound=x=>Math.max(-1,Math.min(1,x))

export function setupRide({walker:w,bike,world,camera,renderer,scene,sound,streetcars,terrain}){
  const settings={...defaults}
  try{
    const raw=JSON.parse(localStorage.getItem(storeKey))
    if(['off','light','standard','high'].includes(raw?.quality))settings.quality=raw.quality
    for(const k of ['engine','road','ambient'])if(raw?.[k]>=0&&raw[k]<=1)settings[k]=+raw[k]
  }catch{}
  const mirrors=new RearViews(bike.bike,bike.drive.spec.mirrors)
  const panel=document.createElement('dialog')
  panel.id='ride-settings'
  panel.innerHTML=`<form method="dialog">
    <header><div><small>PCX 125</small><h2>走行設定</h2></div><button aria-label="閉じる">×</button></header>
    <label>ミラー画質<select name="quality"><option value="high">高品質</option><option value="standard">標準</option><option value="light">軽量</option><option value="off">OFF</option></select></label>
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
  for(const el of panel.querySelectorAll('input,select')){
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
  const d=bike.drive
  const key=e=>{
    if(panel.open){e.stopPropagation();return}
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
  const eye=new T.Vector3(),right=new T.Vector3(),target=new T.Vector3()
  let lastY=null,scan=0,traffic={level:0,pan:0,speed:0}
  const api={settings,mirrors,drive:d,audio:null,muteTest:false,
    update(mode,now){
      mirrors.update(renderer,scene,now,mode==='driver'&&w.riding?settings.quality:'off',d)
      if(api.audio&&api.muteTest!==api.disconnected){
        for(const node of [api.audio.pan,api.audio.ambient]){
          node.disconnect()
          if(!api.muteTest)node.connect(sound.limiter)
        }
        api.disconnected=api.muteTest
      }
      if(!sound.ready||api.muteTest){
        if(api.audio&&api.muteTest)for(const channel of ['engine','road','ambient'])api.audio[channel].gain.value=0
        return
      }
      if(!api.audio)api.audio=new RideAudio(sound)
      eye.copy(camera.position).sub(world.position).applyAxisAngle(T.Object3D.DEFAULT_UP,-world.rotation.y)
      right.set(1,0,0).applyQuaternion(camera.quaternion).applyAxisAngle(T.Object3D.DEFAULT_UP,-world.rotation.y)
      const pan=(x,z)=>bound(((x-eye.x)*right.x+(z-eye.z)*right.z)/Math.max(1,distanceTo(x-eye.x,z-eye.z)))
      if(now>scan){
        scan=now+110
        let closest=42
        traffic={level:0,pan:0,speed:0}
        for(const car of streetcars.cars){
          if(car.gone)continue
          const lane=streetcars.lanes[car.lane]
          if(!lane?.box)continue
          const [cx,cz,r]=lane.box
          if(Math.abs(cx-eye.x)>r+42||Math.abs(cz-eye.z)>r+42)continue
          const [x,z]=streetcars.point(car,car.s),dist=distanceTo(x-eye.x,z-eye.z)
          if(dist>=closest)continue
          closest=dist
          const speed=Math.abs(car.speed??car.v??0)
          traffic={level:(1-dist/42)**2*(.35+.65*Math.min(1,speed/10)),pan:pan(x,z),speed}
        }
      }
      target.copy(bike.root.position)
      const road=terrain.roadAt(w.at.x,w.at.z)
      const surface=w.at.y>(road??(terrain.at(w.at.x,w.at.z)-.6))+.38?'deck':road==null?'rough':'asphalt'
      const bump=lastY===null?0:Math.abs(target.y-lastY-Math.sin(bike.contact.grade)*d.travel)
      lastY=w.riding?target.y:null
      api.audio.update(d,settings,{on:w.riding,mode,pan:pan(target.x,target.z),
        distance:eye.distanceTo(target),traffic,road:surface,bump})
    }}
  return api
}
