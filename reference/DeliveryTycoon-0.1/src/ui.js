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
const menu={map:['マップ','map'],apps:['配達アプリ','apps'],report:['稼働分析','chart'],plan:['週間計画','plan'],money:['資産・収支','coin'],shop:['ショップ','store'],home:['自宅・生活','home'],news:['ニュース','news'],help:['遊び方','help'],settings:['設定・セーブ','gear'],break:['休憩・仮眠','cup'],stores:['店舗一覧','store'],dev:['開発者ツール','gear']};
const names={idle:'オファー待機中',delivery:'配達中',move:'エリア移動中',return:'帰宅中',home:'自宅',nap:'仮眠中',sleep:'就寝中',rest:'休養中',break:'休憩中',hobby:'趣味の時間',wait:'時間を進めています'};
let s=G.create(),speed=0,lastSpeed=4,selected=null,layer='demand',modal='',period='week',audioOn=false,autoPause=true,lastAuto=0,mutated=false,context,toastTimer,lastNews=0,storageWarn=false;
const prefix='tycoon.aonagi.01.';
function load(slot){try{return localStorage.getItem(prefix+slot)}catch{return null}}
function persist(slot){
 try{localStorage.setItem(prefix+slot,G.encode(s));if(slot==='auto')lastAuto=s.t;return true}
 catch{if(!storageWarn||slot!=='auto')notify('保存領域が不足しています。設定から JSON を書き出してください。');storageWarn=true;return false}
}
try{const tmp=load('auto');if(tmp)s=G.decode(tmp);audioOn=load('audio')==='1';autoPause=load('pause')!=='0'}catch{storageWarn=true}
function notify(msg){const n=$('toast');($('modal').open?$('modal'):document.body).appendChild(n);n.textContent=msg;n.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.className='',3200)}
function sound(type){
 if(!audioOn)return;
 try{
  context??=new (window.AudioContext||window.webkitAudioContext)();
  context.resume().catch(()=>{});
  let sequence=type==='offer'?[622,932]:type==='pay'?[587,740,988]:[523];
  sequence.forEach((freq,i)=>{
   const start=context.currentTime+i*.085,o=context.createOscillator(),g=context.createGain();o.frequency.value=freq;o.type='sine';g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.075,start+.012);g.gain.exponentialRampToValueAtTime(.0001,start+.27);o.connect(g);g.connect(context.destination);o.start(start);o.stop(start+.28);
  })
 }catch{}
}
const city=D.city.mount($('city'),id=>{selected=selected===id?null:id;draw()});
const zId=()=>D.nodes[s.loc].z;
const rate=r=>r.work?yen(r.gross*60/r.work):'—';
const eventTime=t=>(Math.floor(t/1440)===s.day?'今日':D.date(Math.floor(t/1440)))+' '+D.clock(t);
const panel=D.panels({btn,chip,I,num,yen,meter,platforms,toggle,dur,rate,eventTime,load,names});
function open(name,preserve=false){
 const sc=$('mbody'),old=preserve?sc.scrollTop:0;
 modal=name;const [label,ico]=menu[name];
 if(name==='news')lastNews=s.t;
 $('modal').className=name;
 $('mhead').innerHTML='<h2 id="modal-title">'+I(ico,23)+label+'</h2>'+btn('close',I('close'),'','square',false,'閉じる');
 sc.innerHTML=panel(name,s,{period,selected:selected??zId(),autoPause,audioOn,storageWarn});
 if(!$('modal').open)$('modal').showModal();
 sc.scrollTop=old;
}
function close(){document.body.appendChild($('toast'));modal='';$('modal').close();clockStamp=performance.now();draw()}
function header(){
 const night=s.minute<360||s.minute>=1080;
 const wx=s.rain?'rain':s.weather==='曇り'?'cloud':night?'moon':'sun';
 const date=M.holiday(s.day);
 html('time','<div class="date"><small>第'+(Math.floor(s.day/7)+1)+'週 '+(date?'・祝日':'')+'</small><b>'+D.date(s.day)+'</b></div><strong>'+D.clock(s.t)+'</strong><div class="weather '+wx+'">'+I(wx,23)+'<span>'+s.weather+'</span></div>');
 html('pace','<div class="group">'+btn('speed',I('pause',16),0,speed===0?'sel':'',false,'一時停止（Space）')+C.vehicleSpeed.map(n=>btn('speed',n===1?I('play',15):n+'×',n,speed===n?'sel':'',!!s.prompt,n+'倍速')).join('')+'</div>'+btn('skip',I('skip',17)+'<span>スキップ</span>','','',!!s.prompt||!!s.offer,'次の判断まで進める（S）'));
 html('tools',btn('open',I('coin')+'<b>'+yen(s.cash)+'</b>','money','wallet',false,'所持金・貯金')+btn('audio',I(audioOn?'audio':'mute'),'','square',false,audioOn?'効果音をオフ':'効果音をオン')+btn('open',I('gear',21),'settings','square',false,'設定・セーブ'));
}
function navigation(){
 html('nav',Object.keys(menu).slice(0,9).map(key=>btn('open',I(menu[key][1],22)+'<span>'+menu[key][0]+'</span>',key,key==='map'?'active':key==='news'&&s.logs.some(e=>e.t>lastNews&&e.kind==='warn')?'badge':'')).join(''));
}
const meters=[['body','身体疲労','#feaa65'],['mind','精神疲労','#c59cff'],['motivation','意欲','#bdf85b'],['sleepy','眠気','#7cb9ff'],['sat','満足度','#4ee0c4']];
function drawMap(v){
 v.focusId=s.offer?.id??s.job?.orders.at(-1)?.id??0;city.draw(v);
 html('atlas','<div class="map-title">'+I('pin',19)+'青凪市</div><div class="group">'+[['demand','注文需要'],['traffic','交通状況'],['plain','標準']].map(([key,title])=>btn('layer',title,key,key===layer?'sel':'')).join('')+'</div>');
 html('zoom',btn('zoom',I('plus'),1,'',false,'拡大')+btn('zoom',I('minus'),-1,'',false,'縮小')+btn('reset',I('full',18),'','',false,'全体表示')+btn('locate',I('loc'),'','',false,'現在地を追跡'));
 html('legend',layer==='plain'?I('loc',16)+' 地区名を選択して詳細を確認':layer==='traffic'?'<i class="dot green"></i>快適<i class="dot amber"></i>混雑<i class="dot red"></i>渋滞':'需要　低<i class="grad"></i>高<em></em>'+I('bolt',14)+'単価上昇');
 html('meters',meters.map(([key,label,col])=>{
  const n=Math.round(s[key]),c=(key==='body'||key==='sleepy'||key==='mind')&&n>=85?'#ff806c':col;
  return btn('open','<span style="color:'+c+'">'+I(key,18)+'</span><span>'+label+'</span><b>'+n+'</b>'+meter(n/100,c),'home','gauge',false,label+' '+n+' / 100');
 }).join(''));
 const z=selected;
 if(z===null){html('zone','');return}
 const zone=D.zones[z],m=v.markets[z],target=9*z+4;
 const trip=D.traffic.path(s,s.loc,target);
 html('zone','<div class="row"><h3>'+zone.name+'</h3>'+chip(m.hint||m.trend,m.surge?'gold':'')+btn('unselect',I('close',18),'','square',false,'地区情報を閉じる')+'</div><p>'+zone.desc+'</p>'+
 '<div class="mini">'+[['需要',m.demand.toFixed(2)],['競合',m.supply.toFixed(2)],['単価','×'+m.price.toFixed(2)],['混雑',pct(m.traffic)]].map(([k,t])=>'<div><small>'+k+'</small><b>'+t+'</b></div>').join('')+'</div>'+
 '<p>1分の受信率 '+pct(m.frequency)+'　複数件 '+pct(m.multi)+'　滞留 '+m.backlog.toFixed(1)+'</p>'+(m.restriction?'<p class="orange">'+m.restriction+'</p>':'')+
 '<div class="row">'+btn('open','営業 '+m.open+'店','stores')+btn(s.mode==='home'?'depart':'move',s.loc===target?'現在地':(s.mode==='home'?'ここへ出発 ':s.offer?'見送り・移動 ':'移動 ')+trip.km.toFixed(1)+'km・'+Math.ceil(trip.minutes)+'分',z,'primary grow',!['idle','home'].includes(s.mode)||s.loc===target||!!s.prompt||s.mode==='home'&&Math.max(s.body,s.sleepy)>=100)+'</div>');
}
function sales(){
 const r=G.day(s),target=s.goals[0],v=target?r.gross/target:0;
 html('sales','<div class="row"><h3>本日の売上</h3>'+btn('open',I('chart',15)+' 稼働分析','report','link')+'</div>'+
 '<div class="row bottom"><strong class="amount">'+yen(r.gross)+'</strong>'+btn('open',target?'目標 '+yen(target):'目標なし','plan','link')+'</div>'+meter(v)+
 '<div class="mini"><div><small>配達件数</small><b>'+r.count+' <small>件</small></b></div><div><small>稼働時間</small><b>'+Math.floor(r.work/60)+':'+String(r.work%60).padStart(2,'0')+'</b></div><div><small>平均時給</small><b>'+rate(r)+'</b></div></div>');
}
function routeList(steps){
 return '<div class="route-list">'+steps.map((b,i)=>{
 const pickup=b.type==='pickup';
 return '<div class="'+b.type+'"><i>'+(i+1)+'</i><span>'+(pickup?M.stores[b.store].name:D.address(b.node))+'</span><small>'+(b.type==='move'?'目的地':pickup?'受取'+(b.ids.length>1?' ×'+b.ids.length:''):'お届け')+'</small></div>'
 }).join('')+'</div>';
}
function offer(o){
 const multi=o.orders.length,kind=o.addon?'追加オファー':multi===3?'トリプル':multi===2?(o.orders[0].store===o.orders[1].store?'同店舗':'別店舗')+'ダブル':'シングル';
 const route=D.traffic.plan(s,o.orders),target=o.orders.at(-1).to;
 return '<div class="row">'+platforms(s,o.p)+chip(kind,'gold')+'</div><div class="row bottom"><strong class="amount greenText">'+(o.addon?'＋':'')+yen(o.pay)+'</strong><b>残り '+(o.expires-s.t)+' 分</b></div>'+
 meter((o.expires-s.t)/(C.offerMinutes+(s.gear.includes(2)?C.phoneExtension:0)),'#ffb366')+
 '<div class="row estimate"><b>'+(o.addon?'追加 ':'')+o.km.toFixed(1)+' km　約 '+o.eta+'分</b><small>'+yen(60*o.pay/o.eta)+' / 時</small></div>'+routeList(route.steps)+
 '<p>'+(o.addon?'受諾後の残り時間 約'+route.minutes+'分　':'')+'走行費 約'+yen(o.km*L.vehicles[s.vehicle].kmCost)+'　'+(D.nodes[target].z===0||D.nodes[target].z===8?'遠方への配達':'')+'</p>'+
 '<div class="row">'+btn('reject','見送る',o.id,'grow')+btn('accept',I('check')+(o.addon?'追加を受諾':'受諾する'),o.id,'primary grow2 big')+'</div>';
}
function decision(){
 if(s.prompt==='reluctant')return '<h3>今日は、腰が重い。</h3><p>出発前の予想負担 '+s.expected+' / 10。少し走ると気分が変わるかもしれない。</p><div class="options">'+[['push','予定どおり出る'],['short','90分だけ稼働'],['delay','1時間延期'],['off','今日は休む']].map(([k,t])=>btn('resolve',t,k)).join('')+'</div>';
 return '<h3 class="orange">'+s.incident.title+'</h3><p>'+s.incident.text+'</p><div class="options">'+btn('resolve','待機する','wait','primary')+btn('resolve','問い合わせる','ask')+btn('resolve','この店の分をキャンセル','cancel','wide')+'</div>';
}
function desk(v){
 const j=s.job,m=s.mode,b=s.steps[0],z=zId(),mkt=v.markets[z],enabled=s.enabled.filter(Boolean).length;
 const warn=s.body>=85||s.sleepy>=85;
 let out='';
 const status='<div class="row"><h3 class="status">'+I(m==='home'?'home':'pin',20)+D.zones[z].name+'</h3>'+chip(names[m],m==='idle'?'hot':'')+'</div>';
 if(s.prompt)out=decision();
 else if(s.offer)out=offer(s.offer);
 else if(m==='home'){
  const last=s.sessions.at(-1);
  const plan=s.plan[s.day%7],upcoming=M.schedule(s).find(e=>Math.floor(e.t/1440)===s.day);
  out=status+(plan!=='自由'?'<p class="plantext">今日の予定　'+plan+'　・　いつでも変更可</p>':'')+'<div class="vehicle"><div class="vehicle-info"><small>使用車両</small><b>'+L.vehicles[s.vehicle].name+'</b>'+btn('open','車両を変更','shop','link')+'</div>'+D.vehicleArt(s)+'</div>'+
  (warn?'<p class="orange">疲労が限界に近づいています。睡眠や休養を。</p>':last&&s.t===last.end?'<p>今回 '+last.count+'件 ・ '+yen(last.gross)+' ・ 燃料費 '+yen(last.fuel)+'</p>':upcoming?btn('open',I('news',15)+D.clock(upcoming.t)+'　'+D.zones[upcoming.z].name+'　'+upcoming.title,'news','bulletin full'):'')+
  btn('depart',I('motorcycle',23)+'稼働を開始','','primary full big',Math.max(s.body,s.sleepy)>=100)+
  '<div class="row actions">'+btn('open',I('moon',17)+'生活・睡眠','home','grow')+btn('open',I('plan',17)+'稼働計画','plan','grow')+'</div>';
 }else if(m==='idle'){
  out=status+(s.last&&s.t-s.last.at<5?'<div class="receipt">直前の配達　'+s.last.count+'件 <b>＋'+yen(s.last.earned+s.last.bonus)+'</b></div>':'')+
  '<div class="signal">'+I('tower',32)+'<div><b>'+(enabled?enabled+'社で待機中':'受信オフ')+'</b><small>'+mkt.open+'店営業 ・ '+mkt.hint+' ・ ×'+mkt.price.toFixed(2)+'</small></div></div>'+
  '<p>'+(warn?'疲労限界が近いです。仮眠か帰宅を検討しましょう。':s.untilShort?'短時間稼働　'+D.clock(s.untilShort)+' まで':enabled?'地図の地区名を選ぶと、移動できます。':'配達アプリを1社以上オンにしてください。')+'</p>'+
  btn(enabled?'skip':'open',enabled?I('skip',18)+'次のオファーまで':'配達アプリを選ぶ',enabled?'':'apps','primary full big')+
  '<div class="row actions">'+btn('open',I('cup',18)+'休憩・仮眠','break','grow')+btn('return',I('home',18)+'帰宅する','','grow')+'</div>';
 }else if(b){
  const heading=s.leg?.delay?s.leg.reason+' あと'+s.leg.delay+'分':b.remaining!=null?(b.type==='pickup'?'調理・受取待ち':'受け渡し中')+'　残り'+b.remaining+'分':b.type==='pickup'?(s.loc===b.node&&!s.leg?'店舗に到着':'店舗へ移動中'):b.type==='drop'?(s.loc===b.node&&!s.leg?'配達先に到着':'配達先へ移動中'):m==='return'?'自宅へ移動中':D.zones[D.nodes[b.node].z].name+'へ移動中';
  out=(j?'<div class="row">'+platforms(s,j.p)+chip(j.orders.filter(o=>o.done).length+' / '+j.orders.length+' 件')+'</div>':status)+
   '<h3 class="sectionTitle">'+heading+'</h3><p>残り '+v.trip.km.toFixed(1)+' km ・ 約'+v.trip.minutes+'分 '+(j?'・ 受諾額 '+yen(j.orders.filter(o=>!o.cancelled).reduce((a,o)=>a+o.pay,0)):'')+'</p>'+
   (j?routeList(s.steps):'')+btn('skip',I('skip',18)+'完了まで進める','','primary full big')+
   (j?btn('return',s.returnNext?'帰宅予約を取り消す':'配達後に帰宅','','full actions'):m==='move'?btn('return','帰宅に切替','','full actions'):'');
 }else{
  out=status+'<h3 class="sectionTitle">'+D.clock(s.until)+' まで　残り '+dur(s.until-s.t)+'</h3><p>時間を進めるか、途中で切り上げることができます。</p>'+
  btn('skip',I('skip',18)+'完了まで進める','','primary full big')+btn('resume','切り上げる','','full actions');
 }
 html('desk',out);
 const goal=M.quests[s.quest],count=s.weekCounts[0];
 html('sideinfo','<div class="row"><h3>'+I('apps',17)+' 配達アプリ</h3>'+btn('open',s.job?'配達中は固定':'管理','apps','link')+'</div><div class="options platform-grid">'+[0,1,2,3].map(i=>toggle(s,i)).join('')+'</div>'+
 '<button data-act="open" data-v="apps" class="quest"><div class="row"><b>'+I('flag',15)+' 週間クエスト</b><small>GO EATS</small></div><div class="row"><span>'+count+' / '+goal.count+' 件</span><b class="greenText">'+(count>=goal.count?'達成済み':'＋'+yen(goal.bonus))+'</b></div>'+meter(count/goal.count,'#57debd')+'</button>');
}
function draw(){
 const v=G.view(s,selected,layer);
 header();navigation();drawMap(v);sales();desk(v);
 const e=s.logs[0];
 html('ticker',btn('open',I('tower',17)+'<b>NEWS</b><time>'+D.clock(e.t)+'</time><span>'+e.text+'</span>','news','ticker')+'<span class="pace-state">'+(speed?speed+'倍速で進行中':'一時停止中')+'</span><small>PROTOTYPE 0.1</small>');
}

let clockStamp=performance.now(),credit=0;
function setSpeed(n){
 speed=n;if(n)lastSpeed=n;credit=0;clockStamp=performance.now();header();
}
function checkpoint(){
 mutated=true;persist('auto');
}
function advance(jump=false){
 const before=s.mode,old=s.offer?.id,last=s.last,prev=s.t;
 jump?G.skip(s,s.mode==='home'?60:1440):G.tick(s);
 if(s.t===prev&&!s.prompt){setSpeed(0);return}
 mutated=true;
 const arrived=s.offer&&s.offer.id!==old;
 if(arrived){selected=null;sound('offer');$('rail').scrollTop=0}
 if(last!==s.last&&s.last?.earned)sound('pay');
 if(jump||s.prompt||arrived&&autoPause||s.mode==='home'&&before!=='home'||s.mode==='idle'&&before!=='idle'&&autoPause)setSpeed(0);
 if(s.prompt||arrived||s.mode!==before||s.t-lastAuto>=15||jump)checkpoint();
}
setInterval(()=>{
 const now=performance.now(),elapsed=now-clockStamp;clockStamp=now;
 if(!speed||modal||document.hidden)return;
 credit+=Math.min(300,elapsed)*speed/1000;
 if(credit<1)return;
 while(credit>=1&&speed){credit--;advance()}
 draw();
},48);
function command(a,v){
 const before=s.mode;
 if(!G.act(s,a,v)){notify('現在の状態では実行できません。');return}
 if(modal&&['gear','vehicle','platform','quest','transfer','goals','plan'].includes(a))open(modal,true);
 else if(modal)close();
 if(s.prompt)setSpeed(0);
 else if(['depart','accept','reject','move','return','resume','resolve'].includes(a)){
  selected=null;
  setSpeed(s.mode==='home'||(a==='reject'&&autoPause&&s.mode==='idle')?0:lastSpeed);
 }else if(s.until&&before!==s.mode)setSpeed(0);
 if(['rest','hobby','sleepMin','wait','break','nap'].includes(a)||a==='resolve'&&s.mode==='rest')advance(true);
 if(a==='accept'||a==='depart')sound('tap');
 if(a==='goals')notify('週間計画と売上目標を保存しました。');
 if(a==='vehicle'||a==='gear'||a==='transfer')notify(s.logs[0].text);
 if(s.prompt||s.mode!==before||a==='accept'||a==='reject')$('rail').scrollTop=0;
 checkpoint();draw();
}
function restore(next){
 s=next;selected=null;lastNews=0;layer='demand';setSpeed(0);city.reset();checkpoint();close();notify('一時停止状態で開始します。');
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
 const n=Number(v);
 if(a==='open'){
  if(v==='map'){selected=null;city.reset();draw()}else open(v);
 }else if(a==='close')close();
 else if(a==='period'){period=v;open('report')}
 else if(a==='speed'){if(!s.prompt){setSpeed(n);draw()}}
 else if(a==='skip'){
  if(s.offer||s.prompt)return;
  advance(true);draw();
 }else if(a==='layer'){layer=v;draw()}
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
 else if(a==='scenario'){
  if(confirm('「ライブの夜」で現在の自動保存を置き換えます。手動スロットは残ります。開始しますか？'))restore(D.liveShow());
 }else if(a==='new'){
  const seed=Number($('seed').value);
  if(!Number.isSafeInteger(seed)||seed<1||seed>4294967295)return notify('シードは1〜4294967295の整数です。');
  if(confirm('新しいゲームで自動保存を置き換えますか？ 手動スロットは残ります。'))restore(G.create(seed));
 }else if(a==='force'||a==='rain'||a==='edit'){
  if(a==='force')M.force(s,v,Number($('devArea').value));
  if(a==='rain')M.weather(s,n<0?null:n);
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
 const b=e.target.closest('button[data-act]');if(b&&!b.disabled)execute(b.dataset.act,b.dataset.v);
});
$('modal').addEventListener('cancel',e=>{e.preventDefault();close()});
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
window.addEventListener('keydown',e=>{
 if(modal||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();execute('speed',speed?0:lastSpeed)}
 if(e.code==='KeyS')execute('skip');
 if(e.code==='Escape'){selected=null;draw()}
 if(e.code==='KeyA'&&s.offer)command('accept',s.offer.id);
 if(e.code==='KeyR'&&s.offer)command('reject',s.offer.id);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){setSpeed(0);if(mutated)persist('auto');draw()}});
window.addEventListener('pagehide',()=>{if(mutated)persist('auto')});
draw();
if(storageWarn)notify('自動保存を確認できませんでした。設定でデータを書き出せます。');
})();
