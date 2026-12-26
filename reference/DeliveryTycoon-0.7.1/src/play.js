
'use strict';
(()=>{
 const D=globalThis.DT,{game:G,market:M,traffic:T,life:L,special:Q}=D;
 // Presentation uses only committed events, visible offers and current local conditions.
 D.play=({btn,I,chip,yen,km,hh,pct,service,eventTime,meter,modeName,decision,delays,Y,H})=>{
  const link=(to,label,cls='')=>btn('open',label,to,cls);
  const ico=(i,t)=>I(i,16)+t;
  const loc=z=>D.zones[z].name;
  const line=(a,b)=>`<div class="row"><b>${a}</b><span>${b}</span></div>`;
  const actions=buttons=>`<div class="pActions">${buttons}</div>`;
  const nextQ=q=>{const [n,total]=Q.next(q);return `あと${n-q.done}件で＋${yen(total-q.paid)}`};
  const quest=(s,p,z)=>{
    const q=s.special.list.find(x=>x.p===p&&Q.eligible(s,x)&&(x.z===-1||x.z===z));
    if(q)return q.title+'　'+nextQ(q);
    const week=G.quest(s);
    return p===0&&week.left?'週間 あと'+week.left+'件で＋'+yen(week.bonus):'';
  };
  function reason(s,i){
    const z=G.zone(s),m=M.read(s,z);
    const bonus=quest(s,i,z);
    if(bonus)return bonus;
    const recent=s.inbox.filter(x=>x.p===i&&x.z===z&&s.t-x.t<90);
    if(recent.length>=2)return `直近${recent.length}組　平均 ${yen(recent.reduce((a,x)=>a+x.pay,0)/recent.length)} ・ ${(recent.reduce((a,x)=>a+x.km,0)/recent.length).toFixed(1)}km`;
    if(!m.intensities[i])return '現在この付近に対象の注文なし';
    if(i===0)return m.surge?'単価上昇中 ・ 短距離に注目':'短距離中心 ・ 件数を積む';
    if(i===1)return /昼|夜/.test(m.peakName)?m.peakName+' ・ '+M.campaign(s,i):'食事のピークに強い';
    if(i===2)return '遠方にも配達 ・ 帰路を確認';
    return M.campaign(s,i);
  }
  function offer(s,o,speed,risk){
    const p=M.platforms[o.p],t=T.plan(s,o.orders),value=M.value(s,o,t),n=o.orders.length;
    const kind=o.addon?'追加 1件':n===3?'トリプル':n===2?(o.orders[0].store===o.orders[1].store?'同店':'別店')+'ダブル':'シングル';
    const end=t.steps.at(-1).node,back=T.path(s,end,D.config.home),z=D.nodes[end].z,home=T.home(s);
    const delta=Math.ceil(back.minutes)-home.minutes;
    const onWay=o.during==='move'?'移動中':o.during==='return'?'帰宅中':'';
    const special=o.orders.flatMap(x=>Q.targets(s,x,o.p)).sort((a,b)=>a.end-b.end)[0];
    const bonus=special?special.title+' '+nextQ(special)+(s.t+t.minutes>=special.end?' ・ 期限注意':''):o.p===0&&G.quest(s).left?'週間 あと'+G.quest(s).left+'件':o.p===3?M.campaign(s,o.p):'';
    const warn=t.minutes+back.minutes+10>=risk.mins;
    const stops=t.steps.map((b,i)=>{
     const pick=b.type==='pickup',fresh=o.addon&&b.ids.some(id=>o.orders.some(x=>x.id===id));
     return `<div class="${pick?'take':'give'}"><i>${i+1}</i><small>${pick?'受取':'配達'}</small><b>${pick?M.stores[b.store].name:D.address(b.node)}</b>${b.ids.length>1?'<em>×'+b.ids.length+'</em>':''}${fresh?'<em>追加</em>':''}</div>`;
    }).join('');
    const hot=value.hot;
    let streak=1;
    if(hot)for(const x of s.inbox.slice(1)){if(!x.hot||s.t-x.t>90)break;streak++}
    return `<article class="jobCard identity${o.p} ${hot?'prime':''}" style="--p:${p.color}">
     <div class="row">${service(o.p)}<span>${hot?'<b class="sunrise">★ '+(streak>1?streak+'組連続':'高効率')+'</b> ':''}${onWay} ${kind}</span></div>
     <div class="quote"><strong>${o.addon?'＋':''}${yen(o.pay)}</strong><span class="hour7" title="提示報酬を所要時間で換算。待機と帰路、経費を含みません。追加は増分で計算。"><small>推定案件時給</small>${yen(Math.round(60*o.pay/Math.max(1,t.extraTime)))}</span><b>${o.addon?'合流後 ':'約 '}${t.minutes}分 <small>・</small> ${km(t.km)}</b></div>
     ${o.addon?`<div class="addDelta">追加分　＋${t.extraTime}分　＋${km(t.extraKm)}　／　同じサービスで配達</div>`:''}
     <div class="pStops">${stops}</div>
     <div class="row quoteInfo"><b>走行費引き ${yen(value.rate)}/時</b><span class="${warn?'orange':''}">${loc(z)} ・ 帰宅${Math.ceil(back.minutes)}分${delta?'（'+(delta>0?'＋':'−')+Math.abs(delta)+'分）':''}${warn?' 余力注意':''}</span></div>
     ${bonus||onWay?`<div class="bonusInfo">${bonus}${onWay?(bonus?'　':'')+'見送りで'+(o.during==='return'?'帰宅':'移動')+'を継続':''}</div>`:''}
     <div class="choice6">${btn('reject','見送り <kbd>R</kbd>',o.id)}${btn('accept',(o.addon?'追加を受諾':'受諾する')+' <kbd>A</kbd>',o.id,'primary')}</div>
     <div class="timer6"><span>${speed?'残り':'一時停止中'} <b id="seconds">${Math.ceil(o.leftMs/1000)}</b> 秒</span><div class="bar"><i id="countBar" style="width:${100*o.leftMs/o.windowMs}%;background:var(--accent,var(--p))"></i></div></div>
    </article>`;
  }
  function home(s){
   const h=D.living.hint(s),r=G.day(s),record=s.receipt,summary=record?.summary;
   const atHome=record&&!record.rested&&(!s.morning||s.morning.wakeAt<=record.t)&&(!s.lastNap?s.lastWake<=record.t:true);
   const old=atHome&&summary&&summary.day!==s.day,closed=s.ended,hit=!!(closed&&summary?.hit);
   const label=closed?(hit?'目標達成 ・ 稼働終了':'本日の稼働終了'):atHome?'一時帰宅 ・ 休憩中':s.lastWake===s.t?'おはようございます':'自宅で過ごす';
   const q=Q.summary(s),ready=!!h.agenda.next,active=!!h.agenda.active&&!(atHome&&h.agenda.next?.resume),skipFocus=!closed&&ready&&!active&&['wait','free'].includes(h.kind)&&!h.night;
   const go=btn('depart',ico('motorcycle',r.work||atHome||closed?'再出発':'稼働を開始'),'',!closed&&h.kind==='depart'?'primary':'',Math.max(s.body,s.sleepy)>=100);
   const act=(id,name,focus=false)=>btn('living',name,id,focus?'primary':'',!!D.living.actions(s).find(x=>x.id===id)?.disabled);
   const food=s.hunger>=D.living.cfg.minimumHunger,meal=act('homeMeal','食事',h.kind==='meal'&&(!atHome||closed));
   const night=link('night',ico('moon','就寝・翌日へ'),closed&&h.kind==='sleep'?'primary':'');
   const pause=act('rest','休憩',h.kind==='rest'&&(!food||!atHome));
   const both=btn('mealRest','食事＋休憩 70分','',h.kind==='meal'||h.kind==='rest'?'primary':'',!food);
   const day=old?summary:r;
   const status=`${old?D.date(summary.day):'本日'}　${yen(day.gross)} ・ ${day.count}件 ・ ${hh(day.work)}`;
   const target=old?summary.target:s.goals[0],remain=target>day.gross?'　あと '+yen(target-day.gross):'';
   const info=closed?status+(hit?'　達成率 '+Math.floor(100*day.gross/summary.target)+'%':'')+`　満足度 ${Math.round(s.sat)}`:atHome?status+remain:`前回の就寝 ${D.clock((s.lastWake-s.lastSleep+1440)%1440)} ・ 睡眠 ${hh(s.lastSleep)}`;
   const end=btn('endDay',closed?'終了を取り消す':'今日は終了','','quiet6');
   const start=active?'稼働予定中　'+D.clock(h.agenda.active.to)+'まで':ready?(h.agenda.next.resume?'再開 ':'出発 ')+eventTime(h.nextStart)+'（あと'+hh(h.nextStart-s.t)+'）':'出発は自由';
   const point=closed?'次の起床 '+D.clock(h.wake)+' 予定':start;
   const next=active?link('schedule','予定を確認'):btn('toPlan',ico('skip',ready?'稼働予定までスキップ':'次のピークまで'),'',skipFocus?'primary':'');
   return `<section class="room6 ${hit?'win6':''}"><div class="row"><h3>${ico(hit?'flag':'home',label)} <small>${closed?'お疲れさまでした':atHome?'次の稼働に備える':!active&&ready?(h.night?'就寝準備':h.agenda.paused?'休憩予定':'自由時間'):''}</small></h3>${link('schedule',D.living.styles[s.style].name+' ›','link')}</div>
   <div class="homeFact"><b>${info}</b>${atHome?link('recap','振り返り ›','link'):''}</div>
   <div class="row forecast6"><span>${point}　・　${h.peakName}まで ${hh(h.nextPeak-s.t)}</span>${link('special',q.unread?'新着クエスト '+q.unread+'件':'臨時クエスト','link'+(q.unread?' orange':''))}</div>
   <div class="pHint">${!closed&&!active&&ready&&h.kind==='depart'?'予定外 ・ ':''}${h.text}</div>
   ${actions(closed?act('free','自由時間',h.kind==='free')+meal+act('bath','入浴')+night+go:atHome?both+pause+act('nap','仮眠')+act('free','自由時間')+go:go+act('prep','出発準備')+meal+pause+act('nap','仮眠')+act('free','自由時間'))}
   ${actions((closed?link('report','稼働分析'):next)+(atHome&&!closed?meal:'')+link('home','生活の詳細')+(closed?act('prep','次の出発準備'):night)+(atHome||closed||r.work?end:link('scenes','試遊シナリオ')))}
   </section>`;
  }
  function returnPage(s){
   const back=T.home(s),info=G.homeIntent(s),risk=L.risk(s),urgent=back.minutes+12>=risk.mins;
   const status=info.hit?'目標達成 ・ 稼働終了へ':'一時帰宅 ・ 休憩へ';
   const online=!s.enabled.some(Boolean)||s.session?.closed;
   const item=(v,title,note,disable=false)=>btn('backPlan',`<b>${title}</b><small>${note}</small>`,v,v==='direct'?'default6':'',disable);
   return `<div class="return6"><small>${loc(G.zone(s))}　→　桜凪町の自宅</small>
    <h2>${km(back.km)}　約${back.minutes}分　<span>走行費 約${yen(back.km*L.vehicles[s.vehicle].kmCost)}</span></h2>
    <p class="${urgent?'orange':''}">${risk.label}　限界目安 ${hh(risk.mins)} ・ ${urgent?'余力が少ないので直帰を推奨':status}。帰宅後に予定を変えられます。</p>
    ${item('direct','オフラインで直帰','新しい依頼を受けずに帰る')}
    ${item('online','オンラインで帰宅','途中で受諾すると店舗へ向かいます',online)}
    ${item('toward','自宅方面の案件を探す','最終配達先から自宅への距離が200 m以上短くなる依頼のみ',online)}
    ${item('rest','現地で20分休んでから直帰','休憩後、自動でオフライン帰宅。途中で切り上げると待機に戻ります',s.mode!=='idle')}
    ${online?'<p>現在は受信できるアプリがありません。</p>':''}</div>`;
  }
  function areas(s){
   return `<div class="row"><b>目的地を選択</b>${btn('moveOnline','移動中の受信 '+(s.moveOnline?'ON':'OFF'))}</div><p>受信率は今の待機設定での1分あたりの目安です。</p><div class="area6">`+
    D.zones.map(({id,name})=>{
      const t=T.path(s,s.loc,id*9+4),m=M.read(s,id);
      return btn('district',`<b>${name}</b><small>${km(t.km)} ・ 約${Math.ceil(t.minutes)}分</small><span>受信 ${pct(m.frequency)}　×${m.price.toFixed(2)}</span>`,id);
    }).join('')+'</div>';
  }
  return {offer,home,reason,returnPage,areas,quest,actions,ico,link,line};
 };
})();

