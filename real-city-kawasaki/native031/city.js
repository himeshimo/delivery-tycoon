// Main module extension. Keep the engine's own animation clock, train ownership and walker.
const shell=document.getElementById('city')
const rcEl=id=>document.getElementById(id)
const rcBtn=(id,fn)=>{rcEl(id).onclick=e=>{e.currentTarget.blur();fn()}}
const rcSun=scene.children.filter(o=>o.isDirectionalLight).map(o=>[o,o.intensity,o.color.clone()])
const rcFog=scene.fog.color.clone(),rcAmbient=scene.environmentIntensity
window.rcNight=false
function rcSetNight(on){
 if(on===window.rcNight)return
 window.rcNight=on
 for(const [o,power,tint] of rcSun){
   o.intensity=power*(on?.065:1)
   o.color.copy(tint)
   if(on)o.color.set('#91afff')
 }
 for(const obj of scene.children){
   const u=obj.material?.uniforms?.rcSky
   if(u)u.value=on?0:1
 }
 scene.environmentIntensity=on?.082:rcAmbient
 if(on)scene.fog.color.set('#182746')
 else scene.fog.color.copy(rcFog)
 rcEl('time').textContent=on?'昼にする':'夜にする'
 window.dispatchEvent(new Event('rc-light'))
}
function rcRefresh(){
 if(busy)return
 rcEl('noise').textContent=sound.on?'音を切る':'音を入れる'
 rcEl('eye').textContent=walker.far>.6?'一人称視点':'追従視点'
 rcEl('motor').textContent=walker.riding?'降りる':'スクーター'
 rcEl('motor').disabled=!!walker.ride
 rcEl('travel').textContent=walker.ride?'乗車中　'+stations[next].name+'方面':walker.riding?'走行　'+Math.round(Math.abs(walker.pace)*3.6)+' km/h':'徒歩'
}
async function rcVisit(key,initial=false){
 if(busy)return
 const spec=rcSpots[key]
 if(!spec)return
 rcEl('how').hidden=true
 rcEl('guide').setAttribute('aria-expanded','false')
 walker.keys.clear()
 busy=true
 try{
   if(!initial)reopen(spec[0]+'へ移動中')
   if(auto.on)setAuto(false)
   const point=await standAt(rc031,spec)
   rcEl('jump').value=key
   return point
 }finally{
   last=performance.now()
   busy=false
   finish()
   rcRefresh()
 }
}
window.RealCity={night:rcSetNight,visit:rcVisit}
if(!rcTest){
 reopen('登戸駅前へ')
 await startWalk()
 if(!walker.on)throw Error('歩行者データを読めません。配布フォルダの models を確認してください。')
 for(const [k,[label]] of Object.entries(rcSpots))rcEl('jump').add(new Option(label,k))
 rcEl('jump').onchange=e=>{const el=e.currentTarget;el.blur();rcVisit(el.value)}
 rcEl('quality').onchange=e=>{const el=e.currentTarget;el.blur();setGrade(Number(el.value))}
 rcBtn('time',()=>rcSetNight(!window.rcNight))
 rcBtn('noise',()=>{setSound(!sound.on);rcRefresh()})
 rcBtn('motor',()=>{rideScooter();rcRefresh()})
 rcBtn('eye',()=>{walker.far=walker.near=walker.far>.6?.35:4.2;rcRefresh()})
 rcBtn('credits',()=>rcEl('licenses').showModal())
 rcBtn('guide',()=>{const box=rcEl('how');box.hidden=!box.hidden;rcEl('guide').setAttribute('aria-expanded',String(!box.hidden))})
 addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||rcEl('licenses').open)return
  if(e.code==='KeyH')document.body.classList.toggle('quiet')
  if(e.code==='KeyV')rcEl('eye').click()
  if(e.code==='Escape'&&!rcEl('how').hidden)rcEl('guide').click()
 })
 await rcVisit('station',true)
 shell.hidden=false
 say('左のエスカレーターを上がり、右へ進むとJR改札です。',5)
 setInterval(rcRefresh,300)
 document.body.dataset.ready='1'
}else document.body.classList.add('quiet')
