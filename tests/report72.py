# Run from project root. Reads captured browser screens and the two drive72 outputs.
from pathlib import Path
import json, subprocess, base64, math, sys, statistics as stats
from html import escape
from collections import Counter
mean=stats.mean
shops=json.loads(subprocess.check_output(['node','-e','require("./src/base"); require("./src/market"); console.log(JSON.stringify(DT.market.stores))']))
def load(v):
    return json.loads(Path('tests/results/v72-0.7.%s-risk.json'%v).read_text())
a,b=load(1),load(2)
assert a['seeds']==b['seeds'] and a['days']==b['days']==28
bands=['早朝','朝ピーク','昼ピーク','アイドルタイム','夜ピーク','夜間','深夜']
def dist(x,fn=lambda p,s:True):
    w=sorted(p[1] for p in x['picks'] if fn(p,shops[p[2]]))
    n=len(w)
    if not n:return ['—']*8
    assert w[0]>=0
    z=w.count(0)
    return [f'{n:,}',f'{(n-z)*100/n:.1f}%',f'{z*100/n:.1f}%',f'{mean(w):.2f}',f'{stats.median(w):g}',w[math.ceil(n*.90)-1]]+[f'{sum(t>=k for t in w)*100/n:.2f}%' for k in (10,15)]
def overall(x):
    r=x['results']
    def add(k):return sum(j[k] for j in x['summary'])
    def avg(k):return mean(j[k] for j in x['summary'])
    return [r['gross']*60/r['minutes'],mean(r['time']),r['gross']/1008,r['gross']/add('days'),r['gross']/add('weeks'),100*add('goalDays')/add('days'),100*add('goalWeeks')/add('weeks'),add('count'),r['minutes']/60,r['km'],r['fuel'],avg('returnBody'),avg('returnMind'),avg('wakeBody'),avg('sat'),100*add('forced')/add('sessions')]
u,v=overall(a),overall(b)
typ=[('個人店',lambda p,s:not s['family']),('系列店',lambda p,s:s['family']),('ファストフード',lambda p,s:s['fast']),('都市のファストフード',lambda p,s:s['fast'] and s['urban']),('郊外のファストフード',lambda p,s:s['fast'] and not s['urban']),('都市の個人店',lambda p,s:not s['family'] and s['urban']),('郊外の個人店',lambda p,s:not s['family'] and not s['urban']),('都市部',lambda p,s:s['urban']),('郊外',lambda p,s:not s['urban']),('高回転',lambda p,s:s['quick']),('混雑しやすい',lambda p,s:s['popular']),('処理能力 1.25 以上',lambda p,s:s['capacity']>=1.25),('処理能力 1 未満',lambda p,s:s['capacity']<1),('コメット・中央',lambda p,s:s['id']==40),('コメット・帆見野',lambda p,s:s['id']==1)]
times=[('全時間帯',lambda p,s:True)]+[(k,lambda p,s,k=k:p[0]==k) for k in bands]
crowds=['空いている','通常','混雑','非常に混雑']
for name,f in times+typ:
    print(name,*dist(a,f),'→',*dist(b,f))
for i,name in enumerate(crowds):
    print(name,*dist(b,lambda p,s:p[6]==i))
for x in (a,b):
    print('total',*[round(k,2) for k in overall(x)], 'band',sum(k['gross'] for k in x['bands'].values()),sum(k['work'] for k in x['bands'].values()))
    print('byApp',[(z['name'],z['hourlyTotal'])for z in x['apps']])
print(Counter(p[6] for p in b['picks']))

page=['''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>DELIVERY TYCOON 0.7.2 ｜ 青凪市の試遊と検証</title><style>
:root{color-scheme:dark;--text:#eaf2fa;--dim:#b2c7da;--accent:#72ebbd;--line:#294055}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#0b131e;color:var(--text);font:16px/1.8 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic",sans-serif;font-variant-numeric:tabular-nums}main{max-width:1140px;padding:40px clamp(14px,4vw,52px) 80px;margin:auto}header{padding:28px 0 8px;border-top:4px solid var(--accent)}h1{font-size:clamp(28px,4.2vw,51px);line-height:1.35;letter-spacing:-.035em;margin:12px 0}h2{font-size:clamp(22px,3vw,30px);margin:50px 0 10px;border-top:1px solid var(--line);padding-top:24px}h3{margin:24px 0 5px;font-size:19px}em{font-style:normal;color:var(--accent);letter-spacing:.1em;font-weight:700;font-size:13px}p{margin:8px 0 16px;color:#d0dfec}b,a{color:var(--accent)}nav{display:flex;flex-wrap:wrap;gap:8px 24px;padding:10px 0}nav a{text-decoration:none}small,figcaption{font-size:14px;color:var(--dim)}figure{padding:0;margin:18px 0 26px}img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px}figcaption{margin-top:6px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(205px,1fr));gap:16px;margin:16px 0}.stats div{background:#152337;padding:16px;border-radius:8px}.stats b{display:block;font-size:27px}aside{border-left:3px solid #e7b05e;background:#211f1d;padding:14px 18px;color:#ffe0aa;margin:20px 0}article{overflow:auto;margin:14px 0}table{width:100%;font-size:14px;border-collapse:collapse;white-space:nowrap}td,th{padding:8px 11px;text-align:right;border-bottom:1px solid var(--line)}td:first-child,th:first-child{text-align:left;position:sticky;left:0;background:#101d2b}th,th:first-child{background:#233347}tr.fresh{color:#96e6cf;background:#0e222a}tr:hover{background:#24374a}summary{cursor:pointer;font-weight:650;color:var(--accent)}details{margin:12px 0;padding:8px 0}li{padding-bottom:8px}code{word-break:break-all;font-size:.9em}section{scroll-margin-top:20px}footer{margin-top:42px;border-top:1px solid var(--line);padding:12px 0} @media print{body{background:#fff;color:#101921}p,b,small,td,th,em,a,figcaption,aside,summary,tr.fresh{color:#101921}td,th,.stats div,td:first-child,th:first-child,aside,tr.fresh{background:white}figure,tr,.stats{break-inside:avoid}table{font-size:9px}td,th{padding:4px}nav{display:none}}
</style><main><header id="top"><em>DELIVERY TYCOON　/　PROTOTYPE 0.7.2</em>
<h1>中央で依頼を選び、<br>店頭で街の癖を覚える。</h1><p>青凪市の試遊ガイドと開発検証　｜　Living City &amp; Unified Workspace</p>
<nav><a href="#play">試遊</a><a href="#layout">操作</a><a href="#life">生活</a><a href="#shops">店と地図</a><a href="#wait">調理待ち</a><a href="#money">収益</a><a href="#tests">検証・制約</a></nav></header>
<div class="stats"><div>受取時の平均調理待ち<b>2.47 → 1.48分</b><small>待ちなしを含む</small></div><div>夜ピークで10分以上<b>12.90 → 3.04%</b><small>到着時刻で分類</small></div><div>平均稼働時給<b>¥1,510 → ¥1,591</b><small>休養日を含む各版1,008日</small></div></div>
<p>0.7.1と比べると、ピーク時に短く待つ機会が増え、長く足止めされることは減りました。空いた時間にもう一件走るか、早めに切り上げるか。今回の試遊ではこの選択と、店の記憶が次の受諾に役立つかを確かめてください。</p>''']
out=page.append
def fig(n,desc):
    raw=Path('screens/capture-%s.jpg'%n).read_bytes()
    assert raw[:2]==b'\xff\xd8'
    out('<figure><img loading="lazy" alt="'+escape(desc)+'" src="data:image/jpeg;base64,'+base64.b64encode(raw).decode()+'"><figcaption>'+escape(desc)+'</figcaption></figure>')
def table(head,rows):
    out('<article tabindex="0"><table><thead><tr>'+''.join('<th>'+escape(h)+'</th>' for h in head.split('|'))+'</tr></thead><tbody>')
    for row in rows:
        out(('<tr class="fresh">' if '0.7.2' in row else '<tr>')+''.join('<td>'+escape(str(t))+'</td>' for t in row)+'</tr>')
    out('</tbody></table></article>')
fig(3,'中央操作エリア。GO EATSを開いたまま、DELIPORTのシングルを受信。提示額623円と推定2,199円/時を同じ場所で読めます。')
out('''<section id="play"><h2>01　起動して試す</h2>
<p>DeliveryTycoon-0.7.2.html をダウンロードし、PCのブラウザで開きます。起動用サーバーやネット接続は不要です。新規ゲームでは基本スタイルと週間クエスト（不参加も可）を選び、「準備完了・ゲーム開始」から自宅へ進みます。短く試す場合は「試遊シナリオ」を開いてください。</p>
<aside>試遊は現在の進行と入れ替わります。続きから遊びたいデータは先に手動スロットへ保存し、移行前には旧版の設定からJSONを書き出してください。別ファイルや別ブラウザでは自動保存の参照先が変わることがあります。</aside>
<p>通常・2倍速と停止を使い分け、Sで次の判断まで進めます。受諾はA、見送りはR。試遊は停止状態から状況を確認できます。設定からタイマーや調理待ちでの停止も調整できます。</p>''')
table('試遊|最初の操作|比べたいこと',[
('A　中央操作エリア','ロゴを切り替えて受諾または見送り','表示中の会社と受信先、完了後の復帰'),
('B　夕方・夜型の一日','稼働予定まで過ごす','10:30と16:30の主ボタン'),
('C　今日だけの早出','ランチ便の条件を開く','早出と夕方までの自由時間'),
('D1 / D2　コメット','受諾し、追加は見送り','中央と帆見野。同じマークでも違う店頭'),
('E1 / E2　個人店と系列店','夜鳴きそばと米丸の案件を開く','時間、着地と待ちやすさ'),
('F　ピークの店舗巡り','新規を受諾、追加は見送り、経路は維持','順に待機した検証例は0分、1分、16分'),
('G　経験で選ぶ街','店舗マップで米丸食堂を選択','過去の平均と直近観測の使い分け'),
('短い調理待ち / 混雑した厨房','店頭で再判断','自動進行と確認・取消の違い')])
out('''<p>新規11場面は通常のシミュレーションで作った途中データです。選択を変えればその先も変わります。旧シナリオも残しています。</p></section>
<section id="layout"><h2>02　左で計画し、中央で操作し、右で市場を読む</h2>
<p><b>左</b>　予定と実際の稼働、日次と週間の進捗、残額と必要ペース、週間・臨時クエストを確認します。進行中は黄系、達成時は緑、目標のない項目は中立色です。色に加え達成率と残り時間を表示します。</p>
<p><b>中央</b>　地図のすぐ下で、ロゴはアプリの表示、ON / OFF は受信設定を切り替えます。GOの件数、DELIPORTのピーク、FLASHの距離、NEXの地域特典を確認できます。見送れば元の表示、受諾すれば担当アプリへ。配達中の追加は同じ会社に限定し、最後の配達後に他社受信を再開します。提示額の隣は案件の推定時給で、待機込みの実績とは別集計です。</p>
<p><b>右</b>　街の変化や地区ごとの市況を読み、次の移動先を考えます。需要の濃淡は地域単位。厨房の状態は店頭に着いた時点で判明します。</p>''')
fig(4,'受諾後。担当のDELIPORTを表示し、他社3社は保留。ONの設定は残ります。')
out('<h3>左右配置を標準にした理由</h3><p>同じ18:42の依頼で中央の2案を比較しました。1280×720では左右に置くと地図の高さを74px多く残せます。左のアプリ情報と右の案件を並べても受諾ボタンの幅が295pxあるため、この案を採用しました。中央幅が約685px以下なら上下に組み直し、ボタンや報酬の窮屈さを抑えます。</p>')
table('ブラウザの表示領域|配置|地図の幅 × 高さ|受諾の幅 × 高さ|受諾の左上 x, y',[
('1280 × 720','左右・採用','742 × 305','295 × 35','710, 569'),
('1280 × 720','上下・比較用','742 × 231','311 × 35','595, 576'),
('1120 × 720','上下・自動','634 × 235','311 × 35','517, 576'),
('1440 × 900','左右・自動','843 × 430','306 × 41','801, 728')])
out('<small>単位はCSSピクセル。比較用は開発中の上下固定版です。位置は同じ案件の測定値で、全画面・全案件での固定を意味しません。</small><details><summary>上下案と狭い画面の記録を開く</summary>')
fig(2,'比較用の上下配置。アプリの詳細と地図の両方を残すには縦の余裕が少なくなります。')
fig(16,'1120×720。自動で上下に切り替え、見送りと受諾は同じ行に確保。')
out('</details></section>')
out('''<section id="life"><h2>03　予定と違う一日も選べる</h2>
<p>基本スタイル、当日の計画、稼働実績を分けました。朝型、昼夜ピーク集中型、通し稼働型、夕方・夜型、深夜攻略型、生活優先型、自由設定の7種類があります。「本日だけ変更」で開始、休憩、再開、終了を指定できます。休養日の指定や基本予定への復帰もできます。日をまたぐ枠は出発日を基準に持ち、売上は暦日、稼働のまとまりはセッションで追います。</p>
<p>出発まで余裕がある間は「稼働予定まで過ごす」、35分前からは準備、空腹かつ25分以上あれば食事も優先します。食事や準備に使える長さから決めた仮の境目です。稼働枠では出発、二部制の合間は食事・休憩、終了後や休養日は自由時間や就寝を案内します。予定まで進める間も生活と市場は動き、強い空腹・眠気や週の切り替わりでは途中で止まることがあります。</p>''')
fig(6,'10:30。夕方・夜型の出発まで6時間。主操作のほかに「今すぐ出発」も選べます。')
fig(7,'1回の操作で16:30に到達。「稼働を開始」が主操作に替わります。')
out('<p>新しい臨時クエストや近場の報酬上昇があると自宅に短い提案を出します。早出や延長に予定違反のペナルティはありません。実際の稼働時間に応じた疲労と費用はかかります。</p>')
fig(8,'11:15。DELIPORTのランチ便に合わせて早出しても、16:30の基本予定は書き換わりません。')
fig(5,'19:01。日商未達で一時帰宅。2,815円・3件・1時間31分を引き継いで再出発できます。')
out('''<p>日商達成後は振り返りと生活を先に提示します。未達で終了することも、達成後にまた出発することも可能です。同日に目標達成の効果を重ねて付与しません。</p></section>
<section id="shops"><h2>04　地図に店の顔を、店頭に混雑の手掛かりを</h2>
<p>青凪市の9地区・57店舗に既存IDのまま属性を追加しました。系列店14店は水色の角丸に系列共通の印、個人店43店は金の丸に料理の印です。コメットバーガー、米丸食堂、街角デリ、ウイングキッチン、アーク珈琲の5系列です。地図、オファー、配達中、実績・店舗詳細で同じ図柄を使います。</p>
<p>広域は需要の濃淡と店の分布を優先し、標準地図は約1.19倍から印、約1.95倍から店名を描きます。「店舗」で約2.55倍の詳細表示へ。営業時間や休業を反映し、閉店中は灰色と「休」で区別します。現在地や目的地、経路の周辺は文字を避け、密集時には一部の名前を省きます。交通表示では店の印を抑えます。</p>''')
fig(12,'詳細マップ。需要の色を残し、店舗の形、共通マーク、名前と営業状況を重ねています。')
fig(13,'米丸食堂を選択。直近の観測は5分前の「通常」。3回の平均調理待ち0.3分、待ちなし67%。')
out('''<p>店の説明は種類、立地、回転や調理の傾向に絞りました。到着した時点の混雑を時刻と一緒に記録します。すぐに受け取った店でも直後に確認でき、取り消しても現地の観測は残ります。訪問後は経過時間を添えて過去の情報として表示します。統計は受取完了3回以上が目安。旧記録は受渡しの1分を引いた平均に活用し、待ちなしの割合と時間帯別集計には新たに記録できた分を使います。</p>
<h3>厨房と地域の需要を分ける</h3>
<p>店の負荷は（地域需要 × 0.68 × 人気度 × 店別の注文の波 ＋ 滞留 × 0.35 ＋ 突発集中時の0.16）÷ 処理能力。店別の波はシードと店舗IDから18分間隔で作り、0.52〜1.34の間を滑らかに変化させます。負荷0.55未満が「空いている」、1.05未満が「通常」、1.65未満が「混雑」、それ以上が「非常に混雑」です。近隣の店が同時に忙しくなる傾向と、同じ通りの店ごとの差を両立させるための暫定値です。</p>
<p>依頼を作る段階で注文、開始、完成見込みを決めて保存します。接近時間の見積もりは最大8分、調理時間に織り込む移動の目安は最大5分。店に着いたら実際の経過を引き、同時受取は最後の品を基準に計算します。完成済みなら受渡しの1分だけです。そのため店頭が混んでいても、移動中に調理が済んでいることがあります。</p>''')
fig(14,'都市側のコメット。長距離の提示額だけで決めず、着地や時間も確認できます。')
fig(15,'都市側へ到着。店頭の混雑と、その注文の受取見込みを分けて確認します。')
out('''<h3>短い待ちはそのまま、長い待ちは選択へ</h3>
<p>残り1〜3分は自動で進み、任意で再判断できます。4分以上では設定に応じて待機、問い合わせ、キャンセルを提示します。取消対象と失う報酬を示し、残りの品を再計算します。見積もりは幅を持ち、問い合わせや調理状況の変化で更新されます。</p>
<p>調理が残る側の基準確率は早朝8％、朝29％、昼59％、アイドル7.8％、夜ピーク70％、夜間10％、深夜12％。混雑、都市・郊外、処理能力、調理の手間で補正し、1.6〜93％に制限します。高回転2、都市ファストフード6、郊外4、その他の系列5、都市個人店7、郊外個人店5分を乱数幅の基準にします。非昼夜ピークは幅を55％に圧縮します。作り直しの基準は昼夜ピーク1.2％、他0.3％で、負荷により増加し9〜15分加算します。短い待ちが中心になるよう、到着後の延長判定も旧係数の43％に抑えました。いずれもゲーム用の仮定です。</p>''')
fig(10,'短い待ちは進行を止めず、必要なときに再判断できます。')
fig(9,'混雑した厨房。受取見込み、すでに待った時間、続けるかどうかの操作をまとめています。')
out('''</section><section id="wait"><h2>05　調理待ちを比較する</h2>
<p>各版で6シード × 6方針 × 28暦日を実行。旧版15,407回、新版16,074回の受取完了を集計しました。1回は同じ停止地点での受取単位です。複数の商品を一度に受け取る場合も1回とし、受渡しの1分を除きました。平均・中央値・P90は0分を含む分単位です。P90は小さい順に並べた90％地点で、上位10％の境目です。</p>
<aside>実市場のデータではありません。最初のシード、初期条件、方針を揃えても、待ちの差で次に見る依頼が変わります。同じ注文を一件ずつ比較した実験ではありません。</aside>''')
wh='区分|版|受取回数|待ちあり|なし|平均|中央値|P90|10分以上|15分以上'
def compare(group):
    table(wh,[[n,x['version']]+dist(x,fn) for n,fn in group for x in (a,b)])
out('<h3>到着時間帯別</h3>')
compare(times)
out('<p>夜ピークの中央値は0分から2分、P90は11分から7分へ。待ちなしも35.8％残ります。朝・昼・夜・深夜は提示された目安内です。アイドルは15.3％で目安上端の15％を0.3ポイント超えますが、平均0.30分、P90は1分でした。確率だけを合わせる追加調整は見送りました。</p><h3>店舗と立地別</h3><p>同じIDへ両版共通の分類を適用しました。都市部は川見、潮路中央、新川中央で、他の地区を郊外にまとめています。系列、業態、立地、回転、処理能力は重複します。混雑しやすい店は都市で人気度1.35以上、または人気度÷処理能力が1.45超の店です。</p>')
compare(typ)
out('<h3>店頭で観測した混雑別</h3><p>0.7.1に同じ尺度の記録はありません。0.7.2の到着時点の4区分を比較します。</p>')
table(wh,[[n,b['version']]+dist(b,lambda p,s:p[6]==i) for i,n in enumerate(crowds)])
out('<p>「非常に混雑」でも40.5％は待ちなし、「空いている」でも26.7％は待ちました。処理能力1.25以上の平均は0.62分、1未満は2.21分です。店と時間帯の構成も違うため、能力だけの効果とは断定できません。コメットの郊外側は85回と少なく、長時間待ちが観測されなかったことも今後の保証にはなりません。</p></section>')

out('''<section id="money"><h2>06　待ちが減った時間をどう使ったか</h2>
<p>基本報酬、オファー供給、交通、疲労、生活費の大規模な変更は行っていません。総稼働時間はほぼ横ばいで、平均配達時間は1.19分短縮、配達は798件増えました。受取待ちの短縮に伴い、次の案件を受けられる余地が増えたと考えられます。走行距離と燃料費も増えています。</p>''')
labels=[('稼働時給','円',0),('受諾から最後の配達まで','分',2),('日次売上・全暦日','円',0),('日次売上・稼働日','円',0),('週間売上','円',0),('日次達成率','%',2),('週間達成率','%',2),('配達完了','件',0),('総稼働','時間',1),('総距離','km',1),('燃料費','円',0),('帰宅時の身体疲労','',2),('帰宅時の精神疲労','',2),('起床時の身体疲労','',2),('生活満足度','',2),('強制帰宅・セッション比','%',2)]
rows=[]
for (name,unit,d),old,new in zip(labels,u,v):
    rows.append([name,f'{old:,.{d}f}'+unit,f'{new:,.{d}f}'+unit,f'{(new-old):+,.{d}f}'+('pt' if unit=='%' else unit)])
table('指標|0.7.1|0.7.2|差',rows)
out('<small>実績時給は総売上÷総稼働時間。配達時間は追加・複数件を含む一組単位。日次達成率の分母は稼働した暦日、週間は各版144週。疲労と満足度は各方針の平均値を等しく重み付けしました。差は丸める前に計算しています。</small>')
out('<h3>時間帯別の稼働時給</h3>')
rows=[]
for name in bands:
    before,after=[x['bands'][name] for x in (a,b)]
    rates=[r['gross']*60/r['work'] for r in (before,after)]
    rows.append([name]+[f'¥{k:,.0f}' for k in rates]+[f'{rates[1]-rates[0]:+,.0f}円',f'{after["work"]/60:,.1f}h'])
table('時間帯|0.7.1|0.7.2|差|新版稼働時間',rows)
out('<small>売上は記帳時点、稼働は経過した各分の時間帯に配賦。時間帯をまたぐ配達や一括ボーナスで振れます。両版とも全時間帯を足すと総売上と稼働時間に一致します。</small><h3>アプリ別の配達中の時給</h3>')
for x in (a,b):
    for key,k in [('gross','gross'),('work','minutes')]:
        assert sum(i[key] for i in x['bands'].values())==x['results'][k]
table('サービス|版|新規オファー|配達組数|特典除外|特典込み|燃料費控除後|提示中央値',[[z['name'],x['version'],f"{z['offers']:,}",f"{z['trips']:,}"]+[f"¥{k:,.0f}" for k in (z['hourlyBase'],z['hourlyTotal'],z['hourlyAfterFuel'],z['fares']['p50'])]for i in range(4) for x in (a,b) for z in [x['apps'][i]]])
out('<p>担当会社が確定する受諾後だけを分母にし、追加オファーは同じ配達に含めます。待機・空車・帰宅を含む全体時給とは分母が違います。特典込みで4社とも改善しましたが、1社だけをオンラインにした場合の収入はこの表から判断できません。</p><h3>方針別の比較</h3>')
table('方針|版|稼働時給|週売上|日次達成|週間達成|帰宅時身体疲労|強制帰宅',[[z['name'],x['version'],f"¥{z['hourly']:,}",f"¥{z['week']:,}",f"{z['dailyPct']:.1f}%",f"{z['weeklyPct']:.1f}%",z['returnBody'],f"{z['forcedPct']:.2f}%"]for i in range(6) for x in (a,b) for z in [x['summary'][i]]])
out('''<aside>全方針で効率が上がったわけではありません。昼夜ピーク集中は1,617円から1,601円へ。積極移動は2,005円に伸びる一方、強制帰宅が42.36％から47.22％に上がりました。週間達成率は全体で40.28％のままです。</aside>
<p>短い待ちの間にも次の案件や市況が変わります。早く受け取れた分を走行に使う攻略では負担も増え、好条件の案件を選別する方針では時間の短縮がそのまま売上になりません。次回は、積極移動の終了判断、休養に回せた時間、実績時給と提示時給のずれを優先して調べます。調理待ちを増やす補正は加えていません。</p>
<details><summary>再現条件と読み方</summary><p>シード 77123、334455、8812、71601、51211、94183。標準の50cc、共通の目標は日13,000円・週75,000円・月300,000円。比較用の目標と時間枠は各プレイスタイルの初期値に一致しない場合があります。朝6:30〜14:00、昼夜11:00〜14:00と17:30〜21:30、通し・積極移動10:30〜21:30、夕方16:30〜22:00、深夜20:00〜翌3:30が基本枠です。</p>
<p>迂回で短縮できる予測の下限差40％と上限差60％の加重値が、1分＋増加距離1kmあたり2.5分以上なら迂回。昼夜ピーク集中は店へ問い合わせ、他の方針は待機を選択します。長い待ちを積極的にキャンセルする攻略は未比較です。36組の実行は同じ6シードを使い回すため、1,008日分がすべて独立したサンプルとは言えません。受取ごとの記録、シナリオ、再実行手順はソース一式に含めています。</p></details></section>
<section id="tests"><h2>07　実際の操作と回帰検証</h2>
<h3>PCブラウザでの確認</h3>
<p>ローカル配信した単体HTMLをアプリ内ブラウザで操作し、4社のロゴと受信設定の分離、他社受信、見送り、受諾、店頭での待機、完了後の4社復帰を確認しました。18:42に手動保存し、18:46の店頭で6〜9分という見込みが1分待つと5〜8分に変化。ロード後も同じ時刻に6〜9分を再現し、18:55に623円で配達を終えました。19:01の帰宅後は売上を保持して再出発できました。</p>
<p>予定スキップ、臨時クエストでの早出、詳細マップと店舗選択、実績が少ない店の表示、都市と郊外の店頭、短い待ち、長い待ち、交通判断も確認しました。1280×720を中心に、1120×720と1440×900でも地図と操作ボタンを測定しました。</p>''')
fig(11,'交通判断。現経路9〜23分と迂回11〜19分。範囲は予測で、解消時刻や未走行経路の結果は明かしません。')
out('''<h3>回帰テスト　30組すべて通過</h3>
<p>Node.jsでビルドし、配布HTMLとソースの一致を確認しました。アプリ切替による市場・時刻の不変性、他社受諾の排除、同社追加、判断時間、迂回再提案と通行止め、強制帰宅、クエスト期限と報酬の一度限りの反映、生活、資産の表示、旧データの復元を含みます。</p>
<p>追加検証では全7スタイルの初動、早出、当日限定変更、二部制・深夜、店の系列と営業表示、到着前完成、混雑時の待ちなし、再判断、複数品の部分取消と二重取消防止、観測・実績、待ち分布を確認しました。地図のラベル位置は描画規則の検査と代表画面の目視です。</p>
<p>調理時間の変更で旧乱数列が同じ時刻に同じ局面へ到達しなくなったため、一部の既存テストは準備時刻や画面の参照先を変更しました。複数件と再迂回の再現用に旧エンジンの途中データを固定し、判定対象を残しました。比較用の旧ソースと旧テストは別途保存しています。</p>
<h3>互換性と保全</h3>
<p>0.7.2の保存領域は tycoon.aonagi.072. です。参照できる場合は設定で旧版の自動保存を読み込めます。0.7.1のサンプルと旧版の回帰用セーブを読み込み、履歴を維持して再保存できることを確認しました。旧8版の配布HTMLは原本とバイト単位で照合し、ソース一式の reference に各版の復元用ファイルを格納しました。</p>
<h3>既知の制約と未検証事項</h3>
<ul><li>既存セーブの進行中の調理や、完成時刻がない旧注文を含む同時受取は旧方式を継続します。過去の店頭の混雑を推測で補完しません。実際のユーザーの全保存データは試していません。</li>
<li>提示時給の時間見積もりと報酬計算は既存の予測を基礎にしています。新しい厨房の完成時刻は非公開です。店ごとの見積もりの誤差や系統的な偏りの校正は今後の課題です。</li>
<li>密集地域の全店名は同時に表示できません。1280×720でも長い調理判断中は地図の高さが約209pxになり、現在地が端に寄る場面があります。小画面では拡大やドラッグで確認してください。</li>
<li>人間の視線計測、第三者の主観評価、Safariを含む複数エンジンでの比較、ネットワークを切った実機での直接起動は未実施です。単体HTML内の地図・図柄と依存関係は検査しました。ローカル保存の利用可否はブラウザ設定にも依存します。</li>
<li>交通・市場・疲労・強制帰宅の全面調整、道路網拡張、アプリ別ヒートマップ、店舗経営は今回の対象外です。</li></ul>
<h3>次の試遊で確かめたいこと</h3>
<ol><li>Aで会社を切り替えた後も、案件時給と見送りボタンを迷わず探せるか。</li>
<li>BとCで「予定まで休む」「今日だけ早く出る」の両方を自然に選べるか。</li>
<li>DとGで、同じ系列でも店ごとの経験が受諾や待機先の選択を変えるか。</li>
<li>Fの短い待ちはテンポを損ねないか。長い待ちを引いたとき、取り消しや問い合わせに意味があるか。</li>
<li>短縮した時間を追加の配達と休養のどちらに使ったか。積極移動中に余力を残して帰れるか。</li></ol></section>
<footer><a href="#top">先頭に戻る ↑</a>　　<small>DELIVERY TYCOON　/　青凪市　0.7.2</small></footer></main></html>''')
report=Path(sys.argv[1] if len(sys.argv)>1 else 'DeliveryTycoon-0.7.2-Report.html')
report.write_text(''.join(page))
print('report',report.stat().st_size)
