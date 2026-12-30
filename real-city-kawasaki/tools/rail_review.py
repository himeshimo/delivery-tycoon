"""Make a local-only, self-contained review using actual browser captures."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parents[1]
old=root/'work/fittings'
current=root/'work/direct/inspect'
checks=current.parent/'check'
dist=root/'work/dist'
data=json.loads((current/'result.json').read_text('utf8'))
measured=json.loads((root/'work/rail03/direct-doors.json').read_text('utf8'))
def picture(file,label):
    body=base64.b64encode(file.read_bytes()).decode()
    return f'<figure><button aria-label="{label}を拡大"><img loading="lazy" alt="{label}" src="data:image/jpeg;base64,{body}"></button><figcaption>{label}</figcaption></figure>'
def pair(a,b):
    return '<div class="pair">'+a+b+'</div>'
page="""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>REAL CITY 川崎 ｜ 0.3 Rail Direct　試遊記録</title>
<style>
:root{color-scheme:dark}body{margin:0;background:#101c25;color:#edf3f6;font:16px/1.8 system-ui,"Yu Gothic UI",sans-serif}
main{width:min(94%,1260px);margin:36px auto 80px}header{border-left:5px solid #f5c13f;padding:4px 0 4px 24px}
h1,h2,h3,p,figure{margin:0}h1{font-size:clamp(26px,5vw,52px);line-height:1.3;letter-spacing:-.03em}small,h3{color:#f5c13f;letter-spacing:.08em}
h2{font-size:25px;margin:44px 0 0;border-top:1px solid #49606d;padding-top:24px}h3{margin:28px 0 5px}
p,figcaption,td{color:#c2d2da}p{max-width:88ch;margin:10px 0 15px}
nav{display:flex;gap:20px;flex-wrap:wrap;padding:15px 0}a{color:#8ed5de;text-underline-offset:5px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start}button{cursor:zoom-in;padding:0;display:block;background:none;border:none;width:100%}
img{width:100%;display:block;border-radius:6px}figcaption{font-size:14px;padding:7px 0 12px}dialog{width:min(96vw,2000px);border:none;padding:0;background:none}
dialog::backdrop{background:#050a0eea}dialog img{max-height:96vh;object-fit:contain;cursor:zoom-out}
table{width:100%;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums}td,th{padding:9px 6px;border-bottom:1px solid #344652}
@media(max-width:730px){.pair{grid-template-columns:1fr}table{font-size:13px}}
</style>
<main><header><small>REAL CITY　／　KAWASAKI　　0.3 RAIL DIRECT</small><h1>登戸から、駅の中へ</h1></header>
<nav><a href="#inside">改札階</a><a href="#station">ホーム新旧比較</a><a href="#doors">開扉位置</a><a href="#street">街と夜景</a><a href="REAL-CITY-0.3-Rail-Play.html">試遊版を開く ↗</a></nav>
<p>Windows 11 の Edge でローカル版を撮影。画像を選ぶと拡大できます。試遊では G を押し、画面下の駅名から「内観」「駅構内」「ホーム」を選択します。改札は W で通過し、ホームでは停車後にドラッグして列車側を見ます。</p>
<h2 id="inside">01　原本の改札階</h2><p>登戸駅は南武線と小田急線で異なる焼き込み陰影を使用しています。街の入口や店舗との重複を防ぐため、内観だけを別の表示に切り替えています。歩ける範囲は選択した改札の前後です。</p>"""
for ids in [[('jr','JR登戸　橋上改札'),('od','小田急登戸　中央口')],[('north','向ヶ丘遊園　北口'),('south','向ヶ丘遊園　南口')]]:
    page+=pair(*(picture(current/f'inside-{i}.jpg',name) for i,name in ids))
page+=pair(picture(current/'inside-shuku.jpg','宿河原　改札からホームへ'),picture(checks/'jr-ticket.jpg','JR登戸　川崎版の券売機操作'))
page+='<h2 id="station">02　ホームの比較</h2><p>左が前回の Stations、右が Rail Direct。縦画面では上下に並びます。各版のホーム選択直後を比較しているため、表示板の移設に伴って視点と列車の位置も変わります。</p>'
sites=[('jr','JR登戸'),('shuku','宿河原'),('od','小田急登戸'),('yuen','向ヶ丘遊園')]
for k,name in sites:
    page+='<h3>'+name+'</h3>'
    prior=old/f'track-{k}.jpg'
    new=picture(current/f'track-{k}.jpg',name+' ／ 0.3 Rail Direct')
    page+=pair(picture(prior,name+' ／ 0.3 Stations'),new) if prior.exists() else new
page+='<h2 id="doors">03　車両扉とホームドア</h2><p>列車停止時のモデル内計測値です。現地の実測値ではありません。向ヶ丘遊園では原本にホームドアがないため、設計中心線から測りました。余裕は扉が全開になったときの片側の最小値です。</p>'
page+='<table><tr><th>停車駅</th><th>開く側</th><th>扉数</th><th>最大前後差</th><th>余裕</th></tr>'
for entry in measured['data']:
    s=entry['summary']
    side='左' if s['side']==1 else '右'
    margin=str(round(s['minMargin']*1000))+' mm' if s['minMargin'] else '対象外'
    page+=f"<tr><td>{s['name']}</td><td>{side}</td><td>{s['doors']}</td><td>{s['offset']*1000:.0f} mm</td><td>{margin}</td></tr>"
page+='</table><br>'
for chunk in [sites[:2],sites[2:]]:
    page+=pair(*(picture(current/f'track-{k}-doors.jpg',name+' ／ 乗降口') for k,name in chunk))
page+='<h2 id="street">04　駅前と夜の発車案内</h2>'
page+=pair(picture(current/'start.jpg','登戸駅前広場と駅前商業棟'),picture(current/'night.jpg','JR登戸 ／ ゲーム内の夜間時刻'))
page+=pair(picture(checks/'south-night.jpg','向ヶ丘遊園 南口 ／ 夜'),picture(checks/'north-night.jpg','向ヶ丘遊園 北口 ／ 夜'))
page+=f"""<h2>確認条件と限界</h2><p>Edge {data['browser']}、1440 × 900、詳細設定。ファイル読込から操作可能まで約 {data['readyMs']/1000:.1f} 秒。試験中の外部通信要求とエラーは各0件。駅前や線路の位置には推定を含みます。</p>
<p>運行対象は宿河原からJR登戸、向ヶ丘遊園から小田急登戸の各1編成です。広域16駅のホームは表示検証までで、全線の運行・架線・踏切と実時刻表の再現には至っていません。</p>
<p><small>個人試遊用 ／ 第三者への再配布・一般公開は未確認</small><br>鉄道原本　Himeyama「南武線シミュレーター」f55cace　／　© OpenStreetMap contributors　／　国土交通省・川崎市・横浜市 PLATEAU　／　国土地理院　／　Poly Haven CC0　／　Three.js MIT。詳しい出典は試遊版の「情報」と同梱 README に記載しています。</p></main>
<dialog id="detail"><img alt=""></dialog><script>const d=document.querySelector('dialog');document.querySelectorAll('button').forEach(b=>b.onclick=()=>{{d.firstChild.src=b.firstChild.src;d.firstChild.alt=b.firstChild.alt;d.showModal()}});d.onclick=()=>d.close()</script></html>"""
(dist/'REAL-CITY-0.3-Rail-Review.html').write_bytes(page.encode())
