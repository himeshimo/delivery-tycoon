
'use strict';
(()=>{
const D=globalThis.DT,{game:G,life:L,market:M}=D;
D.prefLabels={offer:'受信時に判断タイマーも停止',cook:'調理遅延で対応を選択',traffic:'迂回提案・沿道の規制',fatigue:'疲労と帰路の警告',rest:'休憩の提案',home:'帰宅の提案',goal:'売上目標の達成',market:'高騰・失速の観測',announce:'臨時クエストの発表・開始',quest:'クエスト期限と達成',silent:'待機が長引いた時',rain:'天候の変化'};
D.experience=({btn,chip,I,yen,meter,platforms,toggle,dur,eventTime,card,row,pairs,grid,stats})=>{
 const H=D.homeUI({btn,I,yen,meter,dur,eventTime,card,pairs,stats});
 const tags=['短距離と件数ボーナス','昼夜の飲食店街が得意','商圏をまたぐ高額案件','地域限定の上乗せ'];
 const jump=(label,name,c='')=>btn('open',label,name,c);
 const book=()=>jump(I('help',16)+' 配達員ハンドブック','book')+' '+jump('試遊シナリオ','scenes');
 const quest=(s,action,disabled=false)=>{
  const q=G.quest(s);
  return `<section class="course"><div class="row"><h3>${I('flag',17)} GO EATS　週間クエスト</h3><small class="due7 ${s.ready&&q.remaining<=360&&q.left?'tight7':''}">残り ${dur(q.remaining+(s.ready?0:s.minute-s.schedule.wake))}</small></div>
  <p>${D.date(q.start/1440)} 00:00 〜 ${D.date(q.end/1440)} 00:00　完了件数で判定</p>
  <div class="bets">${[...M.quests,null].map((o,i)=>{
   const choice=o?i:-1,picked=choice===s.quest&&!s.awaitQuest;
   return btn(action,o?`<small>${['低','中','高'][i]}難度　${o.name}</small><b>${o.count}件　＋${yen(o.bonus)}</b><span>達成で約 ${yen(o.bonus/o.count)} / 件</span>`:'<small>自由に稼働</small><b>参加しない</b><span>通常報酬のみ</span>',choice,'bet '+(picked?'chosen':''),disabled)
  }).join('')}</div></section>`
 };
 const heading=(s,after=false)=>{
  const host=D.zones[D.nodes[D.config.home].z],t=after?s.t:s.schedule.wake;
  const time=t%1440,light=time<300||time>=1140?'lc-dark':time>=1020||time<420?'end':'';
  return `<div class="departure ${light}"><div><small>AONAGI　/　${D.date(s.day)}　${after?D.clock(t)+'　'+s.weather+' '+M.temperature(s)+'°C':'起床 '+D.clock(t)}</small>
  <h1>${after?'おかえりなさい。':'青凪市で、どう働く？'}</h1>
  <div>${after?s.ended?(s.receipt.summary?.hit?'日商目標を達成。ここからは自分の時間です。':s.receipt.summary?.forced?s.receipt.text:'今日はここまで。好きなことをして過ごそう。'):'一時帰宅。ゆっくり休んで、次の出発は自分のペースで。':`川を挟んで広がる9地区。${host.name}の自宅から、どこへ向かう？`}</div></div>${D.vehicleArt(s)}</div>`;
 };
 const intro=s=>{
  const v=L.vehicles[s.vehicle];
  return heading(s)+`<div class="setup">
   <div>${I('coin',16)} 現金 <b>${yen(s.cash)}</b>　貯金 ${yen(s.savings)}<br>家賃・生活費 ${yen(L.cfg.rent+L.cfg.living)} ＋ 維持費 ${yen(v.upkeep)} / 日</div>
   <div>${I('motorcycle',16)} ${v.name}　${L.risk(s).label}<br>身体疲労 ${Math.round(s.body)}　精神疲労 ${Math.round(s.mind)}　意欲 ${Math.round(s.motivation)}</div>
   <div>${I('flag',16)} 日商 <b>${s.goals[0]?yen(s.goals[0]):'自由'}</b>　${jump('目標を編集','plan','link')}<br>週間目標　${s.goals[1]?yen(s.goals[1]):'自由'}</div>
  </div>`+H.picker(s)+`<div class="quartet">${tags.map((t,i)=>`<div>${toggle(s,i)}<small>${t}</small></div>`).join('')}</div>`+
  quest(s,'quest')+`<div class="row firstplay"><div>${book()} ${jump('セーブ読込','settings')}</div>`+
  btn('start',s.awaitQuest?'参加コースか不参加を選択':I('play',17)+'準備完了・ゲーム開始','','primary big',s.awaitQuest)+'</div>';
 };
 const handbook=s=>`<div class="row">${jump('基本の操作とショートカット','help')} ${jump('シナリオを選ぶ','scenes')}</div><h3 class="sectionTitle">受け取る会社を選ぶ</h3><p>地図下のロゴで各アプリを表示。ON / OFF で受信先を変更します。下段の％は単独待機時の推定受信率（1分あたり）。受諾すると配達先のアプリを開き、他社は完了まで保留します。</p><p>交差点の判断では、距離と残り時間の幅を比較。表示は待ち時間を含む目安です。早く開通する可能性と長引くリスクがあり、迂回先の状況も変わります。</p>`+
 grid(M.platforms.map((p,i)=>card(platforms(s,i)+'　'+tags[i],`<p>${p.desc}</p>`)).join(''))+
 card('店頭でわかること','<p>地図の「店舗」を押すと拡大します。水色の角丸が系列店、金の丸が個人店。マークを押すと訪問記録を確認できます。3分以内の調理待ちは自動で進みます。混雑や受取見込みは店頭で確認し、必要なら再判断してください。</p>')+
 card('食事の波を追う',`<p>早朝は開店数が少なく、朝食帯で小さな山。昼はオフィス街と駅前、午後は点在する人気店が狙い目。夜の山が最も大きく、深夜は営業を続ける都心に注文が寄りやすい。22時〜翌5時は割増。週末や祝日は食事の波がずれ、平日と違う場所で鳴ることもあります。</p>
 <p>雨は注文を増やす一方で、渋滞や疲労も増えます。競合が集まれば高需要でも単価は伸びません。受信率は今の待機設定での推定値です。矢印や市況速報は観測した変化で、次の注文や高騰が続く時間は分かりません。</p>`)+
 card('雨の中で続けるか', '<p>雨の強さ、風、気温、車両や装備が出発前の負担に影響します。長い無音で気持ちが沈む日も、手応えのある配達が続いて意欲が戻る日もあります。身体疲労と帰宅時間も確認を。</p>')+
 card('移動しながら探す', '<p>オファーを受け付けたまま別の地区へ向かえます。受けると店舗へ、見送ると元の目的地へ進みます。既に走った距離と費用は残ります。帰りたい時刻が迫ったら、帰路はオフラインに。</p>')+
 card('臨時クエストを探す','<p>雨が強まりそうな午後は、自宅にいる間も新着を確認。対象エリア、受付、必要な完了数、最終便の所要時間を見て、何段階目を狙うか考えましょう。</p>'+jump('開催中・予告を確認','special'))+
 card('生活のリズムをつくる','<p>昼と夜のピークに絞るなら、午後に一度帰宅して食事や仮眠を。帰宅後も時間を進めると街は変化します。今日の稼働を終えても再出発できます。就寝と起床はその都度変更できます。</p>'+jump('稼働スタイル・基本予定','schedule')+' '+jump('自宅・生活','home'))+
 card('待機中に考える', '<p>地区を選ぶと一時停止。受信履歴で直近の報酬を比べてみましょう。受取・お渡しの長さや配達後の確認時間は設定で変更できます。調理が長引いたら待っている間に失う売上と受諾済みのほかの注文を考えて判断します。</p>')+
 card('高効率の見方',`<p>提示額から走行費を引き、追加なら増える距離と時間で判定。遠くまで走るほど、帰路と次に鳴る場所も確認しましょう。経路は自動で選択します。走行中の迂回案では節約時間と増える燃料を見比べます。</p>`)+
 `<h3 class="sectionTitle">青凪市の9地区</h3>`+grid(D.zones.map(a=>card(a.name,`<p>${a.desc}</p><small>今は ${M.read(s,a.id).open} / ${M.stores.filter(t=>t.z===a.id).length} 店が営業 ・ 競合 ${M.read(s,a.id).supply.toFixed(1)}</small>`)).join(''),'three')+
 card('体調を翌日まで考える','<p>連続稼働が長いほど負担が重くなります。休憩と食事で気分を整え、眠気には仮眠を。疲れが強い日の終盤は帰り道の分も残しましょう。「あと1件」は次に受けたひと組の完了後にもう一度帰宅を提案します。</p>');
 const scenes=()=>'<p>どれも実際の配車から切り出した場面です。再生または S で進め、結末を選んでください。自動保存を置き換えるので、今の街を残す場合は先に手動保存を。</p>'+
 '<h3>0.7.3　行動と時間</h3>'+grid([
 ['A','配達の一日','シングルを受諾。地図下の受取とお渡しを通常速度で確認。'],
 ['B','夜の店舗巡り','新規を受け、追加は見送り。経路を維持して3店舗へ。'],
 ['C','ダブルの工程','2店の受取と2か所へのお届け。'],
 ['tri','トリプルの工程','完了済み、進行中、これからの順に確認。'],
 ['plus','配達中の追加','受けると残りの工程が更新されます。'],
 ['D','迂回の判断','時間の幅と経費差を比較。維持した後の変化にも注目。'],
 ['jam','渋滞の車列','経過と解消を確認。'],
 ['rail','夜の踏切','遮断が続く間の経過時間。'],
 ['E','午後の待機','8分の待機。見送って無音時間との違いを確認。'],
 ['F','夕方までの生活','食事や自由時間を選んでから、稼働予定まで進む。'],
 ['home','一時帰宅の休憩','休憩を選び、疲労の変化を確認。'],
 ['back','自宅への道','帰宅の見込みを見て次の時間を計画。'],
 ['G','速度を比較','同じ移動を通常と2倍速で試す。'],
 ['instant','混雑店で即受取','混んでいても料理は完成済み。通常で再生。'],
 ['cooked','調理を終えた商品','待った時間と受取を確認。'],
 ['door','玄関でお渡し','通常で再生して配達結果へ。']
 ].map(([id,title,note])=>card((id.length===1?id+'　':'')+title,'<p>'+note+'</p>'+btn('try73',title,id,'primary'))).join(''))+
 '<h3>0.7.2　街と暮らし</h3>'+grid([
 ['A','中央操作エリア','GOを開いたまま届いたDELIPORTのオファー。ロゴで表示、下のボタンで待機を切り替えます。'],
 ['B','夕方・夜型の一日','10:30の自宅。予定まで過ごして16:30に出発。'],
 ['C','今日だけの早出','ランチ便が発表されました。今から走るか、夕方まで過ごすか。'],
 ['D1','都市のコメット','コメットバーガー中央へ。移動中の追加は見送って店頭を確認。'],
 ['D2','郊外のコメット','同じ系列の帆見野店。夜の調理状況を比べましょう。'],
 ['E1','個人店の依頼','夜鳴きそば 八番。報酬と移動先、店の特性を確認。'],
 ['E2','系列店の依頼','米丸食堂。個人店と時給や距離を比較してみましょう。'],
 ['F','ピークの店舗巡り','新規依頼を順に受け、追加は見送り、経路を維持。最初の3回の受取を比べましょう。'],
 ['short','短い調理待ち','自動で待機中です。必要なら店頭で再判断できます。'],
 ['wait','混雑した厨房','完成を待つか、問い合わせるか、取り消すか。'],
 ['G','経験で選ぶ街','店舗マップで店を選択。訪問記録と待ちなしの割合から次の待機先を考えます。']
 ].map(([id,title,note])=>card((id.length<=2?id+'　':'')+title,'<p>'+note+'</p>'+btn('try72',title,id,'primary'))).join(''))+
 '<h3>0.7.1　アプリと交通判断</h3>'+grid([
 ['multi','4社を切り替える','地図下のロゴで売上と市況を見比べます。下の ON / OFF だけが受信設定です。'],
 ['back','別アプリからの着信','GO EATS を開いたまま DELIPORT から依頼。受諾と見送りを試しましょう。'],
 ['early','渋滞の先へ','短い道で開通を待つか、少し遠くても安定した道を選ぶか。'],
 ['long','交通状況の悪化','まず現経路を維持。車列が伸びたら、待った分を含めて判断し直せます。']
 ].map(([id,title,note])=>card(title,'<p>'+note+'</p>'+btn('try71',title,id,'primary'))).join(''))+
 '<p>会社別のオファーを比較　'+[['go','GO EATS'],['back','DELIPORT'],['flash','FLASH NOW'],['nex','NEX DELIVERY']].map(([id,label])=>btn('try71',label,id)).join(' ')+'</p>'+
 '<h3>0.7　暮らしと相場</h3>'+grid(D.trials.map(([id,title,text])=>card(id+'　'+title,'<p>'+text+'</p>'+btn('trial',id+' を試す',id,'primary'))).join(''))+
 '<h3>0.6　街での一日</h3>'+grid(D.practiceList.map(e=>card(e.id+'　'+e.title,'<p>'+e.desc+'</p>'+btn('practice',e.id+' を試す',e.id,'primary'))).join(''))+
 '<h3>0.5　暮らしと街の攻略</h3>'+grid(D.missions.map(e=>card(`<b class="teal">${e.id}</b>　${e.title}`,`<p>${e.desc}</p>`+btn('mission','ここから始める',e.id,'primary'))).join(''))+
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

 const night=s=>{
 const h=D.living.hint(s);
 return card('次の起床まで',`<p>今は ${eventTime(s.t)}。${D.living.styles[s.style].name}を参考にした提案です。今から最初に来る就寝時刻と、その後の起床時刻を選びます。基本予定は変わりません。</p>
 <div class="row bedtime"><label>就寝　<input id="bedAt" type="time" required value="${D.clock(h.bed)}"></label>
 <label>起床　<input id="wakeAt" type="time" required value="${D.clock(h.wake)}"></label></div>
 <div id="nightPlan"></div>
 <p>空腹なら就寝前の自由時間に自宅で食事を取ります（最大25分、生活費に含む）。家賃・生活費・車両維持費は0時に精算します。就寝と起床を同じ時刻にすると24時間眠ります。</p>
 <div class="row">${jump('自宅で過ごす','home')}${btn('overnight',I('moon',17)+' この予定で次の起床へ','','primary big')}</div>`);
 };
 const tempo=u=>card('ゲージの表示時間',
   '<p>受取とお渡しを読む時間を選べます。短い移動や調理待ちも少しゆっくり進みます。</p><div class="pacing">'+
   Object.entries(D.reading).map(([k,p])=>btn('reading','<b>'+(k===u.reading?'✓ ':'')+p.label+'</b><small>'+(p.handoff?p.handoff/1000+'秒 ・ 2倍速でも同じ':'0.7.3と同じ')+'</small>',k,k===u.reading?'picked':'')).join('')+'</div><small>Space で一時停止、S で次の判断まで進めます。オファーの期限は変わりません。</small>')+
   card('配達後の確認時間','<div class="pacing">'+Object.entries(D.rhythm.presets).map(([k,a])=>btn('tempo','<b>'+a.name+'</b><small>配達後 '+a.after/1000+' 秒</small><small>見送り後 '+a.reject/1000+' 秒</small>',k,k===u.tempo?'selected':'')).join('')+'</div><p>基本はゲーム内1分が0.56秒、2倍なら0.28秒。次の判断までは S で進めます。</p>'+row('稼働終了の帰宅時に明細を開く',btn('pref',u.prefs.recap?'オン':'オフ','recap')));
 const receipt=s=>{
  const r=s.receipt;if(!r)return '<p>帰宅後に確認できます。</p>';
  const h=D.living.hint(s),x=r.summary;
  const daily=x&&x.day!==s.day?card(D.date(x.day)+'　帰宅を決めた日',row(x.hit?'目標達成':'売上',yen(x.gross)+(x.target?' / '+yen(x.target):''))+row('配達と稼働',x.count+'件　'+dur(x.work))):'';
  return heading(s,true)+daily+H.hint(s,h)+`<div class="row wrapactions">${jump('食事・休憩・仮眠','home',s.ended?'':'primary')}${btn('depart','再出発する','','',Math.max(s.body,s.sleepy)>=100)}${H.endDay(s)}${jump('就寝・次の起床へ','night',s.ended?'primary':'')}</div>
  <small>${s.ended?'今日の稼働は終了しました。再出発で再開できます。':'帰宅後も、好きな時刻に再出発できます。'}　次は ${eventTime(h.nextPeak)} ${h.peakName}</small>`+
  card('今回の稼働　出発から帰宅まで　'+eventTime(r.t)+' 帰宅'+(s.sessions.at(-1)?.forced?' ・ 限界で帰宅':''),stats([['売上',yen(r.gross)],['配達',r.count+'件'],['稼働',dur(r.work)],['平均時給',r.work?yen(r.gross*60/r.work):'—']])+
  pairs([['走行費・休憩代',yen(r.fees)],['実質収益',yen(r.net)+'　実質時給 '+yen(r.rate)],['休憩と仮眠',dur(r.breaks)],['帰宅時の状態',`身体 ${r.body}　精神 ${r.mind}　満足度 ${r.sat}　${r.carry}`]]))+
  card('帰宅した日の記録',pairs([['本日売上',yen(r.today)+(r.target?`　${Math.floor(100*r.today/r.target)}% / 目標 ${yen(r.target)}`:'')],['件数・稼働・時給',r.todayCount+'件　'+dur(r.todayWork)+'　'+(r.todayWork?yen(r.today*60/r.todayWork):'—')],['本日稼働経費',yen(r.todayCost)],['走行・修理・休憩を引いた収益',yen(r.today-r.todayCost)],['睡眠以外の自由時間',dur(r.free)],['今週の売上',yen(r.week)+(r.weekGoal?' / '+yen(r.weekGoal)+'　'+Math.floor(100*r.week/r.weekGoal)+'%':'')]])+(r.weekGoal?meter(r.week/r.weekGoal):''))+
  `<div class="row">${jump('稼働分析','report')}${jump('臨時クエスト','special')}${jump('自宅・生活','home')}</div>`;
 };
 return {night,tempo,intro,quest,handbook,scenes,pauses,goals,receipt,book};
};
})();

