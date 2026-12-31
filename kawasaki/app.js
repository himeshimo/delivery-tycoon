'use strict';
const el=id=>document.getElementById(id), data={}, names=['dem','osm','plateau'];
let fetchedMs=0, processingStart=0;
const byHttp=location.protocol==='http:'||location.protocol==='https:';
const log=s=>{let p=el('log');p.textContent+=s+'\n';p.scrollTop=p.scrollHeight};
const statusOf=(k,s)=>el('status-'+k).textContent=s;
const note=t=>el('message').textContent=t;
const show=k=>statusOf(k,k==='dem'?data[k].heights.length.toLocaleString()+' 地点':k==='osm'?data[k].roads.length.toLocaleString()+' 本':data[k].buildings.length.toLocaleString()+' 棟');
const hasData=()=>data.osm&&data.dem&&data.plateau;
function downloadFile(name,blob){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function validate(k,d){
 const matches=a=>Array.isArray(a)&&Math.abs(a[0]-139.5685)<1e-7&&Math.abs(a[1]-35.616)<1e-7;
 if(k==='dem'&&(!matches(d.origin)||![257,385].includes(d.n)||(d.ny||257)!==257||d.step!==8||d.heights?.length!==d.n*257||d.heights.some(v=>!Number.isFinite(v))))throw Error('標高グリッドが一致しません');
 if(k==='osm'&&(!matches(d.meta?.origin)||!d.roads?.length||!d.rails?.length||!d.points))throw Error('OSM 範囲または形式が一致しません');
 if(k==='plateau'&&(!matches(d.metadata?.origin)||!d.buildings?.length))throw Error('PLATEAU 範囲または形式が一致しません');
 return d
}

function busy(flag){el('launch').disabled=flag}
async function init(){
 busy(true);note('公開用の地図データを読み込んでいます…');
 await Promise.all(["osm","plateau","dem","network","streets-extra"].map(async k=>{
  const r=await fetch('data/'+k+'.json');
  if(!r.ok)throw Error(k+' HTTP '+r.status);
  data[k]=await r.json();
 }));
 for(const k of names){validate(k,data[k]);show(k)}
 note('地図はすべて同梱されています。N で登戸駅を巡り、M で高架下を歩けます。')
 busy(false);
 if(location.hash!=='#setup')await openMap(data,false,0)
}
async function openMap(input,test,start){
 try{
  busy(true);note('地形と道路網を処理しています。');
  await new Promise(r=>requestAnimationFrame(r));
  processingStart=performance.now();
  await Promise.all([window.Signage.ready,window.StationArt.ready]);
  if(window.RailRequired&&!window.NambuRail)throw Error("鉄道原本の読込に失敗しました。試遊版を再展開してください。");
  if(window.NambuRail)await Promise.all([window.StockDirect03.prepare(THREE,window.NambuRail),window.PlatformDirect03.prepare()]);
  let bundle=Geo.prepare(input.osm,input.dem,input.plateau);
  if(input.plateau){
   const stats=bundle.core.stats;
   stats.useCodeCount=stats.knownUse;
   stats.knownUse=input.plateau.buildings.filter(b=>b[2]!=null&&String(b[2])!=='461').length;
  }
  if(!test&&input.plateau&&window.RealRoute){
   const safe=RealRoute.find(bundle.core,input.plateau);
   if(safe)bundle.core.route=safe;
  }
  if(test){el('region').textContent='描画テスト・架空地形';document.querySelector('footer').textContent='架空データ　／　実在地域の検証対象外';el('export').hidden=true}
  else if(!input.plateau){el('region').textContent='多摩区・OSM建物で代用';el('credit').hidden=true}
  else if(input.plateau.metadata.failed){el('region').textContent='一部の建物データ欠損'}
  if(new URLSearchParams(location.search).has('lite'))el('enhance').checked=false;
  let network=input.network;
  if(!test&&byHttp&&!network){
   const res=await fetch('data/network.json');if(res.ok)network=await res.json()
  }
  createCity(bundle,test,start,input.plateau?.buildings,network);
  el('setup').hidden=true;el('controls').hidden=false
 }catch(e){console.error(e);log(String(e));note('表示を開始できません。'+e.message+'　WebGL と取得ログを確認してください。');busy(false)}
}

el('launch').onclick=()=>openMap(data,false,performance.now());
el('export').onclick=()=>downloadFile('REAL-CITY-data.json',new Blob([JSON.stringify({...data,roadAtlas:RoadAtlas,wide:Region03.exportOSM(),drives:Trips03})],{type:'application/json'}));
init().catch(e=>{note('地図読み込み失敗: '+e.message);busy(false)});
