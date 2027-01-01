// Same-origin Pages and optional local bridge. Personal Kawasaki files are never embedded or uploaded.
const AirLink18=(()=>{
 let leaving=false,choice;
 const pages=location.origin==='https://himeshimo.github.io'&&
   ['/delivery-tycoon/tokachi/','/delivery-tycoon/tokachi/index.html'].includes(location.pathname);
 const local=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.pathname==='/';
 const destination=pages?'./arrival.html':local?'/arrival':null;
 const blocked=()=>leaving||!!choice?.open;
 function controls(){
  choice=document.createElement('dialog');
  choice.id='transferChoice';
  choice.setAttribute('aria-labelledby','transferTitle');
  choice.setAttribute('aria-describedby','transferRoute transferNote');
  choice.innerHTML=`
   <style>
    #transferChoice{width:min(396px,92vw);padding:clamp(16px,5vw,26px);background:#102932}
    #transferChoice small{color:var(--a);font-size:12px;letter-spacing:.13em;font-weight:700}
    #transferChoice h2{margin:10px 0 18px;font-size:clamp(18px,5vw,23px)}
    #transferRoute{display:flex;align-items:center;gap:8px;font-weight:650;font-size:14px;border-block:1px solid #ffffff26;padding-block:14px}
    #transferRoute svg{flex:1;min-width:24px;color:var(--a)}
    #transferNote{margin:14px 0 20px;font-size:13px}
    #transferChoice footer{display:flex;gap:12px}
    #transferChoice button{flex:1;min-height:44px;border:1px solid #ffffff42;font-size:14px}
    #transferChoice button:focus-visible{outline:2px solid var(--a)}
    #transferGo{color:#103631;background:var(--a)}
    #transferGo:hover{background:white}
   </style>
   <small>搭乗口 3　/　GATE 03</small>
   <h2 id="transferTitle">川崎へ移動しますか？</h2>
   <div id="transferRoute">とかち帯広空港
    <svg viewBox="0 0 64 20" aria-hidden="true"><circle cx="5" cy="10" r="3"/><path d="M13 10h47m-7-6 7 6-7 6"/></svg>
    京急川崎駅
   </div>
   <p id="transferNote"></p>
   <footer><button id="transferStay" autofocus>キャンセル</button><button id="transferGo">移動する</button></footer>`;
  document.body.appendChild(choice);
  $('transferNote').textContent=destination?'京急川崎駅の中央口から徒歩で再開します。':'十勝版を単体で起動しています。「移動する」を選ぶと、川崎版への接続方法を表示します。';
  $('transferStay').onclick=()=>choice.close();
  $('transferGo').onclick=depart;
  $('airAlight').onclick=()=>{if(Air18.alight())notify('正面入口へ　W で歩く・右ドラッグで方向転換')};
  addEventListener('pageshow',()=>{leaving=false;$('transferScreen').hidden=true;Air18.resetTrip()})
 }
 function arrive(){
  if(blocked()||!Air18.canTransfer())return;
  Mobility17.stop();keys.clear();
  choice.showModal()
 }
 function depart(){
  if(!choice.open||!Air18.canTransfer())return;
  choice.close();
  if(destination){
    leaving=true;
    $('transferScreen').hidden=false;
    requestAnimationFrame(()=>requestAnimationFrame(()=>location.assign(destination)))
  }else if(!$('connectHelp').open)$('connectHelp').showModal()
 }
 function hud(){
  const panel=$('airActions');if(!panel)return;
  if(!Air18.near()){if(!panel.hidden)panel.hidden=true;return}
  if(panel.hidden)panel.hidden=false;
  const note=Pier18R.waiting()&&!blocked()?'もう一度確認するには一歩下がって乗降口へ':Air18.prompt();
  if($('airNote').textContent!==note)$('airNote').textContent=note;
  $('airAlight').hidden=Air18.inside()||!(S.cab||S.drive)
 }
 return {controls,hud,arrive,blocked}
})();
