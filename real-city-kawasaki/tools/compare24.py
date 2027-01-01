"""Build the offline field comparison after tools/fusion-views.cjs has captured both sets."""
import argparse
import base64
import json
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[1] / 'work' / 'fusion'

# IDs point to tools/fusion-views.cjs, not the order of the tabs.
# Reference log: docs/plaza-road.md, detail.md, side.md, station-signs.md,
# shuku.md, references.md, stores.md. Remote material is never embedded.
AREAS = [
    ['登戸駅前ロータリー', [24, 0, 2], [
        ['広場の現地記録　2026年6・7月', 'https://urban-development.jp/?p=37993'],
        ['川崎市　乗降場の配置図', 'https://www.city.kawasaki.jp/templates/prs/cmsfiles/contents/0000188/188195/noborito_houdou.pdf']]],
    ['登戸駅・高架下通路', [4, 3, 5], [
        ['通路と階段の道順写真', 'https://noborito-hifuka.com/access.html'],
        ['スターバックスの外観', 'https://everyday-starbucks.com/2024/09/23/odakyu-noborito/'],
        ['小田急　登戸駅構内図', 'https://www.odakyu.jp/station/noborito/homeview/']]],
    ['向ヶ丘遊園駅前', [7, 6, 8], [
        ['駅舎の写真　南口と北口', 'https://iijan-noborito.jp/mukogaokayuen-station/'],
        ['小田急　駅舎改修の資料', 'https://www.odakyu.jp/news/o5oaa1000001puqw-att/o5oaa1000001pur3.pdf']]],
    ['宿河原駅周辺', [10, 9, 11], [
        ['宿河原駅正面　2019年9月', 'https://commons.wikimedia.org/wiki/File:JR_Nambu-Line_Shukugawara_Station_building.jpg'],
        ['駅前・改札・ホームの写真', 'https://ameblo.jp/s-limited-express/entry-12657897306.html']]],
    ['坂道の住宅街', [13, 12, 14], [
        ['多摩区の起伏と散歩道', 'https://www.city.kawasaki.jp/tama/cmsfiles/contents/0000027/27778/r7-6-dekakeyou.pdf#page=16'],
        ['東生田の高低差と水路', 'https://kawasakifp.livedoor.blog/archives/14921426.html']]],
    ['幹線道路・商業地区', [16, 15, 17], [
        ['向ヶ丘遊園の街歩き　12分40秒', 'https://www.youtube.com/watch?v=ePFT5wfHmdk&t=760s'],
        ['マクドナルド　向ヶ丘遊園駅前店', 'https://map.mcdonalds.co.jp/map/14155']]],
]
SHOTS = [
    ['広場全景', '一般車の経路と植栽帯の輪郭、乗降場の上屋、車道に落ちる影の向きを見比べます。'],
    ['駅前デッキ', 'デッキから見る導流帯の幅、中央の植栽とベンチ、広場を囲む商業ビルの看板に注目します。'],
    ['一般車の乗降場', '乗降場へ向かう運転席の高さから、上屋の柱、矢印、正面の建物までの見通しを確認します。'],
    ['高架と周辺の道', '高架を挟んだ駅前広場と踏切側の道を見比べます。高架下の通路内部は地上視点で確認できます。'],
    ['通路の店先', 'スターバックスから吉野家へ続くガラス面、床の誘導ブロック、梁の下の明暗を確認します。'],
    ['高架下の車道', '高架下の公道から、壁際の舗装と出口の明暗差を見比べます。歩行者用の通路には進入しません。'],
    ['駅を挟む街区', '駅の両側に広がる道と建物の密度、屋根と外壁の色の違いを見比べます。'],
    ['北口の駅舎', '腰折れ屋根と格子窓、駅名の切り文字、庇の下の陰影に注目します。南口の時計とは別の意匠です。'],
    ['駅前のカーブ', '進行方向の白い矢印、歩道の端、乗降場の上屋と駅舎が重なる位置を見比べます。'],
    ['ホームと駅前', '二つのホームと跨線橋、周囲の住宅の屋根を確認します。航空写真と建物データには年代差があります。'],
    ['切妻の駅名板', '花をあしらった帯、茶色の庇、柱の奥にある改札、駅前の赤茶色の舗装を見比べます。'],
    ['駅へ続く道', '駅に向かう道の両側に迫る建物と窓の映り込み、電線と路肩の見え方を確認します。'],
    ['丘陵と水路', '谷筋から住宅地へ上がる斜面の高さ、樹木と屋根の重なりを確認します。資料は地形の参考です。'],
    ['坂の上り口', '斜面と家の接地、樹木の立ち上がり、軒下の暗がりを見比べます。植栽と壁材は推定です。'],
    ['上り坂の見通し', '勾配に合わせた視線で、路肩と窓枠の高さの変化や、坂の先の空の広がりを確認します。'],
    ['遊園駅前の商業街区', '駅前通りと路地のつながり、低層店と集合住宅の間隔、屋上の陰影を見比べます。'],
    ['店舗の並ぶ通り', '向ヶ丘遊園の店舗看板とガラス面、路地奥の住宅の外装を確認します。営業状況は撮影時期で変わります。'],
    ['登戸側の幹線道路', '高架を望む別の幹線道路で、中央線と路肩の見通し、舗装の質感、沿道の建物の陰影を見比べます。'],
    ['踏切側の出入口', '青い登戸駅の看板をくぐる高さと、外の光から通路の暗がりへの移り変わりを確認します。'],
    ['駅から通路へ', '駅から見て左がロータリー、右が踏切です。正面の壁、誘導ブロック、左手の案内板を見比べます。'],
    ['中央口への階段', '青いのりば案内の下にある階段の段差、手すり、案内板と壁の明るさを確認します。'],
    ['夜の日高屋', '小下がりの店先、駅構内の天井灯と看板の見え方を確認します。夜間の明るさは演出です。'],
    ['階段下の小下がり', '日高屋の入口とロッカーの位置、小下がりの床タイル、壁と天井の明暗差を見比べます。'],
    ['駅側の二つの入口', '駅へ入る向きで右手前が吉野家、奥が日高屋です。二つの入口の間と足元の誘導帯を確認します。'],
    ['JR登戸駅の正面', '乗降場の屋根越しに、駅名の立体文字、縦長のガラス面、バス停の柱と影を見比べます。'],
    ['向ヶ丘遊園駅・南口', '時計のある妻面と、庇の上に並ぶ銀色の独立文字が空を背景に読めるか確認します。'],
    ['向ヶ丘遊園駅・北口', '格子窓の下にある濃色の切り文字、英字の台座、庇の下に落ちる影を見比べます。'],
]
EXTRA = [[0, 1], *[[1, i] for i in range(18, 24)], [2, 25], [2, 26]]
TIMES = ['morning', 'day', 'evening', 'night']

PAGE = r'''<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>景観比較 ｜ 川崎・多摩区　REAL CITY 0.2.4</title>
<style>
*{box-sizing:border-box}
:root{--paper:#f6f5f0;--ink:#162c2a;--muted:#536565;--line:#d3d9d2;--accent:#ab4525;--sand:#efede5;--teal:#17594d}
body{background:var(--paper);color:var(--ink);font:14px/1.6 "Yu Gothic UI","Hiragino Sans","Meiryo",sans-serif;margin:0}
button,select,input{font:inherit;color:inherit}
button,select{cursor:pointer;background:none;border:0;padding:0}
button,a,select{touch-action:manipulation}
button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #d47441;outline-offset:3px}
button:hover,a:hover{color:var(--accent)}
[hidden]{display:none!important}
svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;fill:none;flex:none}
header,.row,.group,.pick,.brand,nav,footer{display:flex;align-items:center}
header,footer,.row{justify-content:space-between;gap:12px}
body>header,main,footer{width:min(94%,1580px);margin:auto}
header{height:72px;border-bottom:1px solid var(--line)}
.brand{gap:12px;font-size:14px;font-weight:700;letter-spacing:.06em}
.brand svg{width:33px;height:33px}
.brand b{font:800 19px/1 Arial,sans-serif;letter-spacing:.05em}
.brand span{padding-left:15px;border-left:1px solid #b6bfb8}
.micro,.no,.tag,.count,.small{font:600 11px/1.3 Consolas,Monaco,monospace;letter-spacing:.09em}
.micro{color:var(--accent);white-space:nowrap}
nav{background:#e8e9e3;border-radius:7px;padding:3px;gap:1px}
nav button{padding:7px 15px;border-radius:5px;font-size:13px;font-weight:600;color:var(--muted)}
nav button[aria-pressed=true]{background:white;color:var(--ink);box-shadow:0 1px 5px #162c2a18}
main{padding:23px 0}
#grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(265px,25%);gap:clamp(24px,2.7vw,50px)}
#core,#notes{min-width:0}
h1,h2,h3,p,figure{margin:0}
h1{font-size:clamp(22px,2.3vw,33px);line-height:1.23;letter-spacing:.03em;font-weight:650}
h2{font-size:20px;line-height:1.42;letter-spacing:.025em}
#head{margin-bottom:17px}
#head .group{gap:15px}
#tools{gap:9px}
#tools .group{gap:3px}
#tools button{font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px;border-radius:5px;padding:8px 12px;border:1px solid var(--line);white-space:nowrap;font-weight:600}
#tools button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:white}
#tools button:hover{box-shadow:0 0 0 1px var(--ink)}
#tools #expand{padding:9px}
#stage{display:grid;gap:8px;position:relative;align-items:center}
#stage figure{position:relative;overflow:hidden;border-radius:8px;background:#101c1c;aspect-ratio:8/5;width:100%;min-width:0}
figure img{display:block;width:100%;height:100%;object-fit:contain}
.tag{position:absolute;top:15px;left:15px;color:white;background:#132523e6;padding:7px 10px;border-radius:4px;pointer-events:none;font-weight:500;letter-spacing:.035em;font-size:12px;white-space:nowrap}
.new .tag,#both .newtag{background:#14574be8}
#both .newtag{left:auto;right:15px}
#both{--cut:46%}
#prior{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
#divider{position:absolute;left:var(--cut);inset-block:0;width:2px;transform:translateX(-50%);background:white;box-shadow:0 0 5px #0004;pointer-events:none}
#divider b{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:41px;height:41px;border-radius:50%;background:white;display:grid;place-items:center;box-shadow:0 2px 12px #0004}
#divider svg{width:23px;height:23px}
#split{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize;touch-action:pan-y}
#both:focus-within{outline:3px solid #c37145;outline-offset:2px}
#stage:has(#split:hover) #divider b{background:var(--ink);color:white}
#stage.pair,#stage.all{grid-template-columns:repeat(2,minmax(0,1fr))}
#stage.trio{grid-template-columns:repeat(3,minmax(0,1fr))}
#stage.trio .tag{left:7px;top:7px}
#under{padding-top:11px;min-height:46px;color:var(--muted);font-size:12px}
#under .group{gap:14px}
#under button{display:grid;place-items:center;padding:5px;border:1px solid var(--line);background:white;border-radius:50%}
#notes{border-left:1px solid var(--line);padding-left:clamp(22px,2.4vw,44px)}
#lens{display:flex;gap:3px}
#lens button{padding:7px 0;border-radius:5px;flex:1;background:#e9eae5;font-weight:600;font-size:13px}
#lens [aria-pressed=true]{background:var(--teal);color:white}
#more{position:relative;margin-top:10px;background:#fff;border-radius:5px;border:1px solid var(--line)}
#more svg{position:absolute;top:50%;right:9px;transform:translateY(-50%);pointer-events:none}
select{width:100%;appearance:none;font-size:13px;padding:9px 30px 9px 12px;text-overflow:ellipsis}
#copy{padding:23px 0 20px}
#copy h2{margin-bottom:10px}
#copy p{line-height:1.95;letter-spacing:.02em}
.side{border-top:1px solid var(--line);padding:17px 0 0}
.side h3{font-size:13px;margin-bottom:9px;font-weight:650;color:var(--muted)}
#links{display:grid;gap:8px;font-size:13px}
a{color:var(--teal);text-underline-offset:3px;text-decoration-color:#708f88}
#links a{display:flex;align-items:center;justify-content:space-between;gap:8px;text-decoration:none}
#links svg{width:15px;height:15px}
.side p,.muted{font-size:12px;color:var(--muted);line-height:1.75}
.side p{margin-top:8px}
#actual{margin-top:17px}
#actual .group{gap:12px}
.pick{font-size:13px;font-weight:600;gap:8px;border:1px solid #a0b3ab;padding:8px 15px;border-radius:5px;justify-content:center;background:white}
#del{text-decoration:underline;text-underline-offset:3px;font-size:12px}
#notice{color:var(--accent)}
#tray{border-top:1px solid var(--line);margin-top:17px;padding-top:19px}
#tray h3{font-size:14px;font-weight:600}
#cards{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(8px,1.3vw,23px);margin:12px 0 6px}
#cards button{display:block;text-align:left;font-size:clamp(12px,1vw,15px);font-weight:600;line-height:1.45}
#cards img{display:block;width:100%;aspect-ratio:2.52;object-fit:cover;border-radius:5px;filter:saturate(.7);margin:0 0 9px}
#cards button[aria-pressed=true] img{outline:2px solid var(--teal);outline-offset:2px;filter:none}
#cards button:hover img{filter:none}
#cards button[aria-pressed=true]{color:var(--teal)}
.no{font-size:11px;color:var(--accent);margin-right:8px}
footer{padding:15px 0 26px;border-top:1px solid var(--line);flex-wrap:wrap;font-size:11px;color:var(--muted)}
#beta{padding:8px;background:#9e351e;color:white;text-align:center}
body.big #core{position:fixed;inset:0;background:var(--paper);display:flex;flex-direction:column;justify-content:center;z-index:10;overflow:auto;padding:16px}
body.big #core>*{width:min(100%,calc((100dvh - 145px) * 1.6));margin-inline:auto}
body.big #core:has(.pair,.trio) >*{width:100%}
body.big{overflow:hidden}
#aerial{margin:0 0 12px}
#airButton{display:block;width:100%;border-radius:6px;position:relative;overflow:hidden;background:#162c2a}
#airButton img{width:100%;max-height:144px;object-fit:contain;display:block}
#airButton span{color:white;background:#162c2ae3;font-size:11px;position:absolute;right:6px;bottom:6px;border-radius:3px;padding:2px 7px}
#airNote,#source{font-size:11px;line-height:1.55;margin-top:5px}
dialog{color:var(--ink);background:var(--paper);border:none;padding:18px;border-radius:12px;max-width:94vw;width:max-content}
dialog::backdrop{background:#0a1718c9}
dialog img{display:block;max-height:72vh;max-width:84vw;min-width:min(480px,80vw);object-fit:contain;margin:10px auto}
dialog button{border:1px solid #9ba9a3;border-radius:5px;padding:5px 11px}
dialog p{font-size:12px;max-width:62ch}
@media(min-width:1051px) and (max-height:910px){
 #stage:not(.trio,.pair){max-width:calc((100vh - 219px) * 1.6);margin:auto}
 #notes{padding-left:22px}#copy{padding:16px 0}#copy p{line-height:1.8}.side{padding-top:13px}
}
@media(max-width:1050px){
 .brand span{display:none}
 #grid{grid-template-columns:1fr;gap:16px}
 #notes{padding:0;border:none;display:grid;grid-template-columns:1fr 1fr;gap:16px}
 #chooser{display:flex;align-items:center;gap:12px;grid-column:1/-1}
 #more,#lens{flex:1;margin:0}#copy{padding:0}
 #actual{margin:0;grid-column:1/-1}
 #cards{grid-template-columns:repeat(3,minmax(0,1fr))}
 #stage.trio{grid-template-columns:1fr 1fr}#stage.trio figure:last-child{grid-column:1/-1;width:68%;margin:auto}
 body.big #core{justify-content:safe center}
}
@media(max-width:700px){
 header{height:58px}.brand{gap:7px}.brand b{font-size:15px}.brand svg{width:24px}
 header>.small{display:none}nav button{padding:6px 11px;font-size:12px}
 main{padding-top:16px}#head{flex-wrap:wrap;margin-bottom:10px}
 #head .group{gap:9px}#tools{width:100%;justify-content:flex-end}#tools button{padding:6px 12px}
 #tools #expand{margin-left:auto;padding:7px}.tag{font-size:11px;top:9px;left:9px;padding:6px}#both .newtag{right:9px}
 #divider b{width:30px;height:30px}#divider svg{width:19px}
 #under{font-size:11px}#under .group{gap:9px}
 #notes{display:flex;flex-direction:column}#chooser{display:block}#lens{margin-bottom:10px}
 #stage.pair,#stage.trio,#stage.all{grid-template-columns:1fr}
 #stage.trio figure:last-child{width:100%}
 #cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
 #cards .no{margin-right:4px}#tray .muted{display:none}
 body.big #core{justify-content:safe center;padding:8px}
}
</style>
</head>
<body>
<div id="beta" hidden>仮表示　両側に旧版を使用しています</div>
<header>
 <div class="brand">
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 25V11l8-5v14l8-5V2l11 6v19l-11-6-9 6-7-2Z" fill="currentColor" stroke="none"/><path d="m2 29 7 2 9-6 11 6" stroke="#ab4525"/></svg>
  <b>REAL CITY</b><span>川崎・多摩区</span>
 </div>
 <nav aria-label="比較の種類"><button id="places" aria-pressed="true">景観比較</button><button id="clock" aria-pressed="false">朝から夜へ</button></nav>
 <div class="small">KAWASAKI　/　0.2.4</div>
</header>
<main>
 <div id="grid">
  <section id="core" aria-label="比較画面">
   <div id="head" class="row">
    <div class="group"><span class="micro" id="num"></span><h1 id="title" aria-live="polite"></h1></div>
    <div id="tools" class="group">
     <button id="slide"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2v16M6 5H2v10h4M14 5h4v10h-4"/></svg><span>スライド</span></button>
     <button id="pair"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 4h6v12H2zM12 4h6v12h-6z"/></svg><span>並べる</span></button>
     <button id="expand" aria-label="拡大する" title="拡大する"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5"/></svg></button>
    </div>
   </div>
   <div id="stage"></div>
   <div id="under" class="row">
    <span id="hint"></span>
    <div class="group">
     <button id="prev" aria-label="一つ前へ"><svg viewBox="0 0 20 20"><path d="m12 5-5 5 5 5"/></svg></button>
     <span class="count" id="count"></span>
     <button id="next" aria-label="一つ先へ"><svg viewBox="0 0 20 20"><path d="m8 5 5 5-5 5"/></svg></button>
    </div>
   </div>
  </section>
  <aside id="notes">
   <div id="chooser">
    <div id="lens" role="group" aria-label="視点・時間帯"></div>
    <div id="more"><select id="extra" aria-label="追加視点"></select><svg viewBox="0 0 20 20"><path d="m5 8 5 5 5-5"/></svg></div>
   </div>
   <section id="copy"><h2 id="caption"></h2><p id="note"></p></section>
   <section class="side">
    <h3>実景の参考資料</h3>
    <div id="aerial" hidden>
     <button id="airButton" aria-label="空中写真を拡大"><img id="airThumb" alt="地点周辺の空中写真"><span>拡大 ↗</span></button>
     <p id="airNote"></p>
     <a id="source" href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">国土地理院・地理院タイル 年度別空中写真（2019年度）を接合・切り出し</a>
    </div>
    <div id="links"></div>
    <p>資料は外部サイトで開きます。撮影時期・画角が異なるため、配置や形状の参考としてご覧ください。</p>
   </section>
   <section id="actual" class="side">
    <div class="group">
     <button id="choose" class="pick"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="m2 15 4-3 3 2 5-5 4 4"/></svg><span>実景写真を並べる</span></button>
     <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" hidden>
     <button id="del" hidden>外す</button>
    </div>
    <p>ご自身の写真をこの視点の隣に表示します。画像の送信・保存はしません。</p>
    <p id="notice" role="status" hidden></p>
   </section>
  </aside>
 </div>
 <section id="tray">
  <div class="row"><h3>撮影地点</h3><span class="muted">6地点 × 3視点　＋　駅周辺の9視点</span></div>
  <div id="cards"></div>
 </section>
</main>
<dialog id="zoom"><div class="row"><h3 id="airTitle"></h3><button id="closeAir">閉じる</button></div><img id="airZoom" alt="拡大した空中写真"><p id="zoomNote"></p></dialog>
<footer>
 <span>REAL CITY　0.2.3 Detail 1　/　0.2.4　　同じカメラ設定で撮影した試遊版の画面</span>
 <span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>（ODbL） 　<a href="https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022" target="_blank" rel="noreferrer">川崎市・国土交通省 PLATEAU 2022年度</a> 加工（<a href="https://creativecommons.org/licenses/by/4.0/deed.ja" target="_blank" rel="noreferrer">CC BY 4.0</a>）　<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noreferrer">国土地理院 標高タイル</a> 加工</span>
</footer>
<script>
'use strict';
const {areas,shots,extra,times,images,preview}=__DATA__;
if(preview){
 for(let i=0;i<shots.length;i++)images['after'+i]=images['before'+i];
 for(const t of times)images[t]=images.before24;
}
const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el};
const icon=(path)=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+path+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const press=(el,yes)=>el.setAttribute('aria-pressed',String(yes));
const names=['地上','俯瞰','運転席'],hours=['朝','昼','夕暮れ','夜'];
const sequence=areas.flatMap((a,i)=>a[1].map((shot,j)=>[i,shot,j])).concat(extra.map(([a,i])=>[a,i,-1]));
const photo=$('photo'),stage=$('stage');
let page=0,timePage=false,hour=0,parallel=false,allHours=false,cut=46,local='',request=0;
$('beta').hidden=!preview;
function picture(src,alt){
 const img=node('img');img.alt=alt;img.draggable=false;img.src=src;return img;
}
function panel(src,label,cls=''){
 const f=node('figure','',cls);
 f.append(picture(src,$('title').textContent+'　'+label),node('figcaption',label,'tag'));
 stage.append(f);return f;
}
function wipe(i){
 const f=panel(images['after'+i],'0.2.4','new');
 f.id='both';f.lastChild.classList.add('newtag');
 const prior=picture(images['before'+i],'0.2.3 Detail 1');prior.id='prior';
 f.prepend(prior);
 const divider=node('div');divider.id='divider';divider.innerHTML='<b>'+icon('m7 6-4 4 4 4m6-8 4 4-4 4')+'</b>';
 const old=node('span','0.2.3 Detail 1','tag');
 const range=node('input');range.type='range';range.id='split';range.min=0;range.max=100;range.value=cut;
 range.setAttribute('aria-label','旧版を表示する割合');
 range.oninput=()=>{
  cut=Number(range.value);f.style.setProperty('--cut',cut+'%');
  old.hidden=cut<24;f.querySelector('.newtag').hidden=cut>80;
  range.setAttribute('aria-valuetext',cut+'パーセント');
 };
 f.append(old,divider,range);range.oninput();
}
function render(){
 const [a,i,lens]=sequence[page],area=areas[timePage?0:a];
 const parallelNow=timePage?allHours:parallel;
 $('title').textContent=timePage?'登戸駅前の光':area[0];
 $('num').textContent=timePage?'0.2.4':pad(a+1)+' / 06';
 $('count').textContent=timePage?pad(hour+1)+' / 04':pad(page+1)+' / 27';
 $('tray').hidden=$('actual').hidden=$('more').hidden=timePage;
 press($('places'),!timePage);press($('clock'),timePage);
 press($('slide'),!parallelNow);press($('pair'),parallelNow);
 $('slide').lastChild.textContent=timePage?'1枚ずつ':'スライド';
 $('pair').lastChild.textContent=timePage?'4枚一覧':'並べる';
 $('extra').value=lens<0?String(page):'';
 Array.from($('cards').children).forEach((b,j)=>press(b,j===a));
 const tabs=timePage?hours:names;
 const buttons=tabs.map((label,k)=>{
  const b=node('button',label);press(b,timePage?hour===k:lens===k);
  b.onclick=()=>{if(timePage){hour=k;allHours=false;render()}else gotoPage(a*3+k);$('lens').children[k].focus({preventScroll:true})};return b;
 });
 $('lens').replaceChildren(...buttons);
 $('caption').textContent=timePage?(allHours?'朝・昼・夕暮れ・夜':hours[hour]+'の駅前'):shots[i][0];
 $('note').textContent=timePage?'新版の同じ地点から眺めた駅舎です。外壁とガラスの色、上屋の影、暗くなるにつれて灯る看板や照明を見比べます。実際の日付や照度は再現していません。':shots[i][1];
 const idx=timePage?0:a,air=images['air'+idx];
 $('aerial').hidden=!air;
 if(air){
  $('airThumb').src=air;$('airZoom').src=air;
  const label=['登戸駅周辺','登戸駅周辺','向ヶ丘遊園駅','宿河原駅','丘陵の住宅街','ライフ向ヶ丘遊園店付近'][idx];
  const note=label+'。上が北。位置照合用。'+(idx<2?'再開発後の広場や通路内部は写っていません。':idx===5?'運転席の幹線道路は別地点です。':'');
  $('airNote').textContent=note;$('airTitle').textContent=label+'　2019年度';
  $('zoomNote').textContent=note+' '+$('source').textContent;
 }
 let refs=area[2];
 if(!timePage&&i===17)refs=[['登戸の高架付近　34秒','https://www.youtube.com/watch?v=XIyBFDnqYW4&t=34s'],['高架下道路の開通記事','https://www.townnews.co.jp/0203/2024/10/04/753305.html']];
 $('links').replaceChildren(...refs.map(([label,url])=>{
  const link=node('a',label);link.target='_blank';link.rel='noopener noreferrer';link.href=url;
  link.insertAdjacentHTML('beforeend',icon('M6 14 15 5M6 5h9v9'));return link;
 }));
 stage.replaceChildren();stage.className='';
 $('del').hidden=!local;$('choose').lastChild.textContent=local?'写真を選び直す':'実景写真を並べる';
 if(timePage){
  stage.className=allHours?'all':'';
  times.forEach((t,j)=>{if(allHours||j===hour)panel(images[t],'0.2.4　'+hours[j],'new')});
  $('hint').textContent='JR登戸駅の正面　／　0.2.4';
 }else if(parallel){
  stage.className=local?'trio':'pair';
  panel(images['before'+i],'0.2.3 Detail 1');
  panel(images['after'+i],'0.2.4','new');
  if(local)panel(local,'手元の実景写真');
  $('hint').textContent=local?'視点を変えると手元の写真を外します。':'旧版と新版の同じ視点';
 }else{
  wipe(i);
  $('hint').textContent='境界を左右に動かして比較';
 }
}
function clearPhoto(){
 request++;if(local)URL.revokeObjectURL(local);local='';
 photo.value='';$('notice').hidden=true;
}
function gotoPage(j){
 if(page!==j||timePage)clearPhoto();page=j;timePage=false;render();
}
function advance(delta){
 if(timePage){hour=(hour+delta+4)%4;allHours=false;render()}
 else gotoPage((page+delta+sequence.length)%sequence.length);
}
$('extra').append(new Option('追加の視点を選択　全9枚',''));
extra.forEach(([,shot],j)=>$('extra').append(new Option(shots[shot][0],String(18+j))));
$('extra').onchange=e=>gotoPage(e.target.value===''?sequence[page][0]*3:Number(e.target.value));
areas.forEach(([label,ids],j)=>{
 const b=node('button');b.append(picture(images['after'+ids[0]],''),node('span',pad(j+1),'no'),document.createTextNode(label));
 b.onclick=()=>{gotoPage(j*3+Math.max(sequence[page][2],0));$('head').scrollIntoView({block:'nearest'})};
 $('cards').append(b);
});
$('airButton').onclick=()=>$('zoom').showModal();
$('closeAir').onclick=()=>$('zoom').close();
$('slide').onclick=()=>{if(timePage)allHours=false;else parallel=false;render()};
$('pair').onclick=()=>{if(timePage)allHours=true;else parallel=true;render()};
$('clock').onclick=()=>{timePage=true;clearPhoto();render()};
$('places').onclick=()=>gotoPage(page);
$('next').onclick=()=>advance(1);$('prev').onclick=()=>advance(-1);
$('expand').onclick=()=>{
 const on=document.body.classList.toggle('big');
 const b=$('expand');b.title=on?'元の大きさに戻す':'拡大する';b.setAttribute('aria-label',b.title);
 b.innerHTML=icon(on?'m4 4 12 12m0-12L4 16':'M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5');
 for(const el of document.querySelectorAll('header,footer,#notes,#tray'))el.inert=on;
};
document.addEventListener('keydown',e=>{
 if($('zoom').open)return;
 if(e.key==='Escape'&&document.body.classList.contains('big'))$('expand').click();
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input'))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}
});
$('choose').onclick=()=>photo.click();
$('del').onclick=()=>{clearPhoto();render()};
photo.onchange=async()=>{
 const file=photo.files[0];if(!file)return;
 clearPhoto();const id=request;
 let candidate;
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
  candidate=URL.createObjectURL(file);
  const test=new Image();test.src=candidate;await test.decode();
  if(request!==id)return;
  local=candidate;candidate=null;parallel=true;
 }catch{
  if(request!==id)return;
  $('notice').textContent='写真を開けません。JPEG・PNG・WebPをお選びください。';$('notice').hidden=false;
 }finally{if(candidate)URL.revokeObjectURL(candidate)}
 render();
};
window.addEventListener('pagehide',()=>{clearPhoto()});
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
render();
</script>
</body>
</html>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview', action='store_true', help='Check the UI with the old set only')
    args = parser.parse_args()
    ids = [i for _, group, _ in AREAS for i in group] + [i for _, i in EXTRA]
    if sorted(ids) != list(range(27)) or len(SHOTS) != 27:
        raise SystemExit('撮影番号を確認してください')
    images = {}
    aerials = [f'air{i}' for i in range(6) if (FOLDER / f'air{i}.jpg').is_file()]
    for name in [prefix + str(i) for prefix in ('before', 'after') for i in ids] + TIMES + aerials:
        if args.preview and not name.startswith(('before', 'air')):
            continue
        raw = (FOLDER / (name + '.jpg')).read_bytes()
        if not raw.startswith(b'\xff\xd8') or not raw.endswith(b'\xff\xd9'):
            raise SystemExit(f'{name}.jpg が完全なJPEGではありません')
        images[name] = 'data:image/jpeg;base64,' + base64.b64encode(raw).decode('ascii')
    payload = dict(areas=AREAS, shots=SHOTS, extra=EXTRA, times=TIMES, images=images,
                   preview=args.preview)
    script = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('</', r'<\/')
    name = 'compare-preview.html' if args.preview else 'REAL-CITY-0.2.4-Compare.html'
    output = FOLDER / name
    output.write_text(PAGE.replace('__DATA__', script), encoding='utf-8')
    print(f'{output.name}   {len(images)} JPEG   {output.stat().st_size:,} B')


if __name__ == '__main__':
    main()
