
'use strict';
(() => {
 const D=globalThis.DT,G=D.game,M=D.market,L=D.life;
 D.panels=({btn,chip,I,num,yen,meter,platforms,toggle,dur,rate,eventTime,load,names})=>{
 const card=(title,content,cls='')=>`<section class="card ${cls}"><h3>${title}</h3>${content}</section>`;
 const row=(name,value)=>`<div class="row detail"><span>${name}</span><b>${value}</b></div>`;
 const pairs=items=>items.map(([k,v])=>row(k,v)).join('');
 const stats=items=>`<div class="mini summary">${items.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
 const select=(id,items,value)=>`<select aria-label="選択" id="${id}">${items.map(([k,n])=>`<option value="${k}" ${k===value?'selected':''}>${n}</option>`).join('')}</select>`;
 const input=(id,v,l=0,h=100000000)=>`<input type="number" id="${id}" min="${l}" max="${h}" value="${v}">`;
 const grid=(content,cls='')=>`<div class="grid ${cls}">${content}</div>`;
 const X=D.experience({btn,chip,I,yen,meter,platforms,toggle,dur,eventTime,card,row,pairs,grid,stats});
 const help=()=>[
 ['最初の1件','「稼働を開始」で出発。最初は4社とも待機中です。受信時は街の時刻が止まり、判断の秒数だけが進みます。受取は水色、配達先はオレンジの番号です。金額と距離、降りた先の需要を見て受諾しましょう。'],
 ['時間の進め方','1倍速で実時間1秒がゲーム内1分です。標準の待機は最大2倍速で、配達後3.5秒、見送り後0.9秒は街の時計が止まります。設定で調整できます。スペースで再生・停止、Sで次の判断へ、Aで受諾、Rで見送り。自宅のスキップは1時間です。オファーは等速カウント。Space または詳細画面で判断時間も停止。タブを隠すと一時停止します。'],
 ['街の読み方','地図の地区名で注文・競合・単価を確認。ドラッグで移動、ホイールで拡大できます。自宅から直接出発するか、待機中に地区の中心へ移動できます。単価は同時間帯の基準に対する倍率で、各社の手当は別です。'],
 ['経路を比べる','受信中は参考表示です。事前に優先条件を選んでおくと、受諾時に自動適用。走行中は候補にカーソルを合わせると、別経路が紫の破線で重なります。クリックで採用。走行中は次の交差点から変更され、提示報酬は変わりません。黄の×は踏切、白い三角は坂、赤い柵は通行止めです。'],
 ['待つか、動くか','地区名の棒は需要、倍率と矢印は現在の単価と傾き。受信率は今の設定で待機した場合の1分あたりの目安です。深夜の住宅街は長く鳴らないことも。未受信10分、25分、45分、その後30分ごとにお知らせします。設定で自動停止も選べます。'],
 ['オファーの時給','走行費を引いた時給目安と、配達後に空車で帰宅した場合の時給目安を表示します。追加は今の経路から増える分だけを計算。待機時間・後で発生する遅れ・達成ボーナスは含みません。'],
 ['配達中のロス','残り時間はその時点での見込みです。発生したロスは空いている道での走行や通常の受け渡しに比べた時間です。当初の見込みには混雑分も含まれるので、ロスの合計と到着の遅れは異なります。'],
 ['調理が遅れたら','問い合わせると待ち時間を短縮できる場合があります。取消はその店の未受取分だけが対象です。該当分は無報酬で件数に加算されず、GOのランク審査や意欲にも響きます。'],
 ['稼働と休憩','累計は3時間以上の睡眠か丸1日休むと、連続は15分以上休むとリセット。休憩は外出中の休憩と仮眠の合計です。限界目安は現在の条件で休まず働ける残り時間の概算です。'],
 ['追加オファー','受諾するとその会社に固定され、完了後に他社の待機が戻ります。同じ会社の追加は合計3件まで。追加分の報酬と増える時間・距離を見て判断します。'],
 ['一日を区切る','待機中は休憩・仮眠・帰宅を選べます。配達中は帰宅を予約できます。「自宅・生活」で趣味、休養、指定時刻までの睡眠や待機ができます。何時に働くかも、休む日も自由です。'],
 ['家計と記録','家賃・生活費・車両維持費を毎日0時に精算。現金が不足しても稼働できます。日別売上は完了時刻、稼働履歴は出発から帰宅まで。1か月は28日です。'],
 ['長く遊ぶには','身体疲労・精神疲労・眠気は低いほど良く、意欲と満足度は高いほど有利。身体疲労か眠気が100で強制帰宅します。試しに趣味や寝具を取り入れてみてください。'],
 ['記録の保管','進行は同じブラウザに自動保存。右上の設定から手動保存やJSON書き出しもできます。ブラウザやファイルの場所を変える前に、書き出しておくと安心です。']
 ].map(([title,t])=>card(title,`<p>${t}</p>`)).join('');
 return (type,s,u)=>{
  const h=G.day(s),q=G.quest(s),rank=D.events.summary(s),z=u.selected,home=s.mode==='home'&&!s.prompt;
  switch(type){
  case 'report':return D.report.render(s,u.period);
  case 'intro':return X.intro(s);
  case 'weekly':return '<p>新しい週です。今週のコースか「参加しない」を選ぶと、時計を止めたまま街に戻ります。</p>'+X.quest(s,'confirmQuest');
  case 'night':return X.night(s);
  case 'recap':return X.receipt(s);
  case 'book':return X.handbook(s);
  case 'scenes':return X.scenes();
  case 'moments':return X.goals(s)+card('最近の出来事',s.flow.map(e=>row(eventTime(e.t),e.text)).join('')||'<p>稼働中の提案や観測をここに残します。</p>');
  case 'help':return X.book()+grid(card('シナリオ 01　鈴坂の踏切','<p>月曜 11:07。GO EATS の2店舗3件。踏切を2か所通る最短距離と、長くても踏切を避ける道。地図の下で比べてみましょう。</p>'+btn('scenario','鈴坂の踏切を始める','route','primary'))+
  card('シナリオ 02　ライブの夜','<p>雨の月曜 18:29。新川中央でライブが始まりました。DELIPORT で川見に向かう途中、同じ店の追加依頼が届きました。受けますか？</p>'+btn('scenario','ライブの夜を始める','live','primary')))+grid(help());
  case 'inbox':return '<p>直近32件の提示履歴です。待機は受信までに待った分数です。追加の距離は増加分を表します。金額と距離は提示時の最速経路基準です。</p>'+card('オファー履歴',s.inbox.map(o=>row(eventTime(o.t)+'　'+D.zones[o.z].name+'　'+(o.addon?'追加':'待機 '+o.wait+'分'),platforms(s,o.p)+'　'+o.n+'件 ・ '+o.km.toFixed(1)+'km　'+yen(o.pay)+'　'+o.result)).join('')||'<p>まだ受信していません。</p>');
  case 'stores':return `<h3>${D.zones[z].name}　営業中 ${M.read(s,z).open} 店</h3><p>表示は通常の営業時間です。休日の時短や開業日によって変わります。</p>`+grid(M.stores.filter(a=>a.z===z).map(a=>{
   const wait=s.history.reduce((v,d)=>{let r=d.stores[a.id];return r?[v[0]+r.wait,v[1]+r.count]:v},[0,0]);
   return card(a.name+' '+chip(M.isOpen(s,a)?'営業中':'営業時間外',M.isOpen(s,a)?'hot':''),pairs([['営業時間',a.from+'時〜'+a.to+'時'],['標準調理時間',a.prep+'分'],['人気',a.pop>=1.35?'非常に高い':a.pop>1?'高い':'普通'],['実測の平均待ち',wait[1]?(wait[0]/wait[1]).toFixed(1)+'分 / '+wait[1]+'回':'未訪問']]))
  }).join(''));
  case 'apps':return `<p>${s.job?'配達中は受諾先に固定。すべて完了すると元の待機設定に戻ります。':'複数社で同時に待機できます。各社の割増や手当は表示報酬に含まれます。22時〜翌5時は全社が深夜料金です。'}</p>`+
  grid(M.platforms.map((p,i)=>card(toggle(s,i),`<p>${p.desc}</p>${row('今週の配達',s.weekCounts[i]+' 件')}${row(D.zones[D.nodes[s.loc].z].name+'で単独待機した場合',Math.round(100*(1-Math.exp(-M.read(s,D.nodes[s.loc].z).intensities[i])))+'% / 分')}<p class="greenText">${M.campaign(s,i)}</p>`)).join(''))+
  X.quest(s,'quest',s.weekCounts[0]>0||s.job?.p===0||s.prompt)+(q.count?row('進捗 '+q.pct+'% ・ 残り '+q.left+'件',q.done+' / '+q.count+' 件')+meter(q.done/q.count):row('今週の選択',q.name))+'<p>月曜0時に更新。GOの配達中や完了実績のある週は変更できません。</p>'+
  card('GO EATS　'+rank.name,`<p class="greenText">${rank.benefit}</p><p>${rank.desc}</p><p>${rank.details}</p>`)+card('NEX DELIVERY 対応エリア',`<p>${D.zones.filter(x=>M.hasNex(s,x.id)).map(x=>x.name).join(' ・ ')}</p>`);
  case 'plan':return `<p>予定は毎週繰り返す目安です。いつでも変更でき、出発や休みを制限しません。目標は0円でオフになります。</p>`+
  grid(s.goals.map((v,i)=>card(['今日の目標','週間目標','月間目標'][i],`<label>売上（円）${input('target'+i,v)}</label>`+row('現在',yen(G.period(s,[1,7,28][i])))+meter(v?G.period(s,[1,7,28][i])/v:0))).join(''),'three')+
  card('第'+(Math.floor(s.day/7)+1)+'週の予定',`<div class="weekdays">${s.plan.map((v,i)=>{
    const d=s.day-s.day%7+i;
    return `<label class="${d===s.day?'greenText':''}">${'月火水木金土日'[i]} <small>${M.holiday(d)?'祝':d%28+1+'日'}</small>`+select('d'+i,['自由','朝','昼','夜','深夜','昼夜','休養'].map(t=>[t,t]),v)+`<small>${s.history[d]?yen(s.history[d].gross):'未稼働'}</small></label>`;
   }).join('')}</div>`)+
   `<div class="row">${btn('open','今週のニュース','news')}${btn('plans','計画と目標を保存','','primary')}</div>`;
  case 'money':return stats([['所持金',yen(s.cash)],['貯金',yen(s.savings)],['金融資産',yen(s.cash+s.savings)]])+
    card('貯金の移動',`<div class="row"><label>金額（円）${input('transfer',10000,1)}</label>${btn('cash','預け入れ',1,'primary')}${btn('cash','引き出し',-1)}</div>`)+
    grid(card('今日の収支',pairs([['売上（手当込み）',yen(h.gross)],...Object.entries({living:'生活費・臨時支出',rent:'家賃',fuel:'燃料・充電',repair:'維持・整備',fun:'趣味',buy:'購入'}).map(([k,n])=>[n,yen(-h.costs[k])]),['差引',yen(h.gross-h.expenses)]]))+
    card('日次精算の目安',pairs([['家賃',yen(L.cfg.rent)],['生活費',yen(L.cfg.living)],['選択車両の維持費',yen(L.vehicles[s.vehicle].upkeep)],['走行費',yen(L.vehicles[s.vehicle].kmCost)+' / km']])+`<p>毎日0時に家賃・生活費と、その日に利用した車両と現在の車両のうち最も高い維持費を引き落とします。車両や装備の下取り価格は資産に含めません。</p>${btn('open','期間別に分析','report')}`));
  case 'shop':return `<div class="row"><h3>所持金　${yen(s.cash)}</h3>${btn('open','貯金を引き出す','money')}</div><p>${home?'購入した車両にその場で乗り換えます。装備は購入後、自動で有効になります。':'購入・乗り換えは自宅で行えます。'}</p>`+
   ['vehicle','gear'].map((key,k)=>`<h3 class="subhead">${k?'装備・暮らし':'ガレージ'}</h3>`+grid((k?L.gear:L.vehicles).map((item,i)=>{
    const owned=(k?s.gear:s.owned).includes(i),active=owned&&(k||s.vehicle===i);
    return card(item.name,(!k?`<div class="garage">${D.vehicleArt({vehicle:i})}<div><small>速度 ${item.speed} km/h</small><small>走行 ${yen(item.kmCost)}/km</small><small>維持 ${yen(item.upkeep)}/日</small></div></div>`:'')+`<p>${item.desc}</p>`+btn(key,active?(k?'使用中':'選択中'):owned?'乗り換える':yen(item.price)+' で購入',i,'full '+(!active&&home&& (owned||s.cash>=item.price)?'primary':''),active||!home||!owned&&item.price>s.cash));
   }).join(''),'three')).join('');
  case 'home':return (home&&s.ready?btn('open',I('moon',17)+' 一日を終える ・ 次の起床へ','night','primary full'):'')+stats([['前の睡眠',dur(s.lastSleep)],['睡眠の質',Math.round(s.sleepQuality)+'%'],['睡眠不足',s.sleepDeficit.toFixed(1)+' 時間'],['普段の起床',D.clock(s.rhythm)]])+
  `<p>最後の起床から ${dur(s.t-s.lastWake)}。睡眠時間と習慣に合わせて生活リズムが変わります。${s.invited?'友人からのお誘いがあります。':''}</p>`+
  (home?card('好きな時刻まで過ごす',`<p>現在 ${D.clock(s.t)}。過ぎた時刻を選ぶと翌日まで進みます。</p><div class="row"><input id="picked" type="time" aria-label="指定時刻" value="${D.clock(s.t+480)}">${btn('timepick',I('moon',17)+'この時刻まで寝る','sleepMin','primary grow')}${btn('timepick','起きて待つ','wait','grow')}</div>`)+
  grid(card('休養する',`<p>身体と精神を休める。お金を使わずに回復できます。</p>`+btn('rest','1時間休む','','full')+btn('wait','今日の残りは自由時間',1440-s.minute,'full actions'))+
    card('趣味の時間',`<p>${s.invited?'友人とコーヒーを飲む。今日はごちそうになる。':'好きな音楽とコーヒーで気分転換。意欲と満足度が上がります。'}</p>`+btn('hobby','2時間楽しむ ・ '+yen(s.invited||s.cash<L.cfg.hobby?0:L.cfg.hobby),'','full'))):
    card(names[s.mode],`<p>${s.mode==='idle'?'外出中は休憩や仮眠を取れます。':'稼働を終えるか、今の行動を完了すると自宅の行動を選べます。'}</p>`+(s.mode==='idle'?btn('open','休憩・仮眠','break'):'')+(s.until?btn('resume','今の行動を切り上げる'):'')))+
   card('今日のコンディション',pairs([['稼働リスク',L.risk(s).label+' ・ '+L.risk(s).reason],['休まず働いた場合の残り目安',dur(L.risk(s).mins)],['主な睡眠後の累計稼働',dur(s.dutyMin)],['休憩を挟まない連続稼働',dur(s.streakMin)],['外出中の休憩・仮眠',dur(s.breakMin)],['精神疲労',num(s.mind)+' / 100'],['身体疲労',num(s.body)+' / 100'],['蓄積した過労',num(s.debt)+' / 100'],['自由時間',dur(h.free)],['直近の出発　予想負担 / 実感',s.actual?s.expected+' / '+s.actual:'未出発']]));
  case 'break':return `<p>休憩と仮眠は稼働時間から除外します。終了後は同じ場所で待機に戻ります。</p>`+
   grid(L.breaks.map((b,i)=>card(b.name,'<p>'+b.desc+'</p>'+btn('takeBreak',b.minutes+'分　'+(b.cost?yen(b.cost):'無料'),i,'full',s.cash<b.cost&&b.cost>0))).join(''))+card('時間を指定して休憩',`<div class="row">${[15,30,60,120].map(i=>btn('break',i+'分',i,'grow')).join('')}</div>`)+
   card('仮眠する',`<div class="row">${[15,30,90,180].map(i=>btn('nap',i+'分',i,'grow')).join('')}</div>`);
  case 'news':return btn('open','目標達成・稼働中の出来事','moments')+stats([0,120,240,480].map(n=>[n?D.clock(s.t+n)+' 予報':'現在',n?M.forecast(s,n):s.weather+(s.wind?'・強風':'')]))+
   grid(card('開催予定',M.schedule(s).map(e=>row(eventTime(e.t),D.zones[e.z].name+'　'+e.title)).join('')||'現在は予定なし')+
    card('交通規制・制度',`<p>${D.zones.map(z=>{const r=M.read(s,z.id).restriction;return r?z.name+'　'+r:''}).filter(Boolean).join('<br>')||'現在、特別な規制はありません。'}</p><p>${s.day<7?'初期料金で稼働中。22時〜翌5時は深夜料金です。':M.policy(s.day).notice}</p><p>GO EATS　${rank.name} ・ ${rank.benefit}</p>`))+
    card('市況一覧',`<div class="market-table"><div><b>地区</b><b>需要</b><b>競合</b><b>受信率</b><b>単価</b><b>複数件</b><b>状況</b></div>`+D.zones.map(a=>{const m=M.read(s,a.id);return `<div><b>${a.name}</b><span>${m.demand.toFixed(2)}</span><span>${m.supply.toFixed(2)}</span><span>${Math.round(m.frequency*100)}%</span><b class="${m.surge?'orange':''}">×${m.price.toFixed(2)}</b><span>${Math.round(m.multi*100)}%</span><span>${m.hint||m.trend}</span></div>`}).join('')+'</div><p>需要・競合は1.00を基準にした指数です。受信率は待機設定による1分間の推定値、複数件は通常オファー内の割合です。</p>')+
    card('イベント履歴',s.logs.map(e=>`<div class="newsline ${e.kind}"><time>${eventTime(e.t)}</time><span>${e.text}</span></div>`).join(''));
  case 'settings':return `<div class="row"><h3>DELIVERY TYCOON</h3>${chip('PROTOTYPE 0.4')}</div>`+
   X.tempo(u)+card('プレイ設定',row('配達完了・待機中の見送りで自動停止',btn('autoPause',u.autoPause?'オン':'オフ'))+row('効果音',btn('audio',u.audioOn?'オン':'オフ'))+row('オファーの判断時間（実時間 8〜90秒）',input('timerSeconds',s.decisionSec,8,90)+btn('timerSetting','適用','','',!!s.offer||!!s.prompt))+'<p>受信中は街の時刻が止まります。速度にかかわらず実時間で進み、Space と詳細画面で停止します。高性能スマホでさらに5秒延長。受信中は変更できません。</p>')+
   card('セーブ・ロード',`<p>${u.storageWarn?'自動保存が使えない可能性があります。':'このブラウザに保存されます。'}ファイルの移動や端末の変更前には JSON を書き出してください。0.1〜0.3のJSONも読み込めます。</p>`+['auto',1,2,3].map(k=>{
     const raw=load(k);let desc='空きスロット',ok=false;
     if(raw)try{const r=G.decode(raw);desc=D.date(r.day)+' '+D.clock(r.t)+'　'+names[r.mode]+'　'+yen(r.cash);ok=true}catch{desc='形式不一致'}
     return `<div class="row saves"><b>${k==='auto'?'自動保存':'記録 '+k}</b><small class="grow">${desc}</small>${k!=='auto'?btn('save','保存',k):''}${btn('load','読込',k,'',!ok)}</div>`}).join('')+
     `<div class="row actions">${btn('export','JSON 書き出し','','grow')}${btn('import','JSON 読み込み','','grow')}</div>`)+
     (load('prev')?btn('load','0.3の自動保存からコピー','prev','full'):'')+(load('older')?btn('load','0.2の自動保存からコピー','older','full'):'')+X.pauses(u)+(load('legacy')?btn('load','0.1の自動保存からコピー','legacy','full'):'')+card('新しいゲーム',`<p>現在のシード ${s.seed} ${s.debug?'・検証モード':''}。同じシードと操作で市場と配車を再現できます。</p><div class="row"><label>シード ${input('seed',s.seed,1,4294967295)}</label>${btn('new','最初から始める')}</div>`) +btn('open','開発者ツール','dev');
  case 'dev':return `<p>検証用の変更も自動保存に反映されます。元の進行は先に手動スロットへ保存してください。売上検証では現金の直接変更を避けてください。</p>`+
   card('強制イベント　'+select('devArea',D.zones.map(x=>[x.id,x.name]),z),`<div class="options">${Object.entries({rush:'注文殺到',slump:'ピーク不発',supply:'配達員流入',shortage:'供給不足',works:'道路工事',festival:'花火・通行止め',accident:'交通事故',late:'深夜割増'}).map(([k,v])=>btn('force',v,k)).join('')}</div>`)+
   card('天候を固定',`<div class="row">${['自動','晴れ','小雨','雨','大雨'].map((v,i)=>btn('rain',v,i-1,'grow')).join('')}</div>`)+
   card('状態変更',grid(Object.entries({body:'身体疲労',mind:'精神疲労',sleepy:'眠気',motivation:'意欲',sat:'満足度',cash:'所持金'}).map(([k,n])=>`<label>${n}${input('dev'+k,Math.round(s[k]),0,k==='cash'?1e8:100)}</label>`).join(''),'three')+btn('edit','変更を反映','','primary'));
  }
 };
 };
})();

