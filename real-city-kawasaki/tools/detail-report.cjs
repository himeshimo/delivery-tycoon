// Recreate the self-contained visual review from the Edge captures.
const fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const folder='evidence/detail/',d='work/dist/REAL-CITY-0.2.3-Detail1-';
const photo=name=>'data:image/jpeg;base64,'+fs.readFileSync(folder+name+'.jpg').toString('base64');
const shots=[
 [1,'① 店舗前','白い縦看板と植物柄の外壁、ガラス越しの木製ベンチ、その先の吉野家までを同じ位置から比較できます。'],
 [0,'③から出る','左手の青い案内板から正面の白い扉、駐輪場のフェンスまで。横断通路を左へ進むとロータリー、右へ進むと踏切です。'],
 [3,'③ 駅へ入る','角の店舗案内から小下がりへ。白い壁と照明、上下2本の手すり、床の素材が変わる位置に注目してください。'],
 [2,'② 踏切側入口','青い駅名看板の位置はそのままです。細い金属枠、外壁の継ぎ目、左の保守扉、右の自販機を作り込みました。'],
 [4,'構内の2店','階段を下りて右手に吉野家の駅側入口、その先に日高屋。建具や腰壁の質感、店内の照明を調整しました。'],
 [5,'夜の小下がり','日高屋と吉野家の照明が残り、外の通路は暗くなります。'],
 [15,'夜の店舗前','通路からカフェを見たときの壁の図柄と、夜の暖色光の広がり。'],
 [9,'踏切側から左を見る','階段と店舗の並びを、横断通路に沿って確認できます。'],
 [10,'吉野家の正面','オレンジの看板と縦長のメニュー、スターバックスとの間の外装を確認できます。'],
 [6,'階段正面','小田急線のりばの案内と店舗案内、足元の点字ブロック。'],
 [7,'階段を上る','手すりの先に、横断通路と白い扉が見えます。'],
 [8,'カフェの広場側','ロータリー側通路に面するもう一つの入口です。'],
 [11,'分岐から右','駅から出て踏切方面を望みます。'],
 [12,'分岐から左','店の前を通ってロータリー方面へ抜けます。'],
 [13,'食堂から出口へ','構内側から短い階段へ向かいます。'],
 [14,'上階へ','上り階段とエスカレーターの乗り口です。'],
 [16,'夜の分岐','日中と同じ位置で、案内板と床の明るさを比較できます。'],
 [17,'ガラス越しの客席','木目の腰壁、コーヒーの実を題材にした絵、ベンチ、カップを見比べます。'],
 [18,'駐輪場側の壁','白い両扉とドアクローザー、駐輪場の柵とロッカーの案内です。'],
 [19,'構内への曲がり角','駅の案内と階段の手すりを少し近い位置から確認できます。']
];
const visual=shots.map(([id,title,note])=>({id,title,note,old:photo('before'+id),now:photo('after'+id)}));
const html=`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>登戸駅の高架下 ｜ REAL CITY 0.2.3</title><style>
*{box-sizing:border-box}body{margin:0;font:15px/1.6 "Yu Gothic UI",Meiryo,sans-serif;color:#192d36;background:#f4f3ee}main{max-width:1560px;margin:auto;padding:26px 4%}header,nav,.controls,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between;padding-bottom:16px;border-bottom:1px solid #acb6b6}header strong{letter-spacing:.14em}header span{font-size:13px;color:#53666b}h1{font-size:clamp(20px,3vw,30px);line-height:1.35;letter-spacing:.03em;margin:21px 0 14px}button,select{font:inherit;color:inherit;background:transparent;cursor:pointer;border-radius:6px;border:1px solid #b6c0c0;padding:8px 16px}select{background:white;min-width:220px}button:hover{border-color:#1a5f69}button.active{background:#124354;border-color:#124354;color:white}nav{justify-content:space-between;gap:14px}p{margin:10px 0 19px}#pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}#single{max-width:1120px;margin:auto}#frame,figure{margin:0;position:relative;overflow:hidden;border-radius:7px;background:#213640;aspect-ratio:1.6}img{width:100%;display:block}figcaption{position:absolute;top:14px;left:14px;background:#0e2339de;font-size:13px;letter-spacing:.03em;color:#fff;padding:5px 12px;border-radius:5px}.now{background:#075950ea}#single .now{right:14px;left:auto}#over{position:absolute;inset:0;clip-path:inset(0 50% 0 0)}#guide{height:100%;position:absolute;top:0;left:50%;width:2px;box-shadow:0 1px 4px #0007;background:#fff}#guide:after{content:'↔';position:absolute;left:0;top:48%;transform:translate(-50%,-50%);border-radius:50%;background:#fff;color:#143543;font-weight:700;text-align:center;font-size:24px;line-height:42px;width:42px}input{cursor:ew-resize;position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0}#frame:focus-within{outline:3px solid #cb7332}
footer{justify-content:space-between;color:#56666b;font-size:13px;border-top:1px solid #bcc5c5;margin-top:20px;padding:16px 0}#print{padding:6px 0 10px}#print small{color:#096761;letter-spacing:.16em;font-weight:700}#print h2{font-size:25px;margin:0 0 12px}section[hidden],div[hidden]{display:none!important}#strip{display:flex;gap:9px;overflow:auto;padding:12px 2px 9px}#strip button{white-space:nowrap;font-size:13px;flex:0 0 136px;padding:5px;border-radius:6px}#strip img{border-radius:3px;margin-bottom:5px}#strip button[aria-current=true]{background:#114957;color:white}#strip::-webkit-scrollbar{height:7px}#strip::-webkit-scrollbar-thumb{background:#98abaa;border-radius:8px}#strip::-webkit-scrollbar-track{background:#dddcd8}
@media(max-width:730px){#pair{grid-template-columns:1fr}button,select{padding:6px 10px}main{padding:16px 3%}figcaption{top:8px;left:8px;font-size:12px}}
</style><main>
<header><strong>REAL CITY　 /　 KAWASAKI</strong><span>0.2.3　 登戸駅　｜　高架下の外観比較</span></header>
<h1>小田急登戸駅の通路と店舗</h1>
<nav><div class="controls"><button id="prev" aria-label="前の視点">←</button><select id="pick" aria-label="視点"></select><button id="next" aria-label="次の視点">→</button></div><div class="controls"><button id="split" class="active">重ねて比較</button><button id="both">並べて比較</button><button id="latest">改修後のみ</button></div></nav>
<p id="caption" aria-live="polite"></p>
<section id="single"><div id="frame"><img id="back" alt="改修後"><img id="over" alt="改修前"><figcaption id="oldCap">Layout 3</figcaption><figcaption class="now">Detail 1</figcaption><span id="guide"></span><input type="range" id="cut" min="0" max="100" value="45" aria-label="旧版と新版の境界"></div></section>
<section id="pair" hidden><figure><img id="a" alt="旧版"><figcaption>Layout 3</figcaption></figure><figure><img id="b" alt="新版"><figcaption class="now">Detail 1</figcaption></figure></section>
<div id="strip"></div>
<footer><span>同一座標・同一視野角　／　Windows Edge　1440 × 900　／　比較画像はゲーム画面です。</span><span>重ねて比較では境界をドラッグできます。</span></footer>
</main><script>
const all=${JSON.stringify(visual)},el=id=>document.getElementById(id);let index=0;
all.forEach(({now,title},i)=>{el('pick').add(new Option(String(i+1).padStart(2,'0')+'　'+title,i));const q=document.createElement('button'),im=new Image();im.src=now;im.alt='';q.append(im,title);q.onclick=()=>show(i);el('strip').append(q)});
function show(k){
 index=(k+all.length)%all.length; const {old,now,note}=all[index];el('pick').value=index;
 el('caption').textContent=note;el('back').src=el('b').src=now;el('over').src=el('a').src=old;
 [...el('strip').children].forEach((q,i)=>{q.setAttribute('aria-current',i===index)});
 const link=el('strip').children[index];el('strip').scrollLeft=link.offsetLeft-el('strip').offsetLeft-el('strip').clientWidth/2+link.clientWidth/2;
}
el('pick').onchange=e=>show(+e.target.value);el('next').onclick=()=>show(index+1);el('prev').onclick=()=>show(index-1);
const modes=['split','both','latest'];
for(const id of modes)el(id).onclick=()=>{el('pair').hidden=id!=='both';el('single').hidden=id==='both'; for(const k of ['guide','over','cut','oldCap'])el(k).style.display=id==='split'?'':'none';for(const k of modes)el(k).classList.toggle('active',k===id)};
el('cut').oninput=()=>{const n=+el('cut').value;el('guide').style.left=n+'%';el('over').style.clipPath='inset(0 '+(100-n)+'% 0 0)'};
el('cut').oninput();show(0);
</script></html>`;
fs.writeFileSync('docs/detail-compare.html',html);fs.writeFileSync(d+'Compare.html',html);
for(let [id,name] of [[0,'Exit'],[1,'Shops'],[3,'Entry'],[4,'Inside']])fs.copyFileSync(folder+'after'+id+'.jpg',d+name+'.jpg');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1520,height:1040},offline:true});
  await p.goto(url.pathToFileURL(path.resolve('docs/detail-compare.html')).href);
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
  await p.locator('#cut').focus();await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#cut').inputValue(),'46');
  await p.click('#latest');await p.click('#prev');assert.equal(await p.locator('#pick').inputValue(),'19');
  await p.click('#next');await p.click('#both');assert(await p.locator('#pair').isVisible());
  await p.evaluate(()=>{const div=document.createElement('div');div.id='proof';div.style.cssText='padding:24px 30px;background:#f4f3ee';for(let i=0;i<2;i++){
    show(i);const title=document.createElement('h2');title.style.cssText='margin:0 0 12px;font-size:22px';title.textContent=['登戸駅　｜　スターバックス・吉野家前','小田急線のりばから横断通路へ'][i];const r=document.getElementById('pair').cloneNode(true);r.style.marginBottom=i?'0':'22px';div.append(title,r)
  }document.body.append(div)});
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('#proof img')].map(i=>i.decode())));
  await p.locator('#proof').screenshot({path:d+'Pair.jpg',quality:95});
  console.log('20 comparisons, range, views, navigation OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
