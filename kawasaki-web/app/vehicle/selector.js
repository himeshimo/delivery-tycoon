import {getVehicle,remember} from './fleet.js'

const cameraKey='real-city:vehicle:durvan:seat:1'
const limits={height:[-4,4,0],slide:[-5,6,0],fov:[62,82,71]}
const name={height:'高さ',slide:'前後',fov:'画角'}
export function selector(panel,btn,w,active,swap){
  const pick=document.createElement('div')
  pick.innerHTML=`<label>試遊車両<select name="vehicle"><option value="durvan">DURVAN</option><option value="pcx">PCX 125</option></select></label>
     <div role="status" class="advice"></div>
     <div id="van-eye"><section>運転席　<span>前方が ＋</span></section></div>`
  panel.querySelector('header').after(pick)
  const form=panel.querySelector('form'),select=form.elements.vehicle
  const advice=pick.querySelector('.advice'),seat=pick.querySelector('#van-eye')
  const style=document.createElement('style')
  style.textContent=`body.van-driver #city header{top:18px;left:50%;transform:translateX(-50%);gap:5px;padding:6px}
    body.van-driver #city header :is(.brand,.mark){display:none}
    body.van-driver #city .spot,body.van-driver #jump{width:min(14vw,190px)}
    @media(max-width:1180px){body.van-driver #city header{top:auto;bottom:82px;left:12px;transform:none}}
    #ride-settings{max-height:90dvh;overflow:auto}
    #ride-settings .advice{font-size:12px;color:#ffd6a0}
    #ride-settings .gear{display:flex;gap:6px;margin-top:8px}
    #ride-settings .gear button{flex:1;font-size:14px;font-weight:700;padding:6px}
    #ride-settings .gear button[aria-pressed=true]{color:#092633;background:#89e1cc}
    #ride-settings [hidden]{display:none}
    #ride-settings #van-eye label{min-height:32px}
    #ride-settings #van-eye output{width:52px}
    #ride-settings #van-eye input{width:54%}
    #ride-settings label select{font:inherit}
    #ride-settings form{padding:18px 22px}`
  document.head.append(style)
  const gears=document.createElement('div')
  gears.innerHTML='<div class="gear"></div><p>J・K　シフトを前後　／　I　始動・停止<br>Y　ハザード　／　O　ワイパー<br>停車中に P・R・N・D を選択。R は W で後退。D・R はブレーキを離すと低速で進みます。</p>'
  form.querySelector('p').after(gears)
  const prefs={}
  try{Object.assign(prefs,JSON.parse(localStorage.getItem(cameraKey)))}catch{}
  for(const [key,[lo,hi,def]] of Object.entries(limits)){
    const label=document.createElement('label')
    label.innerHTML=name[key]+'<input type="range" name="'+key+'" min="'+lo+'" max="'+hi+'"><output></output>'
    const input=label.querySelector('input')
    input.value=Number.isFinite(prefs[key])?prefs[key]:def
    const read=()=>{
      prefs[key]=input.valueAsNumber
      input.nextElementSibling.value=input.value+(key==='fov'?'°':' cm')
    }
    read()
    input.oninput=()=>{
      read();active().adjust(prefs)
      try{localStorage.setItem(cameraKey,JSON.stringify(prefs))}catch{}
    }
    seat.append(label)
  }
  function show(){
    const car=active(),d=car.drive
    btn.textContent=car.label+' 設定'
    panel.querySelector('small').textContent=car.label
    select.value=car.id
    form.querySelector('a').href='./course.html?vehicle='+car.id
    panel.querySelector('[data-bank]').hidden=!!car.van
    seat.hidden=gears.hidden=!car.van
    if(car.van){
      car.adjust(prefs)
      for(const b of gears.querySelectorAll('button')){
        b.setAttribute('aria-pressed',d.gear===b.textContent)
        b.disabled=!w.riding
      }
    }
  }
  const slots=['P','R','N','D']
  function change(g){
    if(!active().drive.setGear(g)){
      advice.textContent='停車してから切り替えてください'
      return
    }
    advice.textContent=''
    show()
  }
  for(const g of slots){
    const b=document.createElement('button')
    b.textContent=g;b.type='button';b.onclick=()=>change(g)
    gears.firstElementChild.append(b)
  }
  select.onchange=async()=>{
    const requested=select.value
    select.disabled=true
    advice.textContent='車両を準備中…'
    try{
      const next=await getVehicle(requested)
      if(w.ride||!panel.open||Math.abs(w.pace)>.1){
        advice.textContent='駅の外で停車してから選択してください'
        return
      }
      if(next!==active())swap(next)
      remember(requested)
      advice.textContent=w.riding?'':'運転席は 5 キーで選べます'
    }catch(e){advice.textContent='車両を読み込めませんでした';console.error(e)}
    finally{select.disabled=false;show()}
  }
  btn.onclick=()=>{
    w.keys.clear();active().drive.horn=false;active().pause=true
    btn.blur();advice.textContent='';show();panel.showModal()
  }
  panel.onclose=()=>{active().pause=false}
  show()
  return (d,code)=>{
    if(code==='KeyY')d.turn=d.turn==='hazard'?'off':'hazard'
    if(code==='KeyO')d.wiper=!d.wiper
    if(code==='KeyI')d.setRunning(!d.running)
    if(code==='KeyJ'||code==='KeyK'){
      const i=slots.indexOf(d.gear)+(code==='KeyJ'?-1:1)
      if(slots[i])change(slots[i])
    }
  }
}
