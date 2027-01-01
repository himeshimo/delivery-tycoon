"""Generate the offline OBO gallery. Images can be rendered after this step."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import re

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parent / '空港内装比較.html'
MODELS = [
    ('chair', '待合席', '座面のくぼみ、縁を回るパイピングと背面のシェル'),
    ('counter', 'チェックインカウンター', '正面のライン、角の丸みと液晶の取付部'),
    ('baggage', '手荷物コンベヤー', 'ベルトの溝、荷物を受けるガイドと先端のローラー'),
    ('stanchion', '列整理ポール', '金属の台座とベルトの取付口'),
    ('reader', '搭乗ゲート', '読み取り面から本体へつながる曲線と金属の縁'),
    ('column', '木目の柱', '曲面に沿う化粧板と真鍮色の見切り'),
    ('strip', '天井照明', '光を拡散する二列のカバーと反射板'),
    ('case', 'スーツケース', '補強用の縦リブ、伸縮ハンドルとキャスター'),
]


def gallery(rows):
    if not isinstance(rows, list) or not rows:
        raise ValueError('At least one capture pair is required')
    seen = set()
    entries = []
    for item in rows:
        key = item['id']
        if not re.fullmatch('[a-zA-Z0-9_-]+', key) or key.lower() in seen:
            raise ValueError(f'Unsafe or repeated image identifier: {key!r}')
        seen.add(key.lower())
        link = item.get('url', '') or ''
        if link:
            parsed = urlsplit(link)
            if (parsed.scheme not in ('http', 'https') or not parsed.hostname
                    or parsed.username or parsed.password):
                raise ValueError(f'Invalid public reference for {key}')
        if type(item['place']) is not int or item['place'] < 0:
            raise ValueError(f'Invalid bookmark for {key}')
        entries.append(dict(id=key, name=item['name'], place=item['place'],
                            note=item.get('note', ''), url=link))
    data = json.dumps(dict(rows=entries, models=MODELS), ensure_ascii=False,
                      separators=(',', ':')).replace('<', r'\u003c')
    return PAGE.replace('@@DATA@@', data)


PAGE = r"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' file: blob:; base-uri 'none'; form-action 'none'">
<title>とかち帯広空港　内装比較と設備図録 ｜ REAL CITY TOKACHI 0.1.9-R</title>
<style>
:root{color-scheme:dark;--paper:#f4f0e8;--gold:#ebcc98;--muted:#aebfd1;--edge:#30455a;--panel:#11243a;--bg:#091726;--mono:Consolas,"SFMono-Regular",monospace}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--paper);font:15px/1.55 "Yu Gothic UI",Meiryo,"Segoe UI",sans-serif}
body:has(dialog[open]){overflow:hidden}
button,a,select,.upload{cursor:pointer;font:inherit;color:inherit;background:transparent;text-decoration:none;border:0;padding:0}
button:hover,a:hover,select:hover,.upload:hover{color:var(--gold)}
button:focus-visible,a:focus-visible,select:focus-visible,.upload:focus-within{outline:3px solid var(--gold);outline-offset:2px}
[hidden]{display:none!important}
h1,h2,h3,p,figure{margin:0}
svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.mono{font-family:var(--mono);font-weight:500;letter-spacing:.065em}
.wrap{width:min(96%,1680px,calc(152vh + 250px));margin:auto;padding:0 clamp(4px,1.3vw,25px)}
.top,.brand,.line,.group,.ctl,.btn,.item,.tag,nav,.dialoghead{display:flex;align-items:center}
.top,.line,.dialoghead{justify-content:space-between;gap:16px}
header{border-top:3px solid var(--gold);border-bottom:1px solid var(--edge)}
.top{min-height:68px}
.brand{gap:12px}
.mark{color:var(--gold);width:38px;height:38px}
.code{font:600 27px/1 var(--mono);letter-spacing:.085em;color:var(--gold)}
.identity{border-left:1px solid var(--edge);padding-left:15px;line-height:1.25}
.identity b{display:block;font-size:16px;letter-spacing:.11em}
.identity span{font:11px var(--mono);color:var(--muted);letter-spacing:.085em}
nav{gap:clamp(16px,2vw,36px);font-size:14px}
nav a{display:flex;align-items:center;gap:8px}
nav a:last-child{color:var(--gold)}
.line{margin:21px 0 15px}
h1,h2{font:600 clamp(21px,2.1vw,32px)/1.3 "Yu Gothic UI",Meiryo,sans-serif;letter-spacing:.035em}
small,.eyebrow{font:12px var(--mono);letter-spacing:.095em;color:var(--gold)}
.eyebrow{display:block;margin-bottom:6px}
.group,.ctl,.btn{gap:8px}
.btn,.ctl,select,.upload{border:1px solid #41566a;border-radius:5px;min-height:41px;padding:8px 14px;font-size:14px;font-weight:600}
.btn,.ctl{justify-content:center}
.btn svg,.upload svg{width:17px;height:17px}
.primary{background:var(--gold);color:#0b1b2c;border-color:var(--gold)}
.primary:hover{background:#ffe2ae;color:#0b1b2c}
.ctl{width:41px;padding:0}
.ctl:hover,.btn:not(.primary):hover,.upload:hover{border-color:var(--gold)}
select{background:#132940;max-width:260px;text-overflow:ellipsis}
.gallery{display:grid;grid-template-columns:minmax(0,1fr) clamp(262px,22vw,335px);gap:18px}
#stage{--split:50%;width:100%;min-width:0;position:relative;aspect-ratio:16/9;isolation:isolate;overflow:hidden;background:#0c121b;border-radius:5px;user-select:none;align-self:start}
#stage img,#split{position:absolute;inset:0;width:100%;height:100%;margin:0;display:block}
#stage img{pointer-events:none;object-fit:cover}
#new{clip-path:inset(0 0 0 var(--split))}
#split{appearance:none;opacity:0;cursor:ew-resize;touch-action:pan-y;z-index:2}
#split::-webkit-slider-thumb{appearance:none;width:1px;height:100%;background:white}
#split::-moz-range-thumb{border:0;width:1px;height:100%}
#stage:has(#split:focus-visible){outline:3px solid var(--gold);outline-offset:3px}
.cut{position:absolute;inset:0 auto 0 var(--split);width:2px;transform:translateX(-50%);background:white;box-shadow:0 0 5px #0008}
.grip{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);border:1px solid white;background:#101e2edf;box-shadow:0 2px 9px #0005;color:white;width:48px;height:48px;border-radius:50%;display:grid;place-items:center}
.grip svg{width:30px}
.tag{gap:10px;position:absolute;top:14px;left:14px;color:white;background:#0a192ce8;padding:5px 11px;font-size:13px;font-weight:600;border-radius:4px}
#post{left:auto;right:14px;color:var(--bg);background:var(--gold)}
#missing{position:absolute;inset:0;background:#13243a;place-items:center;display:grid;color:var(--muted);padding:1em}
aside{position:relative;background:var(--panel);border-radius:5px;min-width:0}
.board{display:flex;position:absolute;inset:0;flex-direction:column}
.boardtitle{display:flex;align-items:center;justify-content:space-between;font-size:13px;letter-spacing:.08em;padding:12px 15px;color:var(--gold);border-bottom:1px solid var(--edge)}
#stops{overflow:auto;scrollbar-color:#425970 transparent;scrollbar-width:thin}
.item{gap:11px;text-align:left;width:100%;padding:11px 12px;border-left:3px solid transparent;border-bottom:1px solid #ffffff11}
.item[aria-current=true]{background:#20364c;border-left-color:var(--gold);color:var(--gold)}
.item img{width:30%;aspect-ratio:16/9;object-fit:cover;border-radius:2px;background:#071622}
.item .mono{display:block;color:var(--muted);font-size:11px}
.item b{font-size:14px;line-height:1.35;display:block;margin-top:2px}
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
.versions{display:flex;border:1px solid #41566a;border-radius:5px;overflow:hidden}
.versions button{font-size:13px;min-height:39px;padding:6px 14px}
.versions button+button{border-left:1px solid #41566a}
.versions button[aria-pressed=true]{background:#e7d6b7;color:#0b1b2c}
.versions button:focus-visible{outline-offset:-3px;outline-color:#5a96c9}
.hint{font-size:13px;color:var(--muted)}
#note{color:#d8e2e9;line-height:1.8;max-width:75ch;font-size:15px;padding-top:11px}
.act{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.upload{display:inline-flex;align-items:center;gap:7px;position:relative}
.upload input{position:absolute;opacity:0;width:1px;height:1px}
#objects,#sources{margin-top:30px;border-top:1px solid var(--edge);scroll-margin-top:10px}
#models{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:19px 15px}
#models button{text-align:left;display:block;position:relative}
#models img{display:block;width:100%;aspect-ratio:800/688;object-fit:contain;background:#182838;border-radius:4px;margin-bottom:9px}
#models button:hover img{outline:2px solid var(--gold)}
#models b{font-weight:600;font-size:15px}
#models .mono{color:var(--gold);font-size:13px;margin-right:10px}
#models svg{position:absolute;top:10px;right:10px;color:#091726;background:#fffc;padding:4px;border-radius:3px;width:27px;height:27px}
#sources .group{gap:12px 22px;flex-wrap:wrap}
#sources a{font-size:14px;border-bottom:1px solid var(--edge)}
footer{display:flex;gap:12px;justify-content:space-between;align-items:center;margin-top:30px;padding:15px 0 26px;border-top:1px solid var(--edge);color:var(--muted);font-size:13px}
dialog{padding:16px;color:var(--paper);background:var(--panel);border:1px solid var(--edge);border-radius:7px;max-height:95vh;max-width:95vw;width:min(850px,90vh)}
dialog::backdrop{background:#050e18dc}
.dialoghead{margin-bottom:10px}
.dialoghead h2{font-size:20px}
dialog img{display:block;width:100%;object-fit:contain;background:#071626;border-radius:3px;max-height:65vh}
.end{margin-top:12px}
#reference{width:94vw}
#pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
#pair img{aspect-ratio:16/9;max-height:65vh}
#pair figcaption{font-size:13px;color:var(--gold);margin-top:6px}
@media(max-width:1050px){
 .hint.desktop{display:none}
 .btn,.ctl,select,.upload{font-size:13px}
 .versions button{padding:6px 10px}
 .gallery{gap:12px}
 .top{min-height:60px}
 #models{gap:15px 12px}
}
@media(max-width:840px){
 .wrap{width:96%;padding:0 5px}
 .gallery{grid-template-columns:1fr}
 aside{grid-row:2;overflow:hidden}
 .board{position:static}
 .boardtitle{display:none}
 #stops{display:flex;overflow-x:auto;scroll-snap-type:x proximity}
 .item{flex:0 0 170px;gap:8px;scroll-snap-align:start;padding:9px}
 .item img{width:51px}
 .item b{font-size:12px}
 .bar,.line{flex-wrap:wrap}
 #models{grid-template-columns:repeat(2,minmax(0,1fr))}
 #models b{font-size:14px}
 .line{margin:16px 0 12px;gap:10px}
 #pair{grid-template-columns:1fr}
 #pair img{max-height:31vh}
 .dialoghead h2{font-size:17px}
}
@media(max-width:590px){
 .identity span,nav a:first-child{display:none}
 .top{gap:8px}
 .top nav{font-size:12px}
 .brand{gap:7px}
 .identity{padding-left:8px}
 .identity b{font-size:14px;letter-spacing:.04em}
 .mark{width:28px}
 .code{font-size:22px}
 .eyebrow{font-size:11px}
 .tag{font-size:11px;top:7px;left:7px;padding:4px 7px;gap:6px}
 #post{right:7px}
 .grip{height:35px;width:35px}
 #note{font-size:14px}
 .bar{margin-top:10px;gap:10px}
 .versions{width:100%}
 .versions button{flex:1}
 .act{width:100%;gap:7px}
 .act>*{flex:1;padding:7px 4px;font-size:12px}
 select{min-width:0;width:0;flex:1;max-width:none}
 .picker{width:100%}
 .upload{justify-content:center}
 #models .mono{display:block;font-size:11px}
 #models b{font-size:13px;overflow-wrap:anywhere}
 dialog{padding:10px}
 #preview .bar{flex-wrap:nowrap}
 .hint{font-size:12px}
 footer{font-size:12px}
}
</style>
</head>
<body>
<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0">
<symbol viewBox="0 0 24 24" id="left"><path d="m15 5-7 7 7 7"/></symbol>
<symbol viewBox="0 0 24 24" id="right"><path d="m9 5 7 7-7 7"/></symbol>
<symbol viewBox="0 0 24 24" id="close"><path d="M5 5l14 14M5 19 19 5"/></symbol>
<symbol viewBox="0 0 24 24" id="open"><path d="M6 18 18 6M7 6h11v11"/></symbol>
<symbol viewBox="0 0 24 24" id="expand"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/></symbol>
</svg>
<header><div class="wrap top">
  <a href="#comparison" class="brand">
    <svg class="mark" viewBox="0 0 44 44" aria-hidden="true"><path fill="currentColor" stroke="none" d="M22 2q-3 0-3 10v4L3 26v4l16-6v10l-6 4v3l9-2 9 2v-3l-6-4V24l16 6v-4L25 16v-4q0-10-3-10Z"/></svg>
    <span class="code">OBO</span><span class="identity"><b>とかち帯広空港</b><span>REAL CITY TOKACHI　0.1.9-R</span></span>
  </a>
  <nav aria-label="ギャラリー"><a href="#sources">実景資料</a><a href="#objects">設備図録 <svg aria-hidden="true"><path d="M10 3v13m-6-6 6 6 6-6"/></svg></a></nav>
</div></header>
<main class="wrap" id="comparison">
  <div class="line">
    <div><span class="eyebrow">TERMINAL INTERIORS　/　新旧比較</span><h1 id="title" aria-live="polite"></h1></div>
    <div class="group picker">
      <button class="ctl" id="prev" aria-label="前の撮影地点"><svg aria-hidden="true"><use href="#left"/></svg></button>
      <select id="spot" aria-label="撮影地点"></select>
      <button class="ctl" id="next" aria-label="次の撮影地点"><svg aria-hidden="true"><use href="#right"/></svg></button>
    </div>
  </div>
  <section class="gallery" aria-label="同じ視点から撮影した比較画像">
    <figure id="stage">
      <img id="old" alt="改修前" draggable="false"><img id="new" alt="改修後" draggable="false">
      <div id="missing" hidden>画像を読み込めません。ZIPをフォルダごと展開してください。</div>
      <div id="cut" class="cut"><span class="grip"><svg aria-hidden="true" viewBox="0 0 32 20"><path d="m10 4-6 6 6 6M22 4l6 6-6 6M16 3v14"/></svg></span></div>
      <figcaption>
        <span id="pre" class="tag">旧版 <span class="mono">0.1.9</span></span>
        <span id="post" class="tag">新版 <span class="mono">0.1.9-R</span></span>
      </figcaption>
      <input type="range" id="split" min="0" max="100" value="50" step="1" aria-label="左側に表示する旧版の割合">
    </figure>
    <aside aria-label="撮影地点一覧"><div class="board">
      <div class="boardtitle"><b>撮影地点</b><span class="mono" id="number"></span></div>
      <div id="stops"></div>
    </div></aside>
  </section>
  <div class="bar">
    <div class="group">
      <div class="versions" aria-label="表示方法" role="group">
        <button data-split="100">旧版</button><button data-split="50">比較</button><button data-split="0">新版</button>
      </div>
      <span class="hint desktop">境目を左右にドラッグ</span>
    </div>
    <div class="act">
      <label class="upload" title="画像はこの画面でのみ使用します"><input id="local" type="file" accept="image/jpeg,image/png,image/webp,image/avif">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 16l6-5 5 4 4-3 5 5"/><circle cx="15" cy="9" r="1.4"/></svg>写真と比較</label>
      <a id="source" class="btn" target="_blank" rel="noopener noreferrer">実景資料 <svg aria-hidden="true"><use href="#open"/></svg></a>
      <a id="launch" class="btn primary" target="_blank" rel="noopener noreferrer">試遊する <svg aria-hidden="true"><use href="#open"/></svg></a>
    </div>
  </div>
  <p id="note"></p>
  <section id="objects" aria-labelledby="modelHeading">
    <div class="line">
      <div><span class="eyebrow">ASSET COLLECTION　/　08</span><h2 id="modelHeading">設備図録</h2></div>
      <p class="hint">各モデルを選ぶと拡大します。画像ごとに縮尺が異なります。</p>
    </div>
    <div id="models"></div>
  </section>
  <section id="sources" aria-labelledby="sourceHeading">
    <div class="line">
      <div><span class="eyebrow">REFERENCE</span><h2 id="sourceHeading">実景資料</h2></div>
      <span class="hint">外部資料を開くときだけインターネット接続が必要です。</span>
    </div>
    <div class="group">
      <a href="https://www.hokkaido-airports.com/ja/obihiro/floormap/" target="_blank" rel="noopener noreferrer">公式館内図　1F ↗</a>
      <a href="https://www.hokkaido-airports.com/ja/obihiro/floormap2f/" target="_blank" rel="noopener noreferrer">2F ↗</a>
      <a href="https://www.hokkaido-airports.com/ja/obihiro/floormap3f/" target="_blank" rel="noopener noreferrer">3F ↗</a>
      <a href="https://www.youtube.com/watch?v=WhG3f3OCxCA" target="_blank" rel="noopener noreferrer">館内の映像 ↗</a>
      <a href="https://www.youtube.com/watch?v=5whBlHX8JP0" target="_blank" rel="noopener noreferrer">搭乗時の映像 ↗</a>
    </div>
    <p class="hint end">「写真と比較」で手元の写真を選ぶと、新版と並べて確認できます。選んだ画像は保存・送信しません。撮影時期によって設備や案内表示が異なり、モデルの寸法・仕上げには推定を含みます。</p>
  </section>
  <footer><span class="mono">REAL CITY　/　TOKACHI　0.1.9-R</span><a href="#comparison">比較に戻る ↑</a></footer>
</main>
<dialog id="preview" aria-labelledby="modelName">
  <div class="dialoghead"><div><small id="modelCount"></small><h2 id="modelName"></h2></div><button class="ctl" aria-label="閉じる"><svg aria-hidden="true"><use href="#close"/></svg></button></div>
  <img id="product" alt="">
  <div class="bar">
    <button class="ctl" id="prevModel" aria-label="前のモデル"><svg aria-hidden="true"><use href="#left"/></svg></button>
    <p id="caption" class="hint" aria-live="polite"></p>
    <button class="ctl" id="nextModel" aria-label="次のモデル"><svg aria-hidden="true"><use href="#right"/></svg></button>
  </div>
</dialog>
<dialog id="reference" aria-labelledby="refName">
  <div class="dialoghead"><h2 id="refName"></h2><button class="ctl" aria-label="閉じる"><svg aria-hidden="true"><use href="#close"/></svg></button></div>
  <div id="pair">
    <figure><img id="photo" alt="選択した手元の写真"><figcaption id="photoText">手元の写真</figcaption></figure>
    <figure><img id="render" alt=""><figcaption>REAL CITY TOKACHI　0.1.9-R</figcaption></figure>
  </div>
  <p class="hint end">写真はこの画面だけに表示されます。縦横比を維持し、画像全体が入るように表示しています。</p>
</dialog>
<script>
'use strict';
const {rows,models}=@@DATA@@;
const by=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const photo=name=>'views/airport19r/'+name+'.jpg';
const buttons=[],spot=by('spot'),split=by('split');
const preview=by('preview'),reference=by('reference');
const views=document.querySelectorAll('[data-split]');
let pos=0,asset=0,localURL=null;

function divide(value){
  split.value=value;
  by('stage').style.setProperty('--split',value+'%');
  split.setAttribute('aria-valuetext','旧版 '+value+'%、新版 '+(100-value)+'%');
  by('pre').hidden=value<24;
  by('post').hidden=value>76;
  by('cut').hidden=value===100||value===0;
  for(const button of views){
    const on=value===0||value===100?+button.dataset.split===value:button.dataset.split==='50';
    button.setAttribute('aria-pressed',String(on));
  }
}
split.oninput=()=>divide(+split.value);
for(const button of views)button.onclick=()=>divide(+button.dataset.split);
for(const image of [by('old'),by('new')]){
  image.onerror=()=>{by('missing').hidden=false};
}
function show(n){
  pos=(n+rows.length)%rows.length;
  const row=rows[pos];
  spot.selectedIndex=pos;
  by('title').textContent=row.name;
  by('number').textContent=pad(pos+1)+' / '+pad(rows.length);
  by('note').textContent=row.note;
  by('launch').href='REAL-CITY-TOKACHI-0.1.9-R.html#place='+row.place+'&view=d';
  by('launch').title='試遊版でこの地点を新しいタブで開く';
  by('source').hidden=!row.url;
  if(row.url)by('source').href=row.url;
  else by('source').removeAttribute('href');
  by('missing').hidden=true;
  by('old').alt=row.name+'　0.1.9';
  by('new').alt=row.name+'　0.1.9-R';
  by('old').src=photo(row.id+'-pre');
  by('new').src=photo(row.id+'-post');
  buttons.forEach((button,i)=>button.setAttribute('aria-current',String(i===pos)));
  const pane=by('stops'),current=buttons[pos];
  const a=pane.getBoundingClientRect(),b=current.getBoundingClientRect();
  if(b.top<a.top)pane.scrollTop+=b.top-a.top;
  if(b.bottom>a.bottom)pane.scrollTop+=b.bottom-a.bottom;
  if(b.left<a.left)pane.scrollLeft+=b.left-a.left;
  if(b.right>a.right)pane.scrollLeft+=b.right-a.right;
}
for(const [i,row] of rows.entries()){
  const number=pad(i+1);
  spot.add(new Option(number+'　'+row.name,row.id));
  const button=document.createElement('button');
  button.className='item';
  button.innerHTML='<img alt=""><span><span class="mono"></span><b></b></span>';
  button.querySelector('img').src=photo(row.id+'-post');
  button.querySelector('.mono').textContent=number;
  button.querySelector('b').textContent=row.name;
  button.onclick=()=>show(i);
  buttons.push(button);
  by('stops').append(button);
}
spot.onchange=()=>show(spot.selectedIndex);
by('prev').onclick=()=>show(pos-1);
by('next').onclick=()=>show(pos+1);
const first=new URLSearchParams(location.hash.slice(1)).get('shot');
show(Math.max(0,rows.findIndex(r=>r.id===first)));
divide(50);

function model(n){
  asset=(n+models.length)%models.length;
  const [id,name,desc]=models[asset];
  by('modelName').textContent=name;
  by('caption').textContent=desc;
  by('modelCount').textContent='OBO　'+pad(asset+1)+' / '+pad(models.length);
  by('product').alt=name;
  by('product').src=photo(id);
  if(!preview.open)preview.showModal();
}
for(const [i,[id,name]] of models.entries()){
  const button=document.createElement('button');
  button.setAttribute('aria-haspopup','dialog');
  button.innerHTML='<img alt="" width="800" height="688" style="height:auto"><span class="mono"></span><b></b><svg aria-hidden="true"><use href="#expand"/></svg>';
  button.querySelector('img').src=photo(id);
  button.querySelector('.mono').textContent=pad(i+1);
  button.querySelector('b').textContent=name;
  button.onclick=()=>model(i);
  by('models').append(button);
}
by('prevModel').onclick=()=>model(asset-1);
by('nextModel').onclick=()=>model(asset+1);
for(const d of [preview,reference]){
  d.querySelector('.dialoghead button').onclick=()=>d.close();
  d.onclick=e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  };
}
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||reference.open)return;
  if(e.target===split||e.target===spot)return;
  const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!delta)return;
  e.preventDefault();
  if(preview.open)model(asset+delta);
  else show(pos+delta);
});

function release(){
  by('photo').removeAttribute('src');
  if(localURL)URL.revokeObjectURL(localURL);
  localURL=null;
  by('local').value='';
}
by('photo').onerror=()=>{
  if(localURL)by('photoText').textContent='画像を開けません。JPEG、PNG、WebP、AVIFを選んでください。';
};
by('local').onchange=e=>{
  const file=e.target.files[0];
  if(!file)return;
  release();
  const row=rows[pos];
  by('refName').textContent=row.name;
  by('photoText').textContent='手元の写真';
  by('render').alt=row.name+'　0.1.9-R';
  by('render').src=photo(row.id+'-post');
  if(/^image\/(png|jpeg|webp|avif)$/.test(file.type)){
    localURL=URL.createObjectURL(file);
    by('photo').src=localURL;
  }else by('photoText').textContent='JPEG、PNG、WebP、AVIFを選んでください。';
  reference.showModal();
};
reference.onclose=release;
window.addEventListener('pagehide',()=>{if(reference.open)reference.close();release()});
</script>
</body>
</html>
"""


if __name__ == '__main__':
    poses = json.loads((HERE / 'poses.json').read_bytes())
    OUTPUT.write_bytes(gallery(poses).encode('utf-8'))
    print(OUTPUT.name, len(poses), 'pairs,', len(MODELS), 'models')
