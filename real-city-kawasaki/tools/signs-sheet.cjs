// A print view of the original drawings alongside locally captured game views.
const {chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1120,height:1360},deviceScaleFactor:1.6,offline:true});
  await p.goto(pathToFileURL(path.resolve('docs/report.html')).href);
  await p.evaluate(()=>{
   const crop=[10,19,49,36,32,46];
   document.body.innerHTML='<div class="print"><div class="headline"><strong><i></i>REAL CITY　<span>0.2.3</span></strong><b>駅看板の図案とゲーム画面　／　向ヶ丘遊園・登戸・宿河原</b></div>'+
    items.map((it,i)=>'<article><div class="lhs"><div class="head"><s>0'+(i+1)+'</s>　'+it.station+'　<em>'+it.entrance+'</em></div><div class="art a'+i+'"><img src="'+it.files[2]+'"></div></div><img class="street" style="object-position:50% '+crop[i]+'%" src="'+it.files[0]+'"></article>').join('')+
    '<div class="credits">提供写真からの描き起こし　／　寸法・配置は推定　　<span>© OpenStreetMap contributors ・ 川崎市 PLATEAU ・ 国土地理院</span></div></div>';
   document.head.insertAdjacentHTML('beforeend',`<style>body{background:#f4f5f3}.print{width:1120px}.headline,.credits{display:flex;align-items:center;justify-content:space-between;padding:0 30px}.headline{background:#142b37;color:white;height:67px;margin-bottom:8px}.headline strong{letter-spacing:2px;font:900 22px Arial;letter-spacing:2px}.headline strong span{font:500 15px Consolas;color:#d3dcda}.headline i{display:inline-block;background:#fc7746;width:10px;height:18px;transform:skew(-19deg);margin-right:12px;vertical-align:-1px}article{display:grid;grid-template-columns:492px 1fr;margin:0 26px;gap:16px;align-items:center;padding:12px 0;border-bottom:1px solid #cdd6d3}.head{margin:0 0 8px;font-size:19px;font-weight:700}em{font:500 14px Meiryo;color:#4c666d}s{text-decoration:none;font:bold 16px Consolas;color:#08705f}.art{height:136px;background:#e1e5e4;border-radius:5px;padding:13px 20px;display:flex;align-items:center;justify-content:center}.art img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(1px 2px 1px #0004)}.a0{background:#e2f1f7}.a2{background:#91847c}.a4{background:#6b5452}.street{height:176px;width:100%;border-radius:5px;object-fit:cover}.credits{height:43px;font-size:12px;color:#50676c}</style>`);
   return Promise.all(Array.from(document.images,im=>im.decode()))
  });
  await p.locator('.print').screenshot({path:'../REAL-CITY-0.2.3-Preview.jpg',quality:95});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
