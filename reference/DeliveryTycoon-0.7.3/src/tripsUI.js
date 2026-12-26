
'use strict';
(() => {
 const D=globalThis.DT;
 D.tripsUI=({btn,chip,yen,platforms,eventTime,card,row,pairs,grid,stats})=>{
  const mins=n=>Math.round(n)+'分';
  const pct=n=>Math.round(n*100)+'%';
  const rate=(amount,minutes)=>minutes>0?yen(amount*60/minutes):'—';
  const goal=d=>!d.goal?'目標なし':d.gross>=d.goal?'目標達成':'目標まで '+yen(d.goal-d.gross);
  const district=x=>D.zones[x.to].name;
  const result=x=>x.forced?'強制帰宅':!x.count?'全件取消':x.cancel?'一部取消':'配達完了';
  const sign=n=>(n>=.05?'＋':'')+(Math.round(n*10)/10).toFixed(1);
  const label=(a,b)=>`<span class="tr5-line"><span>${a}</span><b>${b}</b></span>`;
  const time=(x,d)=>d?.initial??x.estimate;
  function strip(s){
    const x=s.trips[0];if(!x)return '';
    const m=x.end-x.start,d=x.detail;
    const pay=yen(x.paid)+(d?.bonus?' <small>特典込</small>':'');
    return btn('tripDetail',label(platforms(s,x.p)+'　'+result(x),'<span class="tr5-total">'+pay+'</span>')+
      label(district(x)+' ・ '+x.count+'件 / '+mins(m),'案件時給 '+rate(x.paid,m))+
      (d?label('本日 '+yen(d.gross),goal(d)):'')+'<span class="tr5-link">内訳を見る　›</span>',0,'tr5-strip');
  }
  function list(s){
    if(!s.trips.length)return card('配達リザルト','<p>最初の配達が終わると、所要時間と経路、収益の内訳が残ります。</p>');
    return '<p>直近40組までを表示します。案件時給は受諾から終了までの売上換算で、チップと達成報酬を含みます。</p>'+
      '<div class="tr5-list">'+s.trips.map((x,i)=>{
        const m=x.end-x.start;
        return btn('tripDetail',`<span>${platforms(s,x.p)}<small>${eventTime(x.end)}</small></span>
          <span>${D.zones[x.from].name} → ${district(x)}<small>${result(x)}　${x.count}件${x.cancel?' ・ 取消'+x.cancel+'件':''}</small></span>
          <span>${mins(m)}<small>${x.km.toFixed(1)} km</small></span><span>${yen(x.paid)}<small>案件時給 ${rate(x.paid,m)}</small></span><b>›</b>`,i,'tr5-item');
      }).join('')+'</div>';
  }
  function stages(d,m){
    const parts=[['店舗まで',d.shopMin,'#61baff'],['調理待ち・受取',d.cookMin,'#f6bf67'],
      ['配達先まで',d.dropMin,'#6cd7bb'],['受け渡し',d.doorMin,'#bf9cec']];
    return (m?'<div class="tr5-stages" aria-hidden="true">'+parts.map(([,n,c])=>
      `<i style="background:${c};width:${100*n/m}%"></i>`).join('')+'</div>':'')+
      parts.map(([name,n,c])=>row(`<i style="background:${c}" class="tr5-dot"></i>${name}`,mins(n))).join('');
  }
  function journey(x,d,m){
    const delays=Object.entries(x.delays).filter(([,n])=>n>0);
    const traffic=delays.reduce((sum,[k,v])=>['調理待ち','受け渡し'].includes(k)?sum:sum+v,0);
    const policy=D.traffic.modes[x.policy];
    const route=x.switched&&x.policy!==x.finalPolicy?policy+' → '+(D.traffic.modes[x.finalPolicy]||'変更あり'):policy;
    const gain=x.routeGain?'迂回選択時の推定短縮 '+mins(x.routeGain):x.switched?'迂回を選択':d?.nav?.length?'元の経路を継続':'手動変更なし';
    const choices=d?.nav?.map(r=>{
      const balance=r.cost>0?'＋'+yen(r.cost):r.cost<0?yen(r.cost):'ほぼ同額';
      return card('迂回判断　'+D.clock(r.at)+'　'+r.reason, pairs([
        ['元の経路で残り（推定）',(r.ranges?r.ranges[0].join('〜')+'分':mins(r.keep))+' ・ '+r.keepKm.toFixed(2)+' km'],
        ['迂回で残り（推定）',(r.ranges?r.ranges[1].join('〜')+'分':mins(r.alternate))+' ・ '+r.alternateKm.toFixed(2)+' km'],
        ['迂回の経費差（推定）',balance],
        [r.change?'迂回を選択':'元の経路を継続','判断から終了まで '+mins(x.end-r.at)]])+
        '<p>判断後に発生した待ち時間や追加案件も実績に含みます。選ばなかった経路との差は推定です。</p>');
    }).join('')||'';
    const eta=d?[['受諾時の見込み',mins(time(x,d))],...(d.added?[['追加受諾で増えた見込み',mins(d.added)]]:[])]:[['追加込みの見込み',mins(x.estimate)]];
    const diff=m-x.estimate;
    const zone=D.zones[x.to];
    return grid(card('所要時間',pairs([...eta,['実績',mins(m)+(diff?'（'+(diff>0?'＋':'')+mins(diff)+'）':'（見込み通り）')]])+
        (d?stages(d,m):'')+(x.cancel?'<p>所要時間には取消までの移動と待機も含みます。</p>':''))+
      card('経路と遅延',pairs([['優先条件',route],['経路変更',gain],
        ...(d?[['車両',D.life.vehicles[d.vehicle].name],['坂道を走った距離',d.hillKm.toFixed(1)+' km']]:[]),
        ['交通によるロス',mins(traffic)]])+
        (delays.length?'<p>'+delays.map(([k,n])=>k+' ＋'+mins(n)).join(' ・ ')+'。ロスは各工程の内数です。見込みに含まれていた遅れも記録します。</p>':'')+
        (!choices&&x.routeGain?'<p>迂回時点での比較です。実際の短縮時間は観測できません。</p>':'')))+
      choices+grid((d?card('受諾からの変化',pairs([['身体疲労',sign(d.body)],['精神疲労',sign(d.mind)],['眠気',sign(d.sleepy)],['意欲',sign(d.motivation)]])):'')+
      card('終了地点　'+zone.name,'<p>'+zone.desc+'</p>'+(d?pairs([['終了時の営業店舗',d.open+'店'],['地域単価','×'+d.price.toFixed(2)],['待機した場合の受信率',pct(d.frequency)+' / 分']]):'')));
  }
  function accounting(d,m,x){
    const tip=d.orders.reduce((sum,o)=>sum+o.tip,0);
    const awards=[];
    const items=d.orders.map(o=>{
      const q=o.weekly;
      if(q)awards.push(row('GO 週間　'+D.date(q.start/1440)+'〜',q.done+' / '+q.count+'件'+(q.bonus?'　＋'+yen(q.bonus):'')));
      for(const a of o.special)awards.push(row(a.title,a.done+' / '+a.target+'件'+(a.bonus?'　＋'+yen(a.bonus):'')));
      return row(D.market.badge(o.store)+D.market.stores[o.store].name+' → '+D.address(o.to),
        o.done?D.clock(o.deliveredAt)+'　'+yen(o.amount)+(o.tip?' ＋チップ '+yen(o.tip):''):'取消　'+yen(o.amount)+' は対象外');
    }).join('');
    const fee=x.paid-d.bonus-tip;
    return grid(card('獲得報酬',pairs([['配達報酬',yen(fee)],['チップ',yen(tip)],['週間クエスト',yen(d.bonus-d.specialBonus)],
      ['臨時クエスト',yen(d.specialBonus)],['走行経費',yen(d.fuel)],['経費差引後',yen(x.paid-d.fuel)]]))+
      card('終了時の累計',pairs([['当日の売上',yen(d.gross)],['日次目標',goal(d)],['当日の稼働時給',rate(d.gross,d.work)],
        ['この案件の時給',rate(x.paid,m)],['達成報酬を除く案件時給',rate(x.paid-d.bonus,m)]])+
        '<p>時給は経費を引く前の売上換算です。当日の稼働時間には待機と空車移動も含み、午前0時に区切ります。</p>'))+
      card('注文別の内訳',items)+card('配達ごとのクエスト進捗',awards.join('')||'<p>対象の配達はありません。</p>');
  }
  function detail(s,index){
    const x=s.trips[index];
    if(!x)return list(s);
    const m=x.end-x.start,d=x.detail;
    return `<div class="tr5-head">${btn('open','‹　配達履歴','trips','link')}${platforms(s,x.p)}${chip(result(x),x.cancel?'gold':'hot')}<small>${eventTime(x.start)} → ${eventTime(x.end)}</small></div>`+
      stats([['獲得報酬',yen(x.paid)],['配達完了',x.count+'件'],['所要時間',mins(m)],['案件時給',rate(x.paid,m)],['走行距離',x.km.toFixed(1)+' km']])+
      (!d?'<p>以前のバージョンで受諾した案件のため、保存されている項目のみ表示します。</p>':'')+
      journey(x,d,m)+(d?accounting(d,m,x):'');
  }

  function review(s,compact=false){
    const b=s.steps[0],j=s.job;
    if(!D.trips.isWaiting(s,b))return '';
    const active=s.prompt==='incident',k=b.kitchen||{},rows=D.trips.items(s,b);
    const lo=k.lo??b.waitLo??b.wait,hi=k.hi??b.waitHi??b.wait;
    const current=D.events.waitLabel(b),ready=rows.filter(r=>r.ready).length;
    const status=b.spent>=hi&&ready<rows.length?'当初の見込みを超過':k.update||'';
    const stripe=`<div class="tr5-wait">${label('当初 '+lo+(lo!==hi?'〜'+hi:'')+'分 ・ '+b.spent+'分経過',current==='まもなく'?current:'あと '+current)}
      ${status?`<div class="orange">${status}</div>`:''}
      ${rows.length>1?`<div>完成済み ${ready} / ${rows.length}件</div>`:''}</div>`;
    if(!active&&!compact)return stripe+btn('kitchen','調理待ちを再判断','review','full tr5-review',!!s.reroute);
    if(!active)return `<div class="split73"><span>当初 ${lo}〜${hi}分　${status}</span><span>${rows.length>1?'完成済み '+ready+' / '+rows.length+'件':''}</span></div>`;
    const c=D.events.cfg.pickup,n=rows.length;
    const forfeited=rows.reduce((sum,r)=>sum+r.o.pay,0);
    const orders=j.orders.filter(o=>!o.cancelled&&!o.done);
    const total=orders.reduce((sum,o)=>sum+o.pay,0);
    const canAsk=!b.asked&&ready<n;
    const chance=s.incident.askChance??k.chance??Math.round(c.contactSuccess*100);
    const go=j.p===0&&s.rank.active;
    const q=D.game.quest(s);
    const due=j.p===0&&q.left?'GO週間 あと'+q.left+'件。':'';
    const specials=new Set(rows.flatMap(({o})=>(D.special?.targets?.(s,o,j.p)||[]).map(q=>q.title)));
    const zone=D.market.read(s,D.nodes[b.node].z);
    const market=zone.open?'地域単価 ×'+zone.price.toFixed(2)+'。待機中はほかの依頼を受けられません。':'この地区の営業店は現在0店です。';
    const parts=n>1?rows.map(({o,ready})=>`<div class="tr5-dish"><span><b>${D.address(o.to)}</b><small class="${ready?'greenText':''}">${ready?'完成済み':'調理中'} ・ ${yen(o.pay)}</small></span>${btn('kitchen','この1件を取消',o.id,'tr5-cancel')}</div>`).join(''):'';
    return `<div class="tr5-kitchen"><h3 class="orange">${s.incident.title}</h3>
      ${label(D.market.stores[b.store].name,'残り報酬 '+yen(total))}${stripe}
      <div class="options">${btn('resolve',b.spent?'待機を続ける':'待機する','wait','primary')}${btn('kitchen','1分だけ待つ','minute')}
      ${btn('resolve',b.asked?'問い合わせ済み':ready===n?'完成済み':'問い合わせる','ask','tr5-inquiry',!canAsk)}
      ${btn('resolve','この店の'+n+'件を取消','cancel','tr5-cancel')}</div>
      ${canAsk?`<small>問い合わせは1回。${chance}%で優先、混雑時は＋1〜3分。</small>`:''}
      ${parts}
      <small>この店の全件取消で ${yen(forfeited)} を放棄。1件ごとに意欲−${c.cancelMotivation}、精神疲労＋${c.cancelMind}${go?'。GOの取消率に反映':''}。消費した時間と経費は残ります。</small>
      <small>${due}${[...specials].map(t=>t+' 対象。').join('')}取消分はクエストに加算されません。</small>
      <small>${market}</small></div>`;
  }
  return {list,detail,strip,review};
 };
})();

