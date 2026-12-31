// Optional local bridge. Personal Kawasaki files are never embedded or uploaded.
const AirLink18=(()=>{
 function controls(){
  $('airAlight').onclick=()=>{if(Air18.alight())notify('正面入口へ　W で歩く・右ドラッグで方向転換')};
  $('toKawasaki').onclick=()=>{
   if(!Air18.canTransfer())return;
   Mobility17.stop();keys.clear();
   if(location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.pathname==='/'){
    $('transferScreen').hidden=false;
    requestAnimationFrame(()=>requestAnimationFrame(()=>location.assign('/arrival')))
   }else $('connectHelp').showModal()
  };
  addEventListener('pageshow',()=>{$('transferScreen').hidden=true})
 }
 function hud(){
  const panel=$('airActions');if(!panel)return;
  if(!Air18.near()){if(!panel.hidden)panel.hidden=true;return}
  if(panel.hidden)panel.hidden=false;
  const note=Air18.prompt();
  if($('airNote').textContent!==note)$('airNote').textContent=note;
  $('airAlight').hidden=Air18.inside()||!(S.cab||S.drive);
  $('toKawasaki').hidden=!Air18.canTransfer()
 }
 return {controls,hud}
})();
