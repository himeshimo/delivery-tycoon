"""Build the local review gallery from Edge screenshots and logged measurements."""
import json
from pathlib import Path
base=Path(__file__).resolve().parents[1]
def data(n):return json.loads((base/'evidence'/(n+'.json')).read_text(encoding='utf8'))
bench,screens,city,meshes,video,lap=map(data,['bench','screens','city-test','meshes','video','lap'])
assert not screens.get('failure') and not bench.get('failure')
assert all(not d['network'] and not d['errors'] for d in [bench,screens,lap])
assert all(not d['numErrors'] and not d['numWarnings'] and not d['missing'] for d in meshes)
def save(n,s):(base/'docs'/n).write_text(s,encoding='utf8')
css="""
*{box-sizing:border-box}body{margin:0;color:#15191f;background:#fff;font:15px/1.8 'Segoe UI','Yu Gothic UI','Meiryo',sans-serif;font-variant-numeric:tabular-nums}
main{max-width:1220px;padding:32px 5% 64px;margin:auto}
a{color:#125a66;text-underline-offset:4px}img{width:100%;display:block}
header,nav,.line,figcaption{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
header{padding-bottom:20px;border-bottom:2px solid}header b{font:italic 1000 20px Arial;letter-spacing:-.7px}
header b:before{content:"";display:inline-block;vertical-align:middle;width:17px;height:15px;background:#ec4a24;clip-path:polygon(0 0,40% 0,52% 52%,72% 0,100% 0,60% 100%,30% 100%);margin:0 10px 3px 0}
header span,.num,small,i{font:700 11px/1.4 Arial;letter-spacing:1.4px;color:#66717b}
h1{font-size:clamp(29px,4.3vw,49px);line-height:1.18;margin:32px 0 16px;letter-spacing:-.04em}
h2{margin:46px 0 16px;border-top:1px solid #d6d8da;padding-top:16px;letter-spacing:-.02em;font-size:22px}h2 b{font:700 15px Arial;color:#d44224;margin-right:18px}
p{max-width:76ch;margin:10px 0 18px}
nav{justify-content:flex-start;padding:8px 0 16px}nav a,.link{color:white;background:#232831;padding:8px 16px;text-decoration:none;border-radius:4px;font-weight:bold;font-size:13px}
nav a:first-child{background:#d63d19}nav a:hover,.link:hover{background:#126b76}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px}
figure{margin:0}figure a{display:block;background:#e8ebef}figure img{aspect-ratio:1252/832;object-fit:contain}
figure a:hover img{opacity:.90}
figcaption{padding-top:6px;font-weight:600;font-size:14px;color:#424a52}
.name{font:bold italic 25px/1 Arial;letter-spacing:-1px}.name small{margin-left:9px;color:#16716b}
.list{margin:16px 0 4px;overflow:auto}table{font-size:14px;border-collapse:collapse;width:100%;line-height:1.35}
td,th{padding:10px 11px;text-align:right;border-bottom:1px solid #dfe2e7;white-space:nowrap}
th{color:white;background:#21272d;font-size:13px}td:first-child,th:first-child{text-align:left}tbody tr:nth-child(even){background:#f5f7f8}
.note{font-size:13px;line-height:1.7;color:#505860}
details{margin:24px 0;background:#f2f4f6;padding:12px 16px}summary{cursor:pointer;font-weight:bold}
.docs{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.docs a{border-bottom:1px solid #dce0e4;text-decoration:none;padding:9px 0}
@media(max-width:660px){main{padding:20px 4%}.grid{gap:14px 8px}.name{font-size:18px}figcaption{font-size:12px}figcaption i,.name small{display:none}.docs{grid-template-columns:1fr}h2{font-size:19px}}
"""
def page(body,title='車両比較と検証記録'):
 return f'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title} | VEHICLE STUDIO 0.3</title><style>{css}</style><main><header><b>VEHICLE STUDIO　0.3</b><span>DELIVERY TYCOON　 /　 AUTOMOTIVE MODELING</span></header>{body}</main></html>'
def table(cols,rows):
 return '<div class="list"><table><thead><tr>'+''.join(f'<th>{x}</th>' for x in cols)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>' for row in rows)+'</tbody></table></div>'
gyro,switch,blend,drive=map(data,['gyro','switch','blender','drive'])
names=dict(gyro='GYRO CANOPY',van='DURVAN',pcx='PCX 125')
def section(n,t,key):return f'<h2 id="{key}"><b>{n:02d}</b>{t}</h2>'
def grid(rows):
 parts=[]
 for k,t in rows:
  url='../evidence/'+k+'.jpg'
  parts.append(f'<figure><a href="{url}"><img src="{url}" alt="{t}"></a><figcaption>{t}<i>↗</i></figcaption></figure>')
 return '<div class="grid">'+''.join(parts)+'</div>'
def gallery(prefix,rows):return grid([(prefix+'-'+k,t) for k,t in rows])
ext=[('hero','斜め前'),('side','側面'),('front','正面'),('rear','背面'),('driver','運転者視点'),('detail','計器')]
for name,caption in names.items():
 extra={'pcx':[('badge-right','右のエンブレム'),('moving','試験路')],'gyro':[('cockpit','操作部'),('swingL','後輪とスイング')],'van':[('cockpit','前席'),('cargo','荷室')]}[name]
 save(name+'-sheet.html',page('<h1>'+caption+'</h1>'+gallery(name,ext+extra),caption))
body="""<h1>GYRO CANOPY と三輪の動き</h1>
<p>0.3　正式承認済み　/　Windows 11 ・ Edge ・ RTX 4060</p>
<nav><a href="../index.html">試遊する</a><a href="#driver">運転席</a><a href="#stitch">縫い目の修正</a><a href="#track">走行</a><a href="#bench">描画負荷</a><a href="#city">市街地</a><a href="#files">車両データ</a><a href="#docs">開発記録</a></nav>
<p>試遊画面で「スイング実演」をオンにし、左右に傾くルーフと水平な後輪を見比べてください。V で運転席、展示中に M で計器に移動します。数字の 1・2・3 で PCX、DURVAN、GYRO を切り替えられます。</p>"""
body+=section(1,'外装と車両の基準','views')+gallery('gyro',ext[:4]+[('badge','右のデカール'),('plate','交換式の水色標識')])
body+='<p>Hondaの国内4ストローク 2BH-TA03を基に、ボックスと後輪輪距520 mmを組み合わせた試作です。全長1,895 mmは標準車の公表値。ミラー・荷箱を含む本作の直立時は約1,971 × 839 × 1,690 mmです。斜め前から見た灯火とルーフ、側面の支柱や車輪の位置を<a href="https://www.honda.co.jp/GYRO/cq_img/gyro_canopy_catalog.pdf">Hondaカタログ</a>と比較。ガラスの反射、板厚、フロントの丸みは近似です。写真と並べた比較版は私的確認用に別保管しています。</p>'
body+=section(2,'運転者の目線と計器','driver')+gallery('gyro',[('driver','運転者視点'),('cockpit','添付写真に近い左斜めの視点'),('day','36 km/h・燃料28%・表示灯テスト'),('night','夜間の文字盤'),('course','試験路の運転者視点'),('course-night','夜の試験路')])
body+='<p>速度・燃料の針は別ノードで駆動し、積算距離は6本の数字ドラムを回しています。車上写真のハンドルカバー、左右のスイッチ、キー、通気口の配置に合わせました。スイッチの直接操作は未対応です。</p>'
body+=section(3,'スイングと接地','swing')+gallery('gyro',[('swingL','左 20°'),('swingR','右 20°'),('swing','後輪部の目視点検'),('wipe','灯火とワイパーの確認'),('game','軽量モデルの外装'),('game-driver','軽量モデルの運転者視点')])
body+=table(['仕様','操舵 × 傾斜','最大接地差 mm','後輪左右の高さ差 mm','後輪中心間隔 mm','独立操作部・計器'],[['軽量' if g['low'] else '高精細',len(g['grid']),round(g['maxContact'],3),round(g['rearTilt']*1000,4),round(g['track']*1000),len(g['control'])] for g in gyro['geometry']])
body+='<p class="note">操舵±30°、傾斜±24°。平面を基準としたタイヤ頂点の誤差で、実車の精度を示す値ではありません。<a href="../evidence/gyro.json">三輪の検査記録</a></p>'
body+=section(4,'DURVAN のステッチ修正','stitch')+gallery('van',[('cockpit','前席の表皮'),('detail','ステアリング内周')])
body+='<p>0.2では縫い目を独立した細い管で生成し、背もたれの表面から最大11.15 mm浮いていました。0.3では同じ表面のUVに描くため、別々の形状のずれがなくなりました。糸の厚みや独立した影は省略しています。詳細・軽量とも座席12面とリム1面をGLBから読み直し、UVと画像の差が0であることを確認しました。</p><nav><a href="../evidence/stitch-high.jpg">修正前後・高精細</a><a href="../evidence/stitch-game.jpg">修正前後・軽量</a><a href="stitch.md">原因と検査手順</a></nav>'
body+=section(5,'3台の操作と走行','track')+grid([('pcx-hero','PCX 125'),('van-hero','DURVAN'),('pcx-moving','PCX 試験路'),('van-moving','DURVAN 試験路')])
body+=f"""<p>既存2台の操作・表示など{len(screens['checks'])}項目、ジャイロ{len(gyro['checks'])}項目を検査。全長556 m、最大上り約9.36%の試験路で自動停止・再発進、走行中の視点・昼夜切替、周回後の手動ブレーキと解除を確認しました。設定速度60 km/hは検証用です。</p>"""
body+=table(['車両','周回＋5 m 秒','最高 km/h','最大ロール °','後方描画数','p95 ms','最長 ms','16.67 ms超'],[[names[r['id']],round(r['timeMs']/1000,2),round(r['peak'],1),round(r['maxRoll'],1),r['rearPasses'],round(r['p95ms'],1),round(r['gapMs'],1),r['under60']] for r in lap['laps']])
body+='<p class="note"><a href="../evidence/screens.json">回帰検査</a>　<a href="../evidence/lap.json">周回ログと長いフレームの地点</a>　<a href="course.md">試験路の設計</a></p>'
body+=section(6,'通常時と切り替え時の負荷','bench')+f"""<p>{bench['os']}、Core i5-13400F、RTX 4060、メモリ {bench['memoryGiB']:.1f} GiB。Edge {bench['browser']} ヘッドレス。1600 × 900、DPR 1、通常の3D表示領域は1252 × 832。単体は1.05秒の準備後に各約4.2秒を測定。</p>"""
body+=table(['車両・条件','平均 FPS','遅い1%','p95 ms','最長 ms','16.67 ms超','JS MiB','主描画回数'],[[names[r['name'].split('-')[0]]+' '+['展示','展示 軽量','追従','運転席・昼','運転席・夜','夜 軽量'][i%6],r['FPS'],r['low1'],r['p95Ms'],r['maxMs'],r['under60'],r['JSHeapMiB'],r['mainCalls']] for i,r in enumerate(bench['speeds'])])
body+='<p class="note">各FPSはフレーム間隔の平均の逆数。遅い1%は所要時間が長い1%で同じ計算をしています。p95はフレーム間隔の95パーセンタイル、16.67 ms超は60 FPS相当を下回ったフレーム数です。JSヒープはVRAMや総メモリを含みません。<a href="../evidence/bench.json">単体ログ</a></p>'
body+='<h3>切り替え直後の最大フレーム間隔（ms）</h3>'
body+=table(['車両','初回コース生成','運転席 初回','夜 初回','追従 初回','昼 初回','運転席 再度','夜 再度','追従 再度','昼 再度'],[[names[n]]+[round(r['maxMs'],1) for r in switch['rows'] if r['id']==n] for n in names])
body+='<p>初回のコース生成と運転席への移行に遅れがあります。車種別に新しいタブを開き、切替を含む約650 ms以上の時間窓で計測しました。操作の受付時間やモニター表示遅延の測定ではありません。<a href="../evidence/switch.json">全切替記録</a></p>'
body+=section(7,'REAL CITY 0.2.2 Signs との一時接続','city')+grid([('city-test','GYRO 追従'),('city-gyro','GYRO 運転席'),('city-pcx','PCX 運転席'),('city-van','DURVAN 運転席')])
body+='<p>PLATEAU詳細・昼の同一区間を約55.8 mずつ走行。都市ファイルのSHA-256を前後で照合し、検査タブの中だけで車両を置き換えました。高精細の運転者視点では後方カメラを使用しています。</p>'
labels=['従来マーカー','PCX 追従','PCX 追従・軽量','DURVAN 追従','DURVAN 追従・軽量','GYRO 追従','GYRO 追従・軽量','PCX 運転席','DURVAN 運転席','GYRO 運転席']
body+=table(['車両・条件','平均 FPS','遅い1%','p95 ms','最長 ms','16.67 ms超','平均 JS MiB'],[[n,round(r['meanFPS'],2),round(r['low1'],2),round(r['p95ms'],1),round(r['maxms'],1),r['under60'],round(r['jsHeap'][1]/2**20,1)] for n,r in zip(labels,city['samples'])])
body+='<p class="note">都市部分 © OpenStreetMap contributors、国土地理院の標高タイル加工、川崎市・国土交通省 PLATEAU 川崎市2022年度加工 CC BY 4.0。<a href="city-test.md">測定方法</a>　<a href="licenses.md">出典</a></p>'
body+=section(8,'車両・交換部品・編集原本','files')
body+=table(['GLB','三角形','メッシュ','MB','編集','定義'],[[f'<a href="../assets/{n}.glb">{n}</a>',f"{r['triangles']:,}",r['meshes'],round(r['bytes']/1e6,2),f'<a href="../assets/{n}.blend">.blend</a>' if (base/'assets'/(n+'.blend')).exists() else '—',f'<a href="../assets/{n}.json">JSON</a>'] for r in meshes for n in [r['name']]])
body+='<p>10点をglTF Validatorで検査し、エラー・警告は0件。GLBの再読込で可動部と標識の交換を検査。Blenderは画像を内蔵した三角形メッシュです。<a href="../evidence/meshes.json">規格検査</a>　<a href="../evidence/roundtrip.json">GLB再読込</a>　<a href="../evidence/blender.json">Blender再読込</a></p>'
body+=section(9,'資料・引き継ぎ・映像の見どころ','docs')+'<div class="docs">'
for f,n in [('research','開発報告と判定'),('preservation','GitHub管理状況・保全'),('gyro','GYROの外装・実車との差'),('gyro-cockpit','計器・車内操作部の台帳'),('stitch','縫い目の不具合検証'),('assets','車両アセット共通仕様'),('real-city','REAL CITY接続仕様'),('licenses','出典・ライセンス'),('backlog','次の検証'),('pcx','PCXの基準資料'),('van','DURVAN外装'),('cabin','DURVAN内装')]:
 body+=f'<a href="{f}.md">{n}　↗</a>'
body+='</div><p>動画は無音の別添MP4です。参考写真を含む比較資料は個人確認用に分けてあります。</p>'
for title,rec in [('スイング・走行',video),('市街地の運転席',drive)]:body+=table([title,'開始位置 秒'],[[r['title'],round(r['time'],2)] for r in rec['chapters']])
save('report.html',page(body))



