'use strict';
(()=>{
 const D=globalThis.DT,{game:G,life:L,market:M}=D;
 const times={wake:'起床',start:'出発',pause:'休憩',resume:'再開',end:'帰宅',bed:'就寝'};
 const free=v=>v.start===v.end, split=v=>!free(v)&&v.pause!==v.resume;
 const clock=D.clock;
 const activeStyle=s=>D.living.styles[s.style];
 const district=()=>D.zones[D.nodes[D.config.home].z];
 const shortTime=n=>n>=60?`${Math.floor(n/60)}時間${n%60?n%60+'分':''}`:n+'分';
 const next=(s,h)=>(h.nextPeak>=1440*(s.day+1)?'明日 ':'')+clock(h.nextPeak)+' '+h.peakName;
 function shifts(v){
  if(free(v))return '出発・帰宅は自由';
  return clock(v.start)+'–'+(split(v)?clock(v.pause)+' ／ '+clock(v.resume)+'–':'')+clock(v.end);
 }
 // Absolute clock axis keeps split shifts and working through midnight comparable.
 function track(v,now){
  const range=(from,to,cls)=>{
   if(from===to)return '';
   const span=(a,b)=>`<i class="lc-${cls}" style="left:${a/14.4}%;width:${(b-a)/14.4}%"></i>`;
   return to>from?span(from,to):span(from,1440)+span(0,to);
  };
  return `<div class="lc-track" aria-hidden="true">${range(v.bed,v.wake,'asleep')}${split(v)?range(v.start,v.pause,'work')+range(v.resume,v.end,'work'):range(v.start,v.end,'work')}${now==null?'':`<b style="left:${now/14.4}%"></b>`}</div>
  <div class="lc-axis" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
 }
 function dayline(v,now){
  return `<div class="lc-dayline"><div class="lc-times"><span>起床 <b>${clock(v.wake)}</b></span><strong>${shifts(v)}</strong><span>就寝 <b>${clock(v.bed)}</b></span></div>${track(v,now)}</div>`;
 }
 // Small window scene. The room stays warm as the city changes outside.
 function windowArt(s){
  const hour=s.minute/60,night=hour<5||hour>=19,dusk=hour<7||hour>=16;
  const sky=s.rain?['#314b64','#8ba7ae']:night?['#223457','#767398']:dusk?['#7b83ac','#ffb981']:['#2488a3','#b9e6d6'];
  const bg=night?'#283d52':'#426572',front=night?'#162b40':'#2c495d';
  return `<svg aria-hidden="true" class="lc-window" viewBox="0 0 320 108" preserveAspectRatio="xMaxYMid slice">
  <defs><linearGradient id="lcsky" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><linearGradient id="lcfade"><stop stop-color="#152a39"/><stop offset=".8" stop-color="#152a39" stop-opacity="0"/></linearGradient></defs>
  <path fill="url(#lcsky)" d="M0 0h320v96H0z"/>
  ${s.rain?'':`<circle fill="${night?'#e4f0ff':'#ffefb6'}" cx="212" cy="30" r="${night?10:15}"/><circle fill="#fff3a7" opacity=".1" cx="212" cy="30" r="29"/>`}
  <path fill="${bg}" d="M0 98V48h28v-8h14v18h26V29h16v-4h11v5h7v22h18v-9h17v-9h10v36h10V50h15v15h12v-8h11v7h23V53h29V34h30v21h17V23h18v20h11v55Z"/>
  <path fill="${front}" d="M5 95V77h66V63h18v11h27V61h12v5h14V53h3V24h1v29h3v13h3v13h26V65h29v17h33V45h18v21h20v-7h34v36Z"/>
  <path fill="none" stroke="${night?'#ffdf96':'#6f949e'}" stroke-width="2.2" stroke-dasharray="3 4" d="M182 70h23m-23 6h23m39-25h12m-12 6h12m-12 7h12m-12 6h12m-12 6h12M87 38h12M87 44h12"/>
  ${s.rain?`<path stroke="#bdd9e4" opacity=".62" d="${Array.from({length:37},(_,i)=>`M${80+i*7} ${((13*i)%87)}l-3 9`).join('')}"/>`:''}
  <path fill="none" stroke="#112530" stroke-width="6" d="M115 0v96m155-96v96m-274-5h326"/>
  <path fill="#735842" d="M0 94h320v14H0z"/><path fill="#a08562" d="M0 94h320v2H0z"/>
  <ellipse fill="#182733" opacity=".63" cx="189" cy="101" rx="29" ry="3"/>
  <path stroke="#e9dbb9" stroke-width="4" fill="none" d="M198 85q16-4 10 6-5 6-12 3"/>
  <path fill="#efd9a9" d="M172 80h29v10q0 10-9 10h-10q-9 0-9-9Z"/><ellipse fill="#654335" stroke="#ffefbf" stroke-width="2" cx="186.5" cy="80" rx="13.5" ry="2"/>
  <path fill="none" stroke="#fcf4e2" opacity=".7" stroke-width="1.5" d="M184 72q4-5 0-10t1-9m6 17q4-5 0-8"/>
  <path fill="#38665c" d="M250 77q-10-19-28-18 3 14 28 18m1-1q0-30 17-41 2 27-17 41Z"/>
  <path fill="#8bae68" d="M251 82q-17-19-12-40 14 8 12 40m0-4q4-20 26-24-7 19-26 24Z"/><path fill="#cbd4cb" d="M234 75h33l-4 24h-25Z"/><path fill="#87a8ab" d="M234 75h7l5 24h-8Z"/>
  <path fill="#1b3043" d="M288 0h32v93h-23l-8-17 10-9Z"/>
  <path fill="url(#lcfade)" d="M0 0h195v108H0z"/></svg>`;
 }
 D.homeUI=({btn,I,yen,meter,dur,eventTime,card,pairs,stats,names={}})=>{
  const open=(key,label,c='')=>btn('open',label,key,c);
  const depart=(s,label='稼働を開始',c='primary')=>btn('depart',I('motorcycle',18)+label,'',c,Math.max(s.body,s.sleepy)>=100);
  const endDay=s=>btn('endDay',I(s.ended?'play':'flag',15)+(s.ended?'終了を取り消す':'今日の稼働を終了'));
  const quickQuest=(s,small=false)=>{
   const q=D.special?.summary(s)||{unread:0,active:0,upcoming:0};
   const n=q.unread?`<b>新着 ${q.unread}</b>`:`開催中 ${q.active}　予告 ${q.upcoming}`;
   const summary=q.title&&q.title!=='臨時クエスト'?q.title+'　'+q.text:q.text;
   return open('special',I('flag',15)+`<span>臨時クエスト</span>${!small&&summary?`<strong>${summary}</strong>`:''}<span>${n}　›</span>`,'lc-quest'+(q.unread?' fresh':''));
  };
  const picker=(s,editor=false)=>{
   const a=activeStyle(s);
   return `<section class="lc-picker">
   <div class="row"><h3>${I('plan',17)} 稼働スタイル <small>${editor?'':'開始後も変更できます'}</small></h3>${editor?'<small>選ぶと、そのスタイルの基本時刻に戻ります</small>':open('schedule','時刻をカスタマイズ　›','link')}</div>
   <div class="lc-choices">${D.living.styles.map(o=>btn('style',`<span>${o.name}</span><small>${o.id===6?'設定自由':clock(o.schedule.start)+' – '+clock(o.schedule.end)}</small>`,o.id,o.id===s.style?'lc-picked':'',false,o.desc)).join('')}</div>
   <div class="lc-about"><div><b>${a.desc}</b><span><i>強み</i>${a.pros}</span><span><i>注意</i>${a.cons}</span></div>
   <div>${dayline(s.schedule,editor&&s.ready?s.minute:null)}<small>${I('flag',14)} ${a.quest}</small></div></div></section>`;
  };
  const schedule=s=>(s.ready?`<section class="lc-editor once72">
    <div class="row"><h3>本日だけ変更</h3><small>明日以降の基本時刻は変わりません</small></div>
    <div class="lc-inputs">${Object.entries(times).filter(([k])=>!['bed','wake'].includes(k)).map(([k,name])=>`<label>${name}<input type="time" id="only-${k}" value="${clock(D.living.timesOf(s)[k])}"></label>`).join('')}</div>
    <div class="row">${btn('once72','今日だけ適用','time','primary')}${btn('once72','今日は休養','rest')}${btn('once72','当日変更を解除','reset','',!G.day(s).once)}</div>
    </section><h3>基本スタイルと今後の予定</h3>`:'')+picker(s,true)+`<section class="lc-editor">
   <div class="row"><h3>${I('clock',17)} 基本の一日</h3><small>緑は稼働、青は睡眠の目安</small></div>
   <div class="lc-inputs">${Object.entries(times).map(([k,name])=>`<label>${name}<input type="time" id="life-${k}" value="${clock(s.schedule[k])}" required></label>`).join('')}</div>
   <p>出発から帰宅まで、日付をまたいで設定できます。休憩なしなら「休憩」と「再開」を、稼働時間を決めない場合は「出発」と「帰宅」を同じ時刻にしてください。</p>
   <div class="row">${open('plan','週間計画・目標')}${btn('saveSchedule',I('check',17)+' 入力した時刻を保存','','primary')}</div></section>`+
   card('予定の使い方',`<p>${s.ready?'スタイルを変えても売上目標は維持されます。':'最初の起床時刻と売上目標に反映されます。'} 時刻は提案の目安です。予定の外でも自由に出発・帰宅できます。</p>
   ${stats(s.goals.map((v,i)=>[['日商','週間売上','月間売上'][i]+'の目標',v?yen(v):'自由']))}
   <div class="row">${open(s.ready?'home':'intro',s.ready?'自宅・生活へ':'出発の準備へ')}${open('apps','配達アプリ・週間クエスト')}</div>`);
  const hint=(s,h)=>`<div class="lc-hint">${I(h.kind==='sleep'?'moon':h.kind==='rest'||h.kind==='meal'?'cup':'bolt',16)}<span>${h.text}</span></div>`;
  function desk(s){
   const h=D.living.hint(s),m=s.morning,r=s.receipt,a=activeStyle(s),d=L.departure(s);
   return `<section class="lc-desk">
   <div class="row"><h3 class="status">${I('home',18)} ${district().name}</h3><span class="lc-stamp">${s.ended?'本日終了':'自宅'}</span></div>
   ${m?.wakeAt===s.t?`<small>起床　睡眠 ${shortTime(m.sleep)} ・ 睡眠の質 ${m.quality}%<br>起床までの支出 ${yen(m.cost)}</small>`:''}
   ${r?.t===s.t?open('recap',`帰宅の記録　${r.count}件　${yen(r.gross)}　›`,'lc-recap'):''}
   <div class="lc-bike"><div><b>${L.vehicles[s.vehicle].name}</b>${open('shop','車両を変更　›','link')}</div>${D.vehicleArt(s)}</div>
   <div class="lc-tip"><div class="row"><b>${a.name}</b>${open('schedule','予定を変更　›','link')}</div>
   <small>${shifts(s.schedule)}</small>${hint(s,h)}
   <div class="lc-intent"><small>次は ${next(s,h)}</small><small>意欲 ${Math.round(d.intention)}　負担 ${d.expected}/10</small></div>
   ${s.rain?`<small>雨の負担${d.sheltered?'を軽減中':'あり'} ・ ${d.outlookBonus>.12?'注文の動きに期待':'稼ぎは街の反応次第'}</small>`:''}</div>
   ${depart(s,s.ended||r?.t>=s.lastWake?'再出発する':'稼働を開始','primary full')}
   <div class="lc-buttons">${open('home',I('cup',15)+' 食事・休養')}${open('night',I('moon',15)+' 就寝・起床',h.night?'lc-suggest':'')}</div>
   ${quickQuest(s,true)}
   <div class="row">${open('scenes','試遊シナリオ　›','link')}${open('home','時刻を指定　›','link')}</div>
   </section>`;
  }
  const health=s=>`<div class="lc-health">${[['身体疲労','body'],['精神疲労','mind'],['眠気','sleepy'],['空腹','hunger'],['意欲','motivation'],['満足度','sat']].map(([label,k],i)=>{
   const v=k==='hunger'?Math.floor(s[k]):Math.round(s[k]),r=i<4?v:100-v;
   const c=r>=85?'#ff857e':r>=65?'var(--orange)':i<4?'var(--cyan)':'var(--lime)';
   return `<div><span>${label}</span><b style="color:${c}">${v}</b>${meter(v/100,c)}</div>`;
  }).join('')}</div>`;
  const summary=s=>{
   const d=G.day(s),week=G.period(s,7),goal=s.goals[1],a=activeStyle(s),v=s.schedule;
   return `<div class="lc-summary"><div>
   <div class="row"><h3>${I('plan',16)} ${a.name}</h3>${open('schedule','時刻を変更　›','link')}</div>${dayline(v,s.minute)}
   </div><div>
   <div class="row"><h3>本日 ${yen(d.gross)}</h3>${open('plan','目標を編集　›','link')}</div>
   <div class="row"><span>今週 ${yen(week)} ${goal?' / '+yen(goal):' ・ 目標なし'}</span><b>${goal?week>=goal?'達成':'あと '+yen(goal-week):''}</b></div>${meter(goal?week/goal:0)}
   </div></div>`;
  };
  const action=(s,a)=>{
   const reason=a.disabled?(a.food&&s.hunger<D.living.cfg.minimumHunger?'満腹':a.cost>s.cash&&a.cost?'現金不足':'選択不可'):'';
   const cost=shortTime(a.minutes)+' ・ '+(a.cost?yen(a.cost):'無料');
   const body=`<small>${reason?reason+'　':''}${a.food?'空腹 −'+a.food+'　':''}${a.desc}</small>`;
   return btn(a.id==='hobby'?'hobby':'living',`<b>${a.name}</b><span>${cost}</span>${body}`,a.id==='hobby'?'':a.id,'lc-option',a.disabled,reason?a.name+'　'+reason+'　'+cost:'');
  };
  function meals(s,list){
   const food=list.filter(a=>a.food);
   const limit=D.living.cfg.minimumHunger;
   const line=s.hunger<limit?`今は満腹です。空腹が${limit}になると食べられます。`:`手持ち ${yen(s.cash)}　・　空腹 ${Math.floor(s.hunger)} / 100`;
   return `<section class="lc-section"><div class="row"><h3>${I('cup',17)} 食事を取る</h3><small>${line}</small></div>
   <div class="lc-meals ${food.length===3?'road':''}">${food.map(a=>action(s,a)).join('')}</div></section>`;
  }
  function food(s){
   return health(s)+meals(s,D.living.actions(s))+`<p>食事中はオファーが入りません。空腹が強いと疲れやすくなり、出発意欲も下がります。</p>`+
   open(s.mode==='home'?'home':'break',s.mode==='home'?'自宅へ':'休憩・仮眠へ');
  }
  function activities(s,h){
   const list=D.living.actions(s),hobby={id:'hobby',name:s.invited?'友人とコーヒー':'趣味の時間',minutes:120,cost:s.invited||s.cash<L.cfg.hobby?0:L.cfg.hobby,desc:'音楽とコーヒーで意欲・満足度アップ'};
   const temporary=s.receipt&&!s.receipt.rested&&!s.ended;
   return `<div class="lc-decide">${depart(s,s.ended||temporary?'再出発する':'稼働を開始',s.ended||h.night&&!temporary?'':'primary')}${endDay(s)}${open('night',I('moon',17)+' 就寝・次の起床へ',h.night&&!temporary?'primary':'')}</div>
   <small class="lc-fine">${s.ended?'今日は稼働終了。再出発でいつでも再開できます。':temporary?'一時帰宅中。食事や仮眠のあと、今日の続きから再出発できます。':'稼働を終了しても、就寝まで自由に過ごせます。'} 時間はこの画面を閉じて再生。S で次の判断へ。</small>
   ${meals(s,list)}
   <section class="lc-section"><div class="row"><h3>${I('home',17)} 自宅で過ごす</h3><small>${s.invited?'友人からのお誘いがあります。':'行動の途中でも切り上げられます。'}</small></div>
   <div class="lc-options">${list.filter(a=>!a.food).map(a=>action(s,a)).join('')}</div>
   <div class="lc-later">${action(s,hobby)}
    <div><small>指定時刻まで　・　過ぎた時刻は翌日</small>
    <div class="row"><input id="picked" type="time" aria-label="指定時刻" value="${clock(s.t+480)}">${btn('timepick','睡眠を開始','watchSleep')}${btn('timepick','起床まで進める','sleepMin')}${btn('timepick','起きて待つ','wait')}</div></div></div></section>`;
  }
  const busy=s=>card(names[s.mode]||'行動中',`<p>${!s.ready?'出発の準備を済ませると、生活の行動を選べます。':s.mode==='idle'?'外出中は食事・休憩・仮眠を選べます。':'今の行動を終えて自宅に戻ると、次の行動を選べます。'}</p>`+
   (!s.ready?open('intro','出発の準備に戻る'):s.mode==='idle'&&!s.offer&&!s.prompt?open('break','休憩・仮眠')+' '+open('food','食事を取る'):s.until&&!s.prompt?btn('resume','今の行動を切り上げる'):''));
  function page(s){
   const h=D.living.hint(s),risk=L.risk(s),daily=G.day(s),home=s.mode==='home'&&s.ready&&!s.prompt;
   const period=M.periodOf(s.day,s.minute),phase=h.phase===period?period:period+'　'+h.phase;
   const gear=s.gear.map(i=>L.gear[i].name).join(' ・ '),d=L.departure(s);
   return `<div class="lc-room"><div><small>${D.date(s.day)}　${phase}　${s.weather} ${M.temperature(s)}°C</small>
    <div><strong>${clock(s.t)}</strong><b>次は ${next(s,h)}</b></div>
    ${hint(s,h)}</div>${windowArt(s)}</div>
    ${summary(s)}${health(s)}${home?activities(s,h):busy(s)}${quickQuest(s)}
    <details class="lc-log"><summary>睡眠・体調の記録　　${risk.label}　・　${risk.carry}</summary>
    ${stats([['前の睡眠',dur(s.lastSleep)],['睡眠の質',Math.round(s.sleepQuality)+'%'],['睡眠不足',s.sleepDeficit.toFixed(1)+' 時間'],['普段の起床',clock(s.rhythm)]])}
    ${pairs([['予定',s.plan[s.day%7]],['前回の食事',s.meals?eventTime(s.lastMeal):'記録なし'],['出発意欲・予想負担',Math.round(d.intention)+' / 100　・　'+d.expected+' / 10'],['装備',gear||'装備なし']])}
    ${pairs([['最後の起床から',dur(s.t-s.lastWake)],['主な睡眠後の累計稼働',dur(s.dutyMin)],['休憩を挟まない連続稼働',dur(s.streakMin)],['外出中の休憩・仮眠',dur(s.breakMin)],['蓄積した過労',Math.round(s.debt)+' / 100'],['稼働リスク',risk.reason],['休まず働いた場合の残り目安',dur(risk.mins)],['自由時間',dur(daily.free)],['直近の出発　予想負担 / 実感',s.actual?s.expected+' / '+s.actual:'未出発']])}
    </details>`;
  }
  return {windowArt,page,desk,food,schedule,picker,endDay,hint};
 };
 D.homeUI.readSchedule=lookup=>{
  const v={};
  for(const k in times){
   const t=lookup('life-'+k)?.value;
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))return null;
   const [h,m]=t.split(':').map(Number);
   v[k]=60*h+m;
  }
  return v;
 };
})();
