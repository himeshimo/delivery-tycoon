'use strict';
// Private, local comparison. Run with separate reference folder; no source photo in app or asset files.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const src=process.argv[2],catalog=process.argv[3],dest='../VEHICLE-STUDIO-0.3-Private';
if(!src)throw Error('Pass a folder with the two pictures named cockpit.png and decal.png.');
const img=file=>'data:image/'+(file.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(file).toString('base64');
const panel=(file,cls='')=>'<div class="image '+cls+'"><img src="'+img(file)+'"></div>';
const view=file=>panel('evidence/gyro-'+file+'.jpg');
async function main(){
 const b=await chromium.launch({channel:'msedge',headless:true});fs.mkdirSync(dest,{recursive:true});
 try{
  const p=await b.newPage({viewport:{width:1650,height:940},offline:true});
  const sheet=async(name,title,source,rows,note)=>{
   const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{color:#121922;margin:0;padding:42px 56px 54px;font:20px/1.62 "Yu Gothic UI",sans-serif}header,.cols{display:flex;align-items:baseline;justify-content:space-between;gap:24px}header{border-bottom:3px solid;padding-bottom:17px;font:bold italic 24px Arial}header span{font:bold 15px Arial;letter-spacing:1.8px;color:#697580}header b:before{content:"V";color:#ed4822;margin-right:10px}h1{font-size:40px;margin:24px 0 18px}h2{font-size:20px;letter-spacing:.04em;margin:21px 0 8px}em{color:#dc4a24;font:bold 17px Arial;margin-right:13px}.cols>*{width:49%}.image{aspect-ratio:1.51;position:relative;overflow:hidden;background:#e5e8ea}.image img{display:block;width:100%;height:100%;position:absolute;object-fit:contain}.angle img{transform:scale(1.09) rotate(214deg);object-fit:contain}.photo img{object-fit:cover}.ref img{object-fit:contain}.caption{font-size:18px;color:#47525b;margin-top:6px}footer{font-size:17px;color:#43515d;border-top:1px solid #c1c8cc;margin-top:28px;padding-top:18px}</style><header><b>VEHICLE STUDIO　0.3</b><span>GYRO CANOPY　 /　 PRIVATE REVIEW</span></header><h1>'+title+'</h1><div class="cols"><b>'+source+'</b><b>試遊モデル　 /　 Edge・高精細</b></div>'+rows.map(([lab,x,y,t],i)=>'<h2><em>0'+(i+1)+'</em>'+lab+'</h2><div class="cols">'+x+y+'</div><div class="caption">'+t+'</div>').join('')+'<footer>'+note+'</footer>';
   await p.setContent(html);
   if(!await p.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth)))throw Error('missing comparison image');
   await p.screenshot({path:dest+'/'+name+'.jpg',fullPage:true,quality:96})
  };
  await sheet('GYRO-reference','運転者の左手から見た操作部とサイドデカール','ご提供の写真　 /　 2点',[
   ['操作部の位置と形',panel(path.join(src,'cockpit.png'),'photo'),view('cockpit'),'左右のスイッチ、丸い計器、キーと駐車レバーを立体化。写真よりも通気口の囲いが四角く、前面の樹脂は均一に見えます。'],
   ['デカールの書体と配置',panel(path.join(src,'decal.png'),'angle'),view('badge'),'写真を回転して比較。黒い下段にオレンジのGYROを重ね、白い台座の曲面に沿わせました。文字幅、角の丸み、貼付位置は推定です。']
  ],'個人確認用。写真の撮影年・実寸・レンズは不明です。原画像は試遊版・GLB・Blender・配布ZIPには入れていません。');
  if(catalog)await sheet('GYRO-exterior','ルーフ・前面灯火と搭載した荷箱','Honda カタログ　 /　 2025年4月版',[
   ['標準車とミニカー想定車の斜め前',panel(catalog,'ref'),view('hero').replace('<img','<img style="transform:scale(1.27)"'),'左右に分かれた灯火、支柱とルーフの曲がり、足元の段差を比較。試作では大型ボックスを追加し、後輪の中心間を520 mmとしました。'],
   ['試作の側面　 /　 試作の後面',view('side'),view('rear'),'標準車の公表値は軸距1,410 mm、全高1,690 mm。外装の稜線、取付金具、風防の反射と曲面には写真との差があります。']
  ],'個人の造形確認に限定。左上は本田技研工業株式会社「GYRO CANOPY / GYRO X」表紙の部分引用。その他は本作の描画。<br>https://www.honda.co.jp/GYRO/cq_img/gyro_canopy_catalog.pdf　　掲載写真の撮影日は不明。配布・転載は想定していません。');
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})


