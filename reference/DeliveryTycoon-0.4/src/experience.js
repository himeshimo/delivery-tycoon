
'use strict';
(()=>{
const D=globalThis.DT,{game:G,life:L,market:M}=D;
D.prefLabels={offer:'受信時に判断タイマーも停止',cook:'調理遅延で対応を選択',traffic:'迂回提案・沿道の規制',fatigue:'疲労と帰路の警告',rest:'休憩の提案',home:'帰宅の提案',goal:'売上目標の達成',market:'高騰・失速の観測',quest:'クエスト期限と達成',silent:'待機が長引いた時',rain:'天候の変化'};
D.experience=({btn,chip,I,yen,meter,platforms,toggle,dur,eventTime,card,row,pairs,grid,stats})=>{
 const tags=['短距離をつなぐ','昼夜のピークに強い','遠距離・高額中心','地域限定の上乗せ'];
 const jump=(label,name,c='')=>btn('open',label,name,c);
 const book=()=>jump(I('help',16)+' 配達員ハンドブック','book')+' '+jump('試遊シナリオ','scenes');
 const quest=(s,action,disabled=false)=>{
  const q=G.quest(s);
  return `<section class="course"><div class="row"><h3>${I('flag',17)} GO EATS　週間クエスト</h3><small>残り ${dur(q.remaining)}</small></div>
  <p>${D.date(q.start/1440)} 00:00 〜 ${D.date(q.end/1440)} 00:00　完了件数で判定</p>
  <div class="bets">${[...M.quests,null].map((o,i)=>{
   const choice=o?i:-1,picked=choice===s.quest&&!s.awaitQuest;
   return btn(action,o?`<small>${['低','中','高'][i]}難度　${o.name}</small><b>${o.count}件　＋${yen(o.bonus)}</b><span>達成で約 ${yen(o.bonus/o.count)} / 件</span>`:'<small>自由に稼働</small><b>参加しない</b><span>通常報酬のみ</span>',choice,'bet '+(picked?'chosen':''),disabled)
  }).join('')}</div></section>`
 };
 const heading=(s,after=false)=>{
  const host=D.zones[D.nodes[D.config.home].z],v=L.vehicles[s.vehicle];
  return `<div class="departure ${after?'end':''}"><div><small>AONAGI　/　${D.date(s.day)}　${D.clock(s.t)}　${s.weather} ${M.temperature(s)}°C</small>
  <h1>${after?'おかえりなさい。':'青凪市、最初の朝。'}</h1>
  <div>${after?s.receipt.text:`川を挟んで広がる9地区。${host.name}の自宅から、どこへ向かう？`}</div></div>${D.vehicleArt(s)}</div>`;
 };
 const intro=s=>{
  const v=L.vehicles[s.vehicle];
  return heading(s)+`<div class="setup">
   <div>${I('coin',16)} 現金 <b>${yen(s.cash)}</b>　貯金 ${yen(s.savings)}<br>家賃・生活費 ${yen(L.cfg.rent+L.cfg.living)} ＋ 維持費 ${yen(v.upkeep)} / 日</div>
   <div>${I('motorcycle',16)} ${v.name}　${L.risk(s).label}<br>身体疲労 ${Math.round(s.body)}　精神疲労 ${Math.round(s.mind)}　意欲 ${Math.round(s.motivation)}</div>
   <div>${I('flag',16)} 日商 <b>${s.goals[0]?yen(s.goals[0]):'自由'}</b>　${jump('目標を編集','plan','link')}<br>${D.clock(s.t+120)} の予報　${M.forecast(s,120)}</div>
  </div><div class="quartet">${tags.map((t,i)=>`<div>${toggle(s,i)}<small>${t}</small></div>`).join('')}</div>`+
  quest(s,'quest')+`<div class="row firstplay"><div>${book()} ${jump('セーブ読込','settings')}</div>`+
  btn('start',s.awaitQuest?'参加コースか不参加を選択':I('play',17)+'準備完了・ゲーム開始','','primary big',s.awaitQuest)+'</div><small>準備中は時計が止まります。開始後も好きな時刻まで自宅で過ごせます。</small>';
 };
 const handbook=s=>`<div class="row">${jump('基本の操作とショートカット','help')} ${jump('シナリオを選ぶ','scenes')}</div><h3 class="sectionTitle">受け取る会社を選ぶ</h3>`+
 grid(M.platforms.map((p,i)=>card(platforms(s,i)+'　'+tags[i],`<p>${p.desc}</p>`)).join(''))+
 card('食事の波を追う',`<p>早朝は開店数が少なく、朝食帯で小さな山。昼はオフィス街と駅前、午後は点在する人気店が狙い目。夜の山が最も大きく、深夜は営業を続ける都心に注文が寄りやすい。22時〜翌5時は割増。週末や祝日は食事の波がずれ、平日と違う場所で鳴ることもあります。</p>
 <p>雨は注文を増やす一方で、渋滞や疲労も増えます。競合が集まれば高需要でも単価は伸びません。受信率は今の待機設定での推定値です。矢印や市況速報は観測した変化で、次の注文や高騰が続く時間は分かりません。</p>`)+
 card('雨の中で続けるか', '<p>雨の強さ、風、気温、車両や装備が出発前の負担に影響します。長い無音で気持ちが沈む日も、手応えのある配達が続いて意欲が戻る日もあります。身体疲労と帰宅時間も確認を。</p>')+
 card('待機中に考える', '<p>標準では待機は最大2倍速で、配達直後に3.5秒の確認時間があります。地区を選ぶと一時停止。会社名の横は単独で待機した場合の1分の受信率です。受信履歴で直近の報酬を比べてみましょう。</p>')+
 card('高効率の見方',`<p>提示額から走行費を引き、追加なら増える距離と時間で判定。遠くまで走るほど、帰路と次に鳴る場所も確認しましょう。地図下で経路を比較し、走行中の迂回案では節約時間と増える燃料を見比べます。</p>`)+
 `<h3 class="sectionTitle">青凪市の9地区</h3>`+grid(D.zones.map(a=>card(a.name,`<p>${a.desc}</p><small>今は ${M.read(s,a.id).open} / ${M.stores.filter(t=>t.z===a.id).length} 店が営業 ・ 競合 ${M.read(s,a.id).supply.toFixed(1)}</small>`)).join(''),'three')+
 card('体調を翌日まで考える','<p>連続稼働が長いほど負担が重くなります。休憩と食事で気分を整え、眠気には仮眠を。疲れが強い日の終盤は帰り道の分も残しましょう。「あと1件」は次に受けたひと組の完了後にもう一度帰宅を提案します。</p>');
 const scenes=()=>'<p>どれも実際の配車から切り出した場面です。再生または S で進め、結末を選んでください。自動保存を置き換えるので、今の街を残す場合は先に手動保存を。</p>'+
 '<h3>0.4　街のリズム</h3>'+grid(D.missions.map(e=>card(`<b class="teal">${e.id}</b>　${e.title}`,`<p>${e.desc}</p>`+btn('mission','ここから始める',e.id,'primary'))).join(''))+
 '<h3>0.3　過去の記録</h3>'+grid(D.scenes.map(e=>card(`<b class="teal">${e.id}</b>　${e.title}`,`<p>${e.desc}</p>`+btn('scenario','この場面から始める',e.id,'primary'))).join('')+
 card('旧版からの2場面','<p>3件の経路比較と雨の追加受注も練習できます。</p>'+btn('scenario','鈴坂の踏切','route')+' '+btn('scenario','ライブの夜','live')))+jump('設定・セーブ','settings');
 const pauses=u=>card('自動停止と演出',row('街のアニメーション・受信演出',btn('pref',u.prefs.fx?'オン':'オフ','fx'))+
 Object.entries(D.prefLabels).map(([k,label])=>row(label,btn('pref',u.prefs[k]?'停止する':k==='cook'?'自動待機':k==='traffic'?'自動で短縮':k==='offer'?'カウント開始':'通知のみ',k,u.prefs[k]?'selected':''))).join('')+
 '<p>オファー中は常に街の時計を固定。調理の自動待機では取消や問い合わせはしません。迂回の自動選択は時間を優先します。睡眠、休憩、趣味、帰宅中は通知のみ。通行止めによる必須の迂回、週の更新、限界での帰宅は設定に関係なく処理します。</p>');
 const goals=s=>s.flow.filter(e=>e.type==='goal').map(e=>{
  const d=e.data;
  return card(`${I('flag',17)} ${d.name}の目標達成　${d.pct}%　${eventTime(e.t)}`,
   stats([['売上',yen(d.gross)],['目標',yen(d.target)],['期間の稼働',dur(d.work)],['平均時給',yen(d.rate)]])+
   `<p>起床後の累計稼働 ${dur(d.duty)}　身体疲労 ${d.body}　精神疲労 ${d.mind}　満足度 ${d.sat}　意欲 ${d.motivation}（${d.delta>0?'＋':''}${d.delta}）</p>`)
 }).join('');

 const night=s=>card('次の起床まで',`<p>今は ${eventTime(s.t)}。今から最初に来る就寝時刻と、その後の起床時刻を選びます。深夜に帰宅したら、同じ暦日の午後に起きることもできます。</p>
 <div class="row bedtime"><label>就寝　<input id="bedAt" type="time" required value="${D.clock(s.t+60)}"></label>
 <label>起床　<input id="wakeAt" type="time" required value="${D.clock(s.t+540)}"></label></div>
 <div id="nightPlan"></div>
 <p>食事は生活費に含まれます。家賃・生活費・車両維持費は0時に精算します。睡眠の質と蓄積疲労は翌日にも影響します。就寝と起床を同じ時刻にすると24時間眠ります。</p>
 <div class="row">${jump('自宅で過ごす','home')}${btn('overnight',I('moon',17)+' この予定で次の起床へ','','primary big')}</div>`);
 const tempo=u=>card('待機中の進み方',`<div class="pacing">${Object.entries(D.rhythm.presets).map(([k,a])=>btn('tempo',`<b>${a.name}</b><small>${k==='fast'?'指定の倍速を維持':`待機は最大 ${a.cap} 倍速`}</small><small>配達後 ${a.after/1000} 秒</small>`,k,k===u.tempo?'picked':'')).join('')}</div>
 <p>走行は指定の倍速。出発直後・見送り後にも短い間を設けます。待機中に地区を選ぶと一時停止。Space で再開、S で次の判断まで進めます。</p>`+
 row('帰宅時に振り返りを開く',btn('pref',u.prefs.recap?'オン':'オフ','recap')));

 const receipt=s=>{
  const r=s.receipt;if(!r)return '<p>帰宅後に確認できます。</p>';
  return heading(s,true)+`<div class="row wrapactions">${jump('一日を終える ・ 次の起床へ','night','primary big')}${jump('自由時間・睡眠','home')}${btn('depart','再び稼働する','','',Math.max(s.body,s.sleepy)>=100)}</div>`+
  card('今回の稼働　出発から帰宅まで　'+eventTime(r.t)+' 帰宅'+(s.sessions.at(-1)?.forced?' ・ 限界で帰宅':''),stats([['売上',yen(r.gross)],['配達',r.count+'件'],['稼働',dur(r.work)],['平均時給',r.work?yen(r.gross*60/r.work):'—']])+
  pairs([['走行費・休憩代',yen(r.fees)],['実質収益',yen(r.net)+'　実質時給 '+yen(r.rate)],['休憩と仮眠',dur(r.breaks)],['帰宅時の状態',`身体 ${r.body}　精神 ${r.mind}　満足度 ${r.sat}　${r.carry}`]]))+
  card('帰宅した日の記録',pairs([['本日売上',yen(r.today)+(r.target?`　${Math.floor(100*r.today/r.target)}% / 目標 ${yen(r.target)}`:'')],['件数・稼働・時給',r.todayCount+'件　'+dur(r.todayWork)+'　'+(r.todayWork?yen(r.today*60/r.todayWork):'—')],['本日稼働経費',yen(r.todayCost)],['走行・修理・休憩を引いた収益',yen(r.today-r.todayCost)],['睡眠以外の自由時間',dur(r.free)],['今週の売上',yen(r.week)+(r.weekGoal?' / '+yen(r.weekGoal)+'　'+Math.floor(100*r.week/r.weekGoal)+'%':'')]])+(r.weekGoal?meter(r.week/r.weekGoal):''))+
  `<div class="row">${jump('稼働分析','report')}${jump('一日を終える','night','primary')}</div>`;
 };
 return {night,tempo,intro,quest,handbook,scenes,pauses,goals,receipt,book};
};
})();

