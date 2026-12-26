# python3 tests/report7.py   /   reconstruct the offline comparison from the bundled logs
import math, json, base64, statistics as st, collections as co
from pathlib import Path
from html import escape
root=Path(__file__).resolve().parents[1]
logs=root/'tests/results'
def load(f): return json.loads((logs/f).read_text())
ds=[load('study%d-56.json'%v) for v in (6,7)]
def m(x):return st.mean(x) if x else 0
def q(x,p=.5):return sorted(x)[max(0,math.ceil(len(x)*p)-1)] if x else 0
def fmt(v):return f'{v:,.0f}'
def pct(x):return f'{100*m(x):.1f}%' if x else '—'
def dist(a):return ' / '.join(fmt(q(a,k)) for k in [.1,.5,.9])
def clock(v):return '%02d:%02d'%(v//60,v%60)
def ratio(x,y):return f'{x}/{y} ・ {100*x/y:.0f}%' if y else '—'
def average(a):return f'{m(a):.2f}'
def time(d):return {k:v['work'] for k,v in d['bands'].items()}
def groups(rows,i):
 g=co.defaultdict(list)
 for r in rows:g[r[i]].append(r)
 return g
def rowby(d,name):return [r for r in d['records'] if r[0]==name]
def measure(d):
 days=co.defaultdict(list)
 for seed,day,t,surge,f,p,label in d['observed']:
  if day<56:days[seed,day].append((t,surge,f,p,label))
 strength={}
 fails=[[],[]]
 for k,day in days.items():
  indices=[]
  for i,(a,b) in enumerate([(660,840),(1020,1260)]):
   vals=[(f,p) for t,_,f,p,_ in day if a<=t<b]
   if len(vals)==(b-a)//10:
    fails[i].append(m([f for f,p in vals])<.15)
    indices.extend(f*p for f,p in vals)
  if len(indices)==42:strength[k]=m(indices)
 duration=[];close=[];count=0;reopen=0
 for seed in d['seeds']:
  run=0
  for day in range(56):
   for t,on,*_ in days[seed,day]:
    if on:run+=10
    elif run:duration.append(run);run=0
   if day==55:continue
   night=[(t,f) for t,_,f,*_ in days[seed,day] if t>=1200]+[(1440+t,f) for t,_,f,*_ in days[seed,day+1] if t<240]
   if len(night)!=48:continue
   count+=1
   for j in range(len(night)-5):
    if max(f for t,f in night[j:j+6])<.06:
     close.append(night[j][0]);reopen+=any(f>=.15 for t,f in night[j+6:]);break
  if run:duration.append(run)
 return strength,fails,duration,close,count,reopen
stats=[measure(d) for d in ds]
pool=[x for s,*_ in stats for x in s.values()]
low,high=q(pool,.25),q(pool,.75)
def classify(d,s,fn):
 rows=[x for x in rowby(d,'通し稼働') if x[3] and (x[1],x[2]) in s and fn(s[x[1],x[2]])]
 return [len(rows),fmt(m([x[4] for x in rows])),dist([x[4] for x in rows]),pct([x[4]>=13000 for x in rows]),pct([0<x[8]<=360 for x in rows]),pct([0<x[8]<=420 for x in rows]),str(q([x[8] for x in rows if x[8]]))+'分']
def bands(d):
 out=[]
 for b in ['早朝','朝ピーク','昼ピーク','アイドルタイム','夜ピーク','夜間','深夜']:
  x=d['bands'][b];p=[r for r in d['prices'] if r[0]==b];w=[r[2] for r in p]
  out.append([b,len(p),round(len(p)*60/x['idle'],2),dist([r[1] for r in p]),pct([r[3] for r in p]),str(q(w))+' / '+str(q(w,.9)),pct([k>=20 for k in w]),fmt(x['gross']*60/x['work'])])
 return out
def cooking(d):
 c=[]
 for b in [x[0] for x in bands(d)]+['全時間']:
  w=[r[1] for r in d['picks'] if b=='全時間' or r[0]==b]
  c.append([b,len(w),pct([k>0 for k in w]),pct([k==0 for k in w]),average(w),q(w),q(w,.9),pct([k>=10 for k in w])])
 return c
def districts(d):
 out=co.defaultdict(lambda:[0,0])
 for a in d['apps']['byApp']:
  for z,k in a['byZone'].items():
   out[z][0]+=k['gross']-k['fuel'];out[z][1]+=k['minutes']
 return {z:[round(n/60,1),fmt(v*60/n) if n else '—'] for z,(v,n) in out.items()}
def weeks(d,name):
 a=groups(rowby(d,name),1)
 return [sum(x[4] for x in v[i:i+7]) for v in a.values() for i in range(0,56,7)]
def market(d,vals):
 s,f,u,c,n,r=vals
 return [pct(f[0]),pct(f[1]),len(u),f'{len(u)/168:.2f}',str(q(u))+' / '+str(q(u,.9)),ratio(len(c),n),' / '.join(clock(q(c,k)) for k in [.1,.5,.9]),ratio(r,len(c))]
def strategy(d):
 out=[]
 for r in d['summary']:
  a=rowby(d,r['name']);t=sum(x[3] for x in a)/180
  out.append([r['name'],fmt(r['hourly']),fmt(r['gross']),f'{t:.1f}',fmt(r['net']),fmt(r['week']),round(r['dailyPct'],1),str(r['goalWeeks'])+'/24',round(r['weeklyPct'],1),r['sat']])
 return out
def schedule(d):
 out=[]
 for r in d['summary']:
  a=[x for x in rowby(d,r['name']) if x[3]];ends=sum(v['early'] for v in d['runs'] if v['name']==r['name'])
  out.append([r['name'],fmt(m([v[4] for v in a])),dist([v[4] for v in a]),str(q([v[8] for v in a if v[8]])) if r['goalDays'] else '—',round(r['longPct'],1),round(r['forcedPct'],1),ratio(ends,r['sessions']) if r['name'] in ('好調日重視','早期撤退') else '—',f'{m([x[9] for x in a]):+.1f}'])
 return out
def life(d):
 return [[r['name'],round((168-r['days'])/3,1),r['breakMinutesPerDay'],r['sleepHours'],str(r['returnBody'])+' / '+str(r['returnMind']),str(r['wakeBody'])+' / '+str(r['wakeMind']),r['wakeDebt'],r['wakeSleepy'],r['sat']] for r in d['summary']]
def short(d):
 x=[v for v in d['prices'] if v[5]<=2];return [len(x),pct([v[5]<=2 for v in d['prices']]),q([v[6] for v in x]),round(sum(r['count'] for r in d['summary'])*60/sum(r[3] for r in d['records']),2),pct([v[3] for v in d['prices']]),dist([v[1] for v in d['prices']])]
def storeList(d):
 return {k:[len(a),average([v[1] for v in a])] for k,a in groups(d['picks'],2).items() if len(a)>=100}
if __name__=='__main__':
 for d,s in zip(ds,stats):
  print('index',low,high,market(d,s),short(d),len(d['prices']))
  for fn in [lambda y:y<=low,lambda y:y>=high]:print(classify(d,s[0],fn))
  print([r[-1] for r in bands(d)])
  print('off',bands(d)[3],cooking(d)[3])
  print('preset', [sum(x>=g for x in weeks(d,r['name'])) for r,g in zip(d['summary'],[50000,65000,108000,50000,57500,30000])])
  print('time',schedule(d)[2],schedule(d)[7])

parts=[]
add=parts.append
def p(s):add('<p>'+s+'</p>')
def h(n,name):add(f'<h2 id="s{n}"><span>{n:02}</span>{name}</h2>')
def sub(s):add('<h3>'+s+'</h3>')
def note(s):add('<aside>'+s+'</aside>')
def tab(head,rows,css=''):
 add('<div class="table"><table class="'+css+'"><thead><tr>'+''.join('<th>'+s+'</th>' for s in head.split('|'))+'</tr></thead><tbody>')
 for row in rows:
  assert len(row)==len(head.split('|')),(head,row)
  add('<tr>'+''.join('<td>'+escape(str(x))+'</td>' for x in row)+'</tr>')
 add('</tbody></table></div>')
def pair(head,fn):
 tab('版|'+head,[[f'0.{d["version"]}',*r] for d in ds[::-1] for r in fn(d)])
def fig(no,title):
 f='compare-06' if not no else 'capture-'+str(no)
 src=base64.b64encode((root/('screens/'+f+'.jpg')).read_bytes()).decode()
 add(f'<figure><img loading="lazy" src="data:image/jpeg;base64,{src}" alt="{title}" width="1280" height="720"><figcaption>{title}</figcaption></figure>')
def gallery(rows):
 add('<div class="gallery">')
 for r in rows:fig(*r)
 add('</div>')
add("""<!doctype html><html lang="ja"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>DELIVERY TYCOON 0.7 ｜ 試遊ガイド・評価基準・比較検証</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:65px}body{margin:auto;background:#0e1823;color:#e9f1f9;font:15px/1.85 -apple-system,BlinkMacSystemFont,'Hiragino Sans','Yu Gothic',sans-serif;font-variant-numeric:tabular-nums}
main,header,nav div{width:min(1170px,92%);margin:auto}header{padding:52px 0 22px}
strong,header em,aside b{color:#b3f864;font-style:normal}
h1{font-size:clamp(31px,5vw,64px);line-height:1.16;letter-spacing:-.04em; margin:12px 0}
header small,footer{letter-spacing:.11em;font-weight:650;color:#a0b4c7}h2{margin:58px 0 16px;padding-top:12px;border-top:1px solid #436078;font-size:25px;line-height:1.45}
h2 span{font:700 14px ui-monospace,monospace;padding-right:14px;color:#adf75e}h3{font-size:18px;margin:30px 0 6px}
nav{position:sticky;top:0;background:#101c29f7;border-block:1px solid #2f4355;z-index:2}nav div{display:flex;overflow:auto;gap:28px;padding:10px 0}a{color:#d0e4f8;text-decoration:none;white-space:nowrap}a:hover{color:#b3f864}
p,figcaption{max-width:88ch;color:#c7d7e7}p{margin:8px 0 14px}
aside{border-left:3px solid #aaf669;background:#162a34;padding:15px 22px;margin:20px 0}figure{margin:20px 0 5px}
img{display:block;width:100%;height:auto;border-radius:10px;border:1px solid #32475d}figcaption{font-size:13px;margin-top:6px}
.gallery,.summary{display:grid;grid-template-columns:1fr 1fr;gap:18px}.summary{grid-template-columns:repeat(3,1fr);margin:16px 0}.summary div{background:#19293a;border-radius:10px;padding:16px 22px}
.summary b{font-size:26px;display:block;color:#adef71} .table{overflow:auto;margin:14px 0 22px;border:1px solid #324558;border-radius:9px}
table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.6;background:#142232}th,td{padding:10px 12px;border-bottom:1px solid #29394a;text-align:right;white-space:nowrap}th{background:#21334a;color:#d2e5f7}td:first-child,th:first-child{text-align:left;font-weight:650}tbody tr:hover{background:#203c4a}
.guide td,.guide th{text-align:left;white-space:normal}.guide td:first-child{width:20%;min-width:108px}.colors td:nth-child(2),.colors th:nth-child(2){color:#60e1ac}.colors td:nth-child(3),.colors th:nth-child(3){color:#f3bc6a}.colors td:nth-child(4),.colors th:nth-child(4){color:#ff8987}
footer{padding:45px 0 60px;font-size:12px}summary{cursor:pointer;color:#b6deff;padding:7px 0}details{margin-top:12px}
@media(max-width:850px){.gallery,.summary{grid-template-columns:1fr}.summary{gap:6px}.summary b{font-size:19px}.summary div{padding:9px 15px}}
@media print{nav{display:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}body{zoom:.72}.table{overflow:visible}th,td{padding:6px;font-size:11px}tr,figure,aside{break-inside:avoid}h2,h3{break-after:avoid}}
</style><header><small>青凪市　/　PROTOTYPE 0.7　　PLAYTEST NOTES</small><h1>DELIVERY <em>TYCOON</em></h1>
<p>試遊ガイド・評価基準・0.6との比較　｜　Living Rhythm &amp; Market Balance</p></header>
<nav><div><a href="#s1">遊び方</a><a href="#s2">色と判定</a><a href="#s3">生活と操作</a><a href="#s4">戦略比較</a><a href="#s5">相場</a><a href="#s6">店舗</a><a href="#s7">検証</a><a href="#s8">次の試遊</a></div></nav><main>
<div class="summary"><div>夕方の売上時給　待機 → 移動<b>1,619 → 1,880円</b>同じ16時半〜22時の比較</div><div>アイドルタイムの調理待ち<b>44.0 → 20.9%</b>受け渡しの1分を除く</div><div>週75,000円達成　通し稼働<b>24/24 → 22/24週</b>3シード × 8週間</div></div>""")
p('夕方の注文が止まったら、次の地区の受信率と移動時間を見比べてください。今回の試験では夕方の稼働枠を延ばさず、待機場所を見直すだけで週平均の売上が8,525円増えました。移動先の需要が読める今のルールでは、地域移動が強すぎる可能性も残ります。')
h(1,'まず試すなら、夕方の一日と40日目の家計')
p('配布用HTMLをダウンロードし、PCのブラウザで開くとオフラインで動作します。新規開始は稼働スタイル、目標、GO EATSの参加コースまたは不参加を選択。既存記録は右上「設定・セーブ」からJSONに書き出し、0.7で読み込めます。試遊に切り替えると自動保存が切り替わるため、通常プレイは先に別スロットに保存してください。')
tab('場面|試すこと',[
['A　好調日','桜凪町 18:10。日商6,000円に向け、次の短距離を待つか高額案件を受けるか。'],
['B　不調日','16:40。約21分静かな初期条件。別の地区へ動く前に帰路と移動時間を比較。'],
['C　夕方・夜型','10:30から予定に進み、途中の募集を確認して16:30に出発。'],
['D　オフピーク','15:00の配達。到着時に完成済みの注文と受取履歴を確認。'],
['E　二部制','途中帰宅で食事と休憩を済ませ、17:30に再出発。昼の売上はそのまま。'],
['F　2倍速','目標達成を見届け、帰宅後にもう一度出発。日次効果の再付与はありません。'],
['G　期限','雨の募集は残り42分。次の段階の追加額と最大累計を確認。'],
['H　週間戦略','月曜日から日商13,000円・週75,000円に挑戦。休養日は任意。'],
['I　40日目','「資産・収支」で月の自由予算を500円に設定して「基準を保存」。稼働分析 → 今月 → 働き方の振り返りで比較。']], 'guide')
p('試遊は画面右下の「試遊」または初回の「試遊シナリオ」から。上段の0.7用を選びます。Iは自動試遊に貯金移動と比較基準を設定した記録です。固定した試遊の展開は通常プレイには強制されません。')
fig(6,'試遊A　別店ダブル1,208円、21分。推定案件時給は3,451円、走行費引きは3,392円。次の受信待ちや帰路は別に判断します。')
h(2,'資産・収支と稼働分析の色を読む')
p('0.7では重要な数値、目標の進捗、売上棒グラフに評価を付けました。✓・△・!・＝・点と短い説明を併記します。ブランド色は会社の識別に限り、隣の時給を独立して評価します。通常と比較待ちは白灰色（#E3EDF7）。色の境界は表示用の四捨五入前に判定します。')
tab('指標|緑 #60E1AC|橙 #F3BC6A|赤 #FF8987|比較と中立の条件',[
['金融資産の増減・収支','プラス','—','マイナス','ゼロ、稼働なしは中立。現金＋貯金。車両の売却価値を含まず、今月の増減と収支は同額。'],
['前週比・前月比','収支が改善','—','収支が減少','週7日・月28日。昨日までの確定日数を前期の同じ日数と比較。稼働のない期、同額、比較日なしは中立。'],
['売上・貯蓄目標','100%以上','100%未満','—','売上は日・週・月、貯蓄は貯金残高。目標なし、売上の未稼働日は中立。週の残額も表示。'],
['月の自由予算','使用率85%未満','85〜100%','100%超','趣味と購入のみ。予算0は中立。必要経費・食事・休養は対象外。'],
['平均売上時給・目標あり','目標以上','70%以上100%未満','70%未満','待機と帰路を含む。60分かつ3件以上。実質時給は別掲。'],
['平均時給・目標なし／地区・時間帯・会社','基準の110%以上','70%以上90%未満','70%未満','90%以上110%未満は平常。両側とも60分・3件以上。平均は直前最大28日、表は同じ表の他行を時間で加重。'],
['調理待ち','1分以上短縮','1分以上延長','3分以上延長','受渡し1分を除く訪問平均。両側5訪問以上。期間は直前最大28日、店舗は他店と比較。'],
['空車移動率','5ポイント以上減','5ポイント以上増','15ポイント以上増','未受諾の移動・帰宅距離 ÷ 走行距離。直前最大28日と比較し両側10km以上。旧版で距離内訳がない場合は中立。'],
['心身の負担／時','2pt以上減','2pt以上増','5pt以上増','身体・精神の疲労増加量の合計を1時間に換算。直前最大28日と比較し両側60分以上。'],
['生活満足度','3pt以上上昇','3pt以上低下','10pt以上低下','期首直前との比較。開始前記録がなければ中立。'],
['予定との差／稼働日','—','平均30分以上延長','平均90分以上延長','実績からその時点までの予定分を引いた平均。期間合計と枠外の稼働も併記。自由設定で予定なし、休養日、短縮は中立。']], 'guide colors')
note('赤と橙の条件に同時に該当すると赤を優先します。全条件が外れる場合、比較元や標本が不足する場合は中立です。小さな振れと単発案件で優劣が決まらないよう、平均の差に幅と最低件数を設けました。いずれも試遊向けの暫定値です。')
p('固定費や食事は実際の収支には入ります。個別の生活費や休養は採点しません。積立の振替は金融資産を変えません。貯蓄目標・予算・時給目標は「資産・収支」で0にすると解除され、変更しても取引・報酬・乱数・過去の台帳は変わりません。金額評価の設定と、モチベーションに関係する本来の売上目標は別々です。')
gallery([(1,'試遊I　自由予算を500円に変更。600円使用で120%・100円超過。'),(2,'今月の売上。緑はその日の目標達成、橙は途中経過。')])
fig(9,'予定より1稼働日平均10.2分長く、合計92分延長。枠外の208分には日中に休んで時間をずらした分も含まれます。')
fig(3,'会社の左端はブランド色。配達時給は受諾から完了までで計算します。地区・時間帯別は受取地点・時刻に売上を付け、分母は実際にいた場所・時間です。')

h(3,'生活のリズムと判断のタイミング')
tab('選択|0.7の動き',[
['稼働スタイル','朝型、昼夜ピーク集中、通し、夕方・夜、深夜、生活優先、自由設定。選択時に稼働枠と長短を表示し、初回の起床・前夜の睡眠を反映。開始後の変更では売上目標を保ちます。'],
['予定まで進む','自宅の「稼働予定までスキップ」で次の開始枠へ。二部制の休憩、日跨ぎ、曜日ごとの指定を参照。予定がないときは次のピークを目安にします。'],
['途中の判断','通常と同じ1分刻みで空腹・眠気・疲労・天気・相場・日付・支出を更新。新着募集、週の更新、雨の開始・終了や強雨化、空腹80・眠気85到達で中断。もう一度押して再開。食事・睡眠・出発は自動で選びません。'],
['帰宅と終了','目標未達は一時帰宅を基本に、食事＋休憩70分、仮眠、自由時間、再出発を提案。達成後は振り返り・入浴・就寝が中心。未達でも終了、達成後でも再出発可能。暦日の売上、稼働時間、蓄積疲労は帰宅でリセットされません。'],
['予定外の稼働','天候や単価、週の遅れを手掛かりに自由に変更できます。終了枠が近づくと帰路や目標に応じて短距離や帰宅を提案。時刻だけで稼働を打ち切りません。'],
['オファー','上部と地図中央に同期した時刻とピーク区分。推定案件時給は提示額×60÷推定分（四捨五入）。追加は増分で計算。走行費引きの時給と区別し、配達中は同一社の追加だけを受諾可能。'],
['通知・速度','通常1分＝実時間0.42秒、2倍は0.21秒。受信中は街を止め、受諾期限は両速度で実時間20秒、対応端末は＋5秒。Spaceで停止中は期限も停止。標準の配達後の余白は通常2.3秒、2倍3.5秒。Sで省略可能。'],
['操作','Aで受諾、Rで見送り、Sで次の判断まで進行。調理の再判断、迂回、疲労限界などに対応。目標・募集・高騰・天候などの情報だけでは標準設定の通常進行を止めません。個別停止設定やスキップ時の中断は別扱いです。'],
['クエスト','残り時間・終了時刻・あと何件でいくら追加か・獲得済み・最大累計を分けて表示。臨時残り60分、週間残り6時間を目安に強調。達成と期限終了は新着から外し、臨時募集の詳細は直近32件の枠内で履歴に残します。累計支払と日々の実績は別に保持。']
], 'guide')
gallery([(4,'夕方・夜型の起床。次の出発を自分で選べます。'),(10,'目標達成後の自宅。終了を取り消して再出発できます。'),(7,'募集の残り42分と追加報酬。'),(8,'2倍速で日商目標を超過。次の判断と達成の記録。')])
h(4,'同じ目標で10通りの働き方を比較')
p('0.6は長い稼働枠で受信を積み重ねると、地区の不調を挽回しやすい設計でした。0.7では数日続く需給の偏り、食事ピークの不発、地区ごとの終息を加えました。固定の通し稼働は週75,000円の達成が100%から91.7%に下がりました。一方、積極移動では依然100%。長時間に地域移動を組み合わせる戦略が強く残っています。')
p('比較は各版3シード（77123・334455・8812）×56日×10戦略、計3,360暦日。初期は50cc原付、現金50,000円＋貯金20,000円。日13,000円・週75,000円・月300,000円を全戦略に固定。約束した各曜日の稼働枠は両版で共通です。初日は比較用の11時開始。日付と収支は0時区切りで、各14日ごとにセーブを経由します。')
note('金額・時間は1シード56日分の平均、売上時給は全シードの合計売上÷合計稼働時間。手当を含み、待機・移動・帰宅を含めます。資産純増は購入・生活費・稼働経費等を引いた差額。日次は稼働暦日、週次は24週が分母です。後続の比較表では新版を先に掲載しています。')
pair('戦略|時給 円|売上 円|稼働 h|資産純増 円|週平均 円|日達成 %|達成週|週達成 %|満足度',strategy)
sub('稼働した日ごとのばらつき')
p('分布は小さい順の10%点・中央値・90%点です。到達分は日次達成日に限った中央値。予定差は稼働日の実稼働分から実験枠の長さを引いた平均で、日跨ぎは暦日に分割されます。ゲーム画面の経過済み予定とは集計範囲が異なります。強制は帰路で限界になった分を含む終了セッション比。早期撤退は明示的な低時給判定がある2戦略での発動比です。')
pair('戦略|日平均 円|日商の分布 円|到達分|10h以上 %|強制 %|早期撤退|予定差 分',schedule)
sub('休養と翌日の負担')
p('完全休養日は稼働0分の確定暦日。深夜稼働は翌日も稼働日になる点に注意。休憩は稼働日あたりのセッション内休憩・仮眠、睡眠は暦日あたりの睡眠時間です。帰宅時と起床時は身体／精神疲労。翌朝の蓄積疲労と満足度も0～100のゲーム内指標です。')
pair('戦略|休養日|休憩 分|睡眠 h|帰宅 身／精|起床 身／精|起床時蓄積|起床時眠気|満足度',life)
p('主試験の通しは10:30〜21:30、朝型は06:30〜14:00、二部制は11〜14時と17:30〜21:30、夕方は16:30〜22時、深夜は20時〜翌03:30、生活優先は昼と夕方の計325分。各方針は選別基準・休み・クエストを含む一式で比較しています。生活優先は週2休、好調日重視は固定休なし、その他は週1休の設定。主試験用の枠は新規プレイの初期予定と同一ではありません。')
p('早期撤退は稼働105分以上で時給1,350円未満かつ枠が90分以上残ると帰宅。好調日重視も同じ基準で、さらに出発時の相場を見て見送り・延長します。積極移動は10分無音かつ残り45分以上で、単価倍率÷（15分＋移動分＋受信待ち期待分）が現在地より15%超有利な地区を探します。将来の高騰終了時刻は使いません。')
sub('初期目標と、移動するかどうかの追加試験')
variants=load('study7-56variants.json')
light=load('study7-56light.json')
even=load('study7-56evening.json')
final=load('study7-56final.json')
def alt(d):
 return [[r['name'],fmt(r['goals'][1]),fmt(r['week']),str(r['goalWeeks'])+'/24',fmt(r['hourly']),r['hoursPerDay'],fmt(r['net']),r['sat']] for r in d['summary']]
tab('0.7の方針|週目標 円|週平均 円|達成週|時給 円|稼働日 h|56日純増 円|満足度',alt(variants)+alt(light)+alt(even)+alt(final))
p('追加14条件は各3シード×56日で2,352暦日。二部制は同じ選別・同じ時間枠で週65,000円を16週から23週、夕方も週50,000円を16週から23週達成しました。夕方の待機は1日110.6分から72.9分に短縮。プレイヤーが相場を見て移動できる余地があります。')
p('通し型は旧初期値108,000円に届く週が共通目標の記録を再集計すると2/24週でした。週売上中央値90,136円を目安に、新規選択時の日次を15,000円、週90,000円、月360,000円へ調整。変更後の専用試験で12/24週達成。7.5万円の共通試験とは別条件です。')
p('生活優先は週2日の休みと趣味を確保したまま、昼3時間では56日で平均58,133円の赤字。昼4時間、夜3時間45分、夜4時間でも固定費を含めると平均赤字でした。17:15〜21:45を提案し、目標は6,000円／30,000円／120,000円を維持。最終2行は新しい生活予定の効果を含む再試験です。平均7,476円の黒字でも急な出費には弱く、週目標を超えても貯蓄が増えるとは限りません。')
h(5,'市場の好不調と高単価タイム')
p('地区ごとの日況に、4日単位で偏り得る注文量と競合の変化を重ねます。不調側38%の区間では注文係数0.65、競合1.41を基準にします。特定地区の競合0.84、夕食の需要補正1.13、食事時以外の受信補正0.60、夜間の都心回復係数0.58を組み合わせ、すべての地区を同時に同率で下げない設計です。市場日の切替は4時、会計は0時。初日の正午前は導入を安定させるため新しい日況補正を抑えます。')
p('曜日・祝日、雨、営業店舗、突発的な需要、配達員供給、注文滞留、会社の手当は別々に作用します。観測機会と単価は同一ではありません。高効率印は走行費引き390円以上、次の受信の弱さも見込んだ時給3,000円以上、6km以上ならさらに133円/km以上です。')
pair('時間帯|通常受信数|待機1hの受信|提示額の分布 円|高効率|無音 中央/90% 分|20分以上|稼働時給 円',bands)
p('追加依頼は受信数から除外。待機1hの受信はオンライン移動を含む待機分で換算。無音は受信した依頼の直前待ちで、無受信のまま帰宅した時間は分布に含みません。時給にはその時間帯に精算された報酬・手当とその時間帯での稼働分を使います。境界をまたぐ案件や短い時間帯ではずれます。')
sub('桜凪町で観測した街の変化')
tab('版|昼不発|夜不発|高騰回数|回/日|継続 中央/90% 分|終息を観測|終息時刻の分布|終息後の回復',[[f'0.{d["version"]}',*market(d,s)] for d,s in zip(ds,stats)])
p('通し型の桜凪町を10分ごとに観測。11〜14時、17〜21時で平均受信率が毎分15%未満の窓を不発としました。高騰はゲームの高騰判定が連続する観測を1回として概算。終息は20時〜翌4時の受信率が6回連続で毎分6%未満となる最初の時刻。後で15%以上に戻れば回復。終息は永久に注文が消える意味ではなく、24時以降は翌日です。これらは調査用の定義で、ゲーム内で予告しません。')
r=[]
for d,(index,*_) in zip(ds,stats):
 for lab,fn in [('好調',lambda v:v>=high),('中間',lambda v:low<v<high),('不調',lambda v:v<=low)]:
  r.append([f'0.{d["version"]}',lab,*classify(d,index,fn)])
tab('版|区分|稼働日|日平均 円|日商の分布 円|達成|6h以内|7h以内|達成時の中央値',r)
p(f'好不調は昼夜42回の「受信率×単価倍率」の平均を両版まとめて事後分類。上位25%（{high:.3f}以上）と下位25%（{low:.3f}以下）です。桜凪町を起点にした通し稼働のある日が対象で、移動先全体の指標ではありません。新版で好調日も6時間以内に13,000円へ達したのは17.9%。短時間の成功機会はまだ控えめです。')
sub('4社と地区の比較')
pair('サービス|通常受信|構成比|平均提示 円|平均km|2km以下|6km以上|配達時給 円|燃料引き 円',lambda d:[[a['name'],a['offers'],f"{a['offers']/len(d['prices']):.1%}",fmt(a['fares']['mean']),a['km']['mean'],a['nearPct'],a['farPct'],fmt(a['hourlyTotal']),fmt(a['hourlyAfterFuel'])] for a in d['apps']['byApp']])
z0,z1=map(districts,ds)
tab('受諾開始地区|0.6 配達 h|0.6 円/時|0.7 配達 h|0.7 円/時',[[z,*z0.get(z,['—','—']),*z1.get(z,['—','—'])] for z in sorted(set(z0)|set(z1))])
p('会社・地区別は受諾から完了までを最初の案件にまとめ、追加と手当を含めます。地区別時給は燃料を引き、待機・空車移動・帰宅は除外。地区欄は受諾開始位置で、ゲーム内の受取地点別表とは定義が異なります。2km以下・6km以上は提示件数に占める割合（%）。')

h(6,'調理待ちが減ると、収益はどう変わるか')
p('0.6の店頭では移動中の調理進行が74%で、閑散時でも注文をもらう前の進行分がありませんでした。0.7は昼・夜の山を外れ、混雑や突発需要がなければ受諾時点で最大1〜3分進んだ状態とし、落ち着いた店では移動を丸ごと調理に充てます。到着時の準備率の基準は0.665から0.86、遅延は0.13から0.035、深刻な遅延は0.024から0.007。実際の率は店舗、需要、追加注文、直前の事故などで変化します。')
p('訪問は受取が完了した店頭の工程単位です。必須の受け渡し1分を除き、問い合わせや途中の延長を含む実績を集計。10分以上を長待ちとしました。画面の累計店頭時間と平均調理待ちにもこの違いを明記しました。')
pair('到着時間帯|訪問|待ちあり|待ちなし|平均 分|中央値|90%点|長待ち',cooking)
sub('受諾から到着までと、店ごとの差')
def travel(d):
 out=[]
 for tag,lo,hi in [('0〜2分',0,3),('3〜5分',3,6),('6〜9分',6,10),('10分以上',10,9999)]:
  a=[x[1] for x in d['picks'] if x[0]=='アイドルタイム' and lo<=x[3]<hi]
  out.append([tag,len(a),pct([v==0 for v in a]),average(a),q(a,.9)])
 return out
pair('アイドル時の到着まで|訪問|すぐ受取|待ち平均 分|90%点',travel)
a,b=map(storeList,ds)
keys=sorted(set(a)&set(b),key=lambda k:(float(b[k][1]),k))
tab('店名|0.6 訪問|平均 分|0.7 訪問|平均 分',[[k,*a[k],*b[k]] for k in keys[:3]+keys[-3:]])
p('両版100訪問以上の店から0.7で待ちの短い3店・長い3店を抜粋。到着までには複数件の別の立ち寄りも含みます。店舗の因果関係を断定できないため、別途、同じ調理内容で移動時間だけを変えたテストを実施しました。自動方針は待機または問い合わせのためキャンセルは両版0%。人がキャンセルする割合は未計測です。取消時の支払い・重複防止は個別テストで確認しました。')
sub('短距離と市場の相互作用')
tab('版|2km以下の受信|構成比|短距離推定 中央分|全配達完了/稼働h|高効率|全提示額の分布 円',[[f'0.{d["version"]}',*short(d)] for d in ds])
p('待ち時間が短くなっても、アイドル時の稼働時給は1,564円から1,209円に低下しました。0.7の昼は1,802円、夜ピークは1,864円です。2km以下の推定時間は短くなりましたが、全体の完了件数は毎時2.85件から2.44件に減少。単価中央値は560円から563円とほぼ同じで、受信の少なさが主な制約です。市場・調理・疲労を合わせた新版の比較で、調理だけの時給効果は分離していません。')
h(7,'動作確認と0.6からの画面比較')
p('ソースと単体HTMLの一致、外部参照の有無を検査し、28組の回帰テストを通過。0.1〜0.6の各エンジンで生成したセーブは順に32・35・38・33・33・35件、合計206件。再開と再試行は256経路です。本人の実セーブの全組合せや破損ファイルの復元は保証しません。旧形式に存在しない履歴は推定で埋めず、中立や比較待ちとします。')
tab('実ブラウザの場面|1280×720で確認した結果',[
['夕方型の一日','試遊Cで10:30起床。15:00と15:45の募集で中断して16:30に到着。17:45にNEXの292円を受諾。店舗確認で見込み6〜9分から1〜3分になり、17:56に配達完了。'],
['帰宅・精算','17:59に一時帰宅。292円・1件・1時間29分で「今日は終了」。02:15就寝、翌10:30起床。日次0円・週292円・所持金44,337円。手動保存後に別シナリオを挟んで復元。'],
['分割と再出発','試遊Eの食事＋休憩、17:30再出発で2,449円・4件を維持。Fは2倍速で109%達成後に次の受信。直帰で終了画面を提示し、再出発後も1,308円・2件。'],
['相場・時計・期限','Aで18:11に単価×1.50、Bで16:40に×0.67から最初の受信まで21分。Gは19:48に残り42分。20:48には新着が3→2件、20:30終了の雨募集は履歴へ。'],
['視覚評価','試遊Iで自由予算の変更・期間切替・会社別と地域別表示を確認。期間合計＋92分を「予定内」と読めた箇所は稼働日平均＋10.2分と合計の併記に修正し再確認。']], 'guide')
gallery([(0,'0.6　左に配達アプリ、右に市況、下に時間操作と案件。'),(6,'0.7　同じ配置に中央時計と推定案件時給を追加。カード幅に余裕を持たせました。')])
p('実ブラウザは配布HTMLと同じ内容をローカル配信して確認しました。後続の通し目標・生活優先の初期値は自動試験で検証。実際のファイル直開きでのブラウザごとの保存制約、他解像度・他OSでの表示、人の視線計測や楽しさの主観評価は未検証です。')
tempo=load('tempo7.json')['out']
tab('版|速度|通常依頼|停止等|判断時間切れ|次の受信 中央秒|全行程 秒',[[f'0.{a["version"]}',str(a['n'])+'×',a['ordered'],a['stops'],a['expired'],a['median']/1000,a['totalSec']] for a in tempo])
p('上表は別途行った模擬時計検証です。初週月曜の11時から19時以降の待機で帰宅。乱数77123、入力ごとに2秒を置き、停止回数には調理や迂回の判断も含みます。同じ版の通常／2倍で売上・距離・経費・心身の進行は一致。版間は受信数が違うので、実時間短縮を操作の改善だけに帰することはできません。')
h(8,'残る課題と次回の試遊')
p('連続稼働の負担係数を2.2→2.1、長時間分を4.25→3.9、休憩の緩和係数を0.15→0.23、睡眠の回復係数を1.95→2.15に調整しました。長時間の満足度負担は0.47→0.54です。従来から限界帰宅が多く、休養を選ぶ余地を残すためです。共通目標の通し型では起床時の蓄積疲労は67.8→60.8ですが、精神疲労は59.5→67.1へ悪化しました。待機の長さや連勤と合わせて再検証が必要です。')
note('<b>次に確認したい3点</b><br>① Cで同じ夕方に、待つ日と移動する日を比べてください。受信率だけで移動先が決まりすぎませんか。<br>② Eで昼の売上を残して休み、夜の延長が翌朝にどう響くか見てください。<br>③ Iで目標時給を変えたとき、案件時給・売上時給・会社ごとの配達時給の違いが読み取れますか。')
p('早朝と深夜の収益低下、積極移動の強さ、早期撤退条件の厳しさ、通し型の高い強制帰宅率が課題です。特に週75,000円固定では夕方型が両版0/24週で、短時間型の設定目標とは分けて考える必要があります。自動試験は3シード・原付中心で、各週は独立試行ではありません。成績はこの条件下の実測です。短い期間だけを使った将来予測には向きません。')
p('0.7では都市拡大、車種・新会社の大量追加、税社会保険の詳細化、住宅購入、手動運転、3D化は保留しました。ソース一式には旧6版の比較用HTML、試遊セーブ、検証コードと生データを収録しています。')
add('<footer>DELIVERY TYCOON　/　AONAGI　　0.7　・　2026.12.16</footer></main></html>')
if __name__=='__main__':
 path=root/'DeliveryTycoon-0.7-Report.html'
 path.write_text(''.join(parts),encoding='utf8')
 print(path.name,path.stat().st_size)
