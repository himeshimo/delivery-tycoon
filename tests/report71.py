# python3 tests/report71.py  • No network or dependencies
import base64,json,statistics as st,html
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def data(key):
 return json.loads((root/'tests/results'/('v71-'+key+'.json')).read_text())
def table(head,rows):
 return '<div class="scroll"><table><thead><tr>'+''.join('<th>'+str(x)+'</th>' for x in head)+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+str(x)+'</td>' for x in row)+'</tr>' for row in rows)+'</tbody></table></div>'
def pic(n,title):
 b=base64.b64encode((root/'screens'/f'capture-{n}.jpg').read_bytes()).decode()
 return f'<figure><a href="#photo{n}" id="photo{n}"><img src="data:image/jpeg;base64,{b}" alt="{title}"></a><figcaption>{title}</figcaption></figure>'
def gallery(items):return '<div class="gallery">'+''.join(pic(*p) for p in items)+'</div>'
def pc(a,b):return f'{a/b:.1%}'
def yen(x):return f'¥{x:,.0f}'
keys=['stay','turn','risk']
labels=['経路維持','常に迂回','予測幅で判断']
def test(v,k):return data(v+'-'+k)
pairs=data('pairs')['pairs']
def pair(i,k):
 a=[x[k] for x in pairs]
 f=lambda m:[x[m] for x in a]
 return [labels[i],f"{st.mean(f('minutes')):.2f}",f"{st.median(f('minutes')):g}",f"{st.pstdev(f('wait')):.2f}",pc(sum(x>=10 for x in f('wait')),len(a)),f"{st.mean(f('km')):.2f}",f"¥{st.mean(f('fuel')):.1f}",f"{st.mean(f('fatigue')):+.2f}",pc(sum(f('inside')),len(a))]
def stat(v,k):
 run=test(v,k)
 a=run['results']
 ss=run['summary']
 days=run['days']*len(run['seeds'])*len(ss)
 weeks=sum(x['weeks'] for x in ss)
 assert days==672 and weeks==96
 return [yen(60*a['gross']/a['minutes']),yen(a['gross']/days),pc(sum(x['goalWeeks'] for x in ss),weeks),pc(sum(x['weeklyWins'] for x in ss),weeks),
  f"{st.mean(a['time']):.2f}",f"{a['km']/days:.2f}",f"¥{a['fuel']/days:.1f}",f"{st.mean(x['returnBody'] for x in ss):.1f}",f"{st.mean(x['returnMind'] for x in ss):.1f}",f"{a['questions']*60/a['minutes']:.2f}",a['retry']]
head=['平均稼働時給','日商 / 暦日','週売上達成','GO達成','分 / 組','km / 日','走行費 / 日','帰宅時の身体疲労','同・精神疲労','判断 / 時','再判断総数']
vs=['0.7','0.7.1']
runs=[test(v,'turn') for v in vs]
assets=['GO EATS','DELIPORT','FLASH NOW','NEX DELIVERY']
applines=[[assets[i]]+[yen(x['apps'][i]['hourlyAfterFuel']) for x in runs]+[yen(x['apps'][i]['hourlyTotal']) for x in runs] for i in range(4)]
stats=[stat('0.7.1',k) for k in keys]
summary=[[head[i]]+[stat(v,k)[i] for k in ['turn','stay'] for v in vs] for i in range(len(head))]
n=len(pairs)
wins=sum(p['stay']['minutes']<p['turn']['minutes'] for p in pairs)
tie=sum(p['stay']['minutes']==p['turn']['minutes'] for p in pairs)
assert (n,wins,tie)==(366,77,49)
style="""*{box-sizing:border-box}body{background:#0d1622;color:#e9f0f6;font:15px/1.85 -apple-system,BlinkMacSystemFont,"Hiragino Sans","Yu Gothic",sans-serif;margin:0;font-variant-numeric:tabular-nums}main{max-width:1100px;margin:auto;padding:32px 30px 80px}header{border-top:3px solid #b7f66c;padding-top:18px}h1,h2,h3,p{margin:0 0 14px}h1{font-size:clamp(29px,5vw,56px);font-weight:900;letter-spacing:-.04em;line-height:1.15;font-style:italic}h1 i,.key{color:#b7f66c}h2{font-size:24px;line-height:1.5;border-top:1px solid #3b4c60;padding-top:24px;margin-top:36px}h3{margin-top:25px;font-size:18px}p,li{color:#c9d5e3}b{color:#fff}nav{display:flex;gap:15px;flex-wrap:wrap;margin:22px 0}a{color:#9cd4ff;text-decoration:none}a:hover{text-decoration:underline}.scroll{overflow:auto;border:1px solid #36475b;border-radius:12px;margin:16px 0}table{border-collapse:collapse;width:100%;font-size:14px;white-space:nowrap}td,th{text-align:right;padding:9px 14px;border-bottom:1px solid #2c3c4d}tr:last-child td{border:0}td:first-child,th:first-child{text-align:left;font-weight:700}th{background:#1b2b40;color:#b8cce3}td:first-child{color:#e3edfb}tr:hover td{background:#1a293c}.gallery,.columns{display:grid;grid-template-columns:1fr 1fr;gap:16px}.gallery figure{margin:0 0 8px}img{display:block;width:100%;border-radius:10px;border:1px solid #41546b}figcaption,small{color:#b2c3d6;font-size:13px}figcaption{padding:8px 0}figure a{cursor:zoom-in}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:26px 0}.kpis div,aside{background:#182637;border-radius:12px;padding:17px}aside{margin:20px 0;border-left:3px solid #af96ff}strong{font-size:32px;line-height:1.3;color:#c0f988;display:block}dialog{padding:0;border:none;border-radius:10px;background:#121e2e;color:white;width:min(96vw,1370px)}dialog::backdrop{background:#070c14ee}dialog button{width:100%;padding:14px;color:white;background:#162434;border:0;cursor:pointer}dialog img{object-fit:contain;max-height:84vh}summary{cursor:pointer;color:#aecced}details{margin:16px 0}.share{border-radius:10px;display:flex;overflow:hidden;margin:18px 0}.share div{text-align:center;color:#0c1a2b;font-weight:bold;padding:7px 0}section{scroll-margin-top:12px}code{background:#21334a;padding:3px 6px;border-radius:4px}@media(max-width:730px){.gallery,.kpis,.columns{grid-template-columns:1fr}main{padding:18px 14px}strong{font-size:25px}.share{font-size:11px}td,th{padding:6px 10px}}@media print{body{background:white;color:#111}*{color:#111!important}figure,table,aside,h2{break-inside:avoid}nav{display:none}.scroll{overflow:visible}table{font-size:10px}td,th{padding:4px}}"""
doc=f"""<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DELIVERY TYCOON 0.7.1 ｜ 試遊ガイド・比較検証</title><style>{style}</style><main>
<header><div class="key">青凪市　 /　PROTOTYPE 0.7.1　 /　2026.12.17</div>
<h1>DELIVERY <i>TYCOON</i></h1><h3>4社の使い分けと、混雑時の経路選択</h3>
<p>一番早く着いたのは、混雑がすぐに解消した場面では元の道、長引いた場面では最初から迂回した道でした。どちらの例も同梱の試遊から再現できます。</p></header>
<nav><a href="#guide">試遊を始める</a><a href="#apps">4社の画面</a><a href="#traffic">交通判断</a><a href="#pairs">同条件の比較</a><a href="#study">長期比較</a><a href="#qa">検証と制約</a></nav>
<div class="kpis"><div>同じ判断からの分岐<strong>366 場面</strong>220シード・3方針</div><div>常に迂回した場合の残り時間<strong>平均 −2.32 分</strong>維持の場合と比較</div><div>迂回による走行距離の差<strong>平均 ＋0.34 km</strong>判断後から全件完了まで</div></div>
<section id="guide"><h2>01　最初の5分</h2>
<p><b>DeliveryTycoon-0.7.1.html</b> をパソコンに保存し、ブラウザで開きます。最初の画面の「試遊シナリオ」か、メイン画面右下の「試遊」を選びます。各画像はクリックで拡大できます。</p>
<aside><b>試遊は自動保存を置き換えます。</b> 本編を残すときは右上の設定から先に手動保存してください。以前の街を移すには旧版の設定からJSONを書き出し、新版で読み込みます。同じ保存領域なら「0.7の自動保存からコピー」も使えます。</aside>
{table(['試遊','試す操作','観察すること'],[['4社を切り替える','左のロゴを順番に押す','同じ22時37分のまま各社の売上を確認'],['別アプリからの着信','見送り後に再度開き、次は受諾','元のアプリへの復帰と受諾先への切替'],['渋滞の先へ','同じ開始点で維持と迂回を試す','短い道の価値と距離差'],['交通状況の悪化','維持して次の判断まで進める','経過した4分と更新後の迂回路']])}
<p>開始時は一時停止。Spaceで再生・停止、Sで次の判断、Aで受諾、Rで見送り。試遊以外の通常プレイは開始時に生活スタイル、週間クエスト、待機先を選べます。休養日や目標、寝る時刻は任意です。</p>
<details><summary>試遊メニューを見る</summary>{pic(1,'従来の試遊も下に残しています。')}</details></section>
<section id="apps"><h2>02　左のロゴで見る会社を選び、ON / OFF で受信を選ぶ</h2>
<p>左上の4アイコンは閲覧専用です。4社の待機設定、時計、配車乱数、配達中の案件は維持されます。ロゴの下段が受信スイッチで、％は単独で待機した場合の1分あたりの推定受信率です。左カード下のリンクから各アプリの詳細を開けます。</p>
{gallery([(19,'GO EATS　緑と濃色。日次の件数、週間の残数と期限、雨天手当。'),(20,'DELIPORT　白と赤。ピーク、単価の傾きと営業中の人気店。'),(21,'FLASH NOW　黄と黒。直近の最高提示と平均距離、長距離手当。'),(22,'NEX DELIVERY　紫。現地の加盟店、対象エリアと地域手当。')])}
<p>売上にはチップと獲得済みボーナスを含みます。各社の詳細に現在のキャンペーンと臨時クエスト、受信履歴を載せました。全4社合計の最新32組から3時間以内の新規依頼を集計し、最大5組を掲載します。未受信の案件や高騰の終了時刻は表示しません。</p>
<details><summary>NEXの対象地区と条件を確認する</summary>{pic(18,'NEX DELIVERY のアプリ詳細。加盟店のうち今営業している店舗数を表示。')}</details>
<h3>報酬と推定案件時給は隣に配置</h3>
{gallery([(23,'GO EATS　短い依頼にも週間達成までの残数を表示。'),(24,'DELIPORT　GOを閲覧中に受信。赤い受諾ボタンと距離を強調。'),(25,'FLASH NOW　高額な7kmの依頼。丸い白カードと黒い受諾ボタン。'),(26,'NEX DELIVERY　対象の地域手当を報酬の下に表示。')])}
<p>参考画像から、明るい背景、番号付きの受取・配達の区別、太い金額、残り秒数とゲージ、赤と黒のボタンの対比を採用しました。地図、会社名、アイコンは青凪市のものです。会社別の音列に音色差を加え、受信時は会社に応じてスライド・拡大・紫の強調などを使います。音は設定とブラウザの再生許可に従います。</p>
<p>推定案件時給は提示額×60÷見込み分数。追加時は増額と増分時間で計算し、合流後の総距離・時間も併記します。走行費引きと、本日分の待機を含む実績時給は別表示です。高効率の強調は0.7の走行費・次の接続・最低手取り・距離条件を引き継ぎました。</p>
<p>他社の着信を見送ると閲覧先を維持し、受諾で受諾先を開きます。配達中も全社を閲覧できますが、新たな受諾は受諾先の追加分だけです。全件完了で元の待機設定に復帰。受諾可否はゲーム側も検査します。</p></section>
"""
doc+=f"""<section id="traffic"><h2>03　待つか、回るか</h2>
<p>0.7では経路変更で2分以上の短縮が見込める場合に提案していました。今回は停止中の車列が大きければ、推定値が近くても先に動ける可能性と遅延の幅を並べます。地図の黄緑の実線が現在の経路、紫の破線が代替経路です。通行止めは候補から外し、自動で再探索します。</p>
{gallery([(27,'初回判断　渋滞の先へ。距離も比べてみてください。'),(29,'初回判断　交通状況の悪化。12時01分の状況。')])}
<details><summary>試遊の結果と再判断後の画面を開く</summary>
{table(['同じ判断時点から完了まで','維持','即迂回','4分後に迂回'],[['渋滞の先へ','12分・3.16km','16分・4.18km','再提案なし'],['交通状況の悪化','14分・2.28km','9分・2.85km','19分・2.68km']])}
<p>1件目は車列が計2分で解消。2件目は計7分の足止め。後者で途中から迂回すると迂回先も混み、4分＋15分で完了しました。プレイ中には選んだ道の実測値だけを返します。この表は同じ保存状態を別々に走らせた検証です。</p>
{gallery([(28,'経路維持　実績12分。受渡しまでを含む。'),(30,'再判断　待機を維持すると予測上限が23分から28分に変化。'),(32,'迂回先の渋滞　走行済みの時間と距離は残る。'),(33,'再判断後15分で完了。内訳では過去の判断も追える。')])}</details>
<h3>交通の仕組みと暫定値</h3>
<p>道路種別、車両、坂、信号、踏切、混雑、天候と走行中の残り区間を使い、今後の全停車先の作業見込みを足します。道路の通常所要時間に、車列・信号などの見込みが入ります。走行中の区間は走り切り、停止中の入口では進入前に別の道を探索します。</p>
<p>配達中に3分以上の滞留が発生すると、車列の量を毎分更新します。シード・道路ID・6分ごとの時間帯で流れにくさ、各分で通過量を決定します。流れにくい間は1分換算で0.24を解消し、踏切以外では0.42が流入。通常は概ね1分ぶん動き、列が一気に抜けることもあります。分岐を押した瞬間の成否抽選はありません。車列の残量、悪化と再判断の有無を保存します。</p>
{table(['既存の交通事象','低流量の比率','通常流量時の一括解消率 / 分','滞留処理の上限'],[['一般渋滞','19%','29%','15分'],['踏切','22%','21%','13分'],['車線規制','18%','25%','10分']])}
<p>低流量の比率は各6分枠を判定する閾値です。表の上限は単一の車列を解消する処理に限ります。初期試験で長時間の稼働に負担が偏ったため、渋滞の低流量比率を28%から19%に、一括解消率を18%から29%に調整しました。短い信号待ち等は従来式です。事故や片側通行ごとの専用モデルは追加していません。</p>
<p>予測の基本幅は、残り区間数＋0.18×見込み分数＋1.6×踏切数＋0.5×工事区間kmの平方根を0.87倍し、最低1分で切り上げます。現経路の下側は今の足止めが早く解消する分を差し引きます。上側は踏切で3分、車列で5分、悪化時に6分などの余裕を加えます。別経路も上側に2分を見込みます。これらは試作用の目安で、最短・最長の保証や統計上の信頼区間ではありません。</p>
<p>通常の再通知間隔は12分。動的な車列で2分の滞留見込みが残っていれば1分差、3分以上なら点推定が同じでも検討対象です。維持を選び、停車開始から4分以降に低流量が3分以上続いて悪化し、前の回答から4分以上たっても変更可能なときは同じ車列で1回だけ再提案します。走行費差は現在車両のkm単価で概算。実際の走行費・疲労は従来どおり経過した各分に計上します。</p>
</section><section id="pairs"><h2>04　同じ判断時点からの比較</h2>
<p>シード1〜220、原付と電動自転車、昼・夕方の3,760組の受諾から、最初の交通判断が出た366組を抽出。保存状態を複製して3通り、計1,098走行を比較しました。追加は見送り、調理遅延は待機。選んだ先の道路、経過時間、店舗到着時刻により結果が変わります。</p>
<div class="share"><div style="width:{wins/n:.1%};background:#bafa78">維持 {wins}</div><div style="width:{tie/n:.1%};background:#bcc8d7">同着 {tie}</div><div style="width:{(n-wins-tie)/n:.1%};background:#bca8fc">迂回 {n-wins-tie}</div></div>
{table(['方針','平均分','中央値','ロスの標準偏差','10分以上','残りkm','走行費','身体負担','予測内'],[pair(i,k) for i,k in enumerate(keys)])}
<p>所要時間・距離・走行費・身体負担は判断後から完了まで。交通ロスは1組全体での信号・渋滞・踏切・規制・工事による合計分数、10分以上を大幅遅延としました。予測内は最初に選んだ幅に実績が入った割合です。途中で再変更した場合も含みます。</p>
<p>迂回は大幅な遅れを減らしましたが、{sum(x['turn']['other'] for x in pairs)}組では迂回後12分以内に別の3分以上相当の滞留が発生しました。維持では{sum(x['stay']['retry'] for x in pairs)}組で再判断が出ました。長い道ほど距離と費用の差が広がります。維持が速かったのは{pc(wins,n)}で、時間だけを重視する場合は依然として迂回が強いです。</p>
<p>「予測幅で判断」は両ルートの下限の差×0.4＋上限の差×0.6が、1分＋追加距離1kmあたり2.5分以上なら迂回する比較用の方針です。遅れへの備えと走行距離の両方を評価するための暫定値です。ゲーム内で自動的に推奨する機能ではありません。</p></section>
<section id="study"><h2>05　長期プレイと0.7への影響</h2>
<p>6シード（77123、334455、8812、71601、51211、94183）×4スタイル（昼夜ピーク集中・通し・夕方夜型・クエスト優先）×28暦日。1方針あたり672日、96週です。2バージョン各3方針、延べ4,032日。原付、週間売上目標は75,000円。帰宅時の疲労は各スタイルの平均、日商には休養日を含め、時給は全売上を総稼働時間で割りました。</p>
{table(['0.7.1']+labels,[[h]+[x[i] for x in stats] for i,h in enumerate(head)])}
<p>この標本で稼働時給は「予測幅で判断」が最高、平均配達時間は「常に迂回」が最短、距離は「経路維持」が最短でした。長期試験では次の受信やクエスト進捗まで分かれます。1回の迂回の効果を測るには前節の同一場面の比較が適しています。</p>
<h3>同じ方針でバージョンを比較</h3>
{table(['比較指標','0.7 迂回','0.7.1 迂回','0.7 維持','0.7.1 維持'],summary)}
<p>常に迂回した場合、時給は約1.1%低下、維持では約1.2%上昇。週売上達成は常に迂回で54週から48週に下がりました。影響の大きい箇所は通し稼働やクエスト優先での週ごとのばらつきです。方針により増減方向が違うため、全体の単価や疲労係数は据え置きました。0.7の点予測と新版の範囲予測で比較条件が変わる判断型は、版間の主比較から除きました。</p>
{table(['常に迂回・稼働時給','0.7','0.7.1','週達成数 0.7','同 0.7.1'],[[x['name'],yen(x['hourly']),yen(y['hourly']),x['goalWeeks'],y['goalWeeks']] for x,y in zip(*[r['summary'] for r in runs])])}
<h3>会社別の配達中時給</h3>
{table(['常に迂回','0.7 走行費引き','0.7.1 同左','0.7 売上','0.7.1 売上'],applines)}
<p>会社別は配達中だけの実績で、加算済みボーナスを含みます。走行費引きはその間の燃料などを控除します。受信待ちや帰宅を含む全体の稼働時給との比較には使えません。市場・疲労・生活・イベント・経済評価の各モジュールは0.7と同一です。</p></section>
"""
doc+=f"""<section id="qa"><h2>06　動作検証と残る課題</h2>
<p><b>回帰テストは29スイートすべて合格。</b> 配布HTMLに全モジュールを含み、外部ライブラリや地図配信への依存はありません。0.1〜0.7の配布HTMLは元ファイルとバイト単位で照合しました。旧版のセーブ241件、再開分岐299通りを試験。うち0.7は35件・43分岐です。既存の保存形式7に任意フィールドを加え、新版の保存先を分けています。新版から旧版への逆移行は保証しません。</p>
{table(['領域','確認内容'],[['配車・時間','別会社の同時受諾拒否、同社追加、見送り、期限切れ、1倍・2倍・停止と再開'],['アプリ','全社切替、受信設定、表示だけを変えた150分の状態一致、詳細・実績・保存'],['道路','通行止め、移動中の経路更新、車列の早期解消、再提案、費用・疲労・時刻の維持'],['生活','日跨ぎ、睡眠、予定スキップ、一時帰宅・稼働終了、再出発、強制帰宅'],['既存機能','調理待ち、キャンセル、クエスト期限・終了処理、資産と分析の評価色、過去の試遊']])}
<h3>実ブラウザで確認したこと</h3>
<p>PC用の1280×720表示で、単体HTMLと同じファイルをローカル配信して操作しました。4社の表示、ON / OFF、他社受信、拒否、受諾・配達中の他社閲覧、完了後の4社復帰、再判断中の手動セーブと読込を確認。タブを開き直した後も迂回中の状態が残りました。通常・2倍ともオファーの20秒から18秒への減少は実時間約2秒。停止後の残り秒数は維持されました。</p>
<p>4社の試遊用シングル案件で、見送りの左上は（432, 576）、受諾の左上は（600, 576）で一致。表示単位はCSSピクセルです。最終画面の確認中にブラウザの警告・エラーは観測されませんでした。収録した画面はこのレポートとソース一式に含めています。</p>
<h3>未検証・既知の制約</h3>
<ul><li>人間による視線計測、操作の主観評価、通知音の聞き分け試験は未実施。音は発音処理と模擬Web Audioまで確認しました。</li>
<li>実ブラウザでの検証はローカル配信です。ネットワークを切った状態での端末別の直接起動、Safari・Firefox・各種拡大率、長い店名を含む全組合せは未検証。ブラウザによってローカルファイルの保存領域が異なるため、重要な街はJSONで保管してください。</li>
<li>交通は車列の簡易モデルです。駅や交差点の全車を追跡していません。すでに進入した区間は走り切ります。短い待ちや旧セーブの進行中の固定待ちは従来処理を使います。旧試遊の一部は初日の再現を優先します。</li>
<li>配達中の停止を扱うため、すべての渋滞で再判断が出るわけではありません。迂回先の予測幅に収まらない例が約2割あり、長距離・複数件・調理遅延の影響を分けた校正が次の課題です。</li></ul>
<h3>次の試遊で見てほしい3点</h3><ol><li>会社名を読まなくても着信元が分かり、時給と帰路を同時に比較できるか。</li><li>各社の詳細に、注文を待つ間にもう一度開きたくなる情報があるか。</li><li>期限が迫った時や疲労が強い時に選び方が変わるか。4分後の再提案が役に立つか。</li></ol>
<p><small>検証ログ・再実行手順・全画面画像・0.1〜0.7の保存版は DeliveryTycoon-0.7.1-Source.zip に同梱しています。</small></p>
</section></main><dialog><button>閉じる　×</button><img alt="拡大画像"></dialog>
<script>const d=document.querySelector('dialog');document.querySelectorAll('figure a').forEach(a=>a.onclick=e=>{{if(!d.showModal)return;e.preventDefault();d.querySelector('img').src=a.querySelector('img').src;d.showModal()}});d.onclick=()=>d.close()</script></html>"""
(root/'dist/Report.html').write_text(doc)
print(n,stats)
