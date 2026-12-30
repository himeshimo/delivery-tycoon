const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require('playwright');
const folder='evidence/entry/',d='../REAL-CITY-0.2.3-Layout2-';
const photo=name=>'data:image/jpeg;base64,'+fs.readFileSync(folder+name+'.jpg').toString('base64');
const entries=[
 [1,'横断通路から見る二店','吉野家のメイン入口とスターバックスの入口を、同じ横断通路に並べました。手描き図の下から店舗を見ると、画面左がスターバックス、右が吉野家です。'],
 [0,'踏切側から小田急入口へ','手前から小田急の下り階段、吉野家正面、スターバックスの順でロータリーに続きます。'],
 [2,'吉野家のメイン入口','店頭の正面から奥にカウンター、右手に駅側の扉があります。店内の段差の処理は推定です。'],
 [3,'スターバックスの入口①　吉野家の隣','横断通路に面した側の開口です。2つの入口は同じ店内につながります。'],
 [4,'スターバックスの入口②　ロータリー通路','角を回ったデッキ下のガラス面。手前の黒いマットが2つ目の入口です。'],
 [5,'小田急の階段から小下がりへ','手前の階段を下りると、左手に店舗、奥にロッカーがあります。'],
 [6,'日高屋の入口','小下がりに面して白い看板、引き戸の開口と料理見本を配置しました。'],
 [8,'中央口へ向かう階段','小下がりの奥で折り返します。ここは前回版では飲食店の前でした。'],
 [9,'夜の横断通路','ロータリー側から踏切方面を見ると、スターバックス、吉野家、小田急の順になります。']
];
const rows=entries.map(([i,title,desc],j)=>'<section><h2><i>0'+(j+1)+'</i>'+title+'</h2><div>'+['before','after'].map((k,t)=>'<figure><img src="'+photo(k+i)+'" alt="'+title+'"><b>'+(t?'今回版':'前回版')+'</b></figure>').join('')+'</div><p>'+desc+'</p></section>').join('');
const style=`body{margin:0;color:#192f39;background:#f3f6f5;font:16px/1.75 "Yu Gothic UI",Meiryo,sans-serif}header{background:#142e3c;color:white;padding:24px 3%}main{margin:auto;max-width:1460px;width:95%}small{color:#91dfcb;font-weight:bold;letter-spacing:.12em}h1{font-size:clamp(22px,3vw,34px);margin:0}h2{font-size:22px;margin:20px 0 10px}i{font-style:normal;color:#007663;margin-right:18px}p{margin:7px 0;color:#455963}section{padding:7px 0 15px;border-top:1px solid #c8d7d5}div{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0;position:relative}img,svg{display:block;width:100%;height:auto}b{position:absolute;top:10px;left:12px;font-size:15px;color:white;background:#18323eea;padding:3px 14px}figure+figure b{background:#006757ec}a{color:#00675f}footer{padding:22px 0 42px} @media(max-width:740px){div{grid-template-columns:1fr}}@media print{section{break-inside:avoid}}`;
const page=(body)=>'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登戸駅｜REAL CITY 0.2.3 Layout 2</title><style>'+style+'</style><body>'+body+'</body></html>';
const report=page('<header><small>REAL CITY   /   0.2.3   LAYOUT 2</small><h1>登戸駅　高架下の配置比較</h1></header><main><p>Windows 11・Edgeで撮影。左右は同一の平面位置、方位、仰角、画角。高さも共通です。左は前回の Layout Fix、右は今回の Layout 2。画像をクリックすると拡大。</p>'+rows+'<footer>配置の基準はユーザーの手描き図と入口のご説明です。前回調査の参照先　<a href="https://www.youtube.com/watch?v=gv0tCvi4mTc&t=86s">指定映像 1:26–2:04</a> ／ <a href="https://www.odakyu.jp/station/noborito/homeview/">小田急構内図</a> ／ <a href="https://noborito-hifuka.com/access.html">現地の道順写真</a>　｜　© OpenStreetMap contributors ・ 国土地理院 ・ 川崎市・国土交通省 PLATEAU ・ Himeyama 南武線シミュレーター 改変<br>寸法と店内の位置は推定。正式受入は再試遊待ち。</footer></main><dialog style="padding:0;border:0;background:none"><img style="max-height:90vh;max-width:94vw;object-fit:contain"></dialog><script>let a=document.querySelector("dialog");document.querySelectorAll("figure img").forEach(x=>{x.style.cursor="zoom-in";x.onclick=()=>{a.firstChild.src=x.src;a.showModal()}});a.onclick=()=>a.close()</script>');
fs.writeFileSync('docs/entry-compare.html',report);fs.writeFileSync(d+'Compare.html',report);
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
const p=await b.newPage({viewport:{width:1600,height:1344},offline:true});
fs.copyFileSync(folder+'plan.png',d+'Plan.png');
await p.setViewportSize({width:1440,height:900});await p.goto(url.pathToFileURL(path.resolve('docs/entry-compare.html')).href);
await p.evaluate(()=>Promise.all([...document.querySelectorAll("figure img")].map(i=>i.decode())));
await p.evaluate(()=>document.fonts.ready);await p.locator('section').nth(0).screenshot({path:d+'Pair.jpg',quality:96});
await p.locator('figure img').first().click(); console.log('zoom',await p.locator('dialog').isVisible());await p.keyboard.press('Escape');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
