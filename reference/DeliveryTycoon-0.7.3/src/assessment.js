// Read-only views of the ledger. Editing references never generates a transaction.
(()=>{
 'use strict';
 const D=globalThis.DT;
 const cfg={minutes:60,orders:3,visits:5,km:10,lookback:28,green:1.10,warn:.90,low:.70,
   wait:[-1,1,3],empty:[-5,5,15],load:[-2,2,5],joy:[3,-3,-10],over:[30,90]};
 const n=x=>Math.round(x).toLocaleString('ja-JP');
 const yen=x=>(x<0?'−':'')+'¥'+n(Math.abs(x));
 const delta=x=>(x>0?'+':'')+yen(x);
 const pct=x=>Math.floor(100*x+1e-9)+'%';
 const sum=(a,k)=>a.reduce((v,x)=>v+(x[k]||0),0);
 const grade=(tone='none',note='比較待ち')=>({tone,note});
 const neutral=note=>grade('none',note);
 const tone=x=>x>0?'good':x<0?'bad':'none';
 function moneyGrade(v,worked=true){
  if(!worked)return neutral('稼働なし');
  return grade(tone(v),v>0?'＋ 黒字':v<0?'− 赤字':'均衡');
 }
 function goal(x,g,active=true){
  if(!g)return neutral('目標なし');
  if(!active)return neutral('稼働なし');
  return x>=g?grade('good','✓ 達成'):grade('warn','あと '+yen(g-x));
 }
 function budget(x,g){
  if(!g)return neutral('予算なし');
  if(x>g)return grade('bad',yen(x-g)+' 超過');
  return grade(x>=.85*g?'warn':'good','残り '+yen(g-x));
 }
 function rate(value,base,ok,explicit=false){
  if(!ok||!base||!Number.isFinite(value))return neutral();
  const r=value/base;
  if(r>=(explicit?1:cfg.green))return grade('good',explicit?'✓ 目標以上':'↑ 好調');
  if(r<cfg.low)return grade('bad','↓ 低調');
  if(r<(explicit?1:cfg.warn))return grade('warn','↘ 伸びしろ');
  return neutral('平常');
 }
 function diff(v,b,bands,lower=true){
  if(!Number.isFinite(v)||!Number.isFinite(b))return neutral();
  const d=(v-b)*(lower?1:-1),[a,c,e]=bands.map(k=>k*(lower?1:-1));
  if(d<=a)return grade('good',lower?'↓ 改善':'↑ 改善');
  if(d>=e)return grade('bad',lower?'↑ 高負担':'↓ 大幅低下');
  if(d>=c)return grade('warn',lower?'↗ 注意':'↘ 注意');
  return neutral('平常');
 }
 function data(rows){
  const work=sum(rows,'work'),count=sum(rows,'count'),gross=sum(rows,'gross'),km=sum(rows,'km');
  const stores=rows.flatMap(h=>Object.values(h.stores)),visits=sum(stores,'count');
  const enough=work>=cfg.minutes&&count>=cfg.orders;
  return {work,count,gross,km,visits,enough,rate:enough?gross*60/work:null,
   wait:visits>=cfg.visits?(sum(stores,'wait')-visits)/visits:null,
   load:work>=cfg.minutes?(sum(rows,'bodyCost')+sum(rows,'mindCost'))*60/work:null,
   empty:km>=cfg.km&&rows.every(x=>!x.km||Number.isFinite(x.emptyKm))?100*sum(rows,'emptyKm')/km:null};
 }
 const cls=g=>'ev7-'+g.tone;
 const tile=(label,value,g,detail='')=>`<div class="ev7-tile"><span>${label}</span><b class="${cls(g)}">${value}</b><small>${g.note}</small>${detail?'<small>'+detail+'</small>':''}</div>`;
 function rowRate(v,entries,ref=0){
  const other=entries.filter(e=>e!==v);
  const min=sum(other,'minutes');
  const b=ref||(min>=cfg.minutes&&sum(other,'count')>=cfg.orders?sum(other,'gross')*60/min:0);
  const g=rate(v.gross*60/v.minutes,b,v.minutes>=cfg.minutes&&v.count>=cfg.orders,!!ref);
  return {...g,ref:b};
 }
 function cell(v,g){
  return `<td class="${cls(g)}" title="${g.note}${g.ref?' ・ 比較 '+yen(g.ref):''}">${v} <small>${g.tone==='good'?'✓':g.tone==='bad'?'!':g.tone==='warn'?'△':g.note==='比較待ち'?'·':'＝'}</small></td>`;
 }
 function panel(s,rows,period){
  const start=rows[0].day,prev=s.history.slice(Math.max(0,start-cfg.lookback),start);
  const v=data(rows),b=data(prev),c=s.benchmarks||{};
  const target=s.goals[{day:0,week:1,month:2}[period]],progress=goal(v.gross,target,v.work>0);
  const hourly=rate(v.rate,c.hourly||b.rate,v.enough,!!c.hourly);
  const compare=(key,unit,expected=cfg[key])=>{
   const x=v[key],y=b[key];
   return tile(({wait:'調理待ち / 訪問',load:'心身の負担 / 時',empty:'空車移動率'})[key],
    x==null?'—':x.toFixed(1)+unit,diff(x,y,expected),y!=null?'過去 '+y.toFixed(1)+unit:'');
  };
  // Compare only elapsed scheduled minutes. Working less and days off are neutral.
  const tracked=rows.filter(r=>r.tracked&&!r.freePlan&&r.work&&r.planned!=null),extra=sum(tracked,'work')-sum(tracked,'planned');
  const over=tracked.length?extra/tracked.length:0;
  const planGrade=over>=cfg.over[1]?grade('bad','延長が長め'):over>=cfg.over[0]?grade('warn','予定超過'):neutral(!tracked.length?'比較待ち':extra<0?'短縮':extra>0?'小幅な延長':'予定通り');
  const joy=prev.at(-1)?.sat,js=Number.isFinite(joy)?diff(s.sat,joy,cfg.joy,false):neutral();
  const j=Number.isFinite(joy)?Math.round(s.sat-joy):0;
  return `<section class="ev7-unit"><div class="ev7-head"><h3>働き方の振り返り</h3><span>${prev.length?'比較　直前 '+prev.length+'日間':'比較できる記録が集まると色が付きます'}</span></div>
    <div class="ev7-grid">
    ${tile('売上目標',target?pct(v.gross/target):'—',progress,target?'目標 '+yen(target):'')}
    ${tile('平均売上時給',v.work?yen(v.gross*60/v.work):'—',hourly,c.hourly?'目標 '+yen(c.hourly):b.rate?'過去 '+yen(b.rate):'')}
    ${compare('wait','分')}${compare('empty','%')}
    ${compare('load','pt')}${tile('生活満足度',n(s.sat)+' / 100',js,joy!=null?'期首比 '+(j>0?'+':'')+j+'pt':'')}
    ${tile('予定との差 / 稼働日',tracked.length?(over>0?'+':'')+Number(over.toFixed(1))+'分':'—',planGrade,tracked.length?'合計 '+(extra>0?'+':'')+extra+'分 ・ 枠外 '+sum(tracked,'unscheduled')+'分':'')}
    ${tile('週間の残り',s.goals[1]?yen(Math.max(0,s.goals[1]-D.game.period(s,7))):'—',goal(D.game.period(s,7),s.goals[1],s.history.slice(s.day-s.day%7).some(r=>r.work)),'今週は残り '+(7-s.day%7)+'日')}
    </div><details class="ev7-help"><summary>色と集計の見方</summary>
    <p>✓ 良好　△ 注意　! 低調　＝ 平常　· 比較待ち。売上時給は待機・帰宅込み。目標時給は資産・収支で設定。未設定なら直前28日以内の実績と比較します。全期間には前期間がありません。</p>
    <p>時間帯・地区・各社は同じ表の他行合計の時給が基準。両側とも60分・3件以上で、110%以上は緑、90%未満は橙、70%未満は赤。目標時給には100%以上で緑、未達は橙、70%未満で赤。</p>
    <p>調理待ちは受渡し1分を除き5訪問から。空車は未受諾の移動・帰宅距離の割合で10kmから。心身の負担は身体と精神疲労の増加合計を稼働1時間に換算、60分から。順に1分・5ポイント・2pt下がると改善、同幅上昇で注意、3分・15ポイント・5pt上昇で高負担。満足度は期首比＋3で緑、−3で橙、−10で赤。</p>
    <p>予定との差は稼働日の実績から、その日ここまでの予定分を引いた差の平均。稼働日平均で延長30分以上に注意、90分以上は高負担。枠外は予定枠の外で実際に働いた分。休養日や短縮は不利に評価しません。旧版にない記録は除きます。</p></details></section>`;
 }
 function finance(s){
  const ref=s.benchmarks||{},start=s.day-s.day%28,month=s.history.slice(start);
  const net=a=>sum(a,'gross')-sum(a,'expenses');
  const value=net(month),assets=s.cash+s.savings,spent=month.reduce((n,x)=>n+x.costs.buy+x.costs.fun,0);
  const active=sum(month,'work')>0,earned=moneyGrade(value,active);
  const funds=active?grade(tone(value),value>0?'↑ 増加':value<0?'↓ 減少':'変化なし'):neutral('稼働なし');
  const bar=(x,g)=>`<span class="ev7-track"><i class="${cls(g)}" style="width:${Math.min(100,100*x)}%"></i></span>`;
  function previous(size,title){
   // Compare closed calendar days only, using the same number of days.
   const anchor=s.day-s.day%size,len=s.day-anchor;
   if(anchor<size||!len)return tile(title,'—',neutral('比較待ち'),'確定日を同日数で比較');
   const a=s.history.slice(anchor,s.day),b=s.history.slice(anchor-size,anchor-size+len);
   const change=net(a)-net(b),work=sum(a,'work')&&sum(b,'work');
   return tile(title,delta(change),work?grade(tone(change),change>0?'↑ 収支改善':change<0?'↓ 収支減少':'変化なし'):neutral('稼働なし'),len+'日比較 ・ 前期 '+delta(net(b)));
  }
  const saving=goal(s.savings,ref.reserve),use=budget(spent,ref.budget);
  return `<section class="ev7-unit"><div class="ev7-head"><h3>今月のお金</h3><span>${s.day%28+1} / 28日　・　今日の途中まで</span></div>
   <div class="ev7-grid ev7-money">
   ${tile('金融資産の増減',delta(value),funds,'現在 '+yen(assets))}
   ${tile('今月の収支',delta(value),earned,'支出 '+yen(sum(month,'expenses')))}
   ${tile('貯蓄目標',ref.reserve?pct(s.savings/ref.reserve):'—',saving,ref.reserve?bar(s.savings/ref.reserve,saving)+'目標 '+yen(ref.reserve):'')}
   ${tile('自由予算の使用率',ref.budget?pct(spent/ref.budget):'—',use,(ref.budget?bar(spent/ref.budget,use):'')+'使用 '+yen(spent))}
   ${previous(7,'前週比 ・ 収支')}${previous(28,'前月比 ・ 収支')}</div>
   <div class="ev7-form">${[['reserve','貯蓄残高の目標'],['budget','月の自由予算'],['hourly','売上時給の目標']].map(([k,t])=>`<label>${t}（円）<input type="number" id="b7${k}" min="0" max="100000000" step="1" value="${ref[k]||0}"></label>`).join('')}<button data-act="saveBench">基準を保存</button></div>
   <small>0で設定解除。自由予算は趣味と購入費のみ。85%以上で注意、超過で赤。食事・固定費・休養は採点しません。収支と資産増減は同額で、貯金移動では変わりません。前期比は昨日までの確定分です。</small></section>`;
 }
 D.assess={cfg,cls,rate,goal,diff,moneyGrade,data,budget,rowRate,cell,finance,panel};
})();
