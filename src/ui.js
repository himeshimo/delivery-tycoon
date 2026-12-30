'use strict';
(() => {
const D=globalThis.DT,G=D.game,M=D.market,L=D.life,C=D.config,I=D.icon;
const $=id=>document.getElementById(id),html=(id,content)=>{const el=$(id);if(el._html!==content){el.innerHTML=content;el._html=content}};
const num=n=>Math.round(n).toLocaleString('ja-JP'),yen=n=>(n<0?'−':'')+'¥'+num(Math.abs(n)),pct=n=>Math.round(n*100)+'%';
const dur=n=>Math.floor(n/60)+'時間'+String(Math.floor(n%60)).padStart(2,'0')+'分';
const btn=(act,label,v='',cls='',disabled=false,title='')=>'<button class="'+cls+'" data-act="'+act+'" data-v="'+v+'" '+(disabled?'disabled ':'')+(title?'title="'+title+'" aria-label="'+title+'"':'')+'>'+label+'</button>';
const meter=(n,c='var(--lime)')=>'<div class="bar"><i style="background:'+c+';width:'+D.clamp(n*100,0,100)+'%"></i></div>';
const chip=(t,c='')=>'<span class="chip '+c+'">'+t+'</span>';
const platforms=(s,p)=>'<strong class="brandname" style="color:'+M.platforms[p].color+'">'+M.platforms[p].name+'</strong>';
const toggle=(s,i)=>btn('platform',platforms(s,i)+'<i class="toggle"></i>',i,'switch '+(s.enabled[i]?'on':''),!!s.job,M.platforms[i].name+' の待機を切替');
const menu={map:['マップ','map'],apps:['配達アプリ','apps'],report:['稼働分析','chart'],plan:['週間計画','plan'],money:['資産・収支','coin'],shop:['ショップ','store'],home:['自宅・生活','home'],news:['ニュース','news'],help:['遊び方','help'],book:['配達員ハンドブック','help'],intro:['出発の準備','motorcycle'],moments:['稼働中の出来事','flag'],scenes:['試遊シナリオ','map'],night:['一日を終える','moon'],recap:['帰宅時の記録','home'],weekly:['今週の選択','flag'],settings:['設定・セーブ','gear'],break:['休憩・仮眠','cup'],stores:['店舗一覧','store'],inbox:['オファー受信履歴','tower'],dev:['開発者ツール','gear'],schedule:['稼働スタイル・生活時刻','clock'],food:['食事と休息','cup'],trips:['配達リザルト','chart'],tripDetail:['配達の振り返り','chart'],special:['臨時クエスト','flag'],returnPlan:['帰宅方法を選ぶ','home'],areas:['エリア移動','map'],partner:['アプリ詳細','apps'],store72:['店舗の記録','store']};
const names={idle:'オファー待機中',delivery:'配達中',move:'エリア移動中',return:'帰宅中',home:'自宅',nap:'仮眠中',sleep:'就寝中',rest:'休養中',break:'休憩中',hobby:'趣味の時間',wait:'時間を進めています'};
let s=G.create(C.seed,true),speed=0,lastSpeed=1,selected=null,layer='demand',modal='',period='week',audioOn=false,autoPause=false,lastAuto=0,mutated=false,context,toastTimer,lastNews=0,storageWarn=false;
let tripIndex=0;
const prefix='tycoon.aonagi.073.';
function load(slot){try{return localStorage.getItem(slot==='sevenTwo'?'tycoon.aonagi.072.auto':slot==='sevenOne'?'tycoon.aonagi.071.auto':slot==='seven'?'tycoon.aonagi.07.auto':slot==='six'?'tycoon.aonagi.06.auto':slot==='five'?'tycoon.aonagi.05.auto':slot==='last'?'tycoon.aonagi.04.auto':slot==='prev'?'tycoon.aonagi.03.auto':slot==='legacy'?'tycoon.aonagi.01.auto':slot==='older'?'tycoon.aonagi.02.auto':prefix+slot)}catch{return null}}
function persist(slot){
 try{localStorage.setItem(prefix+slot,G.encode(s.job&&credit>0&&view73.duration(s)>C.msPerMinute?{...s,visual73:credit}:s));if(slot==='auto')lastAuto=s.t;return true}
 catch{if(!storageWarn||slot!=='auto')notify('保存領域が不足しています。設定から JSON を書き出してください。');storageWarn=true;return false}
}

 const prefs={recap:false,fx:!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),offer:false,cook:true,traffic:true,fatigue:true,rest:false,home:false,goal:false,market:false,announce:false,quest:false,silent:false,rain:false};

 const R=D.rhythm,stream=D.notification.queue();
 const savedReading=load('reading');
 let reading=Object.hasOwn(D.reading,savedReading)?savedReading:'clear',shownTrip;
 const wallMs=()=>view73.wallTime(s,reading,pace()||1,shownTrip);
 let tempo=load('tempo'),grace=0,dispatchMs=0,visible=null,bannerTime=performance.now(),pendingRecap=false;
 if(!Object.hasOwn(R.presets,tempo))tempo='normal';
 const idle=()=>s.mode==='idle'&&!s.offer&&!s.prompt;
 const pace=()=>speed;
 function breathing(kind){
  grace=idle()?R.presets[tempo][kind]+(kind==='after'&&lastSpeed===2&&tempo==='normal'?1200:0):0;
  credit=0;clockStamp=performance.now();
 }
 function inspectDistrict(z){
  if(idle()&&z!==null)setSpeed(0);
  selected=z;draw();revealZone();
 }
 function showReceipt(){
  if(!pendingRecap||modal||needsWeek()||s.mode!=='home')return;
  pendingRecap=false;if(prefs.recap&&s.ended)open('recap');
 }
 function homeNow(){
  if(needsWeek())checkWeek();
  if(s.receipt?.t===s.t&&s.mode==='home'){pendingRecap=true;setSpeed(0);showReceipt()}
 }

 try{let saved=JSON.parse(load('options')||'{}');for(let k in prefs)if(typeof saved[k]==='boolean')prefs[k]=saved[k]}catch{}
try{const tmp=load('auto');if(tmp)s=G.decode(tmp);s.managed=true;audioOn=load('audio')!=='0';autoPause=load('pause')==='1'}catch{storageWarn=true}
function notify(msg){const n=$('toast');($('modal').open?$('modal'):document.body).appendChild(n);n.textContent=msg;n.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.className='',3200)}
function sound(type){
 if(!audioOn)return;
 try{
  context??=new (window.AudioContext||window.webkitAudioContext)();
  context.resume().catch(()=>{});
  const chime=[[622,932],[740,587,880],[990,1245],[540,720,1080]][s.offer?.p??0];
  const sequence=type==='quest'?[659,988,831,1319]:type==='goal'?[523,659,784,1047,1319,1568]:type==='hot'?[...chime,1109,1320]:type==='offer'?chime:type==='pay'?[587,740,988]:[523];
  sequence.forEach((freq,i)=>{
   const start=context.currentTime+i*.085,o=context.createOscillator(),g=context.createGain();o.frequency.value=freq;o.type=(type==='offer'||type==='hot')&&[1,3].includes(s.offer?.p)?'triangle':'sine';g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.075,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+.27);o.connect(g);g.connect(context.destination);o.start(start);o.stop(start+.28);
  })
 }catch{}
}
const city=D.city.mount($('city'),id=>{if(id>=100){shopIndex=id-100;open('store72')}else inspectDistrict(selected===id?null:id)});
const zId=()=>G.zone(s);
const rate=r=>r.work?yen(r.gross*60/r.work):'—';
const eventTime=t=>(Math.floor(t/1440)===s.day?'今日':D.date(Math.floor(t/1440)))+' '+D.clock(t);
const panel=D.panels({btn,chip,I,num,yen,meter,platforms,toggle,dur,rate,eventTime,load,names});
const {H,Q,Y}=D.widgets;
function open(name,preserve=false){
 const sc=$('mbody'),old=preserve?sc.scrollTop:0;
 modal=name;const [label,ico]=menu[name];
 if(name==='news')lastNews=s.t;
 $('modal').className=name;
 $('mhead').innerHTML='<h2 id="modal-title">'+I(ico,23)+label+'</h2>'+ (name==='weekly'?'':btn('close',I('close'),'','square',false,'閉じる'));
 sc.innerHTML=name==='store72'?store72(shopIndex,true):name==='stores'?'<h3>'+D.zones[selected??zId()].name+' ・ 店舗一覧</h3><p>水色の角丸は系列店、金色の丸は個人店です。祝日や開業日で営業時間が変わります。</p><div class="shops72">'+M.stores.filter(x=>x.z===(selected??zId())).map(x=>store72(x.id)).join('')+'</div>':name==='partner'?D.partnerDetails(s,{btn,service,yen,compact}):name==='returnPlan'?P.returnPage(s):name==='areas'?P.areas(s):panel(name,s,{period,tripIndex,selected:selected??zId(),autoPause,audioOn,storageWarn,prefs,tempo,reading});
 if(!$('modal').open)$('modal').showModal();
 sc.scrollTop=old;animateCity();if(name==='night')nightPreview();
}
function close(allow=false){if(!allow&&modal==='weekly'&&needsWeek())return;if(!allow&&!s.ready&&modal!=='intro'){open('intro');return}document.body.appendChild($('toast'));modal='';$('modal').close();clockStamp=performance.now();draw()}
function revealZone(){if(selected!=null)$('zone').scrollIntoView?.({block:'nearest'});else $('rail').scrollTop=0}
function header(){
 const night=s.minute<360||s.minute>=1080;
 const wx=s.rain?'rain':s.weather==='曇り'?'cloud':night?'moon':'sun';
 const date=M.holiday(s.day);
 html('now7','<strong>'+D.clock(s.t)+'</strong><span>'+M.periodOf(s.day,s.minute)+'</span>');
 html('time','<div class="date"><small>第'+(Math.floor(s.day/7)+1)+'週 '+(date?'・祝日':'')+'</small><b>'+D.date(s.day)+'</b></div><strong>'+D.clock(s.t)+'</strong><div class="weather '+wx+'">'+I(wx,23)+'<span>'+s.weather+' '+M.temperature(s)+'°C<small>'+M.read(s,zId()).peakName+(s.wind?' ・ 強風':'')+'</small></span></div>');
 control();
 html('tools',btn('open',I('coin')+'<b>'+yen(s.cash)+'</b>','money','wallet',false,'所持金・貯金')+btn('audio',I(audioOn?'audio':'mute'),'','square',false,audioOn?'効果音をオフ':'効果音をオン')+btn('open',I('gear',21),'settings','square',false,'設定・セーブ'));
}
const modeName=()=>s.activity?(D.living.actions(s).find(x=>x.id===s.activity)?.name||names[s.mode]):names[s.mode];
const meters=[['body','身体疲労','#feaa65'],['mind','精神疲労','#c59cff'],['hunger','空腹','#ffce79'],['motivation','意欲','#bdf85b'],['sleepy','眠気','#7cb9ff'],['sat','満足度','#4ee0c4']];
function drawMap(v){
 annotate(v);city.draw(v);
 html('atlas','<div class="map-title">'+I('pin',19)+'青凪市</div><div class="group">'+[['demand','需要'],['traffic','交通'],['plain','標準']].map(([key,title])=>btn('layer',title,key,key===layer?'sel':'')).join('')+btn('seeStores','店舗','','',false,'店舗マップ')+'</div>');
 html('zoom',btn('zoom',I('plus'),1,'',false,'拡大')+btn('zoom',I('minus'),-1,'',false,'縮小')+btn('reset',I('full',18),'','',false,'全体表示')+btn('locate',I('loc'),'','',false,'現在地を追跡'));
 html('legend',layer==='plain'?I('loc',16)+' 水色の角丸は系列店 ・ 金の丸は個人店':layer==='traffic'?'<i class="dot green"></i>快適<i class="dot amber"></i>混雑<i class="dot red"></i>渋滞　× 踏切　▲ 坂':'需要　低<i class="grad"></i>高<em></em>× 単価　▲ 上昇');
 html('meters',meters.map(([key,label,col])=>{
  const n=Math.round(s[key]),c=(key==='body'||key==='sleepy'||key==='mind'||key==='hunger')&&n>=85?'#ff806c':col;
  return btn('open','<span style="color:'+c+'">'+I(key==='hunger'?'cup':key,18)+'</span><span>'+label+'</span><b>'+n+'</b>'+meter(n/100,c),key==='hunger'?'food':'home','gauge',false,label+' '+n+' / 100');
 }).join(''));
 const z=selected;
 if(z===null){html('zone','');return}
 const zone=D.zones[z],m=v.markets[z],target=9*z+4;
 const trip=D.traffic.path(s,s.loc,target);
 html('zone','<div class="row"><h3>'+zone.name+'</h3>'+chip(m.hint||m.trend,m.surge?'gold':'')+btn('unselect',I('close',18),'','square',false,'地区情報を閉じる')+'</div><p>'+zone.desc+'</p>'+
 '<div class="mini">'+[['需要',m.demand.toFixed(2)],['競合',m.supply.toFixed(2)],['単価','×'+m.price.toFixed(2)],['混雑',pct(m.traffic)]].map(([k,t])=>'<div><small>'+k+'</small><b>'+t+'</b></div>').join('')+'</div>'+
 '<p>1分の受信率 '+pct(m.frequency)+'　複数件 '+pct(m.multi)+'　滞留 '+m.backlog.toFixed(1)+'</p><p>需要 '+m.trend+' ・ 単価 '+m.priceTrend+'</p>'+(m.restriction?'<p class="orange">'+m.restriction+'</p>':'')+
 '<div class="row">'+btn('open','営業 '+m.open+'店','stores')+btn(s.mode==='home'?'depart':'move',s.loc===target?'現在地':(s.mode==='home'?'出発 ':s.offer?'見送り・移動 ':'移動 ')+trip.km.toFixed(1)+'km・'+Math.ceil(trip.minutes)+'分',z,'primary grow',!['idle','home'].includes(s.mode)||s.loc===target||!!s.prompt||s.mode==='home'&&Math.max(s.body,s.sleepy)>=100)+'</div>');
}
function routeList(steps,offset=0){
 return '<div class="route-list">'+steps.map((b,i)=>{
 const pickup=b.type==='pickup';
 return '<div class="'+b.type+'"><i>'+(i+1+offset)+'</i><span>'+(pickup?M.stores[b.store].name:D.address(b.node))+'</span><small>'+(b.type==='move'?'目的地':pickup?'受取'+(b.ids.length>1?' ×'+b.ids.length:''):'お届け')+'</small></div>'
 }).join('')+'</div>';
}
function decision(){
 if(s.prompt==='reluctant')return '<h3>今日は、腰が重い。</h3><p>出発前の予想負担 '+s.expected+' / 10。少し走ると気分が変わるかもしれない。</p><div class="options">'+[['push','予定どおり出る'],['short','90分だけ稼働'],['delay','1時間延期'],['off','今日は休む']].map(([k,t])=>btn('resolve',t,k)).join('')+'</div>';
 return Y.review(s);
}

const T=D.traffic,hh=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const compact=n=>`${n>=1440?Math.floor(n/1440)+'日 ':''}${hh(n%1440)}`;
const km=n=>n.toFixed(1)+' km';
const logoPaths=['M20 8h-5c-3-3-8 0-8 4s4 6 8 3h-4l1-4h9c0 11-14 14-18 6C-2 6 13-4 20 8Z','M3 4h11q10 2 7 11-2 5-9 5H2l4-6h7l1-3H7l-4-3h14L16 6H4Z','M11 2h10l-7 8h7L5 23l5-10H3Z','M2 20 6 4h4l5 8 2-8h5l-4 16h-4L9 12l-2 8Z'];
function service(i){
 const p=M.platforms[i];
 return `<span class="service" style="--p:${p.color}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${logoPaths[i]}"/></svg><b>${p.name}</b></span>`;
}
const arrow=k=>k==='上向き'||k==='予約増加'?'↗':k==='下向き'?'↘':'→';
const delta=n=>`${n>0?'＋':''}${n}分`;
const delays=j=>{
 const entries=Object.entries(j.delays??{}).filter(x=>x[1]>0);
 return entries.length?entries.map(([k,v])=>`${k} +${Math.ceil(v)}分`).join(' ・ '):'遅延の記録なし';
};
let compare=null;
function navigation(){
 html('nav',Object.keys(menu).slice(0,9).map(key=>btn('open',I(menu[key][1],17)+menu[key][0],key,key==='map'?'active':key==='news'&&s.logs.some(e=>e.t>lastNews&&e.kind==='warn')?'badge':'')).join('')+
 `<span class="version">PROTOTYPE <b>0.7.3b</b></span>`);
}
function strategy72(){
 const l=D.living,h=G.day(s),a=l.agenda(s),base=l.styles[s.style];
 const days=7-s.day%7,w=G.period(s,7),rest=Math.max(0,s.goals[1]-w);
 const line=(name,value)=>`<div class="row"><span>${name}</span><b>${value}</b></div>`;
 const plans=l.windows(s,s.day);
 if(a.active?.day<s.day)plans.unshift(a.active);
 const rows=plans.map(x=>{
   const past=s.t>=x.to,now=s.t>=x.from&&!past;
   return `<div class="slot72 ${past?'past':now?'present':''}"><i></i><span>${D.clock(x.from)} – ${D.clock(x.to)}</span><small>${past?'経過':now?'予定中':x.resume?'再開':'出発'}</small></div>`;
 }).join('');
 const progress=(k,no,target,amount)=>{
  const done=target>0&&amount>=target,c=!target?'#a3b4c8':done?'#79e3a2':'#ffbf74';
  const n=target?Math.floor(100*amount/target)+'%':'未設定';
  return `<section>${line(k,`<span style="color:${c}">${done?'達成 ':''}${n}</span>`)}
    <strong>${yen(amount)}</strong> ${target?' / '+yen(target):''}
    ${target?meter(amount/target,c)+line('あと',yen(Math.max(0,target-amount))):''}
    ${no&&rest?line('残り'+days+'日 ・ 日平均',yen(Math.ceil(rest/days))):''}</section>`;
 };
 return `<div class="strategy72"><section>
   <div class="row"><h3>${I('plan',16)} 本日の計画</h3>${btn('open','変更 ›','schedule','link')}</div>
   <strong>${base.name}</strong>${h.once?' ・ 本日変更':''}
   ${line('起床予定',D.clock(s.schedule.wake))}
   <div class="shifts72">${rows|| (l.planOf(s)==='休養'?'計画休養日':'出発時刻は自由')}</div>
   ${line('実績 ・ '+modeName(),hh(h.work))}</section>
   ${btn('open',progress('日次目標',0,s.goals[0],h.gross)+progress('週間目標',1,s.goals[1],w),'plan','targets72')}
   </div>`;
}
let shopIndex=0;
function store72(id,full=false){
 const a=M.stores[id],openNow=M.isOpen(s,a);
 const [visits,total]=s.history.reduce(([n,t],d)=>{
   const x=d.stores[id];return x?[n+x.count,t+x.wait-x.count]:[n,t];
 },[0,0]);
 const v=s.visits?.[id],o=s.observed?.[id];
 const line=(name,value)=>`<div class="row detail"><span>${name}</span><b>${value}</b></div>`;
 const since=o?s.t-o.time:0;
 const last=o?M.crowds[o.level]+'　'+D.clock(o.time)+'・'+(since<60?since+'分前':since<1440?Math.floor(since/60)+'時間前':Math.floor(since/1440)+'日前'):'未観測';
 const label=a.final!=null&&a.final<=s.day?'閉店':s.day<a.debut?'開店前':openNow?'営業中':'営業時間外';
 const typical=visits>=3?(total/visits).toFixed(1)+'分 ・ '+visits+'回':visits?visits+'回 ・ データ不足':'未訪問';
 const detail=Object.entries(v?.periods||{}).map(([key,r])=>r.n>=3?line(key,(r.total/r.n).toFixed(1)+'分 ・ '+r.n+'回'):'').join('');
 return `<section class="store72"><div class="row"><h3>${M.badge(id)} ${a.name}</h3>${chip(label,openNow?'hot':'')}</div>
 <p>${a.type} ・ ${a.food} ｜ ${a.place} ・ ${a.trait}</p>
 ${full&&a.brand?line('系列',a.brand):''}
 ${line('通常営業時間',a.from===0&&a.to===24?'24時間':D.clock(a.from*60)+' – '+(a.to>24?'翌':'')+D.clock(a.to*60))}
 ${line('平均調理待ち',typical)}
 ${o||full?line('前回の観測',last):''}
 ${full?line('待ちなし',v?.n>=3?pct(v.zero/v.n)+' ・ '+v.n+'回中':'データ不足')+detail+'<p>観測は到着時の記録です。平均は受取処理の1分を除き、3回以上で表示します。時間帯別と待ちなしの割合は0.7.2以降の記録です。</p>'+btn('near72',D.zones[a.z].name+'の店舗を見る',a.z,'full'):btn('store72','店舗別の記録 ›',id,'link')}</section>`;
}
function onSite72(b){
 const done=s.lastShop,visit=b?.visit||(!s.offer&&s.job&&done&&done.finish>s.job.start&&s.t-done.finish<=4?done:null);
 if(!visit)return '';
 const at=b?.visit,level=visit.level;
 const msg=at?(b.remaining<=1?'受取間近':'調理中 ・ 受取まで'+D.events.waitLabel(b)):(visit.mins?'調理待ち '+visit.mins+'分':'待ちなし')+'で受取';
 return btn('store72',M.badge(visit.store)+M.stores[visit.store].name+`<span class="busy72"><i>${'▰'.repeat(level+1)}${'▱'.repeat(3-level)}</i> ${at?'':'到着時 '}${M.crowds[level]}</span><span>${msg} ›</span>`,visit.store,'site72');
}
function left(){
 const r=G.day(s),goal=s.goals[0],diff=goal-r.gross;

 html('sales',btn('open',`<span>本日 <strong>${yen(r.gross)}</strong>　${r.count}件</span><span class="barline">${meter(goal?r.gross/goal:0)}${goal?Math.floor(100*r.gross/goal)+'%':'目標なし'}</span>`,'report','gross')+
 btn('open',`<span>本日　${goal?(diff>0?'あと '+yen(diff):'達成'):'目標なし'}</span><span>今週　${yen(G.period(s,7))} ${s.goals[1]?' / '+yen(s.goals[1]):''}</span>`,'plan','kpis')+
 `<div class="numbers">${[['本日稼働',hh(r.work)],['平均時給',rate(r)],['稼働経費',yen(r.costs.fuel+r.costs.repair)]].map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`);
 html('quests',Q.compact(s));
 const q=G.quest(s),active=s.enabled.filter(Boolean).length;
 html('apps72',D.partners(s,{btn,service,yen,pct,compact,I,P}));
 html('sideinfo',strategy72()+`${!q.count?btn("open",`<b>GO EATS　週間クエスト</b><span>${q.name}　残り ${compact(q.remaining)}</span>`,"apps","quest"):btn('open',`<div class="row"><b>${I('flag',15)}週間クエスト</b><small>GO EATS</small></div>
 <div class="row"><span><strong>${q.done}</strong> / ${q.count}件</span><b class="teal">＋${yen(q.bonus)}</b></div>
 ${meter(q.done/Math.max(1,q.count),'#54dfc0')}
 <div class="row"><span>${q.pct}%　${q.left?'あと'+q.left+'件':'達成済み'}</span><span>約${yen(q.per)} / 件</span></div>
 <div class="due ${q.remaining<=360?'orange':''}">${I('clock',14)} 残り ${compact(q.remaining)}</div>
 <div class="period">開始　${D.date(q.start/1440)} 00:00<br>終了　${D.date(q.end/1440)} 00:00</div>`,'apps','quest')}`);
}
function markets(v){
 const z=zId(),m=v.markets[z],cur=selected??z;
 const list=[cur,...D.zones.map(x=>x.id).filter(k=>k!==cur).sort((a,b)=>v.markets[b].frequency-v.markets[a].frequency)].slice(0,4);
 html('market',`<div class="row"><h3>${I('tower',16)} 地区別の市況</h3>${btn('open','全9地区','news','link')}</div>
 <div class="markethead"><span>地区</span><span>需要</span><span>受信/分</span><span>単価</span></div>
 ${list.map(k=>{
 const m=v.markets[k];return btn('district',`<b>${k===z?'● ':''}${D.zones[k].name}</b><span>${m.demand.toFixed(1)}${arrow(m.trend)}</span><span>${pct(m.frequency)}</span><span class="${m.price>1.16?'orange':''}">×${m.price.toFixed(2)}${arrow(m.priceTrend)}</span>`,k,k===cur?'current':'',false,D.zones[k].desc)
 }).join('')}<p>${D.zones[z].name}　${m.hint} ・ 競合 ${m.supply.toFixed(2)}<br>営業 ${m.open}店 ・ ${m.restriction||'道路混雑 '+pct(m.traffic)}</p>`);
}

function delivery(j,t){
 const elapsed=s.t-j.start,expected=j.initialEta+j.addedEta,drift=elapsed+t.minutes-expected,amount=j.orders.filter(o=>!o.cancelled).reduce((a,o)=>a+o.pay,0);
 return `<div class="timing">
 <p>当初 ${j.legacy?'記録なし':j.initialEta+'分'}${j.addedEta?' ・ 追加 '+j.addedEta+'分':''} ・ 経過 ${elapsed}分</p>
 <div class="delay">発生したロス　${delays(j)}<br>予想時給 ${j.legacy?'':yen(amount*60/Math.max(1,expected))+' → '}${yen(amount*60/Math.max(1,elapsed+t.minutes))}${j.routeGain?'<br>迂回時の短縮見込み 計'+j.routeGain+'分':''}</div></div>`;
}

function timeFields(){
 const toMin=id=>{const t=$(id).value;return /^([01]\d|2[0-3]):[0-5]\d$/.test(t)?parseInt(t)*60+Number(t.slice(3)):null};
 return {bed:toMin('bedAt'),wake:toMin('wakeAt')};
}
function nightPreview(){
 const {bed,wake}=timeFields(),plan=G.nightPlan(s,bed,wake);
 if(!plan){$('nightPlan').innerHTML='就寝時刻と起床時刻を指定してください。';return}
 const days=Math.floor(plan.wakeAt/1440)-s.day;
 $('nightPlan').innerHTML=`<div class="nightline"><div><small>食事・自由時間</small><b>${dur(plan.free)}</b></div><div><small>${eventTime(plan.bedAt)} 就寝</small><b>睡眠 ${dur(plan.sleep)}</b></div><div><small>次の起床</small><b>${eventTime(plan.wakeAt)}</b></div></div>
 <p>${plan.meal?'最初の'+plan.meal+'分は食事と休息。':''}日付の更新 ${days}回 ・ 通常の固定費 ${yen(days*(L.cfg.rent+L.cfg.living+L.vehicles[s.vehicle].upkeep))}。${plan.sleep<180?'短い睡眠では累計稼働が残ります。':plan.sleep>=840?'長い睡眠です。起床日を確認してください。':''}</p>`;
}
document.addEventListener('input',e=>{if(modal==='night'&&['bedAt','wakeAt'].includes(e.target.id))nightPreview()});

const P=D.play({btn,I,chip,yen,km,hh,pct,service,eventTime,meter,modeName,decision,delays,Y,H});
function control(){
 const blocked=!!s.prompt||!!s.reroute||!s.ready;
 html('pace','<div class="group">'+btn('speed',I('pause',15)+'停止',0,speed===0?'sel':'',false,'一時停止（Space）')+
 C.vehicleSpeed.map(n=>btn('speed',n===1?I('play',15)+'通常':'2×',n,speed===n?'sel':'',blocked,n===1?'通常速度':'2倍速')).join('')+'</div>'+
 btn('skip',I('skip',17)+'次の判断まで <kbd>S</kbd>','','',blocked||!!s.offer,'次の判断まで進める（S）'));
}
const view73=D.progress73({btn,I,km,yen,hh});
function dock(v,risk,back){
 shownTrip=v.trip;
 $('bid').style.animationDuration=D.reading[reading].sweep+'s';
 const {actions,link,ico}=P,z=zId(),m=v.markets[z],b=s.steps[0],j=s.job,t=v.trip;
 const label=D.zones[z].name,home=s.mode==='home',far=back.minutes>=35||back.minutes+12>=risk.mins;
 const showLoc=btn('open',ico('map','エリア移動'),'areas');
 const goHome=btn('open',ico('home','帰宅')+'　'+km(back.km)+'・'+back.minutes+'分','returnPlan',far?'warn':'');
 const status=(a,c)=>`<div class="now6"><h3>${a}</h3><span>${c}</span></div>`;
 const paceBtn=speed?'':btn('speed','待機を再開',lastSpeed);
 let kind=s.mode,out='';
 if(s.offer){kind='offer';out=P.offer(s,s.offer,speed,risk)}
 else if(s.reroute){
  kind='turning';
  const r=s.reroute;
  out=D.routePrompt(s,r,{btn,km,yen,status});
 }else if(s.prompt){
  kind='decide';
  out=(b&&j&&s.prompt==='incident'?view73.layout(s,t):'')+'<div class="incident">'+decision()+'</div>';
 }else if(!s.ready)out=link('intro','出発の準備へ','primary');
 else if(selected!=null&&(home||s.mode==='idle')){
  const a=D.zones[selected],l=v.markets[selected],u=T.path(s,s.loc,9*selected+4);
  out=status(ico('pin',a.name),`受信 ${pct(l.frequency)}/分　単価 ×${l.price.toFixed(2)}　混雑 ${pct(l.traffic)}`)+`<div class="pHint">${a.desc}</div>`+
   actions(btn('unselect','戻る')+btn('moveOnline','道中の受信 '+(s.moveOnline?'ON':'OFF'))+btn(home?'depart':'move',u.km?`${home?'出発':'移動'}　${km(u.km)} ・ 約${Math.ceil(u.minutes)}分`:'現在地',selected,'primary',!u.km||home&&Math.max(s.body,s.sleepy)>=100));
 }else if(home){
   out=P.home(s);
   const agenda=D.living.agenda(s),start=Math.min(s.t,Math.max(s.lastWake||0,s.receipt?.t||0));
   if(!agenda.active&&agenda.next&&!s.ended){
     out+=view73.bar('forecast73',s.t-start,Math.max(1,agenda.next.from-start));
   }
 }
 else if(s.mode==='idle'){
  const result=s.trips[0],recent=result&&result.end>=s.session.start&&s.t-result.end<=12&&s.last?.at===result.end;
  const count=s.enabled.filter(Boolean).length;
  const note=recent&&s.hunger>=D.living.cfg.mealAlert?'空腹 ・ '+(m.surge?'高単価の今、':'')+'休憩から食事を選べます':recent?P.quest(s,result.p,z):'';
  out=recent?`<div class="brief6">${Y.strip(s)}<small>${[D.roadResult(result),s.lastShop&&s.lastShop.finish>result.start?'直近の調理待ち '+s.lastShop.mins+'分':'',note].filter(Boolean).join("　")||D.zones[z].desc}</small></div>`:
   status(ico('tower',label+' ・ '+(count?count+'社で待機':'オフライン')),`受信見込 ${pct(M.dispatchChance(s,z))}/分　単価 ×${m.price.toFixed(2)}`);
  const edge=D.living.note(s,back.minutes);
  if(s.advice){
   out+=`<div class="pHint orange">${s.advice.text}</div>`+actions(btn('advice','あと1組','more')+btn('advice','稼働を続ける','continue'));
  }else if(!recent)out+=`<div class="pHint">${edge?edge:s.again?'あと1組で帰宅を検討':!count?'待機するアプリをオンにしてください。':m.surge?'高単価の動き　'+m.hint:grace?'次の受信までひと息。Sで進めます。':L.advice(s,back.minutes)?.text||m.hint}</div>`;
  out=view73.waiting(s)+out;
  out+=actions((!count?link('apps','アプリを選ぶ','primary'):paceBtn)+showLoc+link('break',ico('cup','休憩'))+goHome);
 }else if(b){
  const wait=b.type==='pickup'&&b.remaining>1;
  out=j?'':view73.action(s,t);
  if(j){
   const open=j.orders.filter(o=>!o.cancelled),remain=open.filter(o=>!o.done).reduce((a,o)=>a+o.pay,0);
   const rate=yen(60*open.reduce((a,o)=>a+o.pay,0)/Math.max(1,s.t-j.start+t.minutes));
   out+=`<div class="split73 sub73"><span>残り報酬 ${yen(remain)}</span><span>予想時給 ${rate}</span></div>`;
  }else out+=s.session.forced?'<div class="orange">疲労限界 ・ 受信停止中</div>':G.online(s)?view73.waiting(s):'<div class="pHint">オフライン</div>';
  if(j)out=view73.layout(s,t,out);
  out+=D.roadNotice(s);
  if(wait||b.type==='pickup'&&b.remaining===1&&b.spent)out+=(wait?Y.review(s,true):'')+actions((wait?btn('kitchen','調理待ちを再判断','review'):'')+btn('finishCooking','受け取りまで進める'));
  else out+=actions(j?link('trips','配達履歴')+btn('return',s.returnNext?'帰宅予約を解除':'完了後に帰宅を予約','',s.returnNext?'warn':''):
    s.mode==='move'?btn('moveOnline','道中の受信 '+(s.moveOnline?'ON':'OFF'))+goHome:btn('homeOnline','帰宅中の受信 '+(s.homeOnline&&!s.session.forced&&!s.session.closed?'ON':'OFF'),'', '',s.session.forced||s.session.closed));
 }else{
  out=view73.life(s,modeName())+
    `<div class="pHint">${s.thenRest?'食事のあと45分休憩':s.afterBreak?'20分休んでからオフラインで帰宅':s.session?'休憩が終わると現地で待機に戻ります。':'休んでいる間も街の状況は変わります。'}</div>`+
    actions(btn('resume','切り上げる')+(!s.session&&D.living.agenda(s).next&&(!D.living.agenda(s).active||s.receipt&&D.living.agenda(s).next?.resume)?btn('toPlan','稼働予定までスキップ'):link('special','臨時クエスト'))+btn('finishActivity','完了まで進める','','primary'));
 }
 $('dock').className='state-'+kind+(s.offer&&M.value(s,s.offer,T.plan(s,s.offer.orders)).hot?' boom':'');
 const priorList=$('bid').querySelector?.('.process-scroll73'),priorStop=priorList?.querySelector('[aria-current="step"]')?.dataset.stop,priorTop=priorList?.scrollTop||0;
 html('bid',(!s.job&&!s.offer&&!s.reroute&&!b?.visit&&!view73.site(s)?.visit?onSite72(b):'')+out);
 const list=$('bid').querySelector?.('.process-scroll73'),current=list?.querySelector('[aria-current="step"]');
 if(list&&current){
  list.scrollTop=priorTop;
  if(current.dataset.stop!==priorStop){
   const frame=list.getBoundingClientRect(),row=current.getBoundingClientRect();
   if(row.bottom>frame.bottom)list.scrollTop+=row.bottom-frame.bottom;
   if(row.top<frame.top)list.scrollTop-=frame.top-row.top;
  }
 }
 $('bid').style.animationPlayState=speed&&!modal&&!s.prompt&&!s.reroute&&!grace?'running':'paused';
 view73.paint(credit);
}
function secondary(v,risk,back){
 const z=zId(),m=v.markets[z],t=v.trip;
 const tints=['#bcfc56','#72e1bf','#ffc660','#ff9e5c','#ff796e','#ff615d'];
 const state=s.mode==='return'&&s.session?.forced?'強制帰宅':s.mode==='home'&&s.ended?'稼働終了':modeName();
 html('status6',`<span>${I('pin',15)} ${D.zones[z].name}</span><b>${state}</b>`);
 html('risk',btn('open',`<b style="color:${tints[risk.level]}">${risk.label}</b><small>${risk.reason} ・ 限界目安 ${hh(risk.mins)}</small>`,'home','risk6')+`<div class="clocks6">${[['起床後',s.t-s.lastWake],['累計',s.dutyMin],['連続',s.streakMin],['休憩',s.breakMin]].map(([a,x])=>`<span>${a}<b>${hh(x)}</b></span>`).join('')}</div>`);
 html('back',`<div class="row"><b>${I('home',15)} 桜凪町まで</b><strong class="${back.minutes>=35?'orange':''}">${km(back.km)} ・ ${back.minutes}分</strong></div>`);
 let info=s.job&&!s.offer?delivery(s.job,t)+(s.reroute?routeList(s.steps,s.job.done73?.length||0):''):'';
 if(!info&&s.mode==='home')info=`<div class="pWindow">${H.windowArt(s)}</div>`;
 const warning=s.offer&&s.flow.find(f=>f.t===s.t&&['fatigue','forced','restriction'].includes(f.type));
 if(warning)info+=btn('open',warning.text,'moments','link orange');
 html('desk',info+P.line(I('pin',15)+' '+D.zones[z].name,`単価 ×${m.price.toFixed(2)}`)+
   `<p>${D.zones[z].desc}</p>`+achievement());
 html('journey',`<div class="row">${btn('open','配達履歴','trips','link')}${btn('open','出来事','moments','link')}${btn('open','試遊','scenes','link')}</div>`);
}

function draw(){
 const v=G.view(s,selected,layer,compare),risk=L.risk(s),back=T.home(s);
 header();navigation();left();dock(v,risk,back);secondary(v,risk,back);markets(v);drawMap(v);
 const pulse=s.lastPulse,e=pulse&&s.t-pulse.t<5&&pulse.t>=s.logs[0].t?pulse:s.logs[0];
 html('ticker',btn('open',I('tower',16)+'<b>NEWS</b><time>'+D.clock(e.t)+'</time><span class="'+e.kind+'">'+e.text+'</span>','news','ticker')+
 `<small>${s.offer&&speed?'判断中 ・ 等速':speed?idle()&&grace?'待機前の確認中':pace()+'倍速で進行中':'一時停止中'}　</small>`);
}


let clockStamp=performance.now(),credit=Number.isFinite(s.visual73)?D.clamp(s.visual73,0,.999):0,lastSaveSecond=-1,holdUntil=0;
delete s.visual73;
// Do not replace a pressed button between pointerdown and click at 40x.
// A pending real-time offer deadline always takes precedence.
document.addEventListener('pointerdown',e=>{if(e.target.closest('button[data-act]'))holdUntil=performance.now()+600});
document.addEventListener('pointerup',()=>{holdUntil=performance.now()+16});
document.addEventListener('pointercancel',()=>{holdUntil=0});
function setSpeed(n){
 if(!s.ready||s.prompt||s.reroute||needsWeek()||![0,1,2].includes(n))n=0;
 speed=n;if(n)lastSpeed=n;clockStamp=performance.now();header();
}
function checkpoint(){
 mutated=true;persist('auto');
}

function annotate(v){
 v.fx=prefs.fx;v.speed=speed?1000/wallMs():0;v.freeze=!!(modal||grace&&idle()||!speed||s.offer||s.prompt||document.hidden);
 v.focusId=s.offer?.orders[0]?.id??s.job?.orders.at(-1)?.id??0;
 return v;
}

function notices(){
 const items=s.flow.filter(e=>e.t===s.t&&['goal','quest','fatigue','far','restriction','forced','questWin','cool','surge'].includes(e.type));
 if(!items.length)return '';
 return btn('open',items.map(e=>e.text).join('<br>'),'moments','pulseNote');
}
function animateCity(){city.draw(annotate(G.view(s,selected,layer,compare)))}

function present(ms=0){
 const {item,phase}=stream.tick(ms,s.t),m=$('moment');
 if(item!==visible){
  visible=item;
  const esc=D.notification.esc;
  m.innerHTML=item?`<div class="notice73b" style="--tint:${item.tint}"><span class="notice-icon73b">${item.icon}</span><div class="notice-copy73b"><div class="notice-meta73b"><span>${esc(item.source)}</span><time>${D.clock(item.t)}</time></div><b>${esc(item.caption)}</b><span class="notice-description73b">${esc(item.text).replaceAll('&lt;br&gt;',' ・ ')}</span></div></div>`:'';
  if(item?.sound)sound(item.sound);
 }
 m.className=item?'notice-'+phase+(prefs.fx?'':' notice-static'):'';
 if(dispatchMs>0){
  dispatchMs=Math.max(0,dispatchMs-ms);
  if(!dispatchMs||!s.offer)clearArrival();
 }
}
function clearArrival(){
 dispatchMs=0;$('dispatch').innerHTML='';$('field').style.boxShadow='';
}
// Routine action confirmations remain in the central dock, NEWS or the toast.
function lead(caption,text,tint='#bffc62',urgent=false,kind='',tone=''){
 if(tone)sound(tone);
}
function arrival(){
 const o=s.offer,p=M.platforms[o.p],value=M.value(s,o,T.plan(s,o.orders));
 const tint=value.hot?'#ffd574':p.color;
 let streak=1;
 if(value.hot)for(const prior of s.inbox.filter(x=>x.id!==o.id)){
  if(!prior.hot||s.t-prior.t>90)break;
  streak++;
 }
 dispatchMs=R.decisionMs;
 $('dispatch').className=prefs.fx?'fx arrival71-'+o.p:'';
 $('dispatch').innerHTML=`<div style="--brand:${p.color};--glow:${tint}">${service(o.p)}<b>${o.addon?'追加 ':''}${yen(o.pay)}</b><span>${value.hot?'★ 高効率'+(streak>1?' '+streak+'組連続':''):'新しい依頼'}</span></div>`;
 $('field').style.boxShadow='inset 0 0 0 2px '+p.color;
 present();sound(value.hot?'hot':'offer');
}
function achievement(){
 const goal=s.latestGoal;
 if(!goal||goal.t+22<s.t||!s.session||goal.t<s.session.start)return '';
 const d=goal.data;
 return btn('open',`<b>${I('flag',15)} ${d.name}の目標達成　${d.pct}%</b><small>${D.clock(goal.t)}　${yen(d.gross)} ・ ${yen(d.rate)} / 時<br>稼働 ${hh(d.work)}　身体 ${d.body}　精神 ${d.mind}</small>`,'moments','milestone');
}
function needsWeek(){
 return s.ready&&s.awaitQuest&&!['nap','break','sleep','hobby','wait','rest','return'].includes(s.mode);
}
function checkWeek(){
 if(!modal&&needsWeek()){setSpeed(0);open('weekly')}
}

function signal(e,defer=false){
 if(!e||!D.notification.allowed.has(e.type))return;
 const d=e.data||{};
 if(e.type==='phase'&&!d.name?.includes('ピーク'))return;
 if(e.type==='fatigue'&&!d.interrupt)return;
 const captions={newQuest:'クエスト発表',questStart:'臨時クエスト開始',questDeadline:'締切間近',questEnd:'クエスト終了',goal:'目標達成',surge:'市況上昇',cool:'市況に変化',forced:'稼働限界',fatigue:'強い疲労',restriction:'交通規制',congestion:'混雑情報',quest:'週間クエスト',questWin:'クエスト達成',home:'帰りどき',rest:'ひと休み',rain:'WEATHER UPDATE',phase:d.name,demand:'注文需要が増加',far:'帰路に注意',schedule:'稼働予定時刻',hunger:'空腹に注意'};
 const goal=e.type==='goal',good=goal||['newQuest','questWin','surge'].includes(e.type);
 const important=R.importance[e.type]>1;
 const text=goal?`${d.name} ${yen(d.gross)}　${d.pct}% ・ ${D.clock(e.t)} 達成 ・ 稼働 ${hh(d.work)}`:e.text;
 const platform=Number.isInteger(d.p)?d.p:['quest','questWin'].includes(e.type)&&!d.sleep?0:null;
 const p=M.platforms[platform],weather=e.type==='rain',traffic=['restriction','congestion','far'].includes(e.type),market=['phase','surge','cool','demand'].includes(e.type);
 const source=p?.name||(weather?'天気情報':traffic?'交通情報':market?'青凪市 市場':e.type==='newQuest'?'配達アプリ':'ライフ・稼働');
 const icon=p?`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${logoPaths[platform]}"/></svg>`:I(weather?'cloud':traffic?'map':market?'chart':goal?'flag':'clock',22);
 const tint=p?.color||(good?'#ffdb82':weather?'#87cdff':important?'#ffac80':'#9bd9f8');
 const q=s.special?.list.find(q=>q.id===d.id);
 stream.push({caption:captions[e.type]||'青凪市',text,tint,kind:e.type,source,icon,t:e.t,key:e.id!=null?'event:'+e.id:undefined,
  group:['rain','phase','surge','cool','demand','fatigue','congestion'].includes(e.type)?e.type+'|'+(d.z??''):undefined,
  expires:q&&['newQuest','questStart','questDeadline'].includes(e.type)?q.end:undefined,
  sound:goal?'goal':e.type==='newQuest'?'quest':good?'pay':important?'tap':''},s.t);
 if(!defer)present();
}
function announce(events){
 // Existing history remains authoritative. Queue only recent, significant observations.
 for(const e of [...events].sort((a,b)=>a.t-b.t||a.id-b.id))signal(e,true);
 present();
}
function contextNotices(prev,hunger,plan){
 const recent=s.lastPulse;
 if(recent?.t>prev&&recent.key?.startsWith('demand'))signal({type:'demand',t:recent.t,text:recent.text});
 if(s.session&&hunger<80&&s.hunger>=80){
  const text='空腹が強くなっています。食事・休憩を検討してください。';
  D.log(s,text,'warn');signal({type:'hunger',t:s.t,text});
 }
 if(plan!=null&&prev<plan&&s.t>=plan&&!s.session&&s.t-plan<=45){
  const text='稼働予定の時刻になりました。出発・予定変更は自由です。';
  D.log(s,text);signal({type:'schedule',t:plan,text});
 }
}
const category={newQuest:'announce',questStart:'announce',questDeadline:'quest',restriction:'traffic',traffic:'traffic',far:'fatigue',fatigue:'fatigue',cool:'market',surge:'market',questWin:'quest',quest:'quest',rain:'rain',silent:'silent',rest:'rest',home:'home',goal:'goal'};
function pauseAt(e){
 if(e.type==='kitchen'||e.type==='again'||e.type==='forced')return true;
 if(e.type==='fatigue'&&!e.data?.interrupt)return false;
 return !!prefs[category[e.type]];
}
const haltDuringSkip=e=>['quest','newQuest','questStart','questWin','traffic','congestion','restriction','kitchen','delay','goal','forced','fatigue','rest','home','again','far'].includes(e.type);
function advance(jump=false,finish=false,boundary=null){
 if(!s.ready){open('intro');return}
 if(needsWeek()){checkWeek();return}
 if(s.offer||s.prompt||s.reroute)return;
 const before=s.mode,last=s.last,prev=s.t,priorHunger=s.hunger,priorPlan=!s.session?D.living.agenda(s).next?.from:null,seq=s.flowSeq,passive=['sleep','rest','nap','break','wait','hobby','return'].includes(before);
 let seen=seq,stop=false,autoCook='',autoRoute='';
 const inspect=()=>{
  if(!jump&&s.prompt==='incident'&&!prefs.cook){
   autoCook=s.incident.title+' ・ 完成を待ちます';G.act(s,'resolve','wait');
  }
  if(!jump&&s.reroute&&!prefs.traffic){
   const delta=s.reroute.saved;
   if(G.act(s,'reroute','change'))autoRoute=delta?`迂回を選択 ・ 約${delta}分短縮の見込み`:'迂回を選択 ・ 混雑区間を回避';
  }
  if(s.flowSeq>seen){
   stop=stop||!finish&&s.flow.some(e=>e.id>seen&&((jump&&!['sleep','nap'].includes(before)&&haltDuringSkip(e))||(!s.session&&!['nap','sleep'].includes(before)&&jump&&(boundary==null||e.type!=='phase')&&['newQuest','phase','rain','questStart','questDeadline'].includes(e.type))||pauseAt(e)&&(!passive||!['nap','sleep'].includes(before)&&['quest','announce'].includes(category[e.type]))));
   seen=s.flowSeq;
  }
  return stop||!!s.reroute||needsWeek()||!!s.prompt;
 };
 if(jump){
  credit=0;
  const budget=boundary!=null?Math.max(1,boundary-prev):before==='home'?720:1440;
  for(let i=0;i<8;i++){
   G.skip(s,budget-(s.t-prev),inspect);
   if(s.offer||s.prompt||stop||needsWeek()||s.reroute||before!==s.mode||s.t-prev>=budget||!autoCook||before!=='delivery')break;
  }
 }else{G.tick(s);inspect()}
 mutated=true;
 const news=s.flow.filter(e=>e.id>seq),highlight=news[0];
 if(before!==s.mode)breathing('after');
 announce(news);contextNotices(prev,priorHunger,priorPlan);
 if(s.offer){
  selected=null;compare=null;arrival();$('rail').scrollTop=0;
  lastSaveSecond=-1;setSpeed(prefs.offer||stop?0:speed||lastSpeed);
 }else{
  if(jump||s.prompt||s.reroute||stop||s.mode==='home'&&before!=='home'||s.mode==='idle'&&before!=='idle'&&autoPause||needsWeek())setSpeed(0);
  if(s.prompt){sound('tap');lead('受取先から',s.incident?.title||'確認が必要です','#ffb885',true)}
  else if(autoRoute&&highlight?.type==='traffic')lead('迂回を選択',autoRoute);
  else if(!highlight&&(autoCook||autoRoute))lead('自動進行',autoRoute||autoCook);
  else if(!highlight&&last!==s.last&&s.last?.earned)sound('pay');
 }
 if(s.prompt||s.reroute||s.mode!==before||stop)$('rail').scrollTop=0;
 if(s.prompt||s.reroute||s.offer||stop||s.mode!==before||s.t-lastAuto>=15||jump||needsWeek())checkpoint();
 checkWeek();if(before!=='home'&&s.mode==='home')homeNow();
}
function consume(now=performance.now()){
 if(!s.offer||!speed||modal||document.hidden)return false;
 const elapsed=now-clockStamp;clockStamp=now;
 if(G.elapseOffer(s,elapsed)){
  if(s.mode==='idle'&&autoPause)setSpeed(0);
  clearArrival();breathing('reject');checkpoint();draw();notify('時間切れ。オファーを見送りました。');return true;
 }
 const seconds=Math.ceil(s.offer.leftMs/1000);
 $('seconds').textContent=seconds;
 $('countBar').style.width=(100*s.offer.leftMs/s.offer.windowMs)+'%';
 $('countBar').style.background=seconds<=5?'#fa604d':'var(--accent,var(--p))';
 if(seconds!==lastSaveSecond){lastSaveSecond=seconds;checkpoint()}
 return false;
}

setInterval(()=>{
 const now=performance.now(),elapsed=now-clockStamp;
 present(Math.max(0,now-bannerTime));
 bannerTime=now;
 if(s.offer){consume(now);return}
 clockStamp=now;
 if(!speed||modal||document.hidden||now<holdUntil)return;
 let span=Math.min(300,elapsed);
 if(grace>0&&idle()){
  const seconds=Math.ceil(grace/1000);
  const used=Math.min(span,grace);span-=used;grace-=used;
  if(seconds!==Math.ceil(grace/1000))draw();
 }
 credit+=span/wallMs();
 view73.paint(credit);
 if(credit<1)return;
 while(credit>=1&&speed&&!s.offer&&!s.prompt&&!modal){
   const excess=(credit-1)*wallMs();
   credit=0;advance();
   if(!speed||s.offer||s.prompt||s.reroute||grace)break;
   shownTrip=s.steps.length?T.itinerary(s,s.steps):null;
   credit=excess/wallMs();
 }
 draw();
},48);
function finishCooking(){
 const b=s.steps?.[0];
 if(s.prompt||s.offer||s.reroute||!b||b.type!=='pickup'||!b.remaining||s.job==null)return;
 const mark=s.flowSeq;
 credit=0;setSpeed(0);
 G.skip(s,180,()=>{
  
  return needsWeek()||s.reroute||s.steps[0]!==b||s.flow.some(e=>e.id>mark&&(haltDuringSkip(e)||pauseAt(e)));
 });
 const e=s.flow.find(x=>x.id>mark&&(pauseAt(x)||haltDuringSkip(x)));
 announce(s.flow.filter(x=>x.id>mark));
 if(s.offer){arrival();setSpeed(prefs.offer||e?0:lastSpeed)}
 else if(s.steps[0]!==b&&!e&&!s.reroute&&!s.prompt&&s.mode==='delivery'&&!needsWeek()){lead('受け取り完了',s.logs[0].text);setSpeed(lastSpeed)}
 $('rail').scrollTop=0;checkWeek();checkpoint();draw();
}
function summary73(name,start){
 const ms=s.t-start;
 if(ms<=0||modal||!s.ready||s.mode!=='home')return;
 const line=$('bid').querySelector?.('.room6 .pHint');
 if(line){
  line.innerHTML=name+'　'+D.clock(start)+' → '+D.clock(s.t)+' ・ '+dur(ms)+' 経過'+view73.bar('exact',ms,ms).replace('fill73','summary73');
  line.classList.add('recap73');
 }
}
function command(a,v,watch=false){
 const started73=s.t;
 const before=s.mode,seq=s.flowSeq;
 const declinedInApp=a==='platform'&&s.offer?.p===v;
 if(a==='route')return;
 if(!G.act(s,a,v)){notify('現在の状態では実行できません。');return}
 if(a==='accept')s.appView=s.job.p;
 if(before!==s.mode||['resolve','accept','kitchen','reroute'].includes(a))credit=0;
 if(modal&&['decision','gear','vehicle','platform','quest','transfer','benchmarks','goals','plan','style','moveOnline','endDay','schedule','specialJoin','specialRead'].includes(a))open(modal,true);
 else if(modal)close(true);
 if(s.prompt||a==='kitchen'&&v==='minute')setSpeed(0);
 else if(['living','backPlan','mealRest','kitchen','depart','accept','reject','move','return','resume','resolve','advice','reroute'].includes(a)){
  selected=null;
  setSpeed(s.mode==='home'||(a==='reject'&&autoPause&&s.mode==='idle')?0:lastSpeed);
 }else if(s.until&&before!==s.mode)setSpeed(0);
 if(watch)setSpeed(lastSpeed);else if(['sleepMin','wait'].includes(a)||a==='resolve'&&s.mode==='rest')advance(true,true);else if(['rest','hobby','takeBreak','break','nap'].includes(a))setSpeed(lastSpeed);
 if(!s.offer)clearArrival();
 if(declinedInApp){breathing('reject');if(autoPause)setSpeed(0)}
 if(a==='reject'||a==='depart'||a==='move'||a==='resume'||a==='resolve'||a==='accept'||a==='return')breathing(a==='reject'?'reject':before==='delivery'?'after':'entry');
 if(a==='overnight'){setSpeed(0);stream.reset();signal(s.flow[0]);signal(s.flow.find(e=>e.id>seq&&e.type==='newQuest'));checkWeek()}
 if(a==='schedule')notify('生活時刻を更新しました。');
 if(a==='kitchen'||a==='specialJoin')announce(s.flow.filter(e=>e.id>seq));
 if(a==='confirmQuest')showReceipt();
 if(a==='accept'||a==='depart')sound('tap');
 if(['accept','depart','move','return','resolve','advice','reroute'].includes(a)){
  present();
 }
 if(a==='start'){setSpeed(0);lead('おはようございます',D.clock(s.t)+' 起床　'+D.living.styles[s.style].name+' ・ 予定は自由に変更できます。')}
 if(a==='confirmQuest')setSpeed(0);
 if((a==='living'||a==='mealRest')&&s.activity)lead('行動を開始',modeName()+'　'+D.clock(s.until)+'まで');
 
 if(a==='reroute'){compare=null;lead('経路を確認',s.logs[0].text)}
 if(before!=='home'&&s.mode==='home'&&s.receipt?.t===s.t&&a!=='overnight'){if(!prefs.recap)signal(s.flow.find(e=>e.type==='recap'));homeNow()}
 if(a==='goals')notify('週間計画と売上目標を保存しました。');
 if(a==='vehicle'||a==='gear'||a==='transfer')notify(s.logs[0].text);
 if(s.flowSeq>seq&&a==='resolve'&&s.advice?.kind==='again'){setSpeed(0);signal(s.flow[0])}
 if(s.prompt||s.mode!==before||['accept','reject','resolve','kitchen'].includes(a))$('rail').scrollTop=0;
 checkpoint();draw();
 if(['sleepMin','overnight','wait'].includes(a))summary73(a==='wait'?'自由時間':a==='overnight'?'就寝・起床':'睡眠',started73);
}
function restore(next){
 credit=Number.isFinite(next.visual73)?D.clamp(next.visual73,0,.999):0;delete next.visual73;s=next;s.managed=true;stream.reset();visible=null;grace=0;pendingRecap=false;clearArrival();$('moment').innerHTML='';compare=null;selected=null;lastNews=0;layer='demand';setSpeed(0);city.reset();checkpoint();close(true);$('rail').scrollTop=0;
 if(!s.ready)open('intro');else if(needsWeek())checkWeek();else if(s.offer)arrival();else if(s.reroute)lead('経路の確認',s.reroute.reason);else if(s.origin)notify('0.'+s.origin+' の記録を移行しました。');
}
function chooseSlot(slot){
 try{const next=G.decode(load(slot));if(confirm('現在の進行をセーブ時点に戻しますか？'))restore(next)}catch{notify('セーブを読み込めませんでした。現在の進行を維持します。')}
}
function exportGame(){
 const url=URL.createObjectURL(new Blob([G.encode(s)],{type:'application/json'})),a=document.createElement('a');
 a.download='Aonagi-Day'+(s.day+1)+'-'+D.clock(s.t).replace(':','')+'.json';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function importGame(){
 const el=document.createElement('input');el.type='file';el.accept='.json,application/json';
 el.onchange=async()=>{
  try{const next=G.decode(await el.files[0].text());if(confirm('読み込んだデータで自動保存を置き換えますか？'))restore(next)}
  catch{notify('読み込みに失敗しました。セーブ形式をご確認ください。')}
 };el.click();
}
function execute(a,v){
 holdUntil=0;
 if(consume()&&['accept','reject'].includes(a))return;
 const n=Number(v);
 if(a==='appView'&&Number.isInteger(n)&&n>=0&&n<=3){
   s.appView=n;checkpoint();left();return;
 }
 if(a==='try73'&&Object.hasOwn(D.samples73,v)||a==='try71'&&Object.hasOwn(D.samples71,v)||a==='try72'&&Object.hasOwn(D.samples72,v)){
   if(confirm('試遊を始めて自動保存を置き換えますか？ 手動スロットは残ります。')){
     const next=G.decode(JSON.stringify((a==="try73"?D.samples73:a==="try71"?D.samples71:D.samples72)[v]));
     restore(next);lastSpeed=1;draw();if(a==="try72"&&v==="G"){layer="plain";draw();city.stores?.()}
   }
   return;
 }
 if(!s.ready&&['speed','skip','depart'].includes(a)){open('intro');return}
 if(s.reroute&&['speed','skip'].includes(a)){notify('経路を選んでください。');$('rail').scrollTop=0;return}
 
 if(a==='saveBench'){
  const b={};for(const k of ['reserve','budget','hourly']){
   b[k]=Number($('b7'+k).value);if(!Number.isInteger(b[k])||b[k]<0||b[k]>1e8)return notify('0〜1億円の整数で入力してください。');
  }
  command('benchmarks',b);notify('比較基準を保存しました。');return;
 }
 if(a==='once72'){
  let obj=v;
  if(v==='time'){
    obj={...s.schedule};
    for(const id of ['start','pause','resume','end']){
      const t=$('only-'+id).value;if(!t)return notify('本日の時刻を4か所とも指定してください。');
      const [h,m]=t.split(':').map(Number);obj[id]=h*60+m;
    }
    if(!D.living.validSchedule(obj)||obj.start===obj.end)return notify('出発 → 休憩 → 再開 → 帰宅の順で指定してください。休憩なしなら休憩と再開は同じ時刻です。');
  }
  command('todayPlan',obj);return;
 }
 if(a==='saveSchedule'){const obj=D.homeUI.readSchedule($);if(!obj)return notify('時刻を6か所とも指定してください。');command('schedule',obj);return}
 if(a==='tripDetail'){tripIndex=n;open('tripDetail');return}
 if(a==='store72'&&M.stores[n]){shopIndex=n;open('store72');return}
 if(a==='near72'&&D.zones[n]){const z=selected;selected=n;open('stores');selected=z;return}
 if(a==='seeStores'){layer='plain';draw();city.stores();return}
 if(a==='localStores'){selected=null;draw();open('stores');return}
 if(a==='reading'&&Object.hasOwn(D.reading,v)){
  reading=v;try{localStorage.setItem(prefix+'reading',v)}catch{notify('このブラウザでは設定を保存できません。')}
  if(modal)open(modal,true);draw();return;
 }
 if(a==='tempo'||a==='cycleTempo'){
  const names=Object.keys(R.presets);
  const key=a==='tempo'?v:names[(names.indexOf(tempo)+1)%names.length];
  if(!names.includes(key))return;
  tempo=key;try{localStorage.setItem(prefix+'tempo',key)}catch{}
  breathing('entry');
  if(modal)open(modal,true);draw();return;
 }
 if(a==='overnight'){
  const t=timeFields();if(!G.nightPlan(s,t.bed,t.wake))return notify('就寝・起床の時刻を確認してください。');
  command('overnight',t);return;
 }

 if(a==='pref'&&Object.hasOwn(prefs,v)){
  prefs[v]=!prefs[v];try{localStorage.setItem(prefix+'options',JSON.stringify(prefs))}catch{}
  if(modal)open(modal,true);draw();return;
 }
 if(a==='toPlan'){
  const old=s.t,marker=s.flowSeq,priorHunger=s.hunger,priorPlan=D.living.agenda(s).next?.from,jump=G.toPlan(s,true);
  if(!jump)return;
  setSpeed(0);grace=0;
  const msg=jump.reason+(jump.reached?'':' ・ 再度押すと再開');
  announce(s.flow.filter(e=>e.id>marker));contextNotices(old,priorHunger,priorPlan);
  credit=0;notify(msg);checkWeek();checkpoint();draw();summary73('自由時間',old);return;
 }
 if(a==='finishActivity'){if(s.until>s.t&&!s.offer&&!s.prompt){advance(true,true);draw()}return}
 if(a==='finishCooking'){finishCooking();return}
 if(a==='open'){
  if(v==='map'){selected=null;city.reset();draw()}else open(v);
 }else if(a==='close')close();
 else if(a==='period'){period=v;open('report')}
 else if(a==='speed'){if(!s.prompt){setSpeed(n);if(s.offer)checkpoint();draw()}}
 else if(a==='skip'){
  if(s.offer||s.prompt)return;
  grace=0;advance(true);draw();
 }else if(a==='district'){if(modal)close(true);inspectDistrict(n)}
 else if(a==='timerSetting'){const val=Number($('timerSeconds').value);if(!Number.isInteger(val)||val<8||val>90)return notify('8〜90秒の整数を指定してください。');command('decision',val);notify('判断時間を変更しました。')}
 else if(a==='layer'){layer=v;draw()}
 else if(a==='zoom')city.zoom(n);
 else if(a==='locate')city.locate();
 else if(a==='reset')city.reset();
 else if(a==='unselect'){selected=null;draw()}
 else if(a==='audio'||a==='autoPause'){
  if(a==='audio'){audioOn=!audioOn;sound('tap')}else autoPause=!autoPause;
  try{localStorage.setItem(prefix+(a==='audio'?'audio':'pause'),+(a==='audio'?audioOn:autoPause))}catch{}
  header();if(modal)open(modal,true);
 }else if(a==='timepick'){
  const t=$('picked').value;
  if(!t)return notify('時刻を入力してください。');
  const [h,m]=t.split(':').map(Number),delta=(h*60+m-s.minute+1440)%1440||1440;
  if(v==='watchSleep')command('sleepMin',delta,true);else command(v,delta);
 }else if(a==='plans'){
  const goals=[0,1,2].map(i=>Number($('target'+i).value));
  if(!goals.every(g=>Number.isInteger(g)&&g>=0&&g<=1e8))return notify('目標は0〜1億円の整数で入力してください。');
  G.act(s,'plan',s.plan.map((_,i)=>$('d'+i).value));command('goals',goals);
 }else if(a==='cash')command('transfer',n*Number($('transfer').value));
 else if(a==='save'){
  if(load(v)&&!confirm('このスロットの記録を上書きしますか？'))return;
  if(persist(v)){notify('スロット '+v+' に保存しました。');open('settings',true)}
 }else if(a==='load')chooseSlot(v);
 else if(a==='export')exportGame();
 else if(a==='import')importGame();
 else if(a==='trial'){
  if(confirm('試遊で自動保存を置き換えます。手動スロットは残ります。開始しますか？')){
   const state=D.trial(v);restore(state);lastSpeed=v==='F'?2:1;
   setSpeed(['A','B','D','F'].includes(v)?lastSpeed:0);
   lead('試遊 '+v,D.trials.find(x=>x[0]===v)[1]);draw();
   if(v==='G')open('special');if(v==='I')open('money');
  }
 }
 else if(a==='practice'){
  if(confirm('試遊で自動保存を置き換えます。手動スロットは残ります。開始しますか？')){
   const play=D.practice(v);play.autoRoutes=true;restore(play);lastSpeed=v==='B'?2:1;
   if(v==='A'||v==='B'||v==='F'||v==='D')setSpeed(lastSpeed);
   lead('試遊 '+v,D.practiceList.find(x=>x.id===v).title);draw();
  }
 }else if(a==='mission'){
  if(confirm('試遊で自動保存を置き換えます。手動スロットは残ります。開始しますか？')){
   restore(D.mission(v));
   lead('試遊 '+v,D.missions.find(x=>x.id===v).title);
  }
 }else if(a==='scenario'){
  if(confirm('シナリオで現在の自動保存を置き換えます。手動スロットは残ります。開始しますか？')){
    restore(v==='route'?D.routeShow():v==='live'?D.liveShow():D.scene(v));
    if(v==='B')signal(s.latestGoal);else if(v==='D')signal(s.flow.find(e=>e.type==='cool'));else if(!s.offer)lead('試遊 '+v,D.scenes.find(x=>x.id===v).title);
   }
 }else if(a==='new'){
  const seed=Number($('seed').value);
  if(!Number.isSafeInteger(seed)||seed<1||seed>4294967295)return notify('シードは1〜4294967295の整数です。');
  if(confirm('新しいゲームで自動保存を置き換えますか？ 手動スロットは残ります。'))restore(G.create(seed,true));
 }else if(a==='force'||a==='rain'||a==='edit'){
  if(a==='force')M.force(s,v,Number($('devArea').value));
  if(a==='rain'){const was=s.rain;M.weather(s,n<0?null:n);G.weatherChange(s,was);if(was!==s.rain)signal(s.flow[0])}
  if(a==='edit'){
   for(const field of ['body','mind','sleepy','sat','motivation','cash']){
    const x=Number($('dev'+field).value);if(Number.isFinite(x))s[field]=D.clamp(Math.round(x),0,field==='cash'?1e8:100);
   }
   G.day(s).assets=s.cash+s.savings;G.day(s).sat=s.sat;
  }
  s.debug=true;D.log(s,'検証モードで状態を変更しました。');checkpoint();close();setSpeed(0);draw();
 }else command(a,v===''?undefined:Number.isFinite(n)?n:v);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(b&&!b.disabled&&audioOn&&!context){try{context=new (window.AudioContext||window.webkitAudioContext)();context.resume().catch(()=>{})}catch{}}if(b&&!b.disabled)execute(b.dataset.act,b.dataset.v);
});
$('modal').addEventListener('cancel',e=>{e.preventDefault();close()});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
window.addEventListener('keydown',e=>{
 if(modal||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();execute('speed',speed?0:lastSpeed)}
 if(e.code==='KeyS')execute('skip');
 if(e.code==='Escape'){selected=null;draw()}
 if(e.code==='KeyA'&&s.offer)execute('accept',s.offer.id);
 if(e.code==='KeyR'&&s.offer)execute('reject',s.offer.id);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){setSpeed(0);if(mutated)persist('auto');draw()}});
window.addEventListener('pagehide',()=>{if(mutated)persist('auto')});
draw();
if(!s.ready)open('intro');else checkWeek();
if(storageWarn)notify('自動保存を確認できませんでした。設定でデータを書き出せます。');
})();
