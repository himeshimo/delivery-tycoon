const fs=require('fs'),path=require('path'),url=require('url'),{chromium}=require('playwright');
const folder='evidence/side/',d='../REAL-CITY-0.2.3-Layout3-';
const photo=name=>'data:image/jpeg;base64,'+fs.readFileSync(folder+name+'.jpg').toString('base64');
const entries=[
 [9,'踏切側からロータリー側へ','左に③の階段が開き、その先に吉野家の正面とスターバックスがあります。前回は右側に店舗がありました。'],
 [1,'① 店舗前から通路を見る','右手前にスターバックスの縦看板、奥に吉野家の橙色の看板が見えます。'],
 [2,'② 青い登戸駅の看板を目印に','踏切方面の外入口です。地図上の入口と横断通路の位置を維持しました。'],
 [3,'③ 駅構内に入る階段','店舗案内の横から階段を下りると小下がりです。'],
 [6,'横断通路から③を正面に見る','前回フェンスがあった側が、駅構内へ通じる入口になりました。'],
 [10,'吉野家の正面入口とスターバックス','通路の同じ側にある二店です。吉野家の駅側の扉は角を曲がった小下がりにあります。'],
 [11,'駅から出て右へ','横断通路に出て右へ曲がると、②の踏切側出口です。'],
 [12,'駅から出て左へ','左へ曲がると店舗の前を通り、ロータリー側に出ます。']
];
const solo=[
 [0,'今回の写真と同じ向きに③から出る','左手に店舗案内と青い縦看板。正面の白い扉とフェンスを目印に、左へ進むとロータリー側、右へ進むと踏切側です。'],
 [4,'逆向きに③から入る','右手前に吉野家の駅側扉、右奥に日高屋があります。'],
 [13,'駅構内から出口へ戻る','左手の日高屋、吉野家の順で通り、階段を上ります。'],
 [8,'ロータリー側にあるもう一つの扉','スターバックスの店内を介して横断通路の扉につながります。'],
 [5,'夜の小下がり','日高屋の料理見本と吉野家の駅側扉、③の階段を同じ視点から見られます。'],
 [14,'中央口方面','階段とエスカレーターへの折り返し。柱と梁の位置は推定です。']
];
const tiles=solo.map(([i,t,r])=>'<article><figure><img src="'+photo('after'+i)+'" alt="'+t+'"></figure><h3>'+t+'</h3><p>'+r+'</p></article>').join('');
const rows=entries.map(([i,title,desc],j)=>'<section><h2><i>0'+(j+1)+'</i>'+title+'</h2><div>'+['before','after'].map((k,t)=>'<figure><img src="'+photo(k+i)+'" alt="'+title+'"><b>'+(t?'今回版':'前回版')+'</b></figure>').join('')+'</div><p>'+desc+'</p></section>').join('');
const style=`body{margin:0;color:#192f39;background:#f3f6f5;font:16px/1.75 "Yu Gothic UI",Meiryo,sans-serif}header{background:#142e3c;color:white;padding:24px 3%}main{margin:auto;max-width:1460px;width:95%}small{color:#91dfcb;font-weight:bold;letter-spacing:.12em}h1{font-size:clamp(22px,3vw,34px);margin:0}h2{font-size:22px;margin:20px 0 10px}i{font-style:normal;color:#007663;margin-right:18px}p{margin:7px 0;color:#455963}article{padding:15px;background:white}article h3{margin:12px 0 4px}div.cards{gap:18px;margin:24px 0 44px}section{padding:7px 0 15px;border-top:1px solid #c8d7d5}div{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0;position:relative}img,svg{display:block;width:100%;height:auto}b{position:absolute;top:10px;left:12px;font-size:15px;color:white;background:#18323eea;padding:3px 14px}figure+figure b{background:#006757ec}a{color:#00675f}footer{padding:22px 0 42px} @media(max-width:740px){div{grid-template-columns:1fr}}@media print{section{break-inside:avoid}}`;
const page=(body)=>'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登戸駅｜REAL CITY 0.2.3 Layout 3</title><style>'+style+'</style><body>'+body+'</body></html>';
const report=page('<header><small>REAL CITY   /   0.2.3   LAYOUT 3</small><h1>登戸駅　高架下の配置比較</h1></header><main><p>Windows 11・Edgeで撮影。駅構内から③の出口へ進むと左がロータリー、右が踏切です。画像を押すと拡大できます。</p><div class="cards">'+tiles+'</div><h2>同じ位置と向きで比較</h2><p>左は前回の Layout 2、右は今回の Layout 3。同じ高さ・画角で撮影しています。</p>'+rows+'<footer>配置の基準はユーザーの手描き図と入口のご説明です。駅構内からのご提供写真を追加で参照しました。前回調査の参照先　<a href="https://www.youtube.com/watch?v=gv0tCvi4mTc&t=86s">指定映像 1:26–2:04</a> ／ <a href="https://www.odakyu.jp/station/noborito/homeview/">小田急構内図</a> ／ <a href="https://noborito-hifuka.com/access.html">現地の道順写真</a>　｜　© OpenStreetMap contributors ・ 国土地理院 ・ 川崎市・国土交通省 PLATEAU ・ Himeyama 南武線シミュレーター 改変<br>寸法と店内の位置は推定。正式受入は再試遊待ち。</footer></main><dialog style="padding:0;border:0;background:none"><img style="max-height:90vh;max-width:94vw;object-fit:contain"></dialog><script>let a=document.querySelector("dialog");document.querySelectorAll("figure img").forEach(x=>{x.style.cursor="zoom-in";x.onclick=()=>{a.firstChild.src=x.src;a.showModal()}});a.onclick=()=>a.close()</script>');
fs.writeFileSync('docs/side-compare.html',report);fs.writeFileSync(d+'Compare.html',report);
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{
const p=await b.newPage({viewport:{width:1600,height:1344},offline:true});
fs.copyFileSync(folder+'plan.png',d+'Plan.png');
await p.setViewportSize({width:1440,height:900});await p.goto(url.pathToFileURL(path.resolve('docs/side-compare.html')).href);
await p.evaluate(()=>Promise.all([...document.querySelectorAll("figure img")].map(i=>i.decode())));
await p.evaluate(()=>document.fonts.ready);await p.locator('section').nth(0).screenshot({path:d+'Pair.jpg',quality:96});
await p.locator('figure img').first().click(); console.log('zoom',await p.locator('dialog').isVisible());await p.keyboard.press('Escape');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
