const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require('playwright');
const folder='evidence/layout/',d='../REAL-CITY-0.2.3-Layout-';
const photo=name=>'data:image/jpeg;base64,'+fs.readFileSync(folder+name+'.jpg').toString('base64');
const entries=[
 [0,'下河原踏切方面から高架下へ','駅名板を横断通路の西側に移し、短い階段に続く案内を通路内に設けた。'],
 [2,'横断通路から店舗階へ','青い案内の下を通り、6段を下りる。右側の手前から吉野家、日高屋へ。'],
 [3,'日高屋と吉野家','画面左から日高屋、吉野家、中央口へ上るエスカレーター。日高屋のショーケースと別々の扉を設けた。'],
 [4,'階段下のホール','階段に向かって左がエスカレーター。階段の脇に柱と案内板があり、左側の通路が高架下に続く。'],
 [7,'吉野家前から横断通路を望む','通路の向かい側に柵が見える。旧版の同一地点は対面店舗の間。'],
 [5,'夜のスターバックス','中央口から階段を下りて左へ。正面の白と青のロッカーの脇に店内側の入口を設けた。'],
 [6,'デッキ下の外側から','スターバックスの外壁にはガラスと白い文字の看板を配置。周辺の柱やデッキの形状は継承した。'],
 [8,'日高屋の入口','白い光箱、濃い枠、陳列ケース、入口横のポスターを現地写真を参考に作図した。']
];
const rows=entries.map(([i,title,desc],j)=>'<section><h2><i>0'+(j+1)+'</i>'+title+'</h2><div>'+['before','after'].map((k,t)=>'<figure><img src="'+photo(k+i)+'" alt="'+title+'"><b>'+(t?'修正後':'修正前')+'</b></figure>').join('')+'</div><p>'+desc+'</p></section>').join('');
const style=`body{margin:0;color:#192f39;background:#f3f6f5;font:16px/1.75 "Yu Gothic UI",Meiryo,sans-serif}header{background:#142e3c;color:white;padding:24px 3%}main{margin:auto;max-width:1460px;width:95%}small{color:#91dfcb;font-weight:bold;letter-spacing:.12em}h1{font-size:clamp(22px,3vw,34px);margin:0}h2{font-size:22px;margin:20px 0 10px}i{font-style:normal;color:#007663;margin-right:18px}p{margin:7px 0;color:#455963}section{padding:7px 0 15px;border-top:1px solid #c8d7d5}div{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0;position:relative}img,svg{display:block;width:100%;height:auto}b{position:absolute;top:10px;left:12px;font-size:15px;color:white;background:#18323eea;padding:3px 14px}figure+figure b{background:#006757ec}a{color:#00675f}footer{padding:22px 0 42px} @media(max-width:740px){div{grid-template-columns:1fr}}@media print{section{break-inside:avoid}}`;
const page=(body)=>'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登戸駅｜REAL CITY 0.2.3 Layout Fix</title><style>'+style+'</style><body>'+body+'</body></html>';
const report=page('<header><small>REAL CITY   /   0.2.3   LAYOUT FIX</small><h1>登戸駅　高架下の配置比較</h1></header><main><p>Windows 11・Edgeで撮影。左右は同一の平面位置、方位、仰角、画角。低くなった店舗階では床に合わせてカメラを1.03 m下げた。画像をクリックすると拡大。</p>'+rows+'<footer>参照　<a href="https://www.youtube.com/watch?v=gv0tCvi4mTc&t=86s">指定映像 1:26–2:04</a> ／ <a href="https://www.odakyu.jp/station/noborito/homeview/">小田急構内図</a> ／ <a href="https://noborito-hifuka.com/access.html">現地の道順写真</a>　｜　© OpenStreetMap contributors ・ 国土地理院 ・ 川崎市・国土交通省 PLATEAU ・ Himeyama 南武線シミュレーター 改変<br>寸法と店内の位置は推定。正式受入は再試遊待ち。</footer></main><dialog style="padding:0;border:0;background:none"><img style="max-height:90vh;max-width:94vw;object-fit:contain"></dialog><script>let a=document.querySelector("dialog");document.querySelectorAll("figure img").forEach(x=>{x.style.cursor="zoom-in";x.onclick=()=>{a.firstChild.src=x.src;a.showModal()}});a.onclick=()=>a.close()</script>');
fs.writeFileSync('docs/layout-compare.html',report);fs.writeFileSync(d+'Compare.html',report);
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
const p=await b.newPage({viewport:{width:1600,height:1344},offline:true});
await p.setContent(page(fs.readFileSync(folder+'plan.svg','utf8')));await p.screenshot({path:d+'Plan.png'});
await p.setViewportSize({width:1440,height:900});await p.goto(url.pathToFileURL(path.resolve('docs/layout-compare.html')).href);
await p.evaluate(()=>Promise.all([...document.querySelectorAll("figure img")].map(i=>i.decode())));
await p.locator('section').nth(2).screenshot({path:d+'Pair.jpg',quality:96});
await p.locator('figure img').first().click(); console.log('zoom',await p.locator('dialog').isVisible());await p.keyboard.press('Escape');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
