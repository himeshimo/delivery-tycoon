
'use strict';
(()=>{
 const D=globalThis.DT,Q=D.special;
 D.specialUI=({btn,chip,I,yen,meter,platforms,dur,eventTime,card,row,pairs,grid,stats})=>{
  const span=t=>t<60?t+'分':dur(t);
  const banner=(s,q)=>`${platforms(s,q.p)} <span>${q.fresh?chip('新着','gold')+' ':''}${chip(Q.state(s,q),Q.running(s,q)&&q.joined?'hot':'')}</span>`;
  function detail(s,q){
   const meta=Q.catalogue[q.kind],future=s.t<q.start,active=Q.running(s,q),next=Q.next(q);
   const signup=meta.register?(q.joined?'事前登録済み':future?'開始前に登録':'未登録 ・ 受付終了'):'自動参加';
   const milestone=q.tiers.at(-1)[0];
   const remaining=!q.joined?'':future?'開始まで '+span(q.start-s.t):
    active&&next?'残り '+span(q.end-s.t)+' ・ あと'+(next[0]-q.done)+'件で ＋'+yen(next[1]-q.paid):
    q.paid?'獲得 '+yen(q.paid):'達成なし';
   const tiers=q.tiers.map(([n,total],i)=>{
    const extra=total-(q.tiers[i-1]?.[1]||0);
    return row(`${q.done>=n?'✓ ':''}${n}件`,`${yen(total)} <small>（＋${yen(extra)}）</small>`);
   }).join('');
   return card(banner(s,q),`<h3>${q.title}<small>${Q.area(q)}</small></h3>`+
    meter(q.done/milestone,D.market.platforms[q.p].color)+
    row(q.done+' / '+milestone+'件',remaining||signup)+
    pairs([['発表',eventTime(q.announced)],['開始',eventTime(q.start)],['終了',eventTime(q.end)],['参加条件',signup]])+
    (meta.rule?`<p>${meta.rule}</p>`:'')+
    `<small>完了件数　／　累計報酬（今回の加算額）</small>${tiers}`+
    (future&&!q.joined?btn('specialJoin','参加登録　残り '+span(q.start-s.t),q.id,'primary full'):
     active&&q.joined?'<p class="orange">参加者が集中。通常の報酬と鳴り方に注意。</p>':''));
  }
  function page(s){
   const m=s.special;
   if(!m)return '';
   const ready=m.list.filter(q=>Q.eligible(s,q)).sort((a,b)=>a.end-b.end);
   const future=m.list.filter(q=>q.start>s.t).sort((a,b)=>a.start-b.start);
   const locked=m.list.filter(q=>Q.running(s,q)&&!q.joined);
   const archive=m.list.filter(q=>s.t>=q.end||Q.state(s,q)==='達成');
   const head=stats([['新着',m.unread+'件'],['参加中',ready.length+'件'],['全段達成',m.stats.completed+'件'],['獲得累計',yen(m.stats.paid)]]);
   const section=(title,list)=>list.length?`<h3>${title}　${list.length}件</h3>`+grid(list.map(q=>detail(s,q)).join('')):'';
   return head+
    `<div class="row">${btn('open',I('apps',15)+' 週間クエスト・待機設定','apps')}${m.unread?btn('specialRead','新着を既読にする'):''}</div>`+
    (m.weeklyUntil>s.t?`<p class="greenText">GO EATS　${eventTime(m.weeklyUntil)} に週間クエストを更新します。</p>`:'')+
    `<p>対象地区の店舗で受け取り、期間内に届けると1件です。終了時刻ちょうどの完了とキャンセルは対象外。複数配達は届けた件数で数えます。条件が重なると週間・臨時ともに加算。段階ごとに累計報酬の差額を支払います。</p>`+
    section('開催中',ready)+section('開催予定',future)+
    (!ready.length&&!future.length?card('次の臨時クエスト','<p>雨の予報や注文の集中で募集が始まることがあります。自宅でも通知を受け取れます。</p>'):'')+
    section('開催中 ・ 登録締切',locked)+
    (archive.length?`<h3>達成・終了　${archive.length}件</h3>`+archive.map(q=>`<details><summary style="padding:10px 0;cursor:pointer">${q.fresh?chip('新着','gold'):''} ${eventTime(q.end)}　${platforms(s,q.p)}　${q.title}　${Q.state(s,q)} ・ ${q.done}件 ${yen(q.paid)}</summary>${detail(s,q)}</details>`).join(''):'')+
    '<p>直近32件を表示。参加しない場合や達成後も、開催期間中は他の配達員が集まりやすくなります。</p>';
  }
  function compact(s){
   if(!s.special)return '';
   const x=Q.summary(s),indicator=x.unread?chip('新着 '+x.unread,'gold'):x.active?chip('参加中 '+x.active,'hot'):'›';
   const brand=x.p==null?'':`<span style="color:${D.market.platforms[x.p].color}">${D.market.platforms[x.p].name}　</span>`;
   return btn('open',`<span style="display:block;width:100%;text-align:left;line-height:1.6;font-size:12px"><span class="row"><strong style="font-size:13px">臨時クエスト</strong>${indicator}</span>${brand}${x.p==null?'':x.title+'<br>'}<span style="color:#b8cede">${x.text}</span></span>`,'special','full');
  }
  function offer(s,o){
   if(!s.special||!o?.orders)return '';
   const possible=[...new Set(o.orders.flatMap(order=>Q.targets(s,order,o.p)))].sort((a,b)=>a.end-b.end);
   if(!possible.length)return '';
   const q=possible[0],[goal,total]=Q.next(q),extra=possible.length>1?' ほか'+(possible.length-1)+'件':'';
   const tight=s.t+(o.routeEta??o.eta)>=q.end;
   return `<div class="${tight?'orange':'greenText'}" style="font-size:12px">${q.title}${extra} ・ ${D.clock(q.end)}まで${tight?'（期限注意）':''} ・ あと${goal-q.done}件で＋${yen(total-q.paid)}</div>`;
  }
  return {page,compact,offer};
 };
})();

