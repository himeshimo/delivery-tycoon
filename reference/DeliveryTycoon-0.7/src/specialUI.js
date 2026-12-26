
'use strict';
(()=>{
 const D=globalThis.DT,Q=D.special;
 D.specialUI=({btn,chip,I,yen,meter,platforms,dur,eventTime,card,row,pairs,grid,stats})=>{
  const span=t=>t<60?t+'分':dur(t);
  const banner=(s,q)=>`${platforms(s,q.p)} <span>${q.fresh?chip('新着','gold')+' ':''}${chip(Q.state(s,q),Q.running(s,q)&&q.joined?'hot':'')}</span>`;
  function detail(s,q){
   const meta=Q.catalogue[q.kind],future=s.t<q.start,active=Q.running(s,q),next=Q.next(q);
   const signup=meta.register?(q.joined?'事前登録済み':future?'開始前に登録':'未登録 ・ 受付終了'):'自動参加';
   const [max,cap]=q.tiers.at(-1);
   const progress=next?(active||future?'あと'+(next[0]-q.done)+'件で'+'追加'+yen(next[1]-q.paid):'受付終了'):'全段階クリア';
   const tierRows=q.tiers.map(([n,total],i)=>'<tr class="'+(n<=q.done?'paid6':n===next?.[0]?'target6':'')+'"><td>'+(n<=q.done?'✓ ':'')+n+'件</td><td>＋'+yen(total-(q.tiers[i-1]?.[1]||0))+'</td><td>'+yen(total)+'</td></tr>').join('');
   return card(banner(s,q),'<div class="qTop">'+q.title+' ・ '+Q.area(q)+'</div>'+
    `<div class="due7 ${active&&next&&q.joined&&q.end-s.t<=60?'tight7':''}">${active&&next?'残り '+span(q.end-s.t)+'　・　':future?'開始まで '+span(q.start-s.t)+'　・　':''}${eventTime(q.end)} 終了</div>`+
    '<strong class="qNext">'+(!future&&!q.joined?'登録締切':progress)+'</strong>'+
    row(q.done+' / '+max+'件','獲得 '+yen(q.paid)+'　最大 '+yen(cap))+
    meter(q.done/max,D.market.platforms[q.p].color)+
    '<table class="tier6"><thead><tr><th>達成条件</th><th>追加報酬</th><th>累計報酬</th></tr></thead><tbody>'+tierRows+'</tbody></table>'+
    
    (future&&!q.joined?btn('specialJoin','参加登録　'+D.clock(q.start)+' まで',q.id,'primary full'):'')+
    '<p class="fine6">'+signup+' ・ 開始 '+eventTime(q.start)+'<br>発表 '+eventTime(q.announced)+(meta.rule?'<br>'+meta.rule:'')+'</p>');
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
    section('開催中',ready)+section('開催予定',future)+
    (!ready.length&&!future.length?card('次の臨時クエスト','<p>雨の予報や注文の集中で募集が始まることがあります。自宅でも通知を受け取れます。</p>'):'')+
    section('開催中 ・ 登録締切',locked)+
    (archive.length?`<h3>履歴　達成・終了　${archive.length}件</h3>`+archive.map(q=>`<details><summary style="padding:10px 0;cursor:pointer">${q.fresh?chip('新着','gold'):''} ${eventTime(q.end)}　${platforms(s,q.p)}　${q.title}　${Q.state(s,q)} ・ ${q.done}件 ${yen(q.paid)}</summary>${detail(s,q)}</details>`).join(''):'')+
    '<p>受取店舗の地区と配達完了時刻で判定。締切時刻ちょうどの完了と取消分は対象外。週間特典と併用できます。直近32件を表示。参加しない場合や達成後も、開催期間中は他の配達員が集まりやすくなります。</p>';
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

