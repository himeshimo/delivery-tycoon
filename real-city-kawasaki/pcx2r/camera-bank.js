// One preference for every rider camera on this origin. Never modify the vehicle pose.
const key='real-city:vehicle:camera-bank:1'
let enabled=true

// Called after lookAt has established the horizon. No storage I/O in the frame loop.
export function cameraRoll(lean,gain){
  return enabled ? lean*gain : 0
}

export function mountBankSetting(host){
  host.innerHTML=`<label>運転席のバンク連動
    <select name="cameraBank" aria-label="運転席のバンク連動">
      <option value="on">ON　車体に連動</option>
      <option value="off">OFF　水平を保つ</option>
    </select>
  </label><small role="status"></small>`
  const select=host.querySelector('select'),notice=host.querySelector('small')
  function saved(ok){
    notice.textContent=ok?'':'保存できないため、今回のみ適用します。'
    notice.style.display=ok?'none':'block'
  }
  function restore(){
    try{
      enabled=localStorage.getItem(key)!=='off'
      saved(true)
    }catch{saved(false)}
    select.value=enabled?'on':'off'
  }
  select.addEventListener('change',()=>{
    enabled=select.value==='on'
    try{
      localStorage.setItem(key,select.value)
      saved(true)
    }catch{saved(false)}
  })
  // An already open test course and the city must agree; the last writer wins.
  window.addEventListener('storage',e=>{
    if(e.key===key||e.key===null)restore()
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
  restore()
}
