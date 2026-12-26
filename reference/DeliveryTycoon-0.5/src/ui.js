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
const menu={map:['マップ','map'],apps:['配達アプリ','apps'],report:['稼働分析','chart'],plan:['週間計画','plan'],money:['資産・収支','coin'],shop:['ショップ','store'],home:['自宅・生活','home'],news:['ニュース','news'],help:['遊び方','help'],book:['配達員ハンドブック','help'],intro:['出発の準備','motorcycle'],moments:['稼働中の出来事','flag'],scenes:['試遊シナリオ','map'],night:['一日を終える','moon'],recap:['帰宅時の記録','home'],weekly:['今週の選択','flag'],settings:['設定・セーブ','gear'],break:['休憩・仮眠','cup'],stores:['店舗一覧','store'],inbox:['オファー受信履歴','tower'],dev:['開発者ツール','gear'],schedule:['稼働スタイル・生活時刻','clock'],food:['食事と休息','cup'],trips:['配達リザルト','chart'],tripDetail:['配達の振り返り','chart'],special:['臨時クエスト','flag']};
const names={idle:'オファー待機中',delivery:'配達中',move:'エリア移動中',return:'帰宅中',home:'自宅',nap:'仮眠中',sleep:'就寝中',rest:'休養中',break:'休憩中',hobby:'趣味の時間',wait:'時間を進めています'};
let s=G.create(C.seed,true),speed=0,lastSpeed=4,selected=null,layer='demand',modal='',period='week',audioOn=false,autoPause=false,lastAuto=0,mutated=false,context,toastTimer,lastNews=0,storageWarn=false;
let tripIndex=0;
const prefix='tycoon.aonagi.05.';
function load(slot){try{return localStorage.getItem(slot==='last'?'tycoon.aonagi.04.auto':slot==='prev'?'tycoon.aonagi.03.auto':slot==='legacy'?'tycoon.aonagi.01.auto':slot==='older'?'tycoon.aonagi.02.auto':prefix+slot)}catch{return null}}
function persist(slot){
 try{localStorage.setItem(prefix+slot,G.encode(s));if(slot==='auto')lastAuto=s.t;return true}
 catch{if(!storageWarn||slot!=='auto')notify('保存領域が不足しています。設定から JSON を書き出してください。');storageWarn=true;return false}
}

 const prefs={recap:true,fx:!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),offer:false,cook:true,traffic:true,fatigue:true,rest:true,home:true,goal:true,market:false,announce:false,quest:true,silent:false,rain:false};

 const R=D.rhythm,stream=R.feed();
 let tempo=load('tempo'),grace=0,dispatchMs=0,visible=null,bannerTime=performance.now(),pendingRecap=false;
 if(!Object.hasOwn(R.presets,tempo))tempo='normal';
 const idle=()=>s.mode==='idle'&&!s.offer&&!s.prompt;
 const pace=()=>idle()?Math.min(speed,tempo==='normal'&&M.read(s,zId()).surge?4:R.presets[tempo].cap):speed;
 function breathing(kind){
  grace=idle()?R.presets[tempo][kind]:0;
  credit=0;clockStamp=performance.now();
 }
 function inspectDistrict(z){
  if(idle()&&z!==null)setSpeed(0);
  selected=z;draw();revealZone();
 }
 function showReceipt(){
  if(!pendingRecap||modal||needsWeek()||s.mode!=='home')return;
  pendingRecap=false;if(prefs.recap)open('recap');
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
   const start=context.currentTime+i*.085,o=context.createOscillator(),g=context.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.075,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+.27);o.connect(g);g.connect(context.destination);o.start(start);o.stop(start+.28);
  })
 }catch{}
}
const city=D.city.mount($('city'),id=>inspectDistrict(selected===id?null:id));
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
 sc.innerHTML=panel(name,s,{period,tripIndex,selected:selected??zId(),autoPause,audioOn,storageWarn,prefs,tempo});
 if(!$('modal').open)$('modal').showModal();
 sc.scrollTop=old;animateCity();if(name==='night')nightPreview();
}
function close(allow=false){if(!allow&&modal==='weekly'&&needsWeek())return;if(!allow&&!s.ready&&modal!=='intro'){open('intro');return}document.body.appendChild($('toast'));modal='';$('modal').close();clockStamp=performance.now();draw()}
function revealZone(){if(selected!=null)$('zone').scrollIntoView?.({block:'nearest'});else $('rail').scrollTop=0}
function header(){
 const night=s.minute<360||s.minute>=1080;
 const wx=s.rain?'rain':s.weather==='曇り'?'cloud':night?'moon':'sun';
 const date=M.holiday(s.day);
 html('time','<div class="date"><small>第'+(Math.floor(s.day/7)+1)+'週 '+(date?'・祝日':'')+'</small><b>'+D.date(s.day)+'</b></div><strong>'+D.clock(s.t)+'</strong><div class="weather '+wx+'">'+I(wx,23)+'<span>'+s.weather+' '+M.temperature(s)+'°C<small>'+M.read(s,zId()).peakName+(s.wind?' ・ 強風':'')+'</small></span></div>');
 html('pace','<div class="group">'+btn('speed',I('pause',16),0,speed===0?'sel':'',false,'一時停止（Space）')+C.vehicleSpeed.map(n=>btn('speed',n===1?I('play',15):n+'×',n,speed===n?'sel':'',!!s.prompt,n+'倍速')).join('')+'</div>'+btn('skip',I('skip',17)+'<span>スキップ</span>','','',!!s.prompt||!!s.offer,'次の判断まで進める（S）'));
 html('tools',btn('open',I('coin')+'<b>'+yen(s.cash)+'</b>','money','wallet',false,'所持金・貯金')+btn('audio',I(audioOn?'audio':'mute'),'','square',false,audioOn?'効果音をオフ':'効果音をオン')+btn('open',I('gear',21),'settings','square',false,'設定・セーブ'));
}
const modeName=()=>s.activity?(D.living.actions(s).find(x=>x.id===s.activity)?.name||names[s.mode]):names[s.mode];
const meters=[['body','身体疲労','#feaa65'],['mind','精神疲労','#c59cff'],['hunger','空腹','#ffce79'],['motivation','意欲','#bdf85b'],['sleepy','眠気','#7cb9ff'],['sat','満足度','#4ee0c4']];
function drawMap(v){
 annotate(v);city.draw(v);
 html('atlas','<div class="map-title">'+I('pin',19)+'青凪市</div><div class="group">'+[['demand','需要'],['traffic','交通'],['plain','標準']].map(([key,title])=>btn('layer',title,key,key===layer?'sel':'')).join('')+'</div>');
 html('zoom',btn('zoom',I('plus'),1,'',false,'拡大')+btn('zoom',I('minus'),-1,'',false,'縮小')+btn('reset',I('full',18),'','',false,'全体表示')+btn('locate',I('loc'),'','',false,'現在地を追跡'));
 html('legend',layer==='plain'?I('loc',16)+' 地区名を選択して詳細を確認':layer==='traffic'?'<i class="dot green"></i>快適<i class="dot amber"></i>混雑<i class="dot red"></i>渋滞　× 踏切　▲ 坂':'需要　低<i class="grad"></i>高<em></em>× 単価　▲ 上昇');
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
function routeList(steps){
 return '<div class="route-list">'+steps.map((b,i)=>{
 const pickup=b.type==='pickup';
 return '<div class="'+b.type+'"><i>'+(i+1)+'</i><span>'+(pickup?M.stores[b.store].name:D.address(b.node))+'</span><small>'+(b.type==='move'?'目的地':pickup?'受取'+(b.ids.length>1?' ×'+b.ids.length:''):'お届け')+'</small></div>'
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
 `<span class="version">PROTOTYPE <b>0.5</b></span>`);
}
function left(){
 const r=G.day(s),goal=s.goals[0],diff=goal-r.gross;

 html('sales',btn('open',`<span>本日 <strong>${yen(r.gross)}</strong>　${r.count}件</span><span class="barline">${meter(goal?r.gross/goal:0)}${goal?pct(r.gross/goal):'目標なし'}</span>`,'report','gross')+
 btn('open',`<span>本日　${goal?(diff>0?'あと '+yen(diff):'達成'):'目標なし'}</span><span>今週　${yen(G.period(s,7))} ${s.goals[1]?' / '+yen(s.goals[1]):''}</span>`,'plan','kpis')+
 `<div class="numbers">${[['本日稼働',hh(r.work)],['平均時給',rate(r)],['稼働経費',yen(r.costs.fuel+r.costs.repair)]].map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`);
 html('quests',Q.compact(s));
 const q=G.quest(s),active=s.enabled.filter(Boolean).length;
 html('sideinfo',`<section><div class="row"><h3>${I('apps',16)}配達アプリ</h3>${btn('open',s.job?'受諾先に固定':active+'社 ON','apps','link')}</div>
 <div class="services">${M.platforms.map((p,i)=>{
 const received=s.arrivals[i],text=s.job?s.job.p===i?'受諾中':'保留':!s.enabled[i]?'OFF':received===null?'—':received===s.t?'今':s.t-received>=1440?'前日以前':s.t-received+'分前';
 const local=M.read(s,zId()),available=local.frequency>0?M.dispatchChance(s,zId())/local.frequency:1;
 const odds=pct(available*(1-Math.exp(-local.intensities[i])));
 return btn('platform',service(i)+`<small>${G.online(s)||s.mode==='home'?odds+'<br>':''}${text}</small><i class="toggle"></i>`,i,`switch ${s.enabled[i]&&(!s.job||s.job.p===i)?'on':''} ${s.job?.p===i?'locked':''}`,!!s.job,p.name+' 単独待機 '+odds+' / 分　最終受信 '+text+'　'+M.campaign(s,i))
 }).join('')}</div>
 <small>受信率 / 分 ・ 最終受信</small>${btn('open',I('clock',14)+' 受信履歴　'+s.inbox.length+'件','inbox','link')}</section>
 ${!q.count?btn("open",`<b>GO EATS　週間クエスト</b><span>${q.name}　残り ${compact(q.remaining)}</span>`,"apps","quest"):btn('open',`<div class="row"><b>${I('flag',15)}週間クエスト</b><small>GO EATS</small></div>
 <div class="row"><span><strong>${q.done}</strong> / ${q.count}件</span><b class="teal">＋${yen(q.bonus)}</b></div>
 ${meter(q.done/Math.max(1,q.count),'#54dfc0')}
 <div class="row"><span>${q.pct}%　${q.left?'あと'+q.left+'件':'達成済み'}</span><span>約${yen(q.per)} / 件</span></div>
 <div class="due ${q.remaining<=360?'orange':''}">${I('clock',14)} 残り ${compact(q.remaining)}</div>
 <div class="period">開始　${D.date(q.start/1440)} 00:00<br>終了　${D.date(q.end/1440)} 00:00</div>`,'apps','quest')}`);
}
function bottom(v,risk,back){
 const far=back.minutes>=35||!!s.session&&back.minutes+12>=risk.mins&&back.minutes>0;
 const levels=['#bcfc56','#72e1bf','#ffc660','#ff9e5c','#ff796e','#ff615d'];
 html('risk',btn('open',`<b style="color:${levels[risk.level]}">${I('body',18)} ${risk.label}</b><span>${risk.carry}　限界目安 ${hh(risk.mins)}</span>`,'home','risk',false,'このまま休まず働いた場合の目安です。主な要因は'+risk.reason)+
 `<div class="row mini-time">${[['起床後',s.t-s.lastWake],['累計',s.dutyMin],['連続',s.streakMin],['休憩',s.breakMin]].map(([k,v])=>`<div><small>${k}</small><b>${hh(v)}</b></div>`).join('')}</div>`);

 html('journey',`<div><small>走行中の受信</small><div class="row">${[['moveOnline','移動中'],['homeOnline','帰宅中']].map(([a,k])=>btn(a,k+' '+(s[a]&&!s.session?.forced&&!(s.session?.closed&&a==='homeOnline')?'ON':'OFF'),'',s[a]?'sel':'',!!s.prompt||!!s.offer||s.session?.forced||s.session?.closed&&a==='homeOnline',k+'に新規の依頼を受け取るか切り替えます')).join('')}</div></div>`+
 `<div class="jLabel"><small>今回の稼働　${hh(s.session?.work||0)}</small>${btn('open',I('chart',15)+' 配達履歴','trips','link')}</div>`);

 html('back',`<div class="row"><b>${I('pin',16)} ${D.zones[zId()].name}</b><span class="${far?'orange':''}">${far?'要注意　':''}自宅 ${km(back.km)}・${back.minutes}分</span></div>
 <div class="row">${s.mode==='home'?btn('open',I('moon',16)+' 睡眠・休養','home','grow')+btn('open',I('plan',16)+' 計画','plan','grow'):btn('open',I('cup',16)+' 休憩','break','grow',s.mode!=='idle'||!!s.offer||!!s.prompt)+
 btn('return',I('home',16)+(s.mode==='return'?'帰宅中':s.job?(s.returnNext?'予約を解除':'帰宅予約'):'帰宅する'),'',(far||s.returnNext?'warn ':'')+'grow2',!['idle','move','delivery','break'].includes(s.mode)||!!s.prompt||!!s.offer)}</div>`);
}
const policies=['渋滞や信号を含めた予測時間を短縮','距離と燃料負担を優先','渋滞区間と工事を回避','急坂や踏切を避けて負担を軽減','車幅、坂道性能と道路規格を考慮'];
function exposure(t){
 const e=t.exposure;
 return !e?'':(e.detour?'迂回中　':'')+[`信号 ${e.signals}`,`踏切 ${e.crossings}`,`橋 ${e.bridges}`,`坂 ${e.hillKm.toFixed(1)}km`,`渋滞 ${e.jamKm.toFixed(1)}km`].join('　');
}
function routes(v){
 const target=v.steps.length>0,active=s.routeMode;
 const entries=Object.entries(T.modes).map(([key,label],i)=>{
  const t=!target?null:key===active?v.trip:s.offer?T.plan(s,s.offer.orders,key):T.itinerary(s,v.steps,key);
  if(s.offer)return `<div class="estimateRoute ${key===active?'chosen':''}" title="${policies[i]}　${exposure(t)}"><b>${key===active?'✓ ':''}${label}</b><small>${t.minutes}分　${km(t.km)}</small><small>踏切${t.exposure.crossings} ・ 坂${t.exposure.hillKm.toFixed(1)}㎞</small></div>`;
  return btn('route',label+(t?`<small>${t.minutes}分　${km(t.km)}</small>`:''),key,key===active?'chosen':'',!!s.prompt,policies[i]+(t?'　'+exposure(t):''));
 }).join('');
 html('routes',`<div class="row"><span>${I('map',14)} ${s.offer?'経路比較 ・ 参考':target?'走行ルート':'経路の優先条件'}</span><small id="exposure">${target?exposure(v.trip):'地区名を選択して移動時間を比較'}</small></div><div class="policies">${entries}</div>`);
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

function bid(v){
 const o=s.offer;
 if(!o){
  const m=v.markets[zId()],hint=D.living.hint(s),color=m.surge?'boom':'';
  const note=s.prompt?'右の選択肢から対応を決めよう':s.reroute?'迂回の判断待ち':s.job?`残り 約${v.trip.minutes}分　${delays(s.job)}`:s.mode==='move'||s.mode==='return'?(G.online(s)?`受信中　${pct(M.dispatchChance(s,zId()))} / 分`:'新しい案件の受信を停止中'):hint.text;
  $('dock').className='watch '+color;
  html('bid',`<div class="onAir"><b>${I('loc',17)} ${D.zones[zId()].name}<em>${modeName()}</em></b><span title="${note}">${note}</span><div>${m.surge?'⚡ 高単価　':''}×${m.price.toFixed(2)}${arrow(m.priceTrend)}</div></div>`);return;
 }
 const t=T.plan(s,o.orders),p=M.platforms[o.p],value=M.value(s,o,t),dest=t.steps.at(-1).node,n=o.orders.length;
 const kind=o.addon?'追加':n===3?'トリプル':n===2?(o.orders[0].store===o.orders[1].store?'同店':'別店')+'ダブル':'シングル';
 const shop=M.stores[o.orders[0].store],to=D.zones[D.nodes[dest].z];
 const edge=o.during==='move'?'移動中':o.during==='return'?'帰宅中':'';
 const award=value.hot?'★ 高効率':'';
 $('dock').className='bidlive'+(value.hot?' boom':'');
 html('bid',`<div class="bidline" style="--p:${p.color}">
 <div class="b-brand">${service(o.p)}<strong>${o.addon?'＋':''}${yen(o.pay)}</strong><span>${[edge,kind,award].filter(Boolean).join(' ・ ')}</span></div>
 <div class="b-itin"><b>${km(t.extraKm)}　約${t.extraTime}分　<span>${yen(value.rate)}/時</span></b>
 <div>${I('store',14)} ${shop.name}</div><div>${I('pin',14)} ${D.address(dest)}</div></div>
 <div class="b-decide"><span class="sand">${speed?'残り':'停止'} <b id="seconds">${Math.ceil(o.leftMs/1000)}</b> 秒</span>
 <div class="bar"><i id="countBar" style="width:${100*o.leftMs/o.windowMs}%;background:var(--p)"></i></div>
 ${btn('reject','見送り R',o.id)}${btn('accept',(o.addon?'追加':'受諾')+' A',o.id,'primary')}</div></div>`);
}

function ping(o,v,risk){
 const n=o.orders.length,kind=o.addon?'追加オファー':n===3?'トリプル':n===2?(o.orders[0].store===o.orders[1].store?'同店舗':'別店舗')+'ダブル':'シングル';
 const t=T.plan(s,o.orders),dest=t.steps.at(-1).node,z=D.nodes[dest].z,back=T.path(s,dest,C.home,s.routeMode),m=v.markets[z],p=M.platforms[o.p],er=yen(60*(o.pay-t.extraKm*L.vehicles[s.vehicle].kmCost)/t.extraTime);
 const caution=t.minutes+back.minutes+10>=risk.mins;
 const homeGain=T.home(s).minutes-Math.ceil(back.minutes);
 const shift=homeGain>2?'自宅へ '+homeGain+'分近づく':homeGain< -2?'自宅から '+(-homeGain)+'分遠ざかる':'帰宅時間はほぼ同じ';
 const homeRate=yen(60*(o.pay-(t.km+back.km)*L.vehicles[s.vehicle].kmCost)/(t.minutes+Math.ceil(back.minutes)));
 const prev=s.inbox.filter(x=>x.p===o.p&&!x.addon&&x.id!==o.id).slice(0,10);
 const avg=prev.length?prev.reduce((a,x)=>a+x.pay,0)/prev.length:0;
 const hot=M.value(s,o,t).hot;
 const marketNote=hot?I('bolt',15)+' 高効率　'+er+' / 時':!o.addon&&prev.length>=3?'同社の直近'+prev.length+'提示　平均 '+yen(avg):'';
 return `<div class="ticket ${hot?'hotOffer':''}" style="--p:${p.color}">
 <div class="row">${service(o.p)}${chip((hot?'★ ':'')+kind,'gold')}</div>
 <div class="locChange">${D.zones[zId()].name} → ${D.zones[z].name}<br><b class="${homeGain>2?'teal':homeGain< -15?'orange':''}">${shift}</b>　・　見込み</div>
 <div class="reason">${[G.quest(s).left?'クエスト 残り'+G.quest(s).left+'件 ・ 達成で約'+yen(G.quest(s).per)+'/件':'件数重視 ・ 近距離中心', '食事の波を狙う ・ '+m.peakName,'遠距離に注意 ・ 帰路込み '+(o.addon?'下記参照':homeRate),'地域限定 ・ 加盟店に注目'][o.p]}</div>
 ${Q.offer(s,o)}
 <p class="note">${speed?'ゲーム内の時刻は固定　Space で一時停止':'判断時間も停止中　Space で再開'}</p>
 <small>下の経路は参考値 ・ 受諾後に変更可</small>
 ${notices()}${routeList(t.steps)}
 ${['move','return'].includes(o.during)?'<p class="teal">受諾で店舗へ。見送ると'+(o.during==='return'?'帰宅':'移動')+'を続けます。</p>':''}
 <p>${o.addon?'受諾後の残り 約'+t.minutes+'分<br>':''}走行費 約${yen(t.extraKm*L.vehicles[s.vehicle].kmCost)} ・ 時給は走行費控除後<br>${D.zones[z].name}での次の受信 ${pct(m.frequency)} / 分<br><span class="${caution||back.minutes>=35?'orange':''}">配達先から自宅 ${km(back.km)} ・ 約${Math.ceil(back.minutes)}分${caution?'　疲労注意':''}</span>${o.addon?'':'<br>帰路を含めた時給目安　'+homeRate}</p>
 <div class="profile">${marketNote?'<b class="orange">'+marketNote+'</b><br>':''}${M.campaign(s,o.p)}<br>${p.desc}</div></div>`;
}
function delivery(j,t){
 const elapsed=s.t-j.start,expected=j.initialEta+j.addedEta,drift=elapsed+t.minutes-expected,amount=j.orders.filter(o=>!o.cancelled).reduce((a,o)=>a+o.pay,0);
 return `<div class="timing">
 <div class="row"><b>残り 約${t.minutes}分</b><strong>${s.minute+t.minutes>=1440?'翌日 ':''}${D.clock(s.t+t.minutes)} 完了</strong></div>
 ${meter(elapsed/Math.max(1,elapsed+t.minutes),'#7cb9ff')}
 <p>当初 ${j.legacy?'記録なし':j.initialEta+'分'}${j.addedEta?' ・ 追加 '+j.addedEta+'分':''} ・ 経過 ${elapsed}分<br>現在の見込 ${elapsed+t.minutes}分${j.legacy?'':` <span class="${drift>0?'orange':'teal'}">（${delta(drift)}）</span>`}</p>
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
function compareDistricts(v,z){
 const own=v.markets[z];
 const nearby=D.zones.filter(a=>a.id!==z).map(a=>{
  const m=v.markets[a.id],t=T.path(s,s.loc,9*a.id+4,s.routeMode);
  return {a,m,t,score:m.frequency*m.price/(8+t.minutes)};
 }).sort((a,b)=>b.score-a.score).slice(0,2);
 const stores=[...own.openStores].sort((a,b)=>b.pop-a.pop).slice(0,2);
 return `<div class="street"><div class="row"><b>${own.hint}</b><span>単価 ×${own.price.toFixed(2)} ${arrow(own.priceTrend)}</span></div>
 <div class="row"><span>需要 ${own.demand.toFixed(1)} ${arrow(own.trend)} ・ 競合 ${own.supply.toFixed(1)}</span>${btn('localStores',`営業 ${own.open}店 →`,'','link')}</div>
 <small>${stores.map(x=>x.name).join('　')||'営業再開を待つか、別の地区へ。'}</small></div>
 <div class="row scouts"><b>移動先を比較</b><small>所要 ・ 受信 / 分 ・ 単価</small></div>
 ${nearby.map(({a,m,t})=>btn('district',`<b>${a.name}</b><span>${Math.ceil(t.minutes)}分　${pct(m.frequency)}　×${m.price.toFixed(2)}　›</span>`,a.id,'candidate full',false,`移動 ${km(t.km)} ・ 走行費 約${yen(t.km*L.vehicles[s.vehicle].kmCost)}`)).join('')}
 <p class="tip">${D.zones[z].desc} ${btn('open','地区ガイド','book','link')}</p>`;
}
function stand(v,z,risk,status,market,enabled,last){
 const after=last&&last.at>=s.session.start;
 const intro=after?Y.strip(s):'';
 return status+intro+achievement()+suggestion()+`
 <div class="row waitline"><b>${enabled?enabled+'社待機　未受信 '+s.idleMin+'分':'受信オフ'}</b><span>受信 ${pct(market.frequency)} / 分</span></div>
 <div class="row waittools">${btn(enabled?'skip':'open',enabled?I('skip',17)+'次の判断まで':'配達アプリを選ぶ',enabled?'':'apps','primary grow')}
 ${btn('speed',speed?'止めて検討':'待機再開',speed?0:lastSpeed)}</div>
 <div class="row waitpace">${btn('cycleTempo',R.presets[tempo].name+' ⇄','','link')}<small>${!speed?'停止中 ・ Space で再開':grace>0?'確認時間 あと '+Math.ceil(grace/1000)+' 秒':'待機 '+pace()+'× ・ 走行 '+speed+'×'}</small></div>
 ${risk.level>=3?'<small class="orange">疲労に注意 ・ 帰路の体力も残そう</small>':s.untilShort?'<small>短時間稼働　'+D.clock(s.untilShort)+' まで</small>':''}
 ${compareDistricts(v,z)}
 ${after?`<small>${delays(last)}${last.routeGain?'　迂回時の推定短縮 '+last.routeGain+'分':''}</small>`:''}`;
}

function desk(v,risk){
 const j=s.job,m=s.mode,b=s.steps[0],z=zId(),market=v.markets[z],enabled=s.enabled.filter(Boolean).length,last=s.last;
 const status=`<div class="row"><h3 class="status">${I(m==='home'?'home':'pin',19)}${D.zones[z].name}</h3>${chip(modeName(),m==='idle'?'hot':'')}</div>`;
 const prefix=j?`<div class="row">${service(j.p)}${chip(j.orders.filter(o=>o.done).length+' 完了 / '+j.orders.length+' 受諾')}</div>`:status;
 let out='';
 if(s.prompt)out=prefix+`<div class="incident">${decision()}</div>`+(j?delivery(j,v.trip)+routeList(s.steps):'');
 else if(!s.ready)out=status+'<h3 class="sectionTitle">桜凪町の自宅で準備中</h3><p>まず今週のクエストを選んでください。不参加でも自由に稼働できます。</p>'+btn('open','出発の準備に戻る','intro','primary full big');
 else if(s.reroute)out=prefix+rerouting(s.reroute)+delivery(j,v.trip);
 else if(s.offer)out=ping(s.offer,v,risk);
 else if(m==='home'){
  out=H.desk(s);
 }else if(m==='idle'){
  out=stand(v,z,risk,status,market,enabled,last);
 }else if(b){
  const leg=s.leg,h=leg?.delay?leg.reason+' あと'+leg.delay+'分':b.remaining!=null?(b.reason||(b.type==='pickup'?'受取待ち':'受け渡し中'))+'　'+D.events.waitLabel(b):b.type==='pickup'?(s.loc===b.node&&!leg?'店舗に到着':'店舗へ移動中'):b.type==='drop'?(s.loc===b.node&&!leg?'配達先に到着':'配達先へ移動中'):m==='return'?'自宅へ移動中':D.zones[D.nodes[b.node].z].name+'へ移動中';
  out=prefix+`<h3 class="sectionTitle">${h}</h3><p>${km(v.trip.km)} ・ ${leg?(leg.road||'走行中')+' '+Math.round(leg.delay?0:leg.speedKmh)+'km/h '+(leg.cause||''):market.restriction||'混雑 '+pct(market.traffic)}</p>
   ${notices()}${b.type==='pickup'&&b.remaining?Y.review(s)+btn('finishCooking','完成まで進める','','full'):''}
   ${j?delivery(j,v.trip):`<p>残り 約${v.trip.minutes}分 ・ ${D.clock(s.t+v.trip.minutes)} 着</p>`}
   ${btn('skip',I('skip',18)+'完了まで進める','','primary full big')}
   ${j?routeList(s.steps)+`<p>受諾額 ${yen(j.orders.filter(o=>!o.cancelled).reduce((a,o)=>a+o.pay,0))} ・ 取消 ${j.cancelled}件</p>`:''}`;
 }else out=status+`<h3 class="sectionTitle">${D.clock(s.until)} まで　残り ${dur(s.until-s.t)}</h3>${btn('finishActivity','完了まで進める','','primary full big actions')}${btn('resume','切り上げる','','full actions')}`;
 $('desk').className=(s.offer?'incoming ':s.reroute||s.prompt?'urgent ':risk.level>=3?'strained ':'')+(prefs.fx?'effects':'');html('desk',out);
}
function draw(){
 const v=G.view(s,selected,layer,compare),risk=L.risk(s),back=T.home(s);
 header();navigation();drawMap(v);left();bid(v);desk(v,risk);markets(v);routes(v);bottom(v,risk,back);
 const pulse=s.lastPulse,e=pulse&&s.t-pulse.t<5&&pulse.t>=s.logs[0].t?pulse:s.logs[0];
 html('ticker',btn('open',I('tower',16)+'<b>NEWS</b><time>'+D.clock(e.t)+'</time><span class="'+e.kind+'">'+e.text+'</span>','news','ticker')+
 `<small>${s.offer&&speed?'判断中 ・ 等速':speed?idle()&&grace?'待機前の確認中':pace()+'倍速で進行中':'一時停止中'}　</small>`);
}


let clockStamp=performance.now(),credit=0,lastSaveSecond=-1,holdUntil=0;
// Do not replace a pressed button between pointerdown and click at 40x.
// A pending real-time offer deadline always takes precedence.
document.addEventListener('pointerdown',e=>{if(e.target.closest('button[data-act]'))holdUntil=performance.now()+600});
document.addEventListener('pointerup',()=>{holdUntil=performance.now()+16});
document.addEventListener('pointercancel',()=>{holdUntil=0});
function setSpeed(n){
 if(!s.ready||s.reroute||needsWeek())n=0;
 speed=n;if(n)lastSpeed=n;credit=0;clockStamp=performance.now();header();
}
function checkpoint(){
 mutated=true;persist('auto');
}

function annotate(v){
 v.fx=prefs.fx;v.speed=pace();v.freeze=!!(modal||grace&&idle()||!speed||s.offer||s.prompt||document.hidden);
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
 const item=stream.tick(ms,!!(s.offer||s.prompt||s.reroute));
 if(item!==visible){
  visible=item;
  const m=$('moment');
  m.innerHTML=item?`<div style="--tint:${item.tint}"><b>${item.caption}</b><span>${item.text}</span></div>`:'';
  m.className=item?`${prefs.fx?'animate':'still'} ${item.priority>1?'accent':''} ${item.kind==='goal'?'victory':''}`:'';
  if(item&&!item.played&&item.sound){sound(item.sound);item.played=true}
 }
 if(dispatchMs>0){
  dispatchMs=Math.max(0,dispatchMs-ms);
  if(!dispatchMs||!s.offer)clearArrival();
 }
}
function clearArrival(){
 dispatchMs=0;$('dispatch').innerHTML='';$('field').style.boxShadow='';
}
function lead(caption,text,tint='#bffc62',urgent=false,kind='',tone=''){
 stream.push({caption,text,tint,kind:kind||(urgent?'incident':'hint'),sound:tone});
 present();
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
 $('dispatch').className=prefs.fx?'fx':'';
 $('dispatch').innerHTML=`<div style="--brand:${p.color};--glow:${tint}">${service(o.p)}<b>${o.addon?'追加 ':''}${yen(o.pay)}</b><span>${value.hot?'★ 高効率'+(streak>1?' '+streak+'組連続':''):'新しい依頼'}</span></div>`;
 $('field').style.boxShadow='inset 0 0 0 2px '+p.color;
 present();sound(value.hot?'hot':'offer');
}
function rerouting(r){
 return `<div class="turn"><b>${I('map',18)} ${r.reason}</b><h3>迂回で約${r.saved}分短縮</h3>`+
 [r.current,r.alternative].map((t,i)=>`<div class="option ${i?'alt':''}"><b>${i?'迂回案':'現経路'}　${t.minutes}分 ・ ${km(t.km)}</b><small>${T.modes[i?r.toMode:r.fromMode]}　売上 ${yen(i?r.alternativeRate:r.currentRate)} / 時</small><small>${exposure(t)}</small></div>`).join('')+
 `<p>${r.turnBack?'折り返して迂回。':''}距離 ${r.extraKm>0?'＋':''}${km(r.extraKm)}　走行費 ${r.extraCost>0?'＋':''}${yen(r.extraCost)}<br>${L.vehicles[s.vehicle].name}での見込み。通過済みの区間も時給に含みます。</p>
 <div class="row">${btn('reroute','現経路を維持','keep','grow')}${btn('reroute','迂回する','change','primary grow')}</div></div>`;
}
function suggestion(){
 const a=s.advice;
 if(!a)return `<p class="thought">${s.again?'次の1組を届けたら、帰るか決めよう。':s.t<s.nextAdvice?'今は自分のペースでいこう。':L.advice(s,T.home(s).minutes).text}</p>`;
 return `<div class="advice"><small>${a.kind==='rest'?'ひと休みの提案':a.kind==='again'?'最後の1組が完了':'帰宅の提案'}</small><p>${a.text}</p>
 <div class="options">${btn('return','帰宅する')}${btn('open','ひと休み','break')}${btn('advice','あと1件だけ','more')}${btn('advice','稼働を続ける','continue')}</div></div>`;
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

function signal(e){
 if(!e)return;
 const captions={newQuest:'クエスト発表',questStart:'クエスト開始',questDeadline:'締切間近',questEnd:'クエスト終了',kitchen:'店舗からの連絡',goal:'目標達成',surge:'市況上昇',cool:'市況に変化',forced:'稼働限界',fatigue:'コンディション',restriction:'交通規制',congestion:'混雑情報',quest:'週間クエスト',questWin:'クエスト達成',traffic:'迂回案',delay:'走行中の遅れ',home:'帰りどき',rest:'ひと休み',again:'あと1件を完了',recap:'おかえりなさい',rain:'WEATHER UPDATE',phase:e.data?.en,silent:'受信状況',far:'帰路に注意',week:'新しい週',wake:'おはようございます'};
 const goal=e.type==='goal',good=goal||['newQuest','questWin','surge','recap'].includes(e.type);
 const important=R.importance[e.type]>1;
 const d=e.data;
 const text=goal?`${d.name} ${yen(d.gross)}　${d.pct}%<br>${D.clock(e.t)} 達成 ・ 稼働 ${hh(d.work)}`:e.text;
 const tint=good?'#ffdb82':e.type==='rain'?'#87cdff':important?'#ffac80':'#9bd9f8';
 lead(goal?'★ 目標達成':captions[e.type]||'青凪市',text,tint,important,e.type,goal?'goal':e.type==='newQuest'?'quest':good?'pay':important?'tap':'');
}
function announce(events){
 // Events are newest first. After long jumps only show the latest weather/phase and market observation.
 const seen=new Set(),chosen=[];
 for(const e of events){
  if(e.type==='recap'&&prefs.recap)continue;
  if(!['goal','questWin','restriction','forced'].includes(e.type)&&seen.has(e.type))continue;
  seen.add(e.type);chosen.push(e);
 }
 for(const e of chosen.reverse().sort((a,b)=>(R.importance[b.type]||1)-(R.importance[a.type]||1)))signal(e);
}
const category={newQuest:'announce',questStart:'announce',questDeadline:'quest',restriction:'traffic',traffic:'traffic',far:'fatigue',fatigue:'fatigue',cool:'market',surge:'market',questWin:'quest',quest:'quest',rain:'rain',silent:'silent',rest:'rest',home:'home',goal:'goal'};
function pauseAt(e){
 if(e.type==='again'||e.type==='forced')return true;
 if(e.type==='fatigue'&&!e.data?.interrupt)return false;
 return !!prefs[category[e.type]];
}
function advance(jump=false,finish=false){
 if(!s.ready){open('intro');return}
 if(needsWeek()){checkWeek();return}
 if(s.offer||s.prompt||s.reroute)return;
 const before=s.mode,last=s.last,prev=s.t,seq=s.flowSeq,passive=['sleep','rest','nap','break','wait','hobby','return'].includes(before);
 let seen=seq,stop=false,autoCook='',autoRoute='';
 const inspect=()=>{
  if(s.prompt==='incident'&&!prefs.cook){
   autoCook=s.incident.title+' ・ 完成を待ちます';G.act(s,'resolve','wait');
  }
  if(s.reroute&&!prefs.traffic){
   const delta=s.reroute.saved;
   if(G.act(s,'reroute','change'))autoRoute=`迂回を選択 ・ 約${delta}分短縮の見込み`;
  }
  if(s.flowSeq>seen){
   stop=stop||!finish&&s.flow.some(e=>e.id>seen&&((!s.session&&!['nap','sleep'].includes(before)&&jump&&['newQuest','phase','rain','questStart','questDeadline'].includes(e.type))||pauseAt(e)&&(!passive||!['nap','sleep'].includes(before)&&['quest','announce'].includes(category[e.type]))));
   seen=s.flowSeq;
  }
  return stop||!!s.reroute||needsWeek()||!!s.prompt;
 };
 if(jump){
  const budget=before==='home'?720:1440;
  for(let i=0;i<8;i++){
   G.skip(s,budget-(s.t-prev),inspect);
   if(s.offer||s.prompt||stop||needsWeek()||s.reroute||before!==s.mode||s.t-prev>=budget||!autoCook||before!=='delivery')break;
  }
 }else{G.tick(s);inspect()}
 mutated=true;
 const news=s.flow.filter(e=>e.id>seq),highlight=news[0];
 if(before!==s.mode)breathing('after');
 announce(news);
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
 $('countBar').style.background=seconds<=5?'#ff796e':'var(--p)';
 if(seconds!==lastSaveSecond){lastSaveSecond=seconds;checkpoint()}
 return false;
}

setInterval(()=>{
 const now=performance.now(),elapsed=now-clockStamp;
 if(!modal&&!document.hidden)present(Math.max(0,now-bannerTime));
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
 credit+=span*pace()/1000;
 if(credit<1)return;
 while(credit>=1&&speed&&!s.offer&&!s.prompt&&!modal){credit--;advance()}
 draw();
},48);
function finishCooking(){
 const b=s.steps?.[0];
 if(s.prompt||s.offer||s.reroute||!b||b.type!=='pickup'||!b.remaining||s.job==null)return;
 const mark=s.flowSeq;
 setSpeed(0);
 G.skip(s,180,()=>{
  if(s.reroute&&!prefs.traffic)G.act(s,'reroute','change');
  return needsWeek()||s.reroute||s.steps[0]!==b||s.flow.some(e=>e.id>mark&&pauseAt(e));
 });
 const e=s.flow.find(x=>x.id>mark&&pauseAt(x));
 announce(s.flow.filter(x=>x.id>mark));
 if(s.offer){arrival();setSpeed(prefs.offer||e?0:lastSpeed)}
 else if(!e&&!s.reroute&&!s.prompt&&s.mode==='delivery'&&!needsWeek()){lead('受け取り完了',s.logs[0].text);setSpeed(lastSpeed)}
 $('rail').scrollTop=0;checkWeek();checkpoint();draw();
}
function command(a,v){
 const before=s.mode,seq=s.flowSeq;
 const declinedInApp=a==='platform'&&s.offer?.p===v;
 if(a==='route'&&s.offer)return;
 if(a==='route'){compare=null;$('routes')._html=null}
 if(!G.act(s,a,v)){notify('現在の状態では実行できません。');return}
 if(modal&&['decision','gear','vehicle','platform','quest','transfer','goals','plan','style','endDay','schedule','specialJoin','specialRead'].includes(a))open(modal,true);
 else if(modal)close(true);
 if(s.prompt||a==='kitchen'&&v==='minute')setSpeed(0);
 else if(['living','kitchen','depart','accept','reject','move','return','resume','resolve','advice','reroute'].includes(a)){
  selected=null;
  setSpeed(s.mode==='home'||(a==='reject'&&autoPause&&s.mode==='idle')?0:lastSpeed);
 }else if(s.until&&before!==s.mode)setSpeed(0);
 if(['rest','hobby','sleepMin','wait','break','takeBreak','nap'].includes(a)||a==='resolve'&&s.mode==='rest')advance(true,true);
 if(!s.offer)clearArrival();
 if(declinedInApp){breathing('reject');if(autoPause)setSpeed(0)}
 if(a==='reject'||a==='depart'||a==='move'||a==='resume'||a==='resolve'||a==='accept'||a==='return')breathing(a==='reject'?'reject':before==='delivery'?'after':'entry');
 if(a==='overnight'){setSpeed(0);stream.reset();signal(s.flow[0]);signal(s.flow.find(e=>e.id>seq&&e.type==='newQuest'));checkWeek()}
 if(a==='schedule')notify('生活時刻を更新しました。');
 if(a==='kitchen'||a==='specialJoin')announce(s.flow.filter(e=>e.id>seq));
 if(a==='confirmQuest')showReceipt();
 if(a==='accept'||a==='depart')sound('tap');
 if(['accept','depart','move','return','resolve','advice','reroute'].includes(a)){
  stream.dismiss(['hint','incident','traffic','silent','rest','home','again']);present();
 }
 if(a==='start'){setSpeed(0);lead('準備完了','地区を選んで出発するか、自宅で好きな時刻まで過ごそう。')}
 if(a==='confirmQuest')setSpeed(0);
 if(a==='living'&&s.activity)lead('行動を開始',modeName()+'　'+D.clock(s.until)+'まで');
 
 if(a==='reroute'){compare=null;lead('経路を確認',s.logs[0].text)}
 if(before!=='home'&&s.mode==='home'&&s.receipt?.t===s.t&&a!=='overnight'){if(!prefs.recap)signal(s.flow.find(e=>e.type==='recap'));homeNow()}
 if(a==='goals')notify('週間計画と売上目標を保存しました。');
 if(a==='vehicle'||a==='gear'||a==='transfer')notify(s.logs[0].text);
 if(s.flowSeq>seq&&a==='resolve'&&s.advice?.kind==='again'){setSpeed(0);signal(s.flow[0])}
 if(s.prompt||s.mode!==before||['accept','reject','resolve','kitchen'].includes(a))$('rail').scrollTop=0;
 checkpoint();draw();
}
function restore(next){
 s=next;s.managed=true;stream.reset();visible=null;grace=0;pendingRecap=false;clearArrival();$('moment').innerHTML='';compare=null;selected=null;lastNews=0;layer='demand';setSpeed(0);city.reset();checkpoint();close(true);$('rail').scrollTop=0;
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
 if(!s.ready&&['speed','skip','depart'].includes(a)){open('intro');return}
 if(s.reroute&&['speed','skip'].includes(a)){notify('経路を選んでください。');$('rail').scrollTop=0;return}
 
 if(a==='saveSchedule'){const obj=D.homeUI.readSchedule($);if(!obj)return notify('時刻を6か所とも指定してください。');command('schedule',obj);return}
 if(a==='tripDetail'){tripIndex=n;open('tripDetail');return}
 if(a==='localStores'){selected=null;draw();open('stores');return}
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
 }else if(a==='district'){inspectDistrict(n)}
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
  command(v,delta);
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
 else if(a==='mission'){
  if(confirm('試遊で自動保存を置き換えます。手動スロットは残ります。開始しますか？')){
   restore(D.mission(v));
   if(v==='E')open('recap');else lead('試遊 '+v,D.missions.find(x=>x.id===v).title);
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
function preview(mode){
 if(s.offer||s.reroute||compare===mode)return;
 compare=mode;
 const v=G.view(s,selected,layer,mode);
 annotate(v);
 city.draw(v);
 if(!v.steps.length)return;
 const alt=mode&&mode!==s.routeMode;
 const t=alt?(s.offer?T.plan(s,s.offer.orders,mode):T.itinerary(s,v.steps,mode)):v.trip;
 $('exposure').textContent=(alt?'比較　':'')+exposure(t);
}
$('routes').addEventListener('pointerover',e=>{
 const b=e.target.closest('button[data-act]');if(b&&!s.prompt)preview(b.dataset.v)
});
$('routes').addEventListener('pointerleave',()=>preview(null));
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
