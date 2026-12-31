"""Generate the personal, self-contained photo comparison site from browser captures."""
import html
import json
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORK = HERE.parent / 'work/native032'
SOURCE = WORK / 'tests'
TARGET = WORK / 'comparison'
VERSIONS = {
    'before': 'REAL CITY 0.3.1',
    'after': 'REAL CITY 0.3.2',
    'legacy': 'REAL CITY 0.2.4',
    'nambu': '南武線シミュレーター原版',
}
UI = {
    'wide': '広域俯瞰', 'district': '地区俯瞰', 'ground': '地上',
    'follow': '追従', 'driver': '運転席', 'free': '自由カメラ',
    'map': '広域地図', 'north': '向ヶ丘遊園北口', 'south': '向ヶ丘遊園南口', 'hall': '登戸・階段下',
    'shuku': '宿河原駅前', 'arcade': '登戸・高架下通路', 'night': '夜間照明',
}
POINTS = {
    'station': '駅名の表示と、広場からデッキに向かう階段・エスカレーターの接続を見比べます。',
    'plaza': 'デッキから見た交通広場の形、進入路と駅前商業棟の位置を確認できます。',
    'island': '歩道の縁石、乗降場の上屋、植栽帯と路面標示に注目してください。',
    'shops': '商業棟の間隔、階ごとの窓割りと看板の位置を見比べます。',
    'road': '車道と歩道の境界、路面の質感、道路沿いの設備の比較です。',
    'arcade': '高架下の梁、通路に面した店舗の並びと入口の向きを確認できます。',
    'hall': '階段下の高さと、店舗入口から改札へ続く動線を見比べます。',
    'north': '北口の屋根、駅名の文字、駅前の上屋と舗装を見比べます。',
    'south': '南口の切り文字、正面の窓と時計、駅前の案内板に注目してください。',
    'retail': '店舗の間口、沿道の看板と歩道のつながりを見比べます。',
    'life': '店舗の外壁、入口と、通りに面した看板の大きさの比較です。',
    'shuku': '駅舎の正面、駅前から改札への見通しと屋根の意匠を見比べます。',
    'market': '商店の間口、歩行空間と駅舎の位置関係を確認できます。',
}


def build():
    scenes = json.loads((HERE / 'scenes.json').read_text('utf-8-sig'))
    assets = TARGET / 'images'
    assets.mkdir(parents=True, exist_ok=True)
    copied = 0

    def picture(version, key):
        nonlocal copied
        source = SOURCE / f'{version}-{key}.jpg'
        if not source.is_file() or not source.stat().st_size:
            return None
        dest = assets / source.name
        shutil.copyfile(source, dest)
        copied += 1
        return dest.relative_to(TARGET).as_posix()

    groups = [[dict(id=k, title=v[0], group=v[1], note=POINTS.get(k, ''),
                    images={label: picture(label, k) for label in VERSIONS})
               for k, v in scenes.items()],
              [dict(id=k, title=v, group='操作画面', note='REAL CITY 0.3.2',
                    images={'ui': picture('ui', k)}) for k, v in UI.items()]]
    legacy = SOURCE / 'legacy-world.json'
    origin = 'REAL-CITY-0.2.4-Play.html'
    if legacy.is_file():
        data = json.loads(legacy.read_text('utf-8-sig'))
        origin = Path(data.get('source', origin)).name
    payload = json.dumps([groups, VERSIONS], ensure_ascii=False).replace('<', '\\u003c')
    page = PAGE.replace('@@DATA@@', payload).replace('@@SOURCE@@', html.escape(origin))
    (TARGET / 'index.html').write_text(page, encoding='utf8')
    print(f'{TARGET / "index.html"} | {len(scenes)} locations, {copied} photos')


PAGE = r"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>REAL CITY 川崎　街並みの比較と操作画面</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#eef6f6;background:#0c161f;font:14px/1.55 system-ui,"Yu Gothic UI",sans-serif}
header,main,footer{max-width:1880px;padding:0 3vw;margin:auto}
header,.tools,.row,.tabs,.layout,figcaption{display:flex;align-items:center;gap:8px}
header{padding-top:22px;padding-bottom:20px;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid #29404f}
.brand{display:flex;gap:14px;align-items:center}
.logo{display:flex;gap:4px;align-items:end;transform:skewY(-25deg);height:26px}
.logo i{background:#84e3c8;width:6px;height:18px}.logo i:nth-child(2){height:28px}.logo i:last-child{height:13px}
.brand b{font:900 19px Arial;letter-spacing:.04em}.brand small{display:block;color:#9dbbca;font:600 10px/1.6 Arial;letter-spacing:.14em}
button,select{font:inherit;font-weight:600;color:inherit;border:1px solid #304655;background:#182b39;padding:8px 13px;border-radius:9px;cursor:pointer}
button:hover,select:hover{background:#274352}button[aria-pressed=true]{color:#092723;background:#85e7cd;border-color:#85e7cd}
button:focus-visible,select:focus-visible,a:focus-visible{outline:2px solid #8be2cf;outline-offset:3px}
main{padding-top:22px}.row{justify-content:space-between;flex-wrap:wrap;gap:14px}
h1{font-size:clamp(21px,2vw,30px);line-height:1.3;margin:3px 0}
small,#counter{color:#8ce2ce;font-size:12px;letter-spacing:.075em}#counter{font-weight:700;font-variant-numeric:tabular-nums}
p{color:#acc2cc;margin:6px 0 0}.tools,.layout{flex-wrap:wrap}.layout{margin:16px 0}
#selector{max-width:62vw}#selector,#source{color:#e2f3f7}#source{margin-left:7px}
#grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
figure{margin:0;min-width:0;border:1px solid #263d4b;border-radius:13px;overflow:hidden;background:#142430}
figcaption{padding:10px 14px;justify-content:space-between;font-weight:650}
figcaption span{color:#9bb3bf;font-size:11px;font-weight:500}
figure.after{border-color:#4aa68f}.after figcaption{color:#95efd8;background:#133834}
.photo{display:grid;place-items:center;aspect-ratio:16/9;background:#0b1117;overflow:hidden;color:#8ba1ad}
img{display:block;width:100%;height:100%;object-fit:contain}
a.photo{cursor:zoom-in;text-decoration:none}
#grid.single{grid-template-columns:1fr;max-width:1440px;margin:auto}
#grid.stack{grid-template-columns:1fr;max-width:1220px;margin:auto}
#grid.stack .photo{aspect-ratio:auto}
#grid.stack img{height:auto}
.tabs{flex-wrap:wrap}
.tabs a{color:#9ce5d3;text-decoration:none;padding:6px 8px}
.tabs a:hover{text-decoration:underline}
#tip{margin-left:auto;font-size:12px;color:#98b6c5}
footer{padding-top:20px;padding-bottom:28px;font-size:12px;color:#8daab7;line-height:1.8}
footer strong{color:#b7cbd3}footer details{margin-top:5px}summary{cursor:pointer}
[hidden]{display:none!important}
@media(max-width:950px){#grid{grid-template-columns:1fr}.layout{margin:12px 0}#tip{display:none}header{padding-top:15px;padding-bottom:14px}main{padding-top:15px}}
@media(max-width:650px){button,select{font-size:12px;padding:7px 9px}.brand b{font-size:16px}.brand small{font-size:9px}#source{margin-left:0}figcaption{font-size:13px}.tools{width:100%}#selector{flex:1;max-width:73vw}.tabs{gap:5px}}
</style></head>
<body><header><div class="brand"><div class="logo" aria-hidden="true"><i></i><i></i><i></i></div>
<div><b>REAL CITY</b><small>KAWASAKI　/　0.3.2</small></div></div>
<div class="tabs"><button id="compare">街並みの比較</button><button id="normal">操作画面</button>
<a href="controls.mp4">▶ 視点と走行　0:22</a><a href="walk.mp4">▶ 登戸往復　1:30</a></div></header>
<main><div class="row"><div aria-live="polite"><div id="counter"></div><h1 id="title"></h1><p id="note"></p></div>
<div class="tools"><button id="prev" aria-label="前の画像">←</button><select id="selector" aria-label="撮影地点を選択"></select><button id="next" aria-label="次の画像">→</button></div></div>
<div class="layout"><button data-mode="all">4版を一覧</button><button data-mode="pair">2版を比較</button><button data-mode="stack">上下に拡大</button>
<select id="source" aria-label="0.3.2と比較する版"><option value="before">0.3.1 と比較</option><option value="legacy">0.2.4 と比較</option><option value="nambu">南武原版と比較</option></select>
<span id="tip">左右キーで移動　／　写真を押すと原寸表示</span></div>
<div id="grid"></div></main>
<footer><strong>個人試遊用　／　正式承認前</strong>　画像はローカル保管用です。外部への転載・再配布はお控えください。
<details><summary>比較の読み方と出典</summary>
旧版の撮影元は @@SOURCE@@ です。旧版の地形や建物の位置には差があり、同じ撮影地点から見たときに壁や屋根が手前に映る場合があります。
動いている車両や人の位置は撮影時点によって異なります。「未収録」は対応する画像がないことを示します。<br>
都市・鉄道　南武線シミュレーター（Himeyama）／ REAL CITY 川崎。地理資料　国土交通省 Project PLATEAU、© OpenStreetMap contributors、国土地理院のデータを加工。
</details></footer>
<script>
const [groups,versions]=@@DATA@@
const $=id=>document.getElementById(id)
const num=i=>String(i).padStart(2,'0')
const modes=[...document.querySelectorAll('[data-mode]')]
let group=0,mode='all'
const selected=[groups[0].findIndex(t=>t.id==='plaza'),1]
function render(){
  const list=groups[group], index=selected[group], row=list[index]
  const grid=$('grid'), pair=$('source').value
  $('counter').textContent=num(index+1)+'　/　'+num(list.length)+'　　 '+row.group
  $('title').textContent=row.title
  $('note').textContent=row.note
  $('selector').value=String(index)
  $('compare').setAttribute('aria-pressed',group===0)
  $('normal').setAttribute('aria-pressed',group===1)
  modes.forEach(b=>{b.hidden=!!group;b.setAttribute('aria-pressed',b.dataset.mode===mode)})
  $('source').hidden=!!group||mode==='all'
  grid.className=group?'single':mode
  grid.replaceChildren()
  const order=group?['ui']:mode==='all'?['before','after','legacy','nambu']:[pair,'after']
  for(const key of order){
    const url=row.images[key], label=versions[key]||'REAL CITY 0.3.2　／　'+row.title
    const fig=document.createElement('figure'), cap=document.createElement('figcaption'), info=document.createElement('span')
    fig.className=key
    cap.textContent=label
    info.textContent=url?'拡大 ↗':'未収録'
    cap.append(info)
    const media=document.createElement(url?'a':'div')
    media.className='photo'
    if(url){
      const img=new Image()
      img.alt=row.title+'　'+label
      img.onerror=()=>{media.textContent='画像を読み込めません';info.textContent='ファイルを確認'}
      img.src=url
      media.href=url;media.target='_blank';media.rel='noopener'
      media.append(img)
    }else media.textContent='この地点の画像は未収録です'
    fig.append(cap,media);grid.append(fig)
  }
}
function selectGroup(g){
  group=g
  $('selector').replaceChildren(...groups[g].map((item,i)=>new Option(num(i+1)+'　'+item.title,i)))
  render()
}
function move(by){
  const n=groups[group].length
  selected[group]=(selected[group]+by+n)%n
  render()
}
$('selector').onchange=e=>{selected[group]=Number(e.target.value);e.target.blur();render()}
$('source').onchange=render
$('prev').onclick=()=>move(-1)
$('next').onclick=()=>move(1)
$('normal').onclick=()=>selectGroup(1)
$('compare').onclick=()=>selectGroup(0)
modes.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render()})
addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select'))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
})
selectGroup(0)
</script></body></html>
"""

if __name__ == '__main__':
    build()
