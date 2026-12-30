"""Pack the station supplement from local test captures and tracked module files."""
import base64
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile
import release03

root=Path(__file__).resolve().parents[1]
work=root/'work'/'fittings'
dist=root/'work'/'dist'
base='REAL-CITY-0.3-Stations'
trial='REAL-CITY-0.3-Play.html'
groups=[
 ('改札', [('jr','JR 登戸駅'),('shuku','宿河原駅'),('od','小田急 登戸駅'),('north','向ヶ丘遊園駅 北口'),('south','向ヶ丘遊園駅 南口'),('night','小田急 登戸駅 夜間')]),
 ('発券と精算', [('jr-ticket','JR 登戸駅 券売機'),('od-ticket','小田急 登戸駅 券売機'),('shuku-fare','宿河原駅 精算機'),('south-fare','向ヶ丘遊園駅 南口 精算機')]),
 ('ホーム', [('track-jr','JR 登戸駅'),('track-shuku','宿河原駅'),('track-od','小田急 登戸駅'),('track-yuen','向ヶ丘遊園駅')]),
 ('エスカレーター', [(s+end,title+'　'+step) for s,title in [('esc','小田急 中央改札側'),('jrUp','駅前広場 上り'),('jrDown','駅前広場 下り')] for end,step in [('-riding','移動中'),('-end','降り口')]]),
 ('駅名板', [('south-night','南口　駅名の文字を点灯'),('north-night','北口　壁面を照らす投光')])
]
def report():
    result=json.loads((work/'tested.json').read_text('utf8'))
    perf=json.loads((work/'perf.json').read_text('utf8'))
    assert not any(r[k] for r in (result,perf) for k in ('errors','http'))
    assert len(result['rides'])==3 and len(result['results'])==5
    assert all(i['passed']==3 and i['rejected'] for i in result['results'])
    html="""<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>REAL CITY 0.3 ｜ 駅設備の実機検証</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f4ef;font:16px/1.75 system-ui,sans-serif;color:#172a2c}
header{background:#102e31;color:white;border-bottom:6px solid #ecbe43}
header>div,main,nav div{width:min(1220px,92vw);margin:auto}header>div{padding:38px 0}
strong{color:#85d9c7;font-size:13px;letter-spacing:.15em}h1{font-size:clamp(27px,4vw,46px);margin:.18em 0}
header p{margin:0;color:#d5e4df}nav{position:sticky;top:0;background:#fff;box-shadow:0 3px 10px #01352f09}
nav div{overflow:auto;white-space:nowrap;padding:12px 0}nav a{margin-right:1.6em;color:#126554;text-decoration:none;font-weight:bold}
h2{font-size:24px;margin:36px 0 16px;scroll-margin:78px}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:22px}
figure{margin:0;background:#fff;box-shadow:0 2px 7px #0001;border-radius:9px;overflow:hidden}
img{width:100%;display:block;cursor:zoom-in}figure.big{grid-column:1/-1}figure.big img{cursor:zoom-out}
figcaption{padding:11px 16px;font-weight:600}b{color:#06816a;font-variant-numeric:tabular-nums;margin-right:1em}
footer{color:#58625d;padding:32px 0;font-size:14px}kbd{background:white;border:1px solid #b5c2ba;padding:2px 6px;border-radius:4px}
</style><header><div><strong>REAL CITY　 /　 KAWASAKI　 0.3　 STATIONS</strong>
<h1>登戸・宿河原・向ヶ丘遊園の駅設備</h1>
<p>Windows 11　／　Edge @version　／　オフライン実機試験</p></div></header>
<nav><div>@nav</div></nav><main>
<h2>試遊版での確認方法</h2>
<p><kbd>G</kbd> で駅設備を開き、駅名で場所を選択。<kbd>W</kbd> で改札に向かい、<kbd>S</kbd> で戻ります。
「券売機へ」から <kbd>E</kbd> で発券し「改札へ」。入場後は同じ操作で精算できます。エスカレーターは踏段に乗ったらキーを離してください。</p>
<p>5か所で通行拒否・紙券入場・精算後の出場・IC入場を確認し、3基で終点まで移動しました。
改札5基とホーム8基の案内板は、運行中の方面だけゲーム内の発車時刻を表示します。写真を選ぶと拡大できます。</p>
""".replace('@version',result['browser']).replace('@nav',''.join(f'<a href="#s{i}">{title}</a>' for i,(title,_) in enumerate(groups)))
    index=0
    for i,(title,shots) in enumerate(groups):
        html+=f'<h2 id="s{i}">{title}</h2><section>'
        for stem,name in shots:
            index+=1
            data=base64.b64encode((work/(stem+'.jpg')).read_bytes()).decode('ascii')
            html+=f'<figure><img tabindex="0" alt="{name}" src="data:image/jpeg;base64,{data}"><figcaption><b>{index:02}</b>{name}</figcaption></figure>'
        html+='</section>'
    html+="""
<footer>画像は試遊版の描画です。実機の台数・精算機位置・運転方向等に推定を含みます。実際の運賃・列車ダイヤには使えません。<br>
© OpenStreetMap contributors / 川崎市・国土交通省 PLATEAU / 国土地理院 / Three.js / Himeyama 南武線シミュレーターの設備を許可に基づき改変。個人試遊・制作確認用。外部配布条件は未確認。</footer>
<script>for(const image of document.images){image.onclick=()=>{image.parentElement.classList.toggle('big');image.scrollIntoView({block:'center'})};image.onkeydown=e=>{if(e.key==='Enter')image.click()}}</script></main></html>"""
    (dist/(base+'-Review.html')).write_bytes(html.encode('utf8'))
def package():
    paths=subprocess.check_output(['git','ls-files','-z','--','.'],cwd=root).decode().strip('\0').split('\0')
    assert 'docs/stations03.md' in paths and 'tools/release-stations.py' in paths
    assert all(not p.startswith(('work/','evidence/','../')) and (root/p).is_file() for p in paths)
    release03.library()
    dst=dist/(base+'-Windows-Mac.zip')
    with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for name in sorted(paths):
            z.write(root/name,base+'/'+name)
        for name in [trial,'REAL-CITY-0.3-Library.html',base+'-Review.html']:
            z.write(dist/name,base+'/'+name)
        for name in ['tested.json','perf.json']:
            z.write(work/name,base+'/verification/stations/'+name)
    with zipfile.ZipFile(dst) as z:
        assert not z.testzip()
        assert z.read(base+'/'+trial)==(root/trial).read_bytes()
        print('Verified',len(paths),'module files,',len(z.namelist()),'entries')
    print(dst.name,hashlib.sha256(dst.read_bytes()).hexdigest())
if __name__=='__main__':
    report()
    if '--report-only' not in sys.argv:
        package()
