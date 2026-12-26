'use strict';
(()=>{
 const D=globalThis.DT,{game:G,market:M,special:Q}=D;
 const names=['GO','DELI','FLASH','NEX'];
 // Rendering the device never advances either RNG. Only public offers,
 // today's completed orders, listed quests and current conditions are read.
 D.partners=(s,{btn,service,yen,pct,compact,I,P})=>{
   const i=s.appView??s.job?.p??0,z=G.zone(s),m=M.read(s,z),a=G.day(s).platforms[i];
   const factor=m.frequency>0?M.dispatchChance(s,z)/m.frequency:1;
   const odds=n=>pct(factor*(1-Math.exp(-m.intensities[n])));
   const last=n=>s.arrivals[n]==null?'まだなし':s.arrivals[n]===s.t?'今':s.t-s.arrivals[n]>=1440?'前日以前':(s.t-s.arrivals[n])+'分前';
   const apps=M.platforms.map((p,n)=>{
     const on=s.enabled[n],lock=s.job?.p===n;
     const state=lock?'配達':!on?'OFF':s.job?'保留':'ON';
     return `<div class="slot71" title="単独受信 ${odds(n)}/分 ・ 最終 ${last(n)}" style="--brand:${p.color}">${btn('appView',service(n)+'<b>'+names[n]+'</b>',n,'launch71'+(n===i?' selected71':''),false,p.name+' を表示')}
        ${btn('platform','<i></i>'+state,n,'power71'+(on?' enabled71':'')+(lock?' serving71':''),!!s.job,p.name+' 待機 '+state+' ・ 切替')}
        <small title="単独待機時の受信率 / 分 ・ 最終受信 ${last(n)}">${odds(n)}</small></div>`;
   }).join('');
   const live=s.special.list.filter(q=>q.p===i&&q.end>s.t&&Q.next(q)).sort((x,y)=>x.end-y.end)[0];
   const quest=live?Q.area(live)+' '+(live.start>s.t?'予告':live.joined?live.done+'/'+Q.next(live)[0]+'件':'参加受付')+' ・ '+compact(live.end-s.t)+'後終了':'臨時クエストなし';
   const week=G.quest(s),recent=s.inbox.filter(x=>x.p===i&&s.t-x.t<=180&&!x.addon);
   const camp=M.campaign(s,i).split(' ／ ')[0];
   const trend=m.priceTrend||'横ばい',zone=D.zones[z].name;
   const stores=m.openStores.slice().sort((a,b)=>b.pop-a.pop);
   const areas=D.zones.filter(d=>M.hasNex(s,d.id)&&M.read(s,d.id).openStores.some(t=>t.nex));
   const stats=[
     [week.count?'週間 '+week.done+' / '+week.count+'件　'+(week.left?'残り '+compact(week.remaining):'達成'):'週間クエストを選択',camp],
     [m.peakName+' ・ 単価 '+trend,'営業 '+stores.length+'店　'+(stores[0]?.name??'')],
     [recent.length?'3h最高 '+yen(Math.max(...recent.map(x=>x.pay)))+'　平均 '+(recent.reduce((n,x)=>n+x.km,0)/recent.length).toFixed(1)+'km':'直近3h　受信なし',camp],
     [areas.some(x=>x.id===z)?'対象 '+zone+' ・ 加盟 '+stores.filter(x=>x.nex).length+'店':'近隣対象 '+(areas.slice(0,2).map(x=>x.name).join('・')||'なし'),camp]
   ][i];
   const title=[M.platforms[i].desc,M.campaign(s,i),live?.title||'',i===3?areas.map(x=>x.name).join('・'):''].filter(Boolean).join(' ／ ');
   const context=[['週間と特典','partner'],['周辺の店舗','partner'],['広域の傾向','partner'],['対象地区','partner']][i];
   const badge=s.job?.p===i?'配達中':!s.enabled[i]?'OFF':s.job?'受信保留':G.online(s)?'受信中':'待機設定 ON';
   return `<section class="phone71"><div class="row phoneTitle72"><h3>配達アプリ</h3>${btn('open',s.enabled.filter(Boolean).length+'社 ON　管理','apps','link')}</div>
      <div class="devices71">${apps}</div><div class="caption71">単独待機時の受信率 / 分</div>
      <article class="app71 brand71-${i}" title="${title}">
       <div class="mark71 row">${service(i)}<span>${badge}</span></div>
       <div class="row scores71"><span>本日 <b>${yen(a.gross)}</b></span><strong>${a.count} 件</strong></div>
       <div class="line71">${zone}　${m.trend}　最終 ${last(i)}</div>
       <div class="focus71">${stats[0]}</div><div class="detail71">${stats[1]}</div>
       ${btn('open',quest+'  ›','special','q71')}
      </article><div class="row quick71">${btn('open',context[0],context[1],'link')}${btn('open',I('clock',13)+' 受信履歴 '+s.inbox.length,'inbox','link')}</div></section>`;
 };
 D.partnerDetails=(s,{btn,service,yen,compact})=>{
   const i=s.appView??s.job?.p??0,z=G.zone(s),p=M.platforms[i],today=G.day(s).platforms[i];
   const entries=s.inbox.filter(x=>x.p===i&&s.t-x.t<=180&&!x.addon);
   const line=(a,b)=>`<div class="row detail"><span>${a}</span><b>${b}</b></div>`;
   const campaign=M.campaign(s,i);
   const quests=s.special.list.filter(x=>x.p===i&&x.end>s.t&&Q.next(x)).map(x=>{
     const [count,amount]=Q.next(x);
     return line(x.title+' ・ '+Q.area(x),x.done+'/'+count+'件　＋'+yen(amount-x.paid))+
       line((x.start>s.t?'予告':x.joined?'参加中':'受付中')+' ・ '+(x.kind==='relay'?'地区をまたぐ配達':'対象店で受取'), '終了まで '+compact(x.end-s.t));
   });
   const week=G.quest(s),m=M.read(s,z);
   const nearby=m.openStores.slice().sort((a,b)=>b.pop-a.pop).slice(0,5);
   const featured=[
     line('週間クエスト ・ '+week.name,week.count?week.done+'/'+week.count+'件　＋'+yen(week.bonus):'参加なし')+line('終了まで',compact(week.remaining)),
     line(D.zones[z].name+' ・ '+m.peakName,'需要 '+m.demand.toFixed(1)+' ・ 単価 '+m.priceTrend)+
       '<p>営業中の人気店　'+(nearby.map(x=>x.name).join('、')||'営業なし')+'</p>',
     line('直近3時間の最高提示',entries.length?yen(Math.max(...entries.map(x=>x.pay))):'受信なし')+
       line('直近3時間の平均距離',entries.length?(entries.reduce((a,x)=>a+x.km,0)/entries.length).toFixed(1)+' km':'—')+
       '<p>配達後の空車移動で効率が変わります。受諾前に帰宅時間と次の地区の受信率を確認しましょう。</p>',
     D.zones.filter(x=>M.hasNex(s,x.id)).map(x=>line(x.name+(x.id===z?' ・ 現在地':''),'加盟店営業 '+M.read(s,x.id).openStores.filter(a=>a.nex).length+'店')).join('')
   ][i];
   return `<article class="app71 full71 brand71-${i}"><div class="row mark71">${service(i)}
      ${s.job?.p===i?'配達中':!s.enabled[i]?'OFF':s.job?'受信保留':'ON'}</div>
      <div class="row scores71">本日の売上 <b>${yen(today.gross)}</b><strong>${today.count} 件</strong></div>
      <p>${p.desc}</p><div class="focus71">${campaign}</div></article>
      <section class="card"><h3>${['件数と報酬','食事ピークと周辺店舗','広域の受信記録','キャンペーン対応地区'][i]}</h3>${featured}</section>
      <section class="card"><h3>臨時クエスト</h3>${quests.join('')||'<p>現在、参加できる募集はありません。</p>'}
      ${btn('open','募集一覧・参加登録','special')}</section>
      <section class="card"><h3>受信した案件</h3>${entries.slice(0,5).map(x=>line(D.clock(x.t)+'　'+D.zones[x.z].name,x.km.toFixed(1)+' km ・ '+yen(x.pay)+'　'+x.result)).join('')||'<p>直近の受信はありません。</p>'}
      <p>4社合計の直近32組のうち、過去3時間に受信した新規依頼を集計。最新5組を表示。</p></section>`;
 };
 D.routePrompt=(s,r,{btn,km,yen,status})=>{
   const bands=D.traffic.ranges(s,r);
   const deadline=Math.min(...s.job.orders.filter(o=>!o.done&&!o.cancelled).flatMap(o=>Q.targets(s,o,s.job.p).map(q=>q.end-s.t)),s.job.p===0&&G.quest(s).left?G.quest(s).remaining:Infinity);
   const hint=deadline<bands[0][1]+10?'対象クエスト 残り'+deadline+'分':D.life.risk(s).mins<bands[0][1]+30?'疲労と帰路に注意':s.returnNext?'完了後に帰宅予定':'所要時間は目安';
   return status((r.retry?'再判断 ・ ':'')+r.reason, hint)+
   '<div class="pActions turn6 choice71">'+[r.current,r.alternative].map((u,i)=>{
     const cost=(r.extraCost>0?'＋':'')+yen(r.extraCost);
     const [lo,hi]=bands[i],[l,h]=bands[1-i],max=Math.max(hi,h,1);
     const gap=+(u.km-[r.alternative,r.current][i].km).toFixed(1);
     const fee=Math.round(i?r.extraCost:-r.extraCost);
     const cause=/踏切/.test(r.reason)?'遮断機が開けば':/事故/.test(r.reason)?'早い復旧なら':/工事|規制/.test(r.reason)?'規制が緩めば':/信号/.test(r.reason)?'信号次第で':'早く流れれば';
     const positives=[],risks=[];
     if(lo<l)positives.push((i?'順調なら':cause)+'先着も');
     if(hi<h)positives.push('長引く場合の見込みが'+(h-hi)+'分短い');
     if(hi>h)risks.push(/踏切/.test(r.reason)&&!i?'遮断が続く恐れ':'長引くと'+(hi-h)+'分の差');
     if(lo>l)risks.push(i?'早期解消なら出遅れも':'最短見込みは'+(lo-l)+'分長い');
     if(gap<0)positives.push(km(-gap)+'短い');
     if(gap>0)risks.push(km(gap)+'遠回り');
     if(hi-lo<h-l)positives.push('予測幅が小さい');
     if(hi-lo>h-l)risks.push('時間が読みにくい');
     if(fee>0)risks.push('費用＋'+yen(fee));
     if(fee<0)positives.push('費用−'+yen(-fee));
     return btn('reroute',`<span>${i?'迂回する':'現経路を維持'} <small>${i?'破線':'実線'}</small></span>
       <b>${lo}〜${hi}分　${km(u.km)}</b>
       <div class="range73"><i style="margin-left:${100*lo/max}%;width:${100*(hi-lo)/max}%"></i></div>
       <small class="pro73">${positives.length?'＋ '+positives.slice(0,2).join(' ・ '):'時間面の優位は不明'}</small>
       <small class="con73">${risks.length?'△ '+risks.slice(0,2).join(' ・ '):'交通変化で前後'}</small>
       <small>${i?'走行費差 '+cost+' ・ ':''}踏切 ${u.exposure.crossings} ・ 渋滞 ${km(u.exposure.jamKm)}</small>`,i?'change':'keep','path71');
   }).join('')+'</div>';
 };
 D.roadResult=result=>{
   const nav=result?.detail?.nav?.at(-1);
   if(!nav?.ranges)return '';
   const actual=result.end-nav.at;
   const estimate=nav.ranges[+nav.change];
   return (nav.change?'迂回':'現経路を維持')+' ・ 判断後 '+actual+'分（目安 '+estimate.join('〜')+'分）';
 };
 D.roadNotice=s=>{
   const info=s.job?.roadInfo;
   if(!info||s.t-info.at>5)return '';
   if(info.code==='avoid'&&s.leg?.delay)return '<div class="notice71">迂回先で'+s.leg.reason+'が発生</div>';
   const words={opens:'踏切が開きました',quick:'混雑が早めに解消',slow:'混雑が長引きました',clear:'車列が動き始めました',worse:'車列が延びています',other:'迂回先でも混雑が発生',avoid:'混雑を避けて別の道へ'};
   return Object.hasOwn(words,info.code)?'<div class="notice71">'+words[info.code]+(info.elapsed?' ・ 待機 '+Number(info.elapsed)+'分':'')+'</div>':'';
 };
})();
