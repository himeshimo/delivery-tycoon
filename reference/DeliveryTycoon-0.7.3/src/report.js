// 稼働分析: read-only projections. No market sampling or mutation while viewing.
(() => {
  'use strict';
  const D = globalThis.DT, A=D.assess;
  const periods = {day:'今日', week:'今週', month:'今月', all:'全期間'};
  const weekday = d => '月火水木金土日'[d % 7];
  const nf = new Intl.NumberFormat('ja-JP', { maximumFractionDigits: 0 });
  const n = value => Number.isFinite(value) ? value : 0;
  const fmt = value => nf.format(Math.round(n(value)));
  const yen = value => (Math.round(value) < 0 ? '−' : '') + '¥' + fmt(Math.abs(value));
  const signed = value => (value > 0 ? '+' : '') + yen(value);
  const tone = value => value < 0 ? 'rep-loss' : value > 0 ? 'rep-gain' : '';
  const clock = m => Math.floor(m / 60) + 'h ' + String(Math.floor(m % 60)).padStart(2,'0') + 'm';
  const avg = (total, base, scale=1) => base > 0 ? yen(total * scale / base) : '—';
  const sum = (list, field) => list.reduce((total, r) => total + n(r[field]), 0);
  const safety = str => String(str).replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
  const labelDay = d => D.date(d);
  const firstDay = (d, p) => p === 'all' ? 0 : d - (d % (p === 'month' ? 28 : p === 'week' ? 7 : 1));
  const maxTrend = 28;

  function grouped(rows, key, size) {
    const list = Array.from({length:size}, (_, id) => ({id, count:0, gross:0, minutes:0, km:0}));
    for (const r of rows) {
      (r[key] || []).forEach((entry, index) => {
        if (!entry || !list[index]) return;
        const acc = list[index];
        for (const k of ['count','gross','minutes','km']) acc[k] += n(entry[k]);
      });
    }
    return list;
  }

  function totals(rows) {
    const result = {};
    for (const f of ['work','gross','expenses','count','km','free','bodyCost','mindCost','bonus']) result[f] = sum(rows,f);
    result.costs = {};
    for (const f of ['living','rent','fuel','repair','fun','buy']) {
      result.costs[f] = rows.reduce((sum,r) => sum + n(r.costs?.[f]),0);
    }
    result.net = result.gross - result.expenses;
    result.operating = result.gross - result.costs.fuel - result.costs.repair;
    return result;
  }

  function metric(label,value,detail,cls='') {
    return `<div><span>${label}</span><strong class="${cls}">${value}</strong><small>${detail}</small></div>`;
  }

  function chart(rows, hours, period, day,s) {
    const daily = period === 'day';
    const start = Math.max(firstDay(day, period), day - maxTrend + 1);
    const count = daily ? 24 : period === 'week' ? 7 : period === 'month' ? 28 : day - start + 1;
    const recent = new Map(rows.slice(-maxTrend).map(r => [r.day,r]));
    const bars = Array.from({length:count}, (_,i) => {
      const d = start + i;
      const field = daily ? hours[i] : recent.get(d);
      const label = daily ? (i % 4 === 0 || i === 23 ? i+'時' : '') :
        period === 'week' ? weekday(d) :
        (count < 10 || i % Math.ceil(count/7) === 0 && count-i>2 || i === count-1) ? d%28 + 1 : '';
      const score=daily?A.rowRate(field,hours):A.goal(field?.gross,d===day?s.goals[0]:field?.target,field?.work>0);
      return {score,value:n(field?.gross), label, future:!daily && d>day, tip:daily ? i+'時台' : labelDay(d)};
    });
    const max = Math.max(...bars.map(b => b.value));
    const top = bars.find(b => b.value === max);
    // Guide lines use the exact maximum and midpoint to avoid predictions on quiet days.
    const columns = bars.map((b,i) => {
      const h = max && b.value ? Math.max(2,b.value/max * 100) : 0;
      const tip = b.future ? b.tip : b.tip + '　' + yen(b.value)+' ・ '+b.score.note;
      const align = i/count < .23 ? 'start' : i/count > .75 ? 'end' : 'mid';
      return `<div class="rep-bin ${b.future?'rep-future':''} rep-${align}" data-tip="${tip}" aria-label="${tip}">
        <i class="ev7-bar ${A.cls(b.score)}" style="height:${h}%"></i><span>${b.label}</span></div>`;
    }).join('');
    const cap = daily ? '受取時刻別の売上' : '日別の売上';
    const note = max ? top.tip + '　' + yen(max) : '売上なし';
    return `<section class="rep-block rep-bars">
      <div class="rep-title"><h3>${cap}</h3><small>${note}</small></div>
      <div class="rep-plot">
        <div class="rep-grid"><span>${max?yen(max):''}</span><span>${max?yen(max/2):''}</span><span>¥0</span></div>
        <div class="rep-bins">${columns}</div>
        ${max?'':'<div class="rep-placeholder">配達を完了すると売上が記録されます</div>'}
      </div>
      <small>${daily ? 'ボーナスを除く配達報酬' : rows.length > maxTrend ? '直近28日間を表示' : 'クエスト報酬を含む'}</small>
    </section>`;
  }

  function quest(s, t) {
    const q = D.market.quests[s.quest];
    if(!q)return '<section class="rep-block"><h3>GO EATS　週間クエスト</h3><p>'+D.game.quest(s).name+'</p><small>集計期間のボーナス '+yen(t.bonus)+'</small></section>';
    const current = s.weekCounts[0];
    const left = Math.max(0,q.count-current);
    const remaining = 7 - (s.day%7);
    const dayPace = Math.ceil(left / remaining);
    return `<section class="rep-block">
      <div class="rep-title"><h3>GO EATS</h3><small>今週のクエスト</small></div>
      <div class="rep-streak"><b>${safety(q.name)}</b><span>+${yen(q.bonus)}</span></div>
      <div class="rep-line"><span><strong>${fmt(current)}</strong> / ${q.count} 件</span><b class="${left?'ev7-warn':'ev7-good'}">${left ? '残り '+left+' 件':'達成'}</b></div>
      <div class="rep-track"><i style="width:${Math.min(100,current / q.count * 100)}%"></i></div>
      <small>${left ? '今日を含めて残り'+remaining+'日、1日あたり'+dayPace+'件が目安' : '今週の目標件数に到達しました'}</small>
      <div class="rep-line rep-divide"><span>集計期間のボーナス</span><b>${yen(t.bonus)}</b></div>
    </section>`;
  }

  function trend(data, field, color) {
    const values = data.map(r=>n(r[field]));
    if (values.length<2) return '<small>翌日から推移を表示</small>';
    const min = Math.min(...values), max = Math.max(...values);
    const point = (v,i) => [Math.round(4+i / (values.length-1)*136), min===max ? 21 : Math.round(37-(v-min)/(max-min)*32)];
    const points = values.map(point);
    const [x,y] = points[points.length-1];
    return `<svg class="rep-spark" viewBox="0 0 144 42" role="img" aria-label="${labelDay(data[0].day)}から${labelDay(data[data.length-1].day)}までの推移" style="color:${color}">
      <path d="M4 40 L${points.join(' L')} L140 40 Z" fill="currentColor" opacity=".11"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="${x}" cy="${y}" r="3.2" fill="currentColor"/></svg>`;
  }

  function lifeSummary(rows, s, t) {
    const prev = s.history[rows[0].day-1];
    const data = (prev ? [prev,...rows] : rows).slice(-maxTrend);
    const latest = rows[rows.length-1];
    const off = rows.filter(r=>r.work===0 && r.day<s.day).length;
    const change = Math.round(latest.sat - data[0].sat) || 0;
    const compare = data.length>1 ? (change>0?'+':'')+fmt(change)+' pt' : '';
    return `<div class="rep-pair">
      <section class="rep-block">
        <div class="rep-title"><h3>金融資産</h3><small>所持金と貯金の合計</small></div>
        <div class="rep-value"><strong>${yen(latest.assets)}</strong>${trend(data,'assets','#90abc1')}</div>
        <div class="rep-micros">
          <span>走行距離<b>${t.km.toFixed(1)} km</b></span>
          <span>燃料・維持費<b>${yen(t.costs.fuel+t.costs.repair)}</b></span>
          <span>稼働利益<b class="${A.cls(A.moneyGrade(t.operating,t.work>0))}">${signed(t.operating)}</b></span>
        </div>
      </section>
      <section class="rep-block">
        <div class="rep-title"><h3>生活満足度</h3><small>${compare}</small></div>
        <div class="rep-value"><strong>${fmt(latest.sat)}<em> / 100</em></strong>${trend(data,'sat','#90abc1')}</div>
        <div class="rep-micros">
          <span>休養日<b>${off} 日</b></span>
          <span>自由時間<b>${clock(t.free)}</b></span>
          <span>疲労増加量<b>身体 ${fmt(t.bodyCost)} ・ 精神 ${fmt(t.mindCost)}</b></span>
        </div>
      </section>
      </div><small class="rep-note">休養日は稼働のなかった確定日。折れ線は${data.length>1 ? labelDay(data[0].day)+'から今日まで。' : '翌日から表示。'}</small>`;
  }

  function table(headers, body, empty='配達を完了すると表示されます') {
    return `<div class="rep-over"><table><thead><tr>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
      <tbody>${body || '<tr><td class="rep-none" colspan="'+headers.length+'">'+empty+'</td></tr>'}</tbody></table></div>`;
  }
  const hourly = row => row.minutes > 0 ? 60 * row.gross/row.minutes : 0;
  function breakdown(entries, area) {
    const active = entries.filter(v=>v.minutes>0 || v.count>0);
    const eligible = active.filter(v=>v.count>=3 && v.minutes>=60);
    const best = eligible.sort((a,b)=>hourly(b)-hourly(a))[0];
    const idLabel = i => area ? safety(D.zones[i].name) : String(i).padStart(2,'0')+'時台';
    const max = Math.max(1,...active.map(v=>v.gross));
    const body = (area ? active.sort((a,b)=>b.gross-a.gross) : active).map(v => {
      const bar = `<i class="rep-under" style="width:${100*v.gross/max}%"></i>`;
      return `<tr><th scope="row">${idLabel(v.id)}</th><td>${v.count}</td><td>${fmt(v.minutes)}</td>
        <td class="rep-money">${bar}${yen(v.gross)}</td>${A.cell(avg(v.gross,v.minutes,60),A.rowRate(v,entries))}</tr>`;
    }).join('');
    return `<section class="rep-unit">
      <div class="rep-title"><h3>${area?'エリア別':'時間帯別'}</h3>
      <small>${best?'最高時給　<b>'+idLabel(best.id)+'</b>':area?'売上順':'時刻順'}</small></div>
      ${table([area?'エリア':'時間帯','件数','分','売上','時給'],body,'出発すると稼働時間が記録されます')}
    </section>`;
  }

  function platforms(entries) {
    const body = entries.map(v => {
      const p = D.market.platforms[v.id];
      return `<tr><th scope="row"><i class="rep-brand" style="background:${p.color}"></i>${safety(p.name)}</th>
        <td>${v.count}</td><td>${clock(v.minutes)}</td><td>${v.km.toFixed(1)} km</td><td>${yen(v.gross)}</td>
        <td>${avg(v.gross,v.count)}</td>${A.cell(avg(v.gross,v.minutes,60),A.rowRate(v,entries))}</tr>`;
    }).join('');
    return `<section class="rep-unit"><div class="rep-title"><h3>プラットフォーム別</h3><small>ボーナス込み</small></div>
      ${table(['サービス','件数','配達時間','距離','売上','平均単価','配達時給'],body)}
      <small class="rep-note">配達時給は受諾から完了までの時間で計算。案件待ちや帰路は含みません。</small></section>`;
  }

  function stores(rows, total) {
    const grouped = new Map();
    for (const r of rows) {
      for (const [id,v] of Object.entries(r.stores || {})) {
        const entry = grouped.get(id) || {id,wait:0,count:0};
        entry.wait += n(v.wait);
        entry.count += n(v.count);
        grouped.set(id,entry);
      }
    }
    const vals = [...grouped.values()].filter(v=>v.count>0).sort((a,b)=>b.wait-a.wait);
    const minutes = sum(vals,'wait');
    const draw = v => {
      const m = D.market.stores[v.id];
      const mean = v.wait/v.count-1;
      const other=vals.filter(x=>x!==v),visits=sum(other,'count');
      const g=v.count>=A.cfg.visits&&visits>=A.cfg.visits?A.diff(mean,sum(other,'wait')/visits-1,A.cfg.wait):A.diff(null,null,A.cfg.wait);
      if(g.tone!=='none')g.note+=' ・ 他店平均との差';
      return `<tr><th scope="row">${D.market.badge(v.id)} ${safety(m?.name || '店舗 '+v.id)}</th><td>${safety(D.zones[D.nodes?.[m?.node]?.z]?.name || '—')}</td>
        <td>${v.count}</td><td>${fmt(v.wait)} 分</td>${A.cell(mean.toFixed(1)+' 分',g)}</tr>`;
    };
    const cols = ['受取店舗','エリア','訪問回数','累計待ち','平均調理待ち'];
    return `<section class="rep-unit"><div class="rep-title"><h3>店舗での待ち時間</h3>
      <small>合計 ${fmt(minutes)} 分${total.work ? '　稼働の '+fmt(minutes/total.work*100)+'%' : ''}</small></div>
      <small class="rep-note">累計は受渡しを含み、平均は受渡し1分を除外。自店・他店とも5訪問以上で比較。</small>${table(cols,vals.slice(0,5).map(draw).join(''),'商品を受け取ると待ち時間が記録されます')}
      ${vals.length>5?`<details><summary>ほか ${vals.length-5} 店舗</summary>${table(cols,vals.slice(5).map(draw).join(''))}</details>`:''}
      </section>`;
  }

  function ledger(rows,t) {
    const body = rows.slice().reverse().map(r=>`<tr><th scope="row">${labelDay(r.day)}</th>
      <td>${clock(r.work)}</td><td>${r.count}</td><td>${yen(r.gross)}</td><td>${yen(r.expenses)}</td>
      <td class="${A.cls(A.moneyGrade(r.gross-r.expenses,r.work>0))}">${signed(r.gross-r.expenses)}</td><td>${yen(r.assets)}</td><td>${fmt(r.sat)}</td></tr>`).join('');
    return `<details><summary>日別の収支と生活記録　${rows.length}日分</summary>
      <small class="rep-note">家賃 ${yen(t.costs.rent)}　生活費 ${yen(t.costs.living)}　燃料 ${yen(t.costs.fuel)}　維持・修理 ${yen(t.costs.repair)}　趣味 ${yen(t.costs.fun)}　購入 ${yen(t.costs.buy)}</small>
      ${table(['日付','稼働','件数','売上','支出','収支','資産','満足度'],body)}</details>`;
  }

  // Sessions cross midnight. Never intersect them with a calendar filter, or
  // a late shift would appear to have earned its full pay on both days.

  function journal(s) {
    const rows=s.trips.map(row=>{
      const time=row.end-row.start, diff=time-row.estimate;
      const delays=Object.entries(row.delays).map(([key,n])=>safety(key)+' '+n+'分').join(' ・ ');
      const plan=row.legacy?'移行前に受諾':`見込 ${row.estimate}分`;
      const banner=row.forced?'強制帰宅':row.cancel?row.cancel+'件取消':row.legacy?'移行分':(diff>0?'+':'')+diff+'分';
      const areas=row.legacy?'移行後の経路':D.zones[row.from].name+' → '+D.zones[row.to].name;
      return `<tr><th scope="row">${D.date(Math.floor(row.start/1440))} ${D.clock(row.start)}<small>${D.market.platforms[row.p].name} ・ ${row.count}件</small></th>
       <td>${areas}<small>${D.traffic.modes[row.policy]}${row.switched?' → '+(D.traffic.modes[row.finalPolicy]||'変更あり'):''} ・ ${row.km.toFixed(1)}km${row.routeGain?' ・ 迂回時の短縮見込 '+row.routeGain+'分':''}</small></td>
       <td>${yen(row.paid)}<small>${avg(row.paid,time,60)} / 時</small></td>
       <td>${time}分<small>${plan}　${banner}</small></td>
       <td style="white-space:normal;min-width:118px">${delays||'—'}</td></tr>`;
    }).join('');
    return `<details><summary>経路と遅延の振り返り　直近 ${s.trips.length} 組</summary>
      <small class="rep-note">最初の受諾から最後の配達までを1組にまとめます。時給は待機と帰路を除いた売上ベースです。見込は初回と追加分の合計で、実走中の混雑などで変化します。ロスは通常走行・受渡しとの比較です。取消分は無報酬です。</small>
      ${table(['受諾時刻','出発 → 終了 / 当初の方針','売上','所要時間','発生したロス'],rows,'配達を終えると記録されます')}</details>`;
  }

  function sessions(s) {
    const all = (s.sessions || []).slice(-15).reverse();
    if (s.session) all.unshift(s.session);
    const stamp = minute => labelDay(Math.floor(minute/1440)) + ' ' + D.clock(minute);
    const body = all.slice(0,15).map(v => {
      const live = v.end == null;
      const end = live ? s.t : v.end;
      const elapsed = Math.max(0,end-v.start);
      const effective = avg(v.gross-v.fuel,v.work,60);
      const until = live ? '<b class="rep-gain">稼働中</b>　' + stamp(end) : stamp(end);
      return `<tr><th scope="row">${stamp(v.start)}<small>${until}</small></th>
        <td>${clock(v.work)}<small>休憩 ${fmt(Math.max(0,elapsed-v.work))} 分</small><small>最長連続 ${clock(v.maxStreak??v.work)}</small></td>
        <td>${fmt(v.count)}</td>
        <td>${yen(v.gross)}<small>うち報酬加算 ${yen(v.bonus)}</small></td>
        <td>${n(v.km).toFixed(1)} km<small>燃料 ${yen(v.fuel)}</small></td>
        <td>${effective}</td>
        <td>身体 ${fmt(v.bodyCost)}<small>精神 ${fmt(v.mindCost)}</small></td></tr>`;
    }).join('');
    return `<section class="rep-unit rep-sessions">
      <div class="rep-title"><h3>出発から帰宅までの稼働履歴</h3><small>期間指定にかかわらず直近15回</small></div>
      <small class="rep-note">日付をまたいでも帰宅までを1回とします。稼働時間は休憩・仮眠を除き、時給は売上から燃料費を引いて計算します。</small>
      ${table(['出発・帰宅','稼働時間','件数','売上','走行距離','燃料費控除後の時給','疲労増加量'],body,'初めて出発すると、ここに稼働履歴が残ります')}
    </section>`;
  }

  function render(s, period='week') {
    if (!Object.hasOwn(periods, period)) period = 'week';
    const start = firstDay(s.day,period);
    const rows = s.history.slice(start,s.day+1);
    if (!rows.length) return '<div class="rep">記録はまだありません。</div>';
    const current = {...rows[rows.length-1]};
    if (Number.isFinite(s.sat)) current.sat = s.sat;
    if (Number.isFinite(s.cash+s.savings)) current.assets = s.cash + s.savings;
    rows[rows.length-1] = current;
    const t = totals(rows);
    const hours = grouped(rows,'hours',24);
    const tabs = Object.entries(periods).map(([k,label])=>`<button type="button" data-act="period" data-v="${k}" aria-pressed="${period===k}">${label}</button>`).join('');
    return `<div class="rep">
      <div class="rep-head"><div class="rep-tabs" role="group" aria-label="集計期間">${tabs}</div>
        <span>暦日集計　${start===s.day?'':labelDay(start)+' 〜 '}${labelDay(s.day)}　・　${rows.length}日間</span></div>
      <div class="rep-stats">
        ${metric('売上',yen(t.gross),'稼働 '+clock(t.work))}
        ${metric('実質時給',avg(t.operating,t.work,60),'売上時給 '+avg(t.gross,t.work,60))}
        ${metric('配達完了',fmt(t.count)+'<em> 件</em>','平均単価 '+avg(t.gross,t.count))}
        ${metric('収支',signed(t.net),'支出 '+yen(t.expenses),A.cls(A.moneyGrade(t.net,t.work>0)))}
      </div>
      <small class="rep-note">午前0時で日を区切ります。出発から帰宅までの記録は下部の稼働履歴に表示します。<br>実質時給は売上から燃料・維持・修理費を引き、待機と帰路を含む稼働時間で割った金額です。</small>
      <div class="rep-pair rep-chartrow">${chart(rows,hours,period,s.day,s)}${quest(s,t)}</div>
      ${A.panel(s,rows,period)}${lifeSummary(rows,s,t)}
      ${journal(s)}
      ${ledger(rows,t)}
      ${platforms(grouped(rows,'platforms',D.market.platforms.length))}
      <div class="rep-pair rep-fields">${breakdown(grouped(rows,'areas',D.zones.length),true)}${breakdown(hours,false)}</div>
      <small class="rep-note">売上は受取エリア・時間帯に計上し、ボーナスを除きます。稼働時間は実際にいた場所・時刻で集計するため、短時間では時給が偏ります。最高時給は60分以上かつ3件以上が対象です。</small>
      ${stores(rows,t)}
      ${sessions(s)}
    </div>`;
  }
  D.report = {render};
})();
