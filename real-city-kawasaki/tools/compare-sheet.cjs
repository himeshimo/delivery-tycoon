// REAL CITY 0.2.2 comparison boards. Run node tools/compare-sheet.cjs
// Source: unmodified local captures and one credited GSI ortho. Fully offline.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const ev=path.resolve(__dirname,'../evidence'),out=path.join(ev,'comparisons');
const poses=require('./views.json'),[cx,cy,sx,sy]=require('./shuku-air.json');
const groups=['before','after'];
const sides=['0.2.1','0.2.2'];
const pages=[
 ['宿河原駅を横切っていた旧東端','地理院の空中写真と同じ範囲を、北を上にして比較。旧東端の先までホームと住宅街が続く。'],
 ['宿河原駅と東側の住宅街','改札側から駅名を読み、上空から線路と生活道路のつながりを見比べる。',
   ['shuku','駅前から改札へ','桜の模様と日英の駅名板、改札機と券売機を配置。'],
   ['shukuFar','駅の南側から俯瞰','途中で消えていた線路の先に、跨線部と住宅地が続く。']],
 ['登戸駅の二つの玄関','JRの外壁と小田急の改札上で、背景の色と文字の太さを変えた。',
   ['noborito','JR南武線の駅前','白い駅名の左に緑の組み文字を配し、階段上の駅舎を目印にした。'],
   ['deck','小田急線へ渡るデッキ','白い案内面に青い図案と日英の駅名。柱や通路の配置を維持。']],
 ['向ヶ丘遊園駅の南北出入口','屋根の輪郭や開口を保ち、駅名板の図案と文字組みを両側でそろえた。',
   ['yuen','北口の折れ屋根','庇の上にある駅名の左側に着目。白壁に合わせて濃色の図案を使った。'],
   ['yuenSouth','南口の時計の下','時計・縦長窓・庇を残し、遠くからも識別しやすい太さに調整。']],
 ['南口の店舗街を近くから、遠くから','同じ通りを二つの距離から比較。壁面の案内と、進行方向から見える袖看板を組み合わせた。',
   ['shops','店舗の前から','上階の店名と地階への案内を分離。左側の松屋には丸い図案を追加。'],
   ['shopFar','広場の向こうから','細かな文字が小さくなる位置で、黄色の図案や横長の色帯を比べる。']],
 ['建物の形に合わせた店舗看板','同じ建物に複数のテナントが入る場所で、階ごとの間口と入口の向きに合わせた。',
   ['chain','吉野家とマクドナルド','地階案内、上階の横長サインと、右手の赤い両面看板に着目。'],
   ['life','ライフとバーミヤン','赤い庇の上に葉形の印、二階の案内に桃の図案を組み合わせた。']],
 ['日が暮れた後の街路','昼と同じ位置で明るさを変えた。照明は視認性を意識した表現で、光量は未実測。',
   ['night-shops','向ヶ丘遊園の飲食店街','店内の窓明かりと、発光する店名板の色を分けて描画。'],
   ['night-shuku','宿河原の駅前','駅舎の暗部に対して、改札上の白い案内と緑の印が浮かぶ。']]
];
const read=rel=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(ev,rel)).toString('base64');
function photo(group,name){
 const task=name==='tile1'?'aerial':name.startsWith('night-')?'night':'shots';
 const meta=JSON.parse(fs.readFileSync(path.join(ev,group,task+'.json'),'utf8').replace(/^\uFEFF/,''));
 if(meta.task!==task||meta.errors.length||meta.external.length||meta.failure||!meta.images.includes(name))
  throw Error('Capture missing or invalid '+group+' '+name);
 return read(group+'/'+name+'.jpg')
}
function bearing(key){
 const p=poses[key.replace(/^night-/,'')];
 return '方位 '+((p[2]*180/Math.PI+360)%360).toFixed(1)+'°　仰角 '+(p[3]*180/Math.PI).toFixed(1)+'°';
}
const style=`
 *{box-sizing:border-box}
 body{margin:0;background:#f5f6f3;color:#142f38;font:600 32px "Yu Gothic","Meiryo",sans-serif;padding:44px 74px 0;--ink:#006e63}
 header,.notes,.titles,.tag,.id,footer,.meta{display:flex;align-items:center;gap:36px}
 header{border-bottom:4px solid #15353a;justify-content:space-between;padding:0 0 22px}
 .id{font:800 38px Arial;letter-spacing:.12em;color:var(--ink);gap:28px}
 .id i{height:34px;width:12px;background:var(--ink);box-shadow:21px 0 currentColor,42px 0 currentColor;transform:skew(-26deg);margin:0 48px 0 8px}
 .id span{font:700 30px "Yu Gothic";color:#546a70;letter-spacing:.04em}
 .meta{font:700 31px Arial;letter-spacing:.08em;color:#53696f;gap:20px}
 .meta b{font-size:42px;color:var(--ink)}
 h1,h2,p{margin:0} h1{font:bold 66px/1.22 "Yu Gothic";letter-spacing:.01em}
 .titles{height:145px;gap:55px}.titles p{font-size:32px;color:#40595e;line-height:1.5;max-width:55%}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:32px}
 .map .grid{grid-template-columns:repeat(3,1fr)}
 .tag{border-top:6px solid #536c78;height:76px;justify-content:space-between;font:bold 35px Arial;color:#46606a}
 .tag.ver{color:var(--ink);border-color:currentColor}
 .tag.ref{color:#a95720;border-color:currentColor;font-family:"Yu Gothic"}
 .tag small{font:600 28px "Yu Gothic";color:#526970}
 .notes{height:99px;gap:30px}
 .notes span{font:bold 31px Arial;color:#fff;background:#116e63;width:50px;line-height:50px;text-align:center}
 .notes h2{font-size:38px}
 .notes p{font-size:31px;color:#40595e}
 .notes em{margin-left:auto;color:#486268;font-size:28px;font-style:normal}
 .photo{position:relative;aspect-ratio:16/9;overflow:hidden;background:white}
 img{width:100%;height:100%;display:block}
 .map .photo{aspect-ratio:4/3}
 .map .boundary:after{content:'';position:absolute;top:0;bottom:0;left:${(0.5+(1024-cx)/sx)*100}%;border-left:5px dashed #ffcf4f;filter:drop-shadow(1px 1px 2px #36280a)}
 .scale{position:absolute;bottom:28px;left:28px;display:flex;align-items:center;gap:24px;background:#092935dc;color:white;font:bold 25px Arial;padding:14px 21px}
 .scale i{width:${1080*50/sx}px;border:4px solid white;border-top:none;height:16px}
 .detail .photo img{transform:scale(2)}
 footer{margin-top:30px;border-top:2px solid #a3b5b5;padding:23px 0 36px;font:600 24px/1.6 "Yu Gothic";color:#40585e;justify-content:space-between;align-items:flex-start}
 .stamp{text-align:right;white-space:nowrap}
`;
function row(k,scene){
 const [key,title,note]=scene;
 return '<div class="notes"><span>'+k+'</span><h2>'+title+'</h2><p>'+note+'</p><em>'+bearing(key)+'</em></div><div class="grid">'+groups.map(g=>'<div class="photo"><img src="'+photo(g,key)+'"></div>').join('')+'</div>'
}
function columns(isMap){
 return '<div class="grid">'+(isMap?'<div class="tag ref">国土地理院　空中写真<small>2019年6～11月撮影</small></div>':'')+sides.map((s,i)=>'<div class="tag '+(i?'ver':'')+'">REAL CITY　'+s+'<small>'+(i?'更新版':'基準版')+'</small></div>').join('')+'</div>'
}
function maps(){
 const imgs=[read('shuku-air.jpg'),...groups.map(g=>photo(g,'tile1'))];
 const grid=detail=>'<div class="grid '+(detail?'detail':'')+'">'+imgs.map(s=>'<div class="photo '+(detail?'':'boundary')+'"><img src="'+s+'">'+(detail?'':'<div class="scale">↑ N<i></i>50 m</div>')+'</div>').join('')+'</div>';
 return columns(true)+grid(false)+'<div class="notes"><span>＋</span><h2>駅の中央を2倍に拡大</h2><p>旧版の境界は上段の黄色い破線。跨線部と右下に延びるホームを見比べる。</p><em>上段　東西 '+sx.toFixed(1)+' m × 南北 '+sy.toFixed(1)+' m</em></div>'+grid(true)
}
function board(i){
 const [name,focus,a,b]=pages[i];
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><style>'+style+'</style><body class="'+(!i?'map':'')+'"><header><div class="id"><i></i>REAL CITY<span>川崎市多摩区　／　景観比較</span></div><div class="meta"><b>0'+(i+1)+'</b> / 07</div></header><div class="titles"><h1>'+name+'</h1><p>'+focus+'</p></div>'+
 (!i?maps():columns(false)+row('A',a)+row('B',b))+
 '<footer><div>'+(!i?'国土地理院・地理院タイル（年度別空中写真・2019年度）を接合・切り出して加工　https://maps.gsi.go.jp/development/ichiran.html<br>':'')+
 '© OpenStreetMap contributors　ODbL 1.0　／　川崎市・国土交通省 Project PLATEAU 2022年度版　CC BY 4.0 加工　／　国土地理院 標高タイル 加工<br>www.openstreetmap.org/copyright　　creativecommons.org/licenses/by/4.0/　　maps.gsi.go.jp/development/ichiran.html</div>'+
 '<div class="stamp">Windows 11　／　Microsoft Edge　　2026年12月30日<br>'+(i?'左右は同じ画角。看板・照明・入口は推定を含む。':'北が上。撮影時期と地理データの整備年度は異なる。')+'</div></footer></body></html>'
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true});
 try{
 const page=await browser.newPage({offline:true,deviceScaleFactor:1});
 fs.mkdirSync(out,{recursive:true});
 for(let i=0;i<pages.length;i++){
  const width=i?3060:3452;
  await page.setViewportSize({width,height:1220});await page.setContent(board(i));
  const h=await page.evaluate(async()=>{
   await document.fonts.ready;await Promise.all([...document.images].map(image=>image.decode()));
   if(document.body.scrollWidth>window.innerWidth)throw Error('horizontal overflow');
   for(const el of document.querySelectorAll('.notes p,.titles h1,.notes h2,.tag'))if(el.scrollHeight>el.parentElement.clientHeight+2)throw Error('vertical overflow '+el.innerText);
   return document.body.scrollHeight
  });
  const file=path.join(out,'0'+(i+1)+'.jpg');
  await page.screenshot({path:file,fullPage:true,quality:95});
  console.log('0'+(i+1),width,h,fs.statSync(file).size)
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
