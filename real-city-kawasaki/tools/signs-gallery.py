"""Compile the in-game views and the finished artwork into one offline document."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parents[1]
def img(p):
    suffix='png' if p.suffix=='.png' else 'jpeg'
    return 'data:image/'+suffix+';base64,'+base64.b64encode(p.read_bytes()).decode()
items=[]
for i,(key,station,entrance,feature,label,english) in enumerate([
    ('odYuen','向ヶ丘遊園駅','小田急線　／　南口','時計のある妻壁の手前に、銀色のシンボルと独立した切り文字を載せました。小さな英字は支えの間に見えるよう、高さを調整しています。','南口・屋根上の切り文字','MUKOGAOKA-YUEN'),
    ('odGlass','登戸駅','小田急線　／　デッキ側','白い壁面の目地をまたぐ青いシンボルと社名、奥行きのある黒い駅名。英字だけを水平の目地より下に分けています。','白い壁面の駅名','NOBORITO'),
    ('jrWall','登戸駅','JR 南武線　／　壁面','緑のJRマークとJR東日本の文字、アイボリーの駅名を、粒のある石調の壁に取り付けました。斜めの影は夜に弱まります。','石壁の立体文字','NOBORITO'),
    ('odBlue','登戸駅','小田急線　／　地上入口','左側の白い曲線、濃淡のある水色の帯、ゆったりと間隔を取った白い駅名を再現。駅名を入れ替えられる共通の図案です。','青い入口看板','NOBORITO'),
    ('jrGable','宿河原駅','JR 南武線　／　改札正面','切妻の形に合わせて南武線の帯、桜、右端の橋を描きました。背景と立体文字を分け、夜は正面を明るく照らします。','桜と橋の切妻','SHUKUGAWARA'),
    ('odNorth','向ヶ丘遊園駅','小田急線　／　北口','腰折れ屋根の中央にある縦長の格子窓。その下の白い壁に、紺色の小田急シンボルと駅名の切り文字を取り付け、駅名の真下に小さく英字を添えました。','北口・壁面の切り文字','MUKOGAOKA-YUEN')
],1):
    items.append(dict(key=key,station=station,entrance=entrance,english=english,feature=feature,label=label,
        files=[img(root/'evidence'/'signs'/(v+str(i)+'.jpg')) for v in ['day','night']]+[img(root/'assets'/'station'/(key+'.png'))]))
html="""<!doctype html><html lang="ja"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>REAL CITY ｜ 駅看板の記録</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f6f3;color:#132833;font:15px/1.65 "Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif}
main,header>div{width:min(1280px,94%);margin:auto}header{background:#122935;color:white;margin-bottom:clamp(20px,4vh,44px)}header>div,.line,.switch{display:flex;align-items:center;justify-content:space-between;gap:12px}header>div{height:61px}header b{letter-spacing:1.6px;font:900 18px Arial;letter-spacing:2px}header b:before{content:"";display:inline-block;width:8px;height:16px;background:#fb7747;transform:skewX(-21deg);margin-right:11px;vertical-align:-1px}
small,.eyebrow,.num{font:600 12px/1.4 Consolas,monospace;letter-spacing:1px}
main{display:grid;grid-template-columns:242px minmax(0,1fr);gap:4%}
h1,h2,p{margin:0}h1{font-size:26px;margin:4px 0 20px}h2{font-size:27px;letter-spacing:.025em}.eyebrow,.num{color:#107565}.eyebrow{margin-bottom:3px}.switch{border-radius:10px;border:1px solid #d4dbd8;background:#fff;padding:4px;gap:2px}
button,a{font:inherit;color:inherit;border:0;text-decoration:none;cursor:pointer;background:none;border-radius:7px;font-weight:650}
.switch button{padding:6px 18px;font-size:14px;color:#435b65}button:hover{background:#e4eeea}.switch button[aria-pressed=true],nav button[aria-pressed=true]{color:white;background:#0d6358}
nav button{width:100%;padding:16px 14px;display:flex;gap:16px;align-items:center;text-align:left;margin:3px 0;border:1px solid #dadfdd;border-radius:9px;background:#fff}
nav button[aria-pressed=true] span{color:#c6f0df}nav button .place{font-size:16px}nav button .label{display:block;font-size:12px;font-weight:500;color:#556871}
figure{position:relative;overflow:hidden;background:#132733;margin:14px 0 16px;aspect-ratio:16/9;border-radius:10px}
figure img{width:100%;height:100%;display:block;object-fit:contain}
figure.flat{background:#e7e9e8;padding:5%}figure.flat.dark{background:#435057}figure.flat img{filter:drop-shadow(0 3px 3px #0003)}
p{max-width:47em;color:#374e57;font-size:14px;line-height:1.85}
a{flex:none;border:1px solid #bbcfc9;color:#05665b;padding:8px 16px;font-size:13px;background:white}a:hover{background:#e5f5ef}footer{font-size:12px;color:#657983;margin:26px 0 20px;border-top:1px solid #d7dcdb;padding-top:14px;grid-column:1/-1}
kbd{padding:0 4px;border-radius:3px;border:1px solid #bfcaca}aside p{margin-top:24px;font-size:12px}
@media(max-width:850px){main{display:block}nav{display:flex;overflow:auto;gap:5px;margin-bottom:20px}nav button{min-width:147px;padding:10px 9px;gap:9px}nav button .place{font-size:14px}aside p{display:none}header small{font-size:10px}h1{margin:0 0 8px;font-size:20px}h2{font-size:22px}.switch button{font-size:13px;padding:4px 10px}.line{flex-wrap:wrap}figure{border-radius:5px;margin:12px 0}.eyebrow{font-size:11px}}
</style><header><div><b>REAL CITY</b><small>STATION SIGNS　 /　 0.2.3</small></div></header>
<main><aside><div class="eyebrow">KAWASAKI　/　TAMA</div><h1>駅看板の記録</h1><nav aria-label="駅を選択"></nav><p>提供写真の順に並んでいます。<br><kbd>←</kbd> <kbd>→</kbd> で場所を移動できます。<br>「図案」で正面の画像を確認できます。</p></aside>
<section><div class="line"><div><div id="sub" class="eyebrow"></div><h2 id="station"></h2></div>
<div class="switch"><button>昼</button><button>夜</button><button>図案</button></div></div>
<figure><img alt=""></figure><div class="line"><p id="feature"></p><a id="download">図案を保存　↓ PNG</a></div></section>
<footer>Windows 版 Edge でのゲーム画面と、提供写真をもとに描き起こした図案。原写真は含みません。寸法・色・設置箇所には推定が含まれます。個人試遊用です。</footer></main>
<script>
const items=__ITEMS__,q=s=>document.querySelector(s);
let current=0,view=0;
const nav=items.map((it,i)=>{
 const b=document.createElement('button');b.innerHTML='<span class="num">0'+(i+1)+'</span><div class="place">'+it.station+'<span class="label">'+it.label+'</span></div>';
 b.onclick=()=>{current=i;render()};q('nav').append(b);return b;
}),tabs=[...document.querySelectorAll('.switch button')];
tabs.forEach((b,i)=>b.onclick=()=>{view=i;render()});
function render(){
 const it=items[current];nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===current));tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===view));
 q('#station').textContent=it.station;q('#sub').textContent=it.entrance+'　　'+it.english;
 q('figure').className=view===2?'flat'+(it.key==='jrWall'?' dark':''):'';
 q('img').src=it.files[view];q('img').alt=it.station+' '+it.label+' '+tabs[view].textContent;
 q('#feature').textContent=it.feature;q('#download').href=it.files[2];q('#download').download=it.key+'.png';
}
addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){current=(current+items.length+(e.key==='ArrowLeft'?-1:1))%items.length;render();nav[current].scrollIntoView({block:'nearest',inline:'nearest'})}});
render();
</script></html>""".replace('__ITEMS__',json.dumps(items,ensure_ascii=False,separators=(',',':')))
for target in (root/'docs/station-signs.html',root.parent/'REAL-CITY-0.2.3-Gallery.html'):
    target.write_bytes(html.encode())
