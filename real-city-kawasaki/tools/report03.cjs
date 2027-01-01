// Private offline dossier. Images stay in work/ and are never required by the build.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root='https://github.com/himeshimo/delivery-tycoon/blob/dev/kawasaki/real-city-kawasaki/';
const read=n=>fs.readFileSync(n,'utf8').replace(/^\uFEFF/,'');
const base='work/v03/',stem='REAL-CITY-0.3-',out=base+stem+'Report.html';
const pages=[['engine03','移行'],['validation03','性能と回帰'],['region03','広域・店舗'],['rail03','列車'],['track03','線路'],['stream03','区画'],['link03','接続仕様'],['ASSET-REGISTER','権利台帳']];
function photo(id,note){
 const data=fs.readFileSync(base+id+'.jpg').toString('base64');
 return '<figure><a href="#zoom" data-full><img alt="'+note+'" src="data:image/jpeg;base64,'+data+'"></a><figcaption>'+note+'</figcaption></figure>'
}
(async()=>{
 const {marked}=await import(require('node:url').pathToFileURL(require.resolve('marked')).href);
 const material=pages.map(([id,title])=>{
  const md=read('docs/'+id+'.md');
  const links=marked.parse(md).replace(/href="([^"]+)"/g,(tag,href)=>{
   if(href.startsWith('#')||/^https?:/.test(href))return tag;
   const k=href.replace('.md','');
   return 'href="'+(pages.some(([i])=>i===k)?'#'+k:new URL(href,root+'docs/').href)+'"'
  });
  return '<section id="'+id+'"><small>REAL CITY　/　'+title+'</small>'+links+'</section>'
 }).join('');
 const receipt=fs.existsSync(base+'git.md')?'<section id="receipt">'+marked.parse(read(base+'git.md'))+'</section>':'';
 const html=`<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>REAL CITY 0.3　川崎広域 ｜ 移行と試走の記録</title>
 <style>
 *{box-sizing:border-box}html{scroll-padding-top:82px}body{margin:0;background:#edf2f3;color:#182e3f;font:16px/1.83 system-ui,"Yu Gothic UI",sans-serif}
 main{max-width:1260px;width:95%;margin:auto}header{background:#132f40;color:white;padding:3.4rem 6%;border-radius:18px;margin:24px 0 14px}
 small{color:#16806a;letter-spacing:.14em;font-size:.76rem;font-weight:bold}header small{color:#90e5c0}header h1{font-size:clamp(29px,4vw,51px);line-height:1.4;margin:8px 0}header p{margin:8px 0 0;color:#d2e6eb}
 nav{position:sticky;top:0;background:#edf2f3f5;display:flex;gap:.4em;padding:10px 0;overflow:auto}nav a{border-radius:9px;background:white;font-size:14px;text-decoration:none;font-weight:bold;padding:10px 15px;white-space:nowrap}nav a:hover{background:#183b50;color:white}
 section{margin:18px 0;padding:3% 4%;background:white;border-radius:16px;overflow-wrap:anywhere}section h1{font-size:1.72rem;margin:8px 0 20px}h2{font-size:1.26rem;margin-top:2em}a{color:#12695a}pre{overflow:auto;font-size:14px;background:#f0f5f6;padding:16px;border-radius:9px}
 table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.68}td,th{padding:10px 12px;text-align:left;border-bottom:1px solid #dfe6ea;vertical-align:top}th{background:#193c50;color:white}li{margin:6px}code{font-size:90%}
 .photos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}figure{margin:0;background:white;border-radius:14px;overflow:hidden}img{display:block;width:100%;cursor:zoom-in}figcaption{padding:12px 18px;font-size:14px}.atlas{background:#132f40;color:white;padding-bottom:20px}.atlas h2{margin:15px 0}
 dialog{padding:0;width:min(98vw,1600px);border:0}dialog::backdrop{background:#081823e8}dialog img{cursor:zoom-out}footer{font-size:13px;color:#4c6677;padding:20px 0 40px}
 @media(max-width:800px){.photos{display:block}figure{margin-bottom:16px}section{overflow-x:auto}table{min-width:700px}body{font-size:15px}}
 </style><main><header><small>KAWASAKI　 /　 ENGINE FUSION　 /　 0.3</small><h1>川崎広域の試走と検証</h1><p>新百合ヶ丘から登戸、武蔵小杉、川崎へ。駅と住宅地を含む23地点を地図から選べます。</p></header>
 <nav><a href="#views">画面</a>${pages.map(([i,t])=>'<a href="#'+i+'">'+t+'</a>').join('')}${receipt?'<a href="#receipt">Git・復元</a>':''}</nav>
 <div id="views" class="photos">${[
 ['south03','向ヶ丘遊園駅 南口　夜間に光る和文と英文'],['north03','北口　文字は消灯し、従来の壁面照明を維持'],
 ['pairs/old-jr','旧版　宿河原駅の南武線'],['pairs/new-jr','0.3　E233系に置換した同一視点'],
 ['REAL-CITY-0.3-Atlas','広域地図　橙の旧域と周囲の基本地理・簡易描画'],['shuku','宿河原駅　東側に続く道路と周辺の住宅地'],
 ['seam-before','宿河原 → 久地　旧域の東端に近づく'],['seam-after','同じ経路で旧境界を通過'],
 ['yuri','新百合ヶ丘　南口の個別デッキは今後の課題'],['kosugi','武蔵小杉　高層棟と南武線の周辺'],
 ['car','武蔵小杉　運転席から見る近景の舗装'],['nightstreet','久地　広域側の夜間照明'],
 ['walk','菅生　住宅街の徒歩視点'],['sample','共通部品　改札を配置した2地域の検討例']
 ].map(p=>photo(...p)).join('')}</div>
 ${material}${receipt}<footer>© OpenStreetMap contributors　／　国土地理院のデータを加工　／　国土交通省 PLATEAU　／　Himeyama 南武線シミュレーター　／　個人試遊・開発用</footer>
 <dialog id="zoom" aria-label="拡大画像。クリックで閉じる"><img alt=""></dialog></main>
 <script>const d=document.querySelector('dialog');document.querySelectorAll('[data-full]').forEach(a=>a.onclick=e=>{e.preventDefault();const im=a.querySelector('img');d.firstChild.src=im.src;d.firstChild.alt=im.alt;d.showModal()});d.onclick=()=>d.close();</script></html>`;
 fs.writeFileSync(out,html);console.log(out,html.length)
})().catch(e=>{console.error(e);process.exitCode=1});
