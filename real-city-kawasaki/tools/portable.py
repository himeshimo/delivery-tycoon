from pathlib import Path
import re, html, zipfile, json, sys
direct='--rail' in sys.argv
root=Path(__file__).resolve().parents[1]
base=root
def src(p):
    return (base/p).read_text(encoding='utf-8-sig')
(root/'work'/'dist').mkdir(parents=True,exist_ok=True)
out=root/'work'/'dist'/'REAL-CITY-0.3-Play.html'
if direct:out=out.with_name('REAL-CITY-0.3-Rail-Play.html')
zipout=out.with_suffix('.zip')
notice="""REAL CITY 0.3　／　川崎広域　新百合ヶ丘・登戸・武蔵小杉・川崎

© OpenStreetMap contributors　https://www.openstreetmap.org/copyright
道路・鉄道・地点等の派生データは ODbL 1.0 で提供します。
https://opendatacommons.org/licenses/odbl/1-0/
画面右上の「情報」→「地理データ保存」で従来の地図と広域の道路、駅、線路、施設、試走経路を保存できます。

川崎市・国土交通省 Project PLATEAU　川崎市3D都市モデル（2022年度）を加工。
https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022
CC BY 4.0　https://creativecommons.org/licenses/by/4.0/
建物外形・高さ・用途と道路面を抽出し、道路に重なる一部の外周と駅の表示を調整。

国土地理院 地理院タイル（標高タイル）を加工。標高の補間と道路周囲の調整を実施。
https://maps.gsi.go.jp/development/ichiran.html
https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html

駅や鉄道の部材、道路幅、橋の高さ、建物外観、植栽等には推定・簡略表現が含まれます。
実際の経路案内や交通規制の判断には使えません。実際の運行ダイヤとは異なります。
実在店舗名は位置と施設の識別用です。看板は自作で、各社の公認を示しません。
駅看板写真6枚と登戸駅前の提供写真をもとに図案と外観を制作しました。
登戸駅前広場は川崎市資料の配置図を加工して推定。https://www.city.kawasaki.jp/templates/prs/500/0000188195.html
Himeyama「南武線シミュレーター」 https://github.com/Himeyama/nambu-simulator
作者の許諾を得た旨の依頼者申告に基づき、駅・上屋・樹木・店舗の配置と描画処理を一部移植・変更。
app/noborito.js、app/noborito-inside.js、app/plaza.js、app/shops.js、scripts/build_shops.py を参照。
0.2.4 は同作品の app/surface.js、light.js、blocks.js、props.js、cars.js、people.js、gait.js、facades.js、forest.js、city.js 等の技術を改変利用。
0.3 は同作品 f55cace443171e3b6fa390d719c99397c9f08187 の都市データ、区画管理、E233系・小田急4000形を改変利用。
駅設備は同版の app/wickets.js・sellers.js・passage.js・led.js・escalators.js を改変利用。各機の位置や台数、案内時刻は試遊用。
広域地理情報は © OpenStreetMap contributors（ODbL 1.0）、国土交通省 PLATEAU 川崎市2022年・横浜市2024年（CC BY 4.0）、国土地理院 最適化ベクトルタイル・標高タイル・全国最新写真の派生データを加工。
個別の許諾は一般向けの再配布許諾を意味しません。参照先の画像や店舗ロゴファイルは未収録。
原写真や映像は含みません。個人試遊用です。出典と利用条件はファイルと一緒に保持してください。

Three.js r160
"""+src('vendor/LICENSE-three.txt')
if direct:
    notice+="""\n0.3 Rail Direct　個人試遊用。原本を含むため、第三者への配布・公開は行わないでください。
Himeyama「南武線シミュレーター」上記固定版の駅構内、ホーム、設備、車両、軌道、運行・信号と陰影をローカルの原本から接続。
登戸周辺の駅舎・テナント、運転区間と停車位置、改札の位置などは川崎版に合わせて調整。
表面素材は Poly Haven 提供、CC0 1.0。https://polyhaven.com/license
"""
readme="""URBAN DIORAMA　／　REAL CITY 0.3　試遊版

ZIPを展開し、REAL-CITY-0.3-Play.html を Windows は Edge または Chrome、Mac は Chrome で開いてください。
WebGL 対応のPC用です。インストール、Python、サーバー起動は不要です。
Windowsで検証しました。Mac実機は未検証です。

G で駅設備へ。Shift + G で逆順。駅名から移動先も選べます。Wで改札を通過。Sで後退。
券売機へ → E で発券 → 改札へ。入場後は精算機を選べます。各操作は模擬です。
エスカレーターは W で踏段に乗り、手を離します。P で表示切替、Esc で終了します。

デッキから開始。Tキーで昼・夕暮れ・夜・朝を順に選択。「レイヤー」から時間帯と人・車の表示を選べます。
下部の「③から出る」で駅構内から左右の出口へ向かいます。「① 店舗前」でスターバックスとの並び、「小下がり」で日高屋、「スタバ広場側」で2つ目の扉を確認できます。画面下のボタンで場所を選べます。
N で次の地点、Shift + N で前の地点、M で高架下の自動歩行を開始します。
「車で進入」は一般車、「専用車路」はタクシーで、広場入口から交差点の出口まで走行します。
V で運転席と追従を切り替え、スペースで車や歩行の一時停止・再開。WASD で手動歩行に移れます。
P で画面表示を切り替え、Esc でツアー終了。「街を巡る」の「登戸駅と交通広場」から再開できます。

L キーまたは「街を巡る」の「駅看板を巡る」で写真順に6地点を切り替えます。1番は向ヶ丘遊園駅南口、6番は北口です。起動直後に Shift + L で北口へ移動します。右上から夜景に切り替えられます。
看板を見ている間は P キーで操作パネルの表示を切り替え、Esc キーで通常操作に戻ります。
画面左の「街を巡る」または数字キー1〜0 と K キーで場面を切り替えられます。
1  登戸駅　　　　　2  向ヶ丘遊園駅　　　3  住宅街と坂道　　　4  高架下
5  電車の駅停車　　6  船島踏切　　　　　7  車両追従　　　　　8  詳細・軽量の切替

9  宿河原駅　　0  登戸から宿河原へ運転　　K  宿河原駅前商店会を走行
まずは K で旧境界を通過する駅前商店会を運転席から確認できます。
「店舗巡り」は南口の飲食店街から11視点を順に表示します。
数字キーの7で駅間走行、Vキーまたは「運転席」で地上から道路を確認できます。
数字キーの6を押してください。配送車は踏切で止まり、約21秒後に再発進します。
警報音は右上のスピーカーで消音できます。
俯瞰ではドラッグで移動、右ドラッグで旋回、ホイールでズームします。
地上はWASDで移動、ドラッグで見回します。追従中はスペースで停止・再開します。
U で広域地図。地点を選び、俯瞰・地上・運転席を選びます。拡張側の駅や道路には簡易描画が含まれます。
L で向ヶ丘遊園駅南口、Shift + L で北口。南口の文字は夜間に点灯します。
処理が重い場合は数字キーの8で軽量表示にします。終了時はタブを閉じてください。

"""+notice
s=src('index.html').replace('<link rel="stylesheet" href="screen.css">','<style>'+src('screen.css')+'</style>')
s=s.replace('地理データを取得して開く','街を開く').replace('REAL CITY —','REAL CITY 0.3 —')
s=re.sub('<button id="sample">.*?</details>', '<pre id="log" hidden></pre>',s,flags=re.S)
s=re.sub('<p><a href="docs/licenses.md".*?</p>',lambda _: '<details><summary style="cursor:pointer">出典とライセンス ／ Three.js MIT</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 sans-serif">'+html.escape(notice)+'</pre></details>',s)
bundle={key:json.loads(src(f'data/{key}.json')) for key in ['osm','plateau','dem','network','streets-extra']}
payload=json.dumps(bundle,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
app=src('app.js')
app=app[:app.index('async function save(')]+"""
function busy(flag){el('launch').disabled=flag}
async function init(){
 for(const k of names){validate(k,data[k]); show(k)}
 note('地図はすべて同梱されています。N で登戸駅を巡り、M で高架下を歩けます。');
 busy(false);
 if(location.hash!=='#setup')await openMap(data,false,0)
}
"""+app[app.index('async function openMap('):app.index("el('launch').onclick=")]+"""
el('launch').onclick=()=>openMap(data,false,performance.now());
el('export').onclick=()=>downloadFile('REAL-CITY-data.json',new Blob([JSON.stringify({...data,roadAtlas:RoadAtlas,wide:Region03.exportOSM(),drives:Trips03})],{type:'application/json'}));
init().catch(e=>{note(e.message);busy(false)});
"""
app=app.replace('data={}',"data=JSON.parse(document.getElementById('local-data').textContent)")
def inline(match):
    name=match.group(1)
    if direct and name=='engine/rail03-data.js':return ''
    if name in ['tools/osm.js','tools/plateau.js','tools/elevation.js']:return ''
    code=src(name) if name!='app.js' else app
    assert '</script' not in code.lower()
    return ('<script type="application/json" id="local-data">'+payload+'</script>' if name=='app.js' else '')+'<script>\n'+code+'\n</script>'
if direct:
    readme=readme.replace('REAL-CITY-0.3-Play.html',out.name).replace('0.3　試遊版','0.3 Rail Direct　個人試遊版')
    readme=readme.replace('G で駅設備へ。','G で駅設備へ。駅名をクリックして「ホーム」または「内観」「駅構内」を選択。内観は改札前後のみ歩行可。\n')
    add=['work/direct/bundle.js','engine/journey-direct.js','engine/signals-direct.js','engine/stock-direct.js','engine/inside-direct.js','engine/platform-direct.js','engine/track-direct.js','engine/wide-direct.js']
    s=s.replace('<script src="railway.js">','<script>window.RailRequired=true;</script>'+''.join(f'<script src="{n}"></script>' for n in add)+'<script src="railway.js">')
    s=s.replace('REAL CITY 0.3 —','REAL CITY 0.3 Rail Direct —').replace('0.3 S</span>','0.3 R</span>')
s=re.sub(r'<script src="([^"]+)"></script>',inline,s)
assert (':\\Users\\' not in s) and 'start.html' not in s
out.write_bytes(s.encode())
if not direct:(root/out.name).write_bytes(out.read_bytes())
with zipfile.ZipFile(zipout,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as f:
    f.write(out,out.name)
    f.writestr('README.txt',readme.replace('\n','\r\n').encode('utf-8-sig'))
with zipfile.ZipFile(zipout) as z:
    assert z.testzip() is None
    assert z.read(out.name)==out.read_bytes()
    z.extractall(root/'work'/'portable-check')
print(out.stat().st_size,zipout.stat().st_size)
