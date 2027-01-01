from pathlib import Path
import json,shutil,base64,re,html
out=Path('../../../../outputs')
work=Path('work/durvan1')
def report(name):return json.loads((work/name/'city.json').read_text('utf-8'))
a,b,c=[report(n) for n in ('performance','staged','release')]
assert not (a['errors']+b['errors']+c['errors'])
rows=['| 試験・地点 | 車種 | ミラー | 距離 m | 平均 FPS | 1% Low | 最大 ms | 100 ms 超 |','|---|---|---|---:|---:|---:|---:|---:|']
for i,r in enumerate(c['runs']+b['runs']+a['runs']):
    q=r.get('quality',r.get('q'))
    phase='公開候補・最終' if i<len(c['runs']) else '公開候補・調整中' if 'q' in r else r['id']
    rows.append(f"| {phase} | {r.get('name','durvan')} | {q} | {r['meters']:.1f} | {r.get('fps',r.get('FPS')):.2f} | {r['low']:.2f} | {r['max']:.1f} | {r.get('stops',r.get('stalls'))} |")
table='\n'.join(rows)
s=f"""# REAL CITY 川崎 0.4-DURVAN.1　実機試験

Windows・NVIDIA GeForce RTX 4060・Edge、1280 × 720、Playwright、WebGL 2。主計測は録画外の requestAnimationFrame 間隔。平均は枚数÷実時間、1% Low は遅い方から上位1%（切上げ）の平均時間の逆数。各回の順番を保持した。開発中の動作確認であり、受入は保留。

## 同じ道路での比較

- 公開候補は登戸陸橋の日中、同じ起点・方向から Shift と W で約30 m。エリアは読み込み直さず、各回の前に位置と車両状態を初期化した。調整中は後続車対応前、最終は対応後。前後で交通状況・キャッシュ状態が異なり、単一変更の効果とは断定できない。
- 個人版は後続車の範囲拡大前。viaduct は登戸陸橋。毎回、地点を再指定して同じ方向へ6.2秒間の低速入力。停止が長い回は同じ距離に達しておらず、距離も掲載した。他の5地点は W の2.9秒間の短い試走で、堰のみ夜間。全域走破試験ではない。起動から画面準備まで個人版 {a['boot']/1000:.2f} 秒、静的公開候補 {b['boot']/1000:.2f} 秒、同最終 {c['boot']/1000:.2f} 秒。回線・他処理とキャッシュが揃っていないため速度差の評価には使えない。

{table}

## 解釈

安定30 FPSと理想の60 FPSは未達。後方パスを止めても長い停止がある。個人版で別途測った OS 空き物理メモリは一時約557 MiB、GPU は 4,680 / 8,188 MiB 使用。複数地点と車両を経た JS ヒープは {a['memory'][0][1]/1048576:.0f} → {a['memory'][-1][1]/1048576:.0f} MiB。地物の読込と保持、メモリ圧迫、並行したファイル検査の影響を切り分ける必要がある。ミラーはフレームごとに1面以下、見えない面をスキップ。画質の自動降格なし。常駐量と最大停止の因果、長時間のリーク有無は未特定。

## 車両と回帰

- 専用コースで上限 DURVAN 140.0 km/h、PCX 98.0 km/h。上限付近から停止まで各99.88 m、47.64 m。設定値とゲーム内の結果であり実車データではない。四輪数値試験、単体音声・可動部は [共通仕様](CONTRACT.md) と [Studio比較](STUDIO.md)。
- 個人版の road は登戸駅南側、nobSignal は登戸交差点、tamaJunction は多摩水道橋、seki は堰、ikuta は生田側の坂。全 {sum(t['frames'] for t in a['runs'])} サンプル中、接地判定不成立 {sum(t['invalid'] for t in a['runs'])}、主計器と実移動速度の四捨五入の不一致 {sum(t['dialMismatch'] for t in a['runs'])}。支持点の妥当性判定であり全タイヤの物理接触を実測した値ではない。左右操舵、明示 R の後退 {a['reverse']['speed']*3.6:.1f} km/h、追従時のミラー停止、徒歩・広域・自由を確認。
- 公開候補で DURVAN と PCX の往復切替、走行、地図、合成音、夜間、実ミラーと後続車判定の有効化を検査。車両切替は毎回再読込せず、車両とミラーを再利用する。収録は最終 WebGL パスとリミッター音声。録画時の負荷と可変フレーム間隔は性能計測に含めない。
- 夕暮れの連続変化、Mac、実際の車庫での切り返し、全標章の遠近、全地域での接触、長時間走行は未確認。見回しで左ミラーを確認する。大きな操舵でスポークが一時的に計器を隠す。中央画面にも速度を表示した。

## 駅と配信の最終確認

- 個人用最終版の JR 登戸で既存 walk.cjs を --fast --port=9105 --name=walkDurvan1 --routes=jr で実行。駅前広場から上りエスカレーター、入場、下りエスカレーター、ホーム、4号車への乗降、上りエスカレーター、出場、階段、広場まで連続203.674 m。テスト用軽量条件で機能を確認した。通常画質の FPS には含めない。
- 公開コミット 472043e1a92b7f59f018049f28f6ab674b4a0ed6。配信コミット d7016c53213ca4b21d00ece8750fba2d2c0ad359。公開目録2,564件を照合。GitHub Actions の配信成功後、通常のトップページで十勝 0.2.0 と川崎の案内を確認。配信先の起動 HTML、試験路、出典、目録、main.js、2台の GLB、van.js、van-drive.module.js は手元と同一。
- 個人用 ZIP は 287,736,749 bytes。2,553 ファイルを展開照合し、Mac 起動ファイルの実行属性を確認。SHA-256 は e7d483ffa0b59ad826e3369827d3e7b790566d9d82ca4bdbc425dee575697dfc。Mac 本体での起動は未検証。
- 公開URLの市街地に計測引数 playtest=1 を付けて Edge 159 で実行。初回準備 89.01 秒。登戸駅南側で W 発進時 6.29 m/s、制動、DURVAN → PCX → DURVAN、車高を変えずに眼点・画角を変更、PCX のバンク設定の保存、夜間の非常点滅・ワイパー・上向き灯を操作した。PCX の左右ミラー更新は各6・5回、戻した DURVAN で3面の更新を記録。HTTP 400 以上、アプリ例外、コンソールエラーは記録なし。公開版の起動計測は1回分。
"""
Path('durvan1/REPORT.md').write_bytes(s.encode())
pics=[]
for file,title in [('cockpit','昼の右ハンドル席'),('night','夜のメーターと地図'),('mirror0.69','左ミラーと登戸駅前'),('outside','後方追従')]:
    img=(work/'release'/(file+'.jpg')).read_bytes()
    (out/('REAL-CITY-0.4-DURVAN.1-'+file+'.jpg')).write_bytes(img)
    pics.append('<figure><img src="data:image/jpeg;base64,'+base64.b64encode(img).decode()+'"><figcaption>'+title+'</figcaption></figure>')
def line(s):
    return re.sub(r'\[([^]]+)\]\([^)]+\)',r'\1',html.escape(s))
page="""<!doctype html><html lang=ja><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>DURVAN.1 川崎　実機試験</title>
<style>body{background:#f6f7f3;color:#132a33;font:16px/1.9 system-ui,'Yu Gothic UI';margin:0 auto;padding:4vw;max-width:1160px}
h1{font-size:clamp(24px,4vw,48px);margin:0;line-height:1.35}header{border-top:6px solid #1c7569;padding:18px 0 12px;color:#17716a;font:bold 14px system-ui;letter-spacing:.15em}
h2{border-top:1px solid #9fbdb9;padding-top:18px;margin-top:36px}img{width:100%;display:block}figure{margin:0}section{display:grid;grid-template-columns:1fr 1fr;gap:18px}figcaption{font-weight:600;font-size:14px;margin-top:6px}th{background:#183846;color:#fff}td,th{padding:7px 10px;text-align:right;white-space:nowrap}tr:nth-child(odd){background:#e2eae8}td:first-child,th:first-child{text-align:left}table{font-variant-numeric:tabular-nums;border-collapse:collapse;width:100%;font-size:14px}article{overflow-x:auto}
a{color:#19695d;font-weight:650}p{max-width:92ch}@media(max-width:700px){section{grid-template-columns:1fr}}</style>
<header>REAL CITY　/　KAWASAKI　　0.4-DURVAN.1</header><h1>運転席と市街地走行の実機試験</h1>
<p><a href="https://himeshimo.github.io/delivery-tycoon/kawasaki/">公開試遊版を開く</a>　　登戸駅南側の車道で 5 を押すと運転席に切り替わります。</p>
<section>"""+''.join(pics)+'</section>'
for row in s.splitlines()[1:]:
    if row.startswith('## '):page+='<h2>'+line(row[3:])+'</h2>'
    elif row.startswith('| 試験'):
        page+='<article><table>'
        for i,t in enumerate(table.splitlines()):
            if i==1:continue
            tag='th' if not i else 'td'
            page+='<tr>'+''.join('<'+tag+'>'+line(x.strip())+'</'+tag+'>' for x in t.strip('|').split('|'))+'</tr>'
        page+='</table></article>'
    elif row and not row.startswith('|'):page+='<p>'+line(row.removeprefix('- '))+'</p>'
(out/'REAL-CITY-0.4-DURVAN.1-Report.html').write_bytes(page.encode())
