"""Assemble local camera pairs from noborito-check.cjs. No remote photos."""
from pathlib import Path
import json,base64
root=Path(__file__).resolve().parents[1]
dst=root/'evidence/noborito'
checks=json.loads((dst/'check.json').read_text('utf8'))
assert checks['pairs']==6 and not checks['errors']
labels=[
('交通広場の全景','駅前広場の北側に一般車の乗降場を設け、奥の専用車路とは中央の植栽帯で分けました。市の供用図と照合し、旧地図の建物3棟は元データを残して非表示にしました。'),
('車で乗降場へ','一般車ルートの約60 m地点。上屋に沿う乗降スペースを経て、専用車路に入る手前で折り返します。旧版側は同じ場所にカメラを移して比較しています。'),
('駅前デッキから','提供写真に近い位置から、駅前の店舗、中央植栽帯、横断歩道側のバス乗り場を見渡します。工事用コーンや資材を除き、供用後の配置を優先しています。'),
('踏切側の小田急入口','青い駅名板の下が通り抜けられるようになりました。柱と天井を調整し、両側にガラス張りの店舗を設けています。'),
('吉野家・スターバックス前','階段左脇を通って連絡通路へ。出入口、袖看板、カウンター、階段脇の誘導ブロックを地上から確認できます。店舗の内装は外から見える部分のみの表現です。'),
('高架下の夜景','店舗の照明、丸い袖看板と案内表示を個別に点灯し、足元の誘導帯を残しています。夜間の色と照度は推定です。')]
def uri(name):
 return 'data:image/jpeg;base64,'+base64.b64encode((dst/name).read_bytes()).decode()
items=[[name,desc,uri(f'before-{i}.jpg'),uri(f'after-{i}.jpg')] for i,(name,desc) in enumerate(labels)]
html="""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>REAL CITY　登戸駅・交通広場 ｜ 同じ視点からの比較</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f5f4;color:#112d38;font:15px/1.65 "Yu Gothic UI","Hiragino Sans",sans-serif}
header{background:#112a38;color:white}main,.line{width:min(1240px,94%);margin:auto}.line{height:57px;display:flex;align-items:center;justify-content:space-between}
strong{font:900 19px Arial;letter-spacing:1.8px}strong:before{display:inline-block;content:"";width:8px;height:17px;background:#fe7745;transform:skewX(-17deg);margin-right:11px;vertical-align:-1px}
small,.ref{font:600 12px/1.6 Consolas,monospace;letter-spacing:1.2px}.ref{color:#07735f}main{display:grid;grid-template-columns:232px 1fr;gap:32px;margin-top:32px}h1,h2,p,figure{margin:0}h1{font-size:23px;margin:3px 0 17px}h2{font-size:25px}
button{font:inherit;font-size:14px;font-weight:bold;background:#fff;color:inherit;border:none;cursor:pointer}
nav button{display:flex;width:100%;align-items:center;text-align:left;gap:12px;border-radius:9px;margin:7px 0;padding:14px 10px;border:1px solid #dae3de}
button:hover{background:#e2eee9}button[aria-pressed=true]{background:#09665b;color:white}nav b{font:600 13px Consolas,monospace;color:#67818a}nav button[aria-pressed=true] b{color:#ade5d7}
section{min-width:0}.top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.modes{display:flex;border:1px solid #d4dcd8;background:white;padding:4px;border-radius:10px}.modes button{border-radius:6px;padding:7px 13px}
figure{position:relative;margin:13px 0 6px;aspect-ratio:16/9;background:#0d2432;overflow:hidden;border-radius:10px;--split:46%}
img{width:100%;height:100%;display:block}#past{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#divider{pointer-events:none;width:3px;position:absolute;left:var(--split);top:0;bottom:0;background:#fff;box-shadow:0 0 3px #0006}
#divider b{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:41px;line-height:41px;text-align:center;font-size:21px;border-radius:100%;background:#fff;color:#152f3e;box-shadow:0 3px 9px #0004}
figure span{position:absolute;top:14px;left:13px;background:#132935eb;color:white;border-radius:5px;padding:5px 11px;font-size:13px;font-weight:bold;pointer-events:none}figure .right{left:auto;right:13px;background:#09665bef}
#slider{margin:0;cursor:ew-resize;position:absolute;inset:0;width:100%;height:100%;opacity:0;touch-action:none}
figure:focus-within{outline:3px solid #42beac}#caption{margin-top:16px;line-height:1.85;color:#304b55}
#help,footer{font-size:12px;color:#62757c}footer{margin:0 0 23px;padding-top:12px;grid-column:1/-1;border-top:1px solid #d6dedd}
@media(max-width:860px){main{display:block;margin-top:15px}nav{display:flex;gap:6px;overflow:auto;margin-bottom:10px}nav button{width:auto;white-space:nowrap;padding:10px}h1{margin:0}h2{font-size:21px}.modes button{font-size:13px}footer{margin-top:25px}small{font-size:10px}}
</style>
<header><div class="line"><strong>REAL CITY</strong><small>SIGNS6　 /　 0.2.3</small></div></header>
<main><aside><div class="ref">KAWASAKI　/　NOBORITO</div><h1>登戸駅と交通広場</h1><nav aria-label="比較地点"></nav></aside>
<section><div class="top"><h2 id="name"></h2><div class="modes"><button>比較</button><button>Signs6</button><button>0.2.3</button></div></div>
<figure><img id="now"><img id="past"><div id="divider"><b>↔</b></div><span id="left">0.2.2 Signs6</span><span class="right">0.2.3</span><input type="range" min="0" max="100" value="46" id="slider" aria-label="旧版を表示する割合"></figure>
<p id="help">境界を左右にドラッグして、同じ視点の新旧画面を見比べられます。</p><p id="caption"></p></section>
<footer>Windows 11 ／ Microsoft Edge ／ 1,600 × 900 px　　視点・向き・画角・昼夜をそろえた実ブラウザ画像です。駅前の寸法・配置には推定が含まれます。<br>© OpenStreetMap contributors ・ 川崎市 ・ 国土交通省 Project PLATEAU ・ 国土地理院　　駅周辺の一部に Himeyama 氏の南武線シミュレーターを改変して使用。</footer></main>
<script>
const items=__DATA__,q=s=>document.querySelector(s);let current=2,mode=0;
const nav=items.map(([name],i)=>{let b=document.createElement('button');b.innerHTML='<b>0'+(i+1)+'</b>'+name;b.onclick=()=>{current=i;render()};q('nav').append(b);return b});
const modes=[...document.querySelectorAll('.modes button')];modes.forEach((b,i)=>b.onclick=()=>{mode=i;render()});
const slider=q('#slider');
function split(){q('figure').style.setProperty('--split',(mode===1?100:mode===2?0:slider.value)+'%')}
slider.oninput=split;
function render(){
 const [title,cap,old,pic]=items[current];q('#name').textContent=title;q('#caption').textContent=cap;q('#past').src=old;q('#now').src=pic;
 q('#past').alt=title+'（Signs6）';q('#now').alt=title+'（0.2.3）';
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
 q('#left').hidden=mode===2;q('.right').hidden=mode===1;q('#divider').hidden=slider.hidden=q('#help').hidden=mode!==0;split()
}
render()
</script></html>""".replace('__DATA__',json.dumps(items,ensure_ascii=False,separators=(',',':')))
(root.parent/'REAL-CITY-0.2.3-Compare.html').write_bytes(html.encode())
(root/'docs/comparison.html').write_bytes(html.encode())
