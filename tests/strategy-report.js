'use strict';
// node tests/strategy-report.js after benchmark.js and strategy-zones.js.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'results');
const read=file=>JSON.parse(fs.readFileSync(path.join(dir,file+'.json'),'utf8'));
const comparison=read('comparison'),study=read('strategies'),zones=read('strategy-zones');
const relocation=read('night-relocation'),long=read('364days-night'),vehicles=read('vehicles');
const {policies}=study;
const lines=[];
function para(text){lines.push(text,'')}
function table(headers,rows){
  const line=a=>'| '+a.join(' | ')+' |';
  lines.push(line(headers),line(headers.map((_,i)=>i===0?'---':'---:')));
  for(const row of rows){assert.equal(row.length,headers.length);lines.push(line(row))}
  lines.push('');
}
const yen=n=>Math.round(n).toLocaleString('ja-JP');
const rate=x=>x==null?'—':x.toFixed(1)+'%';
const time=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0');
const name=i=>policies[i].style.name;
const p=i=>policies[i].profile;
const peak=x=>x.n?[x.p10,x.p50,x.p90].map(yen).join(' / '):'—';
const delta=(a,b,fmt=yen)=>fmt(a)+'→'+fmt(b);
const [daily,weekly]=p(0).target;
assert.deepEqual(study.seeds,zones.seeds);
for(let i=0;i<comparison.styles.length;i++)assert.deepEqual(p(i),comparison.styles[i].after.profile);

para('# DELIVERY TYCOON 0.4　稼働方針の比較');
para('桜凪町の自宅から50cc原付で出発した場合を調べた。3シード（'+study.seeds.join('、')+'）で各'+study.days+'暦日、同じ方針を繰り返した。各方針の集計は延べ168暦日・24週。日次目標は'+yen(daily)+'円、週間目標は'+yen(weekly)+'円。結果はこの条件の自動試行に限られる。');
para('## 0.2からの変化');
para('同じ5方針を旧版エンジンで再生し、旧配布物に含まれる15件の全出力と一致することを確認した。0.4でも判断条件は共通。街の変化や乱数消費の順序が変わるため、個々の提示や天気は各版のシミュレーションに従った。');
table(['方針','売上時給（円）','日商の標準偏差（円）','日別時給の標準偏差（円）','日次達成率','週間達成率','10時間以上','強制帰宅（回）'],
  comparison.styles.map(({name,before:a,after:b})=>{
    const x=a.profile,y=b.profile;
    return [name,delta(a.meanGrossHourly,b.meanGrossHourly),delta(x.dailyGross.sd,y.dailyGross.sd),
      delta(x.dailyHourly.sd,y.dailyHourly.sd),delta(x.workdayHitPct,y.workdayHitPct,rate),
      delta(x.weekHitPct,y.weekHitPct,rate),delta(x.atLeast10hDayPct,y.atLeast10hDayPct,rate),delta(a.forcedTotal,b.forcedTotal)];
  }));
para('表の矢印は0.2→0.4。日商と日別時給のばらつき、日次達成率、10時間以上の割合には稼働した暦日を使った。睡眠・休憩は除き、オンライン待機・地区移動・帰路は稼働に含む。深夜遠征は日付の両側に分割されるため短い時間の売上の偏りが出る。');
para('## 同じ街で、何を優先するか');
table(['方針','稼働日','稼働分 / 日','売上時給（円）','56日純収支（円）','日次達成','週間達成','満足度','強制帰宅'],
  policies.map((r,i)=>{
    const x=p(i);
    return [name(i),x.workingDays,x.workMinutes.mean,yen(r.meanGrossHourly),yen(r.meanNet),
      x.dailyHits+' / '+x.workingDays,x.weeklyHits+' / '+x.weeklyGross.n,r.meanSatisfaction,r.forcedTotal];
  }));
para('時給は各試行の売上（週間報酬込み）÷総稼働時間を3試行で平均。純収支は燃料・生活費・家賃・修理・趣味・有料休憩を含む全経費控除後の56日平均。満足度は各暦日末の平均。その他の件数・分数は3試行を合算して算出した。');
para('通し稼働は火曜休みの10:30〜21:30、15時以降に一度30分休む。ピーク選別は昼・夜に分け、GO以外は時間効率や配達先で絞る。GO 集中は他3社を停止。生活優先は短い昼夜枠で趣味も楽しむ。深夜遠征は20:00〜翌03:30、まず潮路中央へ移動。予定の終了時刻に新規受諾を止め、残件を終えて帰る。初日の開始は11時。');
para('6〜10番目は通し稼働から一つずつ判断を変更した。日次・週間の達成時に帰る、あるいは累積180分以降に市況終息を観測したら帰る。週間達成後は次週まで休養する。疲労で休憩は連続205分、または連続115分以上かつ身体・精神・眠気のいずれか54以上で、残り65分以上なら状態に合わせた休憩に置き換える。積極移動は10分無音をきっかけに、移動時間を含めた受信頻度と単価の比較で移動先を選ぶ。');
para('## どう切り上げたか');
table(['方針','日商 P10 / 50 / 90（円）','10時間以上の日','達成後稼働（分）','同・帰路除外','達成後に受諾','未達で自主帰宅した日','強制時の累計分 P10 / 50 / 90'],
  policies.map((_,i)=>{
    const x=p(i);
    return [name(i),peak(x.dailyGross),x.atLeast10hDays,x.afterGoalMin.mean,x.afterGoalNoReturnMin.mean,
      rate(x.acceptedAfterGoalPct),x.voluntaryMissDays,peak(x.forcedDuty)];
  }));
para('P10、P50、P90は小さい順に10%、50%、90%の位置にある実測値。達成後の分数は当日の初回達成から暦日の終了までの実稼働で、受注済みの配送を含む。受諾欄は達成日のうちその後に新たな受諾をした日。未達自主帰宅は未達の稼働日のうち手動で帰宅を選んだ日。強制時は最後の主睡眠後の累積稼働で、当該帰路は除く。');
para('日次達成で帰る方針では達成後の平均稼働は'+p(5).afterGoalMin.mean+'分。うち帰路を除いた'+p(5).afterGoalNoReturnMin.mean+'分は既存の注文を終える時間に当たる。通し稼働では達成日の'+rate(p(0).acceptedAfterGoalPct)+'で新しい注文を受けた。');
para('## 休むタイミングと翌朝');
table(['方針','休憩回数 / 稼働日','連続稼働平均分','起床時身体','起床時精神','起床時意欲','起床時蓄積疲労（初週→最終週）','10時間以上の翌朝の身体'],
  policies.map((r,i)=>{
    const x=p(i);
    return [name(i),x.restsPerWorkday,r.avgSegment,x.wake.body,x.wake.mind,x.wake.motivation,
      delta(x.wakeWeek1.debt,x.wakeLastWeek.debt,String),x.wakePostLong.body??'—'];
  }));
para('起床は3時間以上の主睡眠を終えた時点。休養日を含む。夜型も同じ条件で集計。10時間以上の翌朝は前暦日の実稼働で分類し、該当がない場合は「—」とした。連続稼働は帰宅または勤務中の休憩で区切った区間。');
table(['休憩の種類','観測回数','平均分','身体回復','精神回復','眠気低下','意欲上昇'],Object.entries(p(7).recoveryByType).map(([k,r])=>[k,r.n,r.duration,r.body,r.mind,r.sleepy,r.motivation]));
para('疲労に応じた休憩で実際に選ばれた種類のみ掲載。値は休憩の前後差。開始時の疲労やその日すでに休んだ分数が違うため、回復量の単純な順位付けには使えない。');
para('## どの地区で待ち始めるか');
para('別試験として各版で9地区×5時間帯×3シード×14勤務＝1,890勤務を実施。初日を準備に充て、毎日9時間眠って起床2時間後に出発。各列の時刻から180分間、全社の案件と追加を受ける。最初に指定の地区へ移動し、以降は配達先で待つ。最後の配達と帰宅にかかった時間・走行費も算入。下表は（売上−走行費）÷稼働時間の円換算で0.2→0.4。');
const city=zones.results;
table(['最初の地区',...zones.slots.map(([label,start])=>label+' '+time(start))],
  [...new Set(city.map(x=>x.name))].map(area=>[area,...city.filter(x=>x.name===area).map(x=>delta(x.before.netHourly,x.after.netHourly))]));
const best=zones.slots.map(([slot])=>city.filter(r=>r.slot===slot).sort((a,b)=>b.after.netHourly-a.after.netHourly)[0]);
para('各時間帯の最高値は'+best.map(r=>r.slot+'が'+r.name+'（'+yen(r.after.netHourly)+'円）').join('、')+'。勤務終盤に別の地区へ抜けることもあり、各値には他の地区で受けた注文の影響もある。');
para('別の深夜試行では、潮路中央から始めて25分以上無音のときに残り時間と移動時間を考慮して移ると、平均売上時給は'+delta(relocation.stay.meanGrossHourly,relocation.relocate.meanGrossHourly)+'円。移動候補の選定にはその時点で見える受信頻度、報酬倍率、移動時間を用い、実際の走行費は純収支に算入した。');
para('## 各社の役割');
const multi=comparison.multiPlatform.after;
table(['サービス','通常提示数','通常提示の構成比','完了件数','完了1件の売上（円）','受注中の時給（円）'],
  multi.profile.platforms.map((r,i)=>[['GO EATS','DELIPORT','FLASH NOW','NEX DELIVERY'][i],yen(r.offers),rate(multi.offerShare[i]),yen(r.count),yen(r.perDrop),yen(r.deliveryHourly)]));
para('元の5方針のうちGO 集中を除く4方針の合算。通常提示からは追加を除外、売上には追加分とクエストを算入。受注中の時給からは待機・帰宅を除いたため、単独でその会社だけを選んだ場合の時給とは異なる。');
para('## 車両・長期試験と解釈上の制約');
table(['車両','売上時給（円）','走行費（円）','14日純収支（円）','強制帰宅（回）'],vehicles.map(r=>[r.detail.vehicle,yen(r.hourly),yen(r.fuel),yen(r.net),r.detail.forced]));
para('車両は1シード、各14日、通し稼働で車両優先ルート。購入費を免除した。深夜の長期試験は別の1シードで'+long.days+'日、完了'+yen(long.count)+'件、日付越え'+long.overnight+'勤務。最小手持ち額は'+yen(long.minFunds)+'円、累積純収支は'+yen(long.net)+'円だった。');
para('自動試行は同じ週間コースを継続し、調理遅延は待つか問い合わせる。経路変更の提案は見送る。14日ごとにセーブを復元し、最終的な現金・貯金と収支、および日次経費・件数・売上の内訳を照合した。自動試行の受諾は即時で、画面の見やすさや判断に必要な現実時間は測れない。');
para('今回の3シードで、積極移動は平均純収支が'+yen(policies[9].meanNet)+'円となり10方針で最も高かった。反面、強制帰宅は'+policies[9].forcedTotal+'回。疲労で休憩する方針は稼働日あたり平均'+p(7).restsPerWorkday+'回休み、純収支'+yen(policies[7].meanNet)+'円、強制帰宅'+policies[7].forcedTotal+'回だった。生活優先の満足度は'+policies[3].meanSatisfaction+'で、週間目標を達成したのは'+p(3).weeklyGross.n+'週中'+p(3).weeklyHits+'週だった。');
para('3つのシードで生じた差は攻略法の候補を探す材料にとどまる。特に長時間勤務での週間達成率、終息通知を受けた直後に帰る価値、休憩を自分で選ぶ負担は、人が遊んだときにも納得できるかを次に確かめたい。');
para('## 再現');
para('0.4のプロジェクト直下で実行する。旧版との照合には同梱の reference ディレクトリを使う。');
para(['~~~sh','node tests/benchmark.js --capture reference/DeliveryTycoon-0.2','node tests/benchmark.js','node tests/strategy-zones.js','node tests/strategy-report.js','~~~'].join('\n'));
para('計測の詳細は同じディレクトリの comparison.json と strategies.json にある。試行単位の記録は v02-benchmark.json、multiple-seeds.json、strategies.json の extras、地区別は strategy-zones.json を参照。');
const body=lines.join('\n');
assert.doesNotMatch(body,/undefined|NaN|Infinity/);
fs.writeFileSync(path.join(dir,'comparison.md'),body);
console.log('PASS  comparison.md generated with '+policies.length+' policies and '+city.length+' area/time pairs.');
