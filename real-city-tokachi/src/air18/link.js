// Optional local bridge. Personal Kawasaki files are never embedded or uploaded.
const AirLink18=(()=>{
 let leaving=false;
 function controls(){
  $('airAlight').onclick=()=>{if(Air18.alight())notify('正面入口へ　W で歩く・右ドラッグで方向転換')};
  addEventListener('pageshow',()=>{leaving=false;$('transferScreen').hidden=true;Air18.resetTrip()})
 }
 function arrive(){
  if(leaving||!Air18.canTransfer())return;
  Mobility17.stop();keys.clear();
  if(location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.pathname==='/'){
    leaving=true;
    $('transferScreen').hidden=false;
    requestAnimationFrame(()=>requestAnimationFrame(()=>location.assign('/arrival')))
  }else if(!$('connectHelp').open)$('connectHelp').showModal()
 }
 function hud(){
  const panel=$('airActions');if(!panel)return;
  if(!Air18.near()){if(!panel.hidden)panel.hidden=true;return}
  if(panel.hidden)panel.hidden=false;
  const note=Air18.prompt();
  if($('airNote').textContent!==note)$('airNote').textContent=note;
  $('airAlight').hidden=Air18.inside()||!(S.cab||S.drive)
 }
 return {controls,hud,arrive}
})();
