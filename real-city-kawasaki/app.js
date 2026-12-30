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
async function save(k,d){
 data[k]=validate(k,d);show(k);
 if(byHttp){
  try{
   let r=await fetch('data/'+k+'.json',{method:'POST',headers:{'Content-Type':'application/json','X-Real-City':'cache-1'},body:JSON.stringify(d)});
   if(!r.ok)throw Error('HTTP '+r.status);log(k+'　保存完了');return
  }catch(e){log(k+'　保存できません。既存ファイルは保持します。'+e.message)}
 }
 log('メモリ上のデータを保管するには地図情報から「地理データ保存」を選んでください。');
}
function launchBundled(reason){
 const p=el('message'),a=document.createElement('a');
 a.href='./REAL-CITY-0.3-Play.html';
 a.textContent='同梱地図で駅舎・鉄道を表示';
 p.replaceChildren(reason+' ',a);
}
function ready(){
 for(const k of names)if(data[k])show(k);else statusOf(k,'未取得');
 el('launch').textContent=hasData()?'保存した地図を開く':'地理データを取得して開く';
 note(hasData()?'ローカルのデータを使用します。':(byHttp?'初回は通信が必要です。':'ブラウザ単独モードです。')+' 地理院・Overpass・PLATEAU から不足分を取得します。通信量は数百 MB になる場合があります。');
 el('launch').disabled=false
}
async function init(){
 busy(true);
 // A file URL cannot fetch the separate JSON layers. Keep the complete release
 // together, including its railway topology and station-building references.
 if(location.protocol==='file:' && location.hash!=='#setup'){
  note('同梱の地図を開いています。');
  location.replace('./REAL-CITY-0.3-Play.html'+location.search+location.hash);
  return
 }
 if(byHttp)await Promise.all(names.map(async k=>{
  try{
   let r=await fetch('data/'+k+'.json',{cache:'no-store'});if(r.status===404)return;
   if(!r.ok)throw Error('HTTP '+r.status);
   data[k]=validate(k,await r.json());log(k+'　ローカルファイル')
  }catch(e){log(k+'　'+e.message)}
 }));
 ready();busy(false);
 if(!hasData())launchBundled('未取得の地図があります。新規取得は開発用で、駅舎や鉄道に対応しない場合があります。');
 if(hasData()&&location.hash!=='#setup'){
  const rows=data.plateau.buildings, meta=data.plateau.metadata;
  const valid=meta?.baseCount===8325 && meta?.eastCount===3561 && rows.length===11886 &&
   data.osm.tours?.J && data.osm.rails.length===71 && data.dem.n===385 &&
   Integrity.prepare({core:{osm:data.osm,plateau:meta,stats:{buildings:rows.length}},chunks:[rows]},rows).stats.active;
  if(!valid){
   launchBundled('地図の版が異なるため、駅舎・鉄道を自動表示できません。');
   el('launch').textContent='開発用の地図で続ける';
   return
  }
  await openMap(data,false,0);
 }
 else if(data.osm?.buildings?.length&&data.dem) {
  const b=document.createElement('button');b.textContent='保存済みのOSM建物でオフライン表示';
  b.onclick=()=>openMap(data,false,performance.now());el('launch').after(b)
 }
}
function diagnostic(){
 // An intentionally schematic test area. Never exported or stored as Kawasaki.
 const dem={n:257,step:8,heights:[]},osm={points:[],roads:[],rails:[],intersections:[],areas:[],waterlines:[],buildings:[]};
 let seed=87;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<257;j++)for(let i=0;i<257;i++)dem.heights.push(Math.round((12+46*Math.exp(-((i-46)**2+(j-70)**2)/4900))*10)/10);
 for(let j=0;j<=16;j++){
  let x=-1024+j*128,p=[],q=[];
  for(let i=0;i<=16;i++){let y=i*128-1024;p.push(x,y);q.push(y,x)}
  for(let a of [p,q])osm.roads.push({p:a,kind:j%4?'residential':'primary'});
  if(j===16)break;
  for(let i=0;i<16;i++){
   let y=i*128-1024;
   if(i===12||i===13){osm.areas.push({p:[x,y,x+128,y,x+128,y+128,x,y+128],kind:'water'});continue}
   if(rand()<.17){osm.areas.push({p:[x+8,y+8,x+120,y+8,x+120,y+120,x+8,y+120],kind:'green'});continue}
   for(let m=0;m<3;m++)for(let n=0;n<3;n++){
    let X=x+13+m*36,Y=y+13+n*36,w=15+rand()*16,h=17+rand()*14;
    osm.buildings.push([6+Math.floor(rand()*rand()*42),[X,Y,X+w,Y,X+w,Y+h,X,Y+h],null])
   }
  }
 }
 osm.rails.push({p:[-1024,4,1024,4],kind:'rail'});osm.points.push({x:0,y:0,name:'テスト区画',kind:'place'},{x:120,y:40,name:'表示テスト',kind:'food'});
 return {osm,dem}
}
function busy(b){for(let id of ['launch','sample','import'])el(id).disabled=b}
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
el('launch').onclick=async()=>{
 busy(true);const t=performance.now();
 try{
  for(let k of ['dem','osm','plateau']){
   if(data[k])continue;
   statusOf(k,'取得中…');const progress=s=>{log(s);note(s)};
   try{
    let d=k==='dem'?await elevation(progress):k==='osm'?await RealOSM.download(progress):await Plateau.collect(progress);
    await save(k,d)
   }catch(err){
    log(k+'　'+err.message);statusOf(k,'取得失敗');
    if(k==='plateau'&&data.osm.buildings?.length){log('OSM 建物外形を代用。高さの欠損は仮表示。');break}
    throw err
   }
  }
  fetchedMs=performance.now()-t;
  await openMap(data,false,performance.now())
 }catch(e){note('取得を中断しました。'+e.message+'　保存済みのデータは保持されます。');el('launch').textContent='未取得分を再試行';busy(false)}
};
el('sample').onclick=()=>openMap(diagnostic(),true,performance.now());
el('export').onclick=()=>downloadFile('REAL-CITY-data.json',new Blob([JSON.stringify({...data,wide:Region03.exportOSM(),drives:Trips03})],{type:'application/json'}));
el('import').onchange=async e=>{
 busy(true);
 try{
  for(let file of e.target.files){
   const d=JSON.parse(await file.text());
   if(d.elements){await save('osm',RealOSM.convert(d,d.realCitySource||'Overpass JSON',d.realCityAcquired||null))}
   else if(d.osm||d.dem||d.plateau){for(let k of names)if(d[k])await save(k,d[k])}
   else await save(d.heights?'dem':d.roads?'osm':'plateau',d)
  }
  ready()
 }catch(err){note(err.message)}finally{busy(false);e.target.value=''}
};
init().catch(e=>{note(e.message);busy(false)});
