// Optional standalone review notebook. Requires the marked Node module and
// local screenshots in work/fusion, never included in the source commit.
const fs=require('node:fs'),path=require('node:path');
const folder='work/fusion/',root='https://github.com/himeshimo/delivery-tycoon/blob/dev/kawasaki/real-city-kawasaki/';
const read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'');
const img=name=>'data:image/jpeg;base64,'+fs.readFileSync(folder+name+'.jpg').toString('base64');
const items=[['fusion24','技術比較'],['validation24','試験結果'],['blocks24','建物'],['traffic24','車と信号'],['people24','歩行者'],['library24','共通部品'],['ASSET-REGISTER','素材台帳'],['brands24','看板と商標']];
(async()=>{
 const {marked}=await import(require('node:url').pathToFileURL(require.resolve('marked')).href);
 const heading='<nav>'+items.map(([key,title])=>'<a href="#'+key+'">'+title+'</a>').join('')+'</nav>';
 const cards=items.map(([key])=>{
  const text=marked.parse(read('docs/'+key+'.md')).replace(/href="([^"]+)"/g,(all,href)=>{
   if(href.startsWith('#')||/^https?:/.test(href))return all;
   const id=href.replace('.md','');
   return 'href="'+(items.some(([k])=>k===id)?'#'+id:new URL(href,root+'docs/').href)+'"'
  });
  return '<section id="'+key+'">'+(key==='library24'?'<img class="sample" alt="共通ライブラリの2地域比較画面" src="'+img('sample')+'">':'')+text+'</section>'
 }).join('');
 const compare=['morning','day','evening','night'].map((k,i)=>'<figure><img src="'+img(k)+'"><figcaption>'+['朝','昼','夕暮れ','夜'][i]+'</figcaption></figure>').join('');
 const page=`<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>川崎　技術報告と検証記録 ｜ REAL CITY 0.2.4</title><style>
 *{box-sizing:border-box}body{margin:0;color:#152c2b;background:#f7f6f0;font:16px/1.85 system-ui,sans-serif}main{max-width:1190px;margin:auto;padding:0 4vw 70px}header{position:relative;background:#10342e;color:white}header img{width:100%;height:min(40vw,510px);display:block;object-fit:cover}header div{position:absolute;bottom:0;width:100%;background:linear-gradient(transparent,#081d1fe0);padding:8vw 5vw 2vw}strong{font-weight:700}header b{font-size:clamp(22px,4.4vw,64px);display:block;line-height:1.3}h1,h2{letter-spacing:-.03em;line-height:1.5}h1{font-size:clamp(23px,3vw,33px)}h2{font-size:22px;margin-top:2.2em;border-left:5px solid #df6d3d;padding-left:14px}
 nav{position:sticky;top:0;z-index:5;background:#103c37;color:white;display:flex;gap:25px;padding:12px 4vw;overflow:auto;white-space:nowrap;font-size:14px}a{color:#006864;text-underline-offset:4px}nav a{color:white;text-decoration:none}section{padding:24px 0;border-bottom:1px solid #bdc8c5;scroll-margin-top:50px;overflow-wrap:anywhere}table{width:100%;display:block;overflow-x:auto;border-collapse:collapse;background:#fff;font-size:14px}th,td{border-bottom:1px solid #d6e2de;padding:12px;vertical-align:top}th{color:white;background:#224e49;text-align:left;white-space:nowrap}td{min-width:65px}tr:nth-child(even){background:#edf1ee}pre,code{background:#e4ece7;overflow:auto}pre{padding:18px}figure{margin:0;position:relative}figure img,.sample{display:block;width:100%}figcaption{position:absolute;bottom:12px;left:12px;background:#143028d9;padding:1px 12px;color:white}aside{margin-top:26px;display:grid;grid-template-columns:repeat(2,1fr);gap:5px}.credits{font-size:12px;color:#496461}@media print{nav{display:none}section{break-before:page}table{font-size:10px}td{min-width:0;padding:4px}}
 </style><header><img alt="デッキから見た登戸駅交通広場" src="${img('after1')}"><div>REAL CITY　/　KAWASAKI　　0.2.4<b>登戸から宿河原へ</b>技術比較・移植記録・性能試験　　個人試遊用</div></header>${heading}<main><aside>${compare}</aside><p class="credits">© OpenStreetMap contributors（ODbL）　川崎市・国土交通省 PLATEAU（CC BY 4.0）と国土地理院 標高タイルを加工　Himeyama 南武線シミュレーター 改変</p>${cards}</main></html>`;
 fs.writeFileSync(folder+'REAL-CITY-0.2.4-Report.html',page);
})().catch(e=>{console.error(e);process.exitCode=1});
