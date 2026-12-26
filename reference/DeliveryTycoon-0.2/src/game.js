'use strict';
/* State machine. A tick represents the interval [t, t+1); the handoff posts at t+1.
 * Clock and decisions are independent of rendering. Map and panel reads never draw RNG.
 */
(() => {
const D=globalThis.DT,C=D.config,M=D.market,L=D.life,T=D.traffic;
const E=()=>D.events;
const stats=()=>({gross:0,count:0,minutes:0,km:0});
const day=s=>s.history[s.day];
function record(s){
 return {day:s.day,gross:0,count:0,work:0,expenses:0,costs:{living:0,rent:0,fuel:0,repair:0,fun:0,buy:0},bonus:0,km:0,free:0,
  sat:s.sat,assets:s.cash+s.savings,bodyCost:0,mindCost:0,platforms:Array.from({length:4},stats),
  areas:Array.from({length:9},stats),hours:Array.from({length:24},stats),stores:{},quest:s.quest,met:[false,false,false]};
}
const update=s=>{const r=day(s);r.sat=s.sat;r.assets=s.cash+s.savings;r.quest=s.quest};
const period=(s,n)=>s.history.slice(Math.floor(s.day/n)*n).reduce((v,d)=>v+d.gross,0);
// Separating duty, dispatch and civil time prevents midnight from erasing a long shift.
const initial=()=>({routeMode:'time',decisionSec:C.decisionSec,streakMin:0,dutyMin:0,breakMin:0,offMin:0,
 idleMin:0,quietAt:0,warnLevel:0,warnAt:-1000,farZone:-1,lastPulse:null,noticeSeq:0,
 trips:[],inbox:[],arrivals:[null,null,null,null],lastWait:0,alerts:{},marketWatch:null});
const yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP');
function alert(s,key,text,kind='info',minutes=30,interrupt=false){
 if(s.t-(s.alerts[key]??-100000)<minutes)return;
 s.alerts[key]=s.t;D.log(s,text,kind);
 s.lastPulse={id:++s.noticeSeq,t:s.t,text,kind,interrupt,key};
}
function quest(s){
 const start=Math.floor(s.day/7)*10080,end=start+10080;
 const {bonus,count,name}=M.quests[s.quest],done=s.weekCounts[0];
 return {start,end,remaining:end-s.t,bonus,count,name,done,left:Math.max(0,count-done),pct:Math.min(100,Math.floor(100*done/count)),per:Math.round(bonus/count)};
}
function noteOffer(s,o,result){
 const recent=s.inbox.find(x=>x.id===o.id);
 if(recent)recent.result=result;
}
function arm(s,o){
 o.windowMs=(s.decisionSec+(s.gear.includes(2)?C.phoneSeconds:0))*1000;
 o.leftMs=o.windowMs;
}
function elapseOffer(s,milliseconds,paused=false){
 if(paused||!s.offer||s.prompt||!Number.isFinite(milliseconds)||milliseconds<=0)return false;
 s.offer.leftMs=Math.max(0,s.offer.leftMs-milliseconds);
 if(s.offer.leftMs>0)return false;
 discard(s,true);return true;
}
function create(seed=C.seed){
 seed=Number(seed)>>>0;
 const s={...initial(),version:C.version,seed,rng:seed,day:0,t:660,minute:660,loc:C.home,logs:[],enabled:[true,true,true,true],
  weekCounts:[0,0,0,0],quest:1,goals:C.goals.slice(),plan:['自由','自由','自由','自由','自由','自由','自由'],
  history:[],sessions:[],session:null,mode:'home',prompt:null,incident:null,offer:null,job:null,seq:0,
  steps:[],leg:null,until:0,untilShort:0,returnNext:false,alerted:false,next:0,visited:[5],last:null,destination:null};
 L.init(s);s.history.push(record(s));M.init(s);E().init(s);
 D.log(s,'桜町で新生活。原付を受け取り、4社に登録しました。','good');
 return s;
}
function begin(s,choice){
 L.start(s,choice);
 s.session={start:s.t,end:null,breakMin:0,maxStreak:0,gross:0,work:0,count:0,km:0,fuel:0,bonus:0,mindCost:0,bodyCost:0};
 s.idleMin=0;s.mode='idle';s.next=s.t+1;s.alerted=false;s.returnNext=false;
 s.untilShort=choice==='short'?s.t+C.shortShift:0;
 if(s.destination!=null&&s.loc!==s.destination*9+4){
  s.mode='move';s.idleMin=0;s.steps=[{type:'move',ids:[],node:s.destination*9+4}];
 }
 s.destination=null;
}
function end(s){
 const q=s.session;q.end=s.t;s.sessions.push(q);s.session=null;
 s.idleMin=0;s.farZone=-1;s.mode='home';s.until=0;s.untilShort=0;s.returnNext=false;s.alerted=false;s.steps=[];s.leg=null;s.loc=C.home;
 D.log(s,'帰宅。今回 '+q.count+'件・売上 ¥'+q.gross.toLocaleString('ja-JP')+'・稼働 '+q.work+'分','good');
}
function discard(s,expired=false){
 if(!s.offer)return;
 noteOffer(s,s.offer,expired?'時間切れ':'見送り');s.idleMin=0;
 if(s.offer.p===0)E().record(s,'reject');
 if(expired)alert(s,'expired',M.platforms[s.offer.p].name+' のオファーは期限切れ。','warn',0);
 s.offer=null;s.next=s.t+1;
}
function goHome(s,forced=false){
 if(s.mode==='nap')L.wake(s,'nap');
 s.until=0;s.untilShort=0;discard(s);
 if(forced){
  if(s.job?.p===0)E().record(s,'cancel',s.job.orders.filter(x=>!x.done&&!x.cancelled).length);
  if(s.job)archiveTrip(s,true);
  s.job=null;s.prompt=null;s.incident=null;
  alert(s,'forced','疲労限界。新規受注を停止して帰宅します。未完了分は無報酬です。','warn',0);
 }
 s.mode='return';s.steps=[{type:'move',node:C.home,ids:[]}];s.returnNext=false;
 if(s.loc===C.home&&!s.leg)end(s);
}
function activity(s,mode,duration){
 if(!L.action(s,mode))return false;
 discard(s);s.mode=mode;s.until=s.t+duration;return true;
}
function act(s,a,v){
 if(s.prompt&&a!=='resolve')return false;
 const home=s.mode==='home',idle=s.mode==='idle',integer=(lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 switch(a){
 case 'depart':
  if(!home||Math.max(s.body,s.sleepy)>=100)return false;
  if(v!=null&&!integer(0,8))return false;s.destination=v??null;
  if(L.depart(s))s.prompt='reluctant';else begin(s,'normal');break;
 case 'resolve':
  if(s.prompt==='reluctant'&&['short','push','delay','off'].includes(v)){
   s.prompt=null;
   if(v==='delay'||v==='off')s.destination=null;
   if(v==='delay')activity(s,'rest',C.delay);
   else if(v==='off')activity(s,'rest',1440-s.minute);
   else begin(s,v);
  }else if(s.prompt==='incident'&&['wait','ask','cancel'].includes(v)){
   const prevMind=s.mind;
    if(!E().resolve(s,v))return false;
    for(const x of [s.session,day(s)])x.mindCost+=Math.max(0,s.mind-prevMind);
   if(v==='cancel'){
    const ids=s.steps[0].ids;s.job.cancelled+=ids.length;
    for(const o of s.job.orders)if(ids.includes(o.id))o.cancelled=true;
    s.steps=s.steps.filter(x=>!x.ids.some(id=>ids.includes(id)));
    if(s.job.p===0)E().record(s,'cancel',ids.length);
    if(!s.steps.length)finish(s);
   }
  }else return false;break;
 case 'route':
  if(!Object.hasOwn(T.modes??{time:1},v))return false;
  if(s.job&&s.routeMode!==v)s.job.switched=true;
  s.routeMode=v;break;
 case 'decision':
  if(s.offer||!integer(8,90))return false;
  s.decisionSec=v;break;
 case 'platform':
  if(s.job||!integer(0,3))return false;
  if(s.offer?.p===v)discard(s);s.enabled[v]=!s.enabled[v];s.market.rev++;break;
 case 'quest':
  if(!integer(0,M.quests.length-1)||s.weekCounts[0]||s.job?.p===0)return false;
  s.quest=v;break;
 case 'accept':{
  const o=s.offer;
  if(!o||o.id!==v||o.expires<=s.t||!(o.leftMs>0)||!s.enabled[o.p]||!o.orders.length)return false;
  if(s.job){
   if(s.mode!=='delivery'||!o.addon||o.p!==s.job.p||s.returnNext||o.orders.length!==1||s.job.orders.length>=C.maxOrders)return false;
  }else if(!idle||o.addon||o.orders.length>C.maxOrders)return false;
  const route=T.plan(s,o.orders);
  if(!s.job)s.job={p:o.p,orders:[],start:s.t,startKm:s.session.km,from:D.nodes[s.loc].z,policy:s.routeMode,earned:0,total:0,bonus:0,goal:false,delays:{},initialEta:route.minutes,addedEta:0,cancelled:0};
  else s.job.addedEta+=route.extraTime;
  noteOffer(s,o,'受諾');s.idleMin=0;
  let left=o.pay;
  o.orders.forEach((x,i)=>{
   const pay=i===o.orders.length-1?left:Math.floor(o.pay/o.orders.length);left-=pay;
   s.job.orders.push({...x,pay,acceptedAt:s.t,done:false,cancelled:false});
  });
  s.job.total+=o.pay;s.steps=route.steps;s.mode='delivery';s.offer=null;s.next=s.t+2;
  if(o.p===0)E().record(s,'accept');
  D.log(s,M.platforms[o.p].name+'　'+(o.addon?'追加受諾・経路更新':o.orders.length+'件受諾')+'　¥'+o.pay.toLocaleString('ja-JP'));
  break;
 }
 case 'reject':if(!s.offer||v!=null&&s.offer.id!==v)return false;discard(s);break;
 case 'return':
  if(s.mode==='delivery'){s.returnNext=!s.returnNext;if(s.returnNext)discard(s)}
  else if(idle||s.mode==='move'||s.mode==='break')goHome(s);
  else return false;break;
 case 'move':
  if(!idle||!integer(0,8)||s.loc===9*v+4)return false;
  discard(s);s.mode='move';s.idleMin=0;s.steps=[{type:'move',ids:[],node:v*9+4}];break;
 case 'break':if(!idle||!activity(s,'break',v==null?C.break:integer(1,720)?v:C.break))return false;break;
 case 'nap':if(!idle||!integer(15,180)||!activity(s,'nap',v))return false;break;
 case 'sleep':if(!home||!integer(1,24)||!activity(s,'sleep',v*60))return false;break;
 case 'sleepMin':if(!home||!integer(1,1440)||!activity(s,'sleep',v))return false;break;
 case 'wait':if(!home||!integer(1,1440)||!activity(s,'wait',v))return false;break;
 case 'hobby':case 'rest':if(!home||!activity(s,a,C[a]))return false;break;
 case 'resume':if(!['wait','sleep','nap','hobby','break','rest'].includes(s.mode))return false;wakeup(s);break;
 case 'gear':case 'vehicle':if(!L.buy(s,a,v))return false;break;
 case 'transfer':if(!L.transfer(s,v))return false;break;
 case 'goals':if(!Array.isArray(v)||v.length!==3||!v.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8))return false;s.goals=v.slice();break;
 case 'plan':if(!Array.isArray(v)||v.length!==7||!v.every(x=>['自由','朝','昼','夜','深夜','昼夜','休養'].includes(x)))return false;s.plan=v.slice();break;
 default:return false;
 }
 update(s);return true;
}
function wakeup(s){
 const mode=s.mode;
 if(mode==='sleep'&&s.sleepRun>=L.cfg.mainSleep){
  s.dutyMin=0;s.breakMin=0;s.streakMin=0;s.warnLevel=0;s.warnAt=-1000;
 }
 if(mode==='sleep'||mode==='nap')L.wake(s,mode);
 s.idleMin=0;
 s.mode=s.session?'idle':'home';s.until=0;s.next=s.t+1;
 D.log(s,(mode==='sleep'||mode==='nap'?'起床。':mode==='wait'?'指定時刻になりました。':'休憩を終えました。')+' 身体疲労 '+Math.round(s.body)+' / 精神疲労 '+Math.round(s.mind));
}
function generate(s){
 if(s.t<s.next||s.offer||s.prompt||s.returnNext)return;
 const j=s.job;
 if(!(s.mode==='idle'||(j&&j.orders.length<C.maxOrders&&s.steps[0]?.remaining==null)))return;
 const o=M.generate(s,D.nodes[s.loc].z,j?.p??null,C.maxOrders-(j?.orders.length??0));
 if(!o)return;
 o.id=++s.seq;o.addon=!!j;
 o.orders.forEach(x=>x.id=++s.seq);
 // A deliberately longer route must never increase the company's fare.
 const r=T.plan(s,o.orders,'time');
 o.km=r.extraKm;o.eta=r.extraTime;o.routeEta=r.minutes;
 o.pay=Math.round(M.pay(s,o,o.km,o.eta)*(o.p===0?E().multiplier(s):1));
 o.expires=s.t+C.offerMinutes+(s.gear.includes(2)?C.phoneExtension:0);
 arm(s,o);s.offer=o;s.arrivals[o.p]=s.t;
 s.lastWait=s.idleMin;s.idleMin=0;
 s.inbox.unshift({id:o.id,p:o.p,t:s.t,pay:o.pay,n:o.orders.length,km:o.km,addon:o.addon,z:D.nodes[s.loc].z,result:'提示中',wait:s.lastWait});
 s.inbox.length=Math.min(s.inbox.length,32);
}
function credit(s,o,tip){
 const r=day(s),j=s.job,p=j.p,q=M.quests[s.quest];
 const pay=o.pay+tip;
 o.done=true;s.weekCounts[p]++;
 if(p===0)E().record(s,'done');
 const bonus=p===0&&s.weekCounts[p]===q.count?q.bonus:0;
 if(bonus)D.log(s,'週間クエスト達成！ 特別報酬 ¥'+bonus.toLocaleString('ja-JP'),'good');
 for(const x of [r,s.session]){x.gross+=pay+bonus;x.bonus+=bonus;x.count++}
 j.earned+=pay;j.bonus+=bonus;s.cash+=pay+bonus;
 const z=D.nodes[M.stores[o.store].node].z;
 for(const x of [r.platforms[p],r.areas[z],r.hours[o.hour??Math.floor(s.minute/60)]]){
  x.gross+=pay;x.count++;
 }
 r.platforms[p].gross+=bonus;
 for(const [i,n] of [1,7,28].entries()){
  const target=s.goals[i],first=s.history[Math.floor(s.day/n)*n];
  if(target&&!first.met[i]&&period(s,n)>=target){
   first.met[i]=true;j.goal=true;D.log(s,['日次','週間','月間'][i]+'の売上目標を達成！','good');
  }
 }
 const area=D.nodes[o.to].z;
 if(!s.visited.includes(area)){
  s.visited.push(area);s.sat=Math.min(100,s.sat+.8);D.log(s,D.zones[area].name+'へ初配達。開拓 '+s.visited.length+' / 9','good');
 }
 D.log(s,'配達完了　¥'+pay.toLocaleString('ja-JP')+(tip?'（チップ ¥'+tip+' 込）':''),'good');
}
// A bounded review log complements cumulative, per-day economic statistics.
function archiveTrip(s,forced=false){
 const j=s.job;
 if(!j)return;
 const n=j.orders.filter(x=>x.done).length;
 s.trips.unshift({start:j.start,end:s.t,from:j.from??D.nodes[s.loc].z,to:D.nodes[s.loc].z,
  policy:j.policy??s.routeMode,switched:!!j.switched,legacy:!!j.legacy,p:j.p,forced,km:Math.max(0,s.session.km-(j.startKm??s.session.km)),
  paid:j.earned+j.bonus,count:n,cancel:j.orders.length-n,estimate:j.initialEta+j.addedEta,delays:{...j.delays}});
 s.trips.length=Math.min(s.trips.length,40);
}
function finish(s){
 archiveTrip(s);
 const j=s.job,n=j.orders.filter(x=>x.done).length;
 if(n)L.reward(s,j.earned,n,j.goal||j.bonus>0);
 s.last={at:s.t,p:j.p,count:n,earned:j.earned,bonus:j.bonus,minutes:s.t-j.start,initialEta:j.initialEta,addedEta:j.addedEta,delays:j.delays,cancelled:j.cancelled};
 if(s.offer)noteOffer(s,s.offer,'受付終了');
 s.job=null;s.mode='idle';s.idleMin=0;s.offer=null;s.next=s.t+1;
 if(s.returnNext)goHome(s);
}
function completeStop(s){
 const b=s.steps.shift();
 if(b.type==='move'){
  if(s.mode==='return')end(s);
  else {s.mode='idle';s.next=s.t+1;D.log(s,D.zones[D.nodes[s.loc].z].name+'に到着。待機を再開します。')}
  return;
 }
 const items=s.job.orders.filter(o=>b.ids.includes(o.id));
 if(b.type==='pickup'){
  for(const o of items){o.picked=true;o.hour=Math.floor(s.minute/60)}
  const w=day(s).stores[b.store]??={wait:0,count:0};w.count++;w.wait+=b.spent;
  D.log(s,M.stores[b.store].name+'で受取完了。待ち '+b.spent+'分。');
 }else for(const o of items)credit(s,o,b.tip||0);
 if(!s.steps.length)finish(s);
}
function midnight(s){
 const prev=day(s);s.day++;s.minute=0;
 if(s.day%7===0){
  const q=quest(s);s.weekCounts.fill(0);
  D.log(s,'週の更新　前週のGOは '+q.done+' / '+q.count+'件。'+(q.left?'未達で終了。':'達成済み。')+'コースを選び直せます。')
 }
 s.history.push(record(s));L.daily(s,prev);E().daily(s);
}
function updateDuty(s,active,mode){
 if(active){
  s.dutyMin++;s.streakMin++;s.offMin=0;
  s.session.maxStreak=Math.max(s.session.maxStreak,s.streakMin);
  if(mode==='idle'&&!s.offer)s.idleMin++;
 }else{
  const recess=mode==='break'||mode==='nap';
  if(recess){s.breakMin++;s.session.breakMin++}
  s.offMin++;s.streakMin=s.offMin>=15?0:Math.max(0,s.streakMin-1.5);
  if(s.offMin>=1440){s.dutyMin=0;s.breakMin=0}
  if(s.offMin>=15)s.warnLevel=Math.min(s.warnLevel,L.riskLevel?.(s)??0);
 }
}
function signals(s,previousZ,previousRain){
 const z=D.nodes[s.loc].z;
 if(s.t%60===0){
  const q=quest(s);
  if(q.left&&[1440,360,60].includes(q.remaining))alert(s,'quest'+q.remaining,'週間クエスト期限まで残り'+q.remaining/60+'時間。あと'+q.left+'件で'+yen(q.bonus),'info',120);
 }
 if(!s.session)return;
 if(previousRain!==s.rain)
  alert(s,'rain',s.rain?s.weather+'に変化。路面と注文の動きに注意。':'雨が上がりました。競合の復帰に注意。','info',10);
 if(z!==previousZ&&s.mode!=='return'){
  const a=M.read(s,previousZ),b=M.read(s,z);
  alert(s,'zone'+z,D.zones[z].name+'に入りました。受信率 '+Math.round(a.frequency*100)+'% → '+Math.round(b.frequency*100)+'%　単価 ×'+b.price.toFixed(2),'info',12);
 }
 if(s.mode==='return')return;
 if(z!==s.farZone&&(z===0||z===8)){
  const back=T.path(s,s.loc,C.home);
  s.farZone=z;alert(s,'far'+z,'遠方エリア。自宅まで '+back.km.toFixed(1)+'km・約'+Math.ceil(back.minutes)+'分。','warn',45);
 }else if(z!==0&&z!==8)s.farZone=-1;
 if(s.t%10===0||z!==previousZ){
  const m=M.read(s,z),prev=s.marketWatch;
  if(prev?.z===z){
   const area=D.zones[z].name;
   if(m.restriction&&m.restriction!==prev.restriction)alert(s,'closed'+z,area+'　'+m.restriction+'。経路を再確認。','warn',40);
   else if(m.traffic>.7&&prev.traffic<=.7)alert(s,'traffic'+z,area+'で混雑が悪化。迂回路を比較できます。','warn',80);
   else if(m.price>1.21&&prev.price<=1.21)alert(s,'price'+z,area+'で単価が上昇傾向。現在 ×'+m.price.toFixed(2),'good',55);
   else if(m.demand-prev.demand>.52)alert(s,'demand'+z,area+'で注文が増えています。','good',40);
  }
  s.marketWatch={z,traffic:m.traffic,price:m.price,demand:m.demand,restriction:m.restriction};
 }
 if(s.mode==='idle'&&!s.offer&&(C.silence.includes(s.idleMin)||(s.idleMin>45&&s.idleMin%30===15))){
  alert(s,'silent','未受信 '+s.idleMin+'分。待機を続けるか、地区・アプリの変更を。','info',5,true);
 }
 const level=L.riskLevel?.(s)??0;
 if(level>=2&&level>s.warnLevel&&(s.t-s.warnAt>=25||level>=4)){
  const r=L.risk(s);
  s.warnAt=s.t;s.warnLevel=level;
  alert(s,'risk'+level,r.label+'　'+r.reason+'。'+(level>=4?'帰路を確保しましょう。':'休憩・仮眠を検討しましょう。'),'warn',50,level>=3);
 }
}
function tick(s){
 if(s.prompt)return false;
 const r=day(s),q=s.session,b=s.steps[0],anchored=s.loc===b?.node&&!s.leg;
 const active=!!q&&!['break','nap'].includes(s.mode);
 if(anchored&&b.type!=='move'&&b.remaining==null){
  b.spent=0;
  E().arrive(s,b,s.job.orders.find(o=>o.id===b.ids[0]));
  if(s.prompt){discard(s);return true}
 }
 const previousZ=D.nodes[s.loc].z,previousRain=s.rain;
 const motion=b?T.moveMinute(s):null,km=motion?.km||0;
 const body=s.body,mind=s.mind,fuel=r.costs.fuel;
 const mode=s.mode;
 updateDuty(s,active,mode);
 if(mode==='wait')s.mode='home';
 L.tick(s,motion||{});s.mode=mode;
 if(active){
  for(const x of [r,q]){x.work++;x.km+=km;x.bodyCost+=Math.max(s.body-body,0);x.mindCost+=Math.max(s.mind-mind,0)}
  q.fuel+=r.costs.fuel-fuel;
  for(const entry of [r.areas[D.nodes[s.loc].z],r.hours[Math.floor(s.minute/60)],s.job&&r.platforms[s.job.p]]){
   if(entry){entry.minutes++;entry.km+=km}
  }
 }else if(!['sleep','nap'].includes(mode))r.free++;
 update(s);
 s.t++;if(++s.minute===1440)midnight(s);
 M.tick(s);
 if(b&&s.loc===b.node&&!s.leg){
  if(b.type==='move')completeStop(s);
  else if(anchored){
   b.spent++;
   if(b.spent>b.wait){
    const key=b.type==='pickup'?'調理待ち':'受け渡し';
    s.job.delays[key]=(s.job.delays[key]||0)+1;
   }
   if(--b.remaining<=0)completeStop(s)
  }
 }
 if(s.until&&s.t>=s.until)wakeup(s);
 if(s.offer&&s.offer.expires<=s.t)discard(s,true);
 if(s.session&&s.mode!=='return'){
  const x=Math.max(s.body,s.sleepy);
  if(x>=100)goHome(s,true);
  else if(s.untilShort&&s.t>=s.untilShort){
   if(s.job){s.returnNext=true;discard(s)}else goHome(s);
   s.untilShort=0;D.log(s,'短時間プラン終了。配達を終え次第、帰宅します。');
  }else if(!s.alerted&&x>=85){s.alerted=true;D.log(s,'疲労が限界に近づいています。休憩か帰宅を。','warn')}
 }
 if(s.mode==='idle'||s.mode==='delivery')generate(s);
 signals(s,previousZ,previousRain);
 update(s);return true;
}
function skip(s,maxMinutes=1440){
 const mode=s.mode,start=s.t;
 if(s.offer||s.prompt)return 0;
 let i=0;
 while(i<maxMinutes&&s.mode===mode&&!s.prompt&&!s.offer){
  tick(s);i++;if(s.lastPulse?.interrupt&&s.lastPulse.t===s.t)break;
  if(mode==='idle'&&(!s.enabled.some(Boolean)||i>=120))break;
 }
 return s.t-start;
}
function view(s,selected=null,mode='demand',compare=null){
 const pos=T.position(s),preview=!!s.offer;let steps=preview?T.plan(s,s.offer.orders).steps:s.steps;
 if(!steps.length&&selected!=null&&['home','idle'].includes(s.mode)&&9*selected+4!==s.loc){
  steps=[{node:9*selected+4,type:'move',ids:[]}];
 }
 const trip=steps.length?T.itinerary(s,steps,s.routeMode):{nodes:[],minutes:0,km:0};
 const alt=compare&&steps.length&&compare!==s.routeMode?(preview?T.plan(s,s.offer.orders,compare):T.itinerary(s,steps,compare)):null;
 return {pos,mode,selected,markets:D.zones.map(z=>M.read(s,z.id)),preview,minute:s.minute,rain:s.rain,vehicle:s.vehicle,
  routeMode:s.routeMode,steps,altRoute:alt?[pos,...alt.nodes.map(n=>D.nodes[n])]:[],route:steps.length?[pos,...trip.nodes.map(n=>D.nodes[n])]:[],stops:steps.map(b=>({...D.nodes[b.node],type:b.type})),trip};
}
function encode(s){return JSON.stringify(s)}
function migrate(old){
 // Keep all accepted fares, adjacency and dates. Reconstruct only what 0.1 did not measure.
 const s=Object.assign(initial(),old);
 s.version=C.version;
 for(const q of [...s.sessions,s.session].filter(Boolean)){
  q.breakMin=Math.max(0,(q.end??s.t)-q.start-q.work);q.maxStreak=q.work;
 }
 if(s.session){
  s.dutyMin=s.session.work;s.breakMin=s.session.breakMin;
  s.streakMin=Math.max(0,s.session.work-s.session.breakMin*1.5);
 }else s.dutyMin=s.history[s.day].work;
 if(s.offer){
  arm(s,s.offer);
  const originalWindow=C.offerMinutes+(s.gear.includes(2)?C.phoneExtension:0);
  s.offer.leftMs=Math.min(s.offer.windowMs,Math.round(s.offer.windowMs*Math.max(1,s.offer.expires-s.t)/originalWindow));
  s.arrivals[s.offer.p]=s.t;
  s.inbox.push({id:s.offer.id,p:s.offer.p,t:s.t,pay:s.offer.pay,n:s.offer.orders.length,km:s.offer.km,addon:s.offer.addon,z:D.nodes[s.loc].z,result:'提示中',wait:0});
 }
 if(s.job){
  s.job.from=D.nodes[s.loc].z;s.job.policy=s.routeMode;s.job.startKm=s.session.km;
  s.job.delays={};s.job.cancelled=s.job.orders.filter(x=>x.cancelled).length;
  s.job.initialEta=Math.max(1,s.t-s.job.start+s.steps.reduce((v,x)=>v+(x.remaining??x.wait??0),0));
  s.job.addedEta=0;s.job.legacy=true;
  s.job.orders.forEach(o=>o.acceptedAt=s.job.start);
 }
 if(s.last)Object.assign(s.last,{initialEta:s.last.minutes,addedEta:0,delays:{},cancelled:0});
 if(s.leg)Object.assign(s.leg,{speedKmh:60*s.leg.km/s.leg.total,kind:D.adj[s.loc].find(x=>x.to===s.leg.to)?.e.kind||'local'});
 s.legacy=true;
 return s;
}
function decode(str){
 // Validate a detached candidate. Never merge imported fields into the live run.
 const fail=()=>{throw new Error('セーブデータの形式が異なるか、内容が壊れています')};
 const finite=Number.isFinite, bool=x=>typeof x==='boolean', text=x=>typeof x==='string';
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const int=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 const idx=(i,list)=>int(i,0,list.length-1);
 const list=(a,n,test)=>Array.isArray(a)&&(n==null||a.length===n)&&(!test||a.every(test));
 const nums=(x,keys)=>obj(x)&&keys.every(k=>finite(x[k]));
 const table=x=>obj(x)&&Object.values(x).every(finite);
 const unsafe=/[<>&"'\x60\\\x00-\x1f]/;
 function scan(x,depth=0){
  if(depth>12||text(x)&&unsafe.test(x)||typeof x==='number'&&!finite(x))fail();
  if(x&&typeof x==='object')for(const k of Object.keys(x)){
   if(k==='prototype'||Object.hasOwn(Object.prototype,k)||unsafe.test(k))fail();
   scan(x[k],depth+1);
  }
 }
 if(!text(str))fail();
 let s=JSON.parse(str);
 scan(s);
 if(s?.version===1)s=migrate(s);
 if(!obj(s)||s.version!==C.version||!int(s.day,0,C.maxSaveDays)||!int(s.minute,0,1439)||
    s.t!==1440*s.day+s.minute||!idx(s.loc,D.nodes)||!int(s.seed,0,0xffffffff)||!int(s.rng,0,0xffffffff))fail();
 // Scalar fields also include accumulated sleep pressure and fractional fuel costs.
 for(const [key,value] of Object.entries(create(s.seed))){
  if(!Object.hasOwn(s,key)||typeof value!=='object'&&typeof s[key]!==typeof value)fail();
 }
 if(![s.body,s.mind,s.motivation,s.sleepy,s.sat].every(x=>x>=0&&x<=100)||
    !list(s.owned,null,i=>idx(i,L.vehicles))||!s.owned.includes(s.vehicle)||
    !list(s.gear,null,i=>idx(i,L.gear))||!list(s.visited,null,i=>idx(i,D.zones))||
    (s.destination!=null&&!idx(s.destination,D.zones))||!list(s.enabled,4,bool)||!list(s.weekCounts,4,x=>int(x))||!idx(s.quest,M.quests)||
    !list(s.goals,3,x=>int(x,0,1e8))||!list(s.plan,7,x=>['自由','朝','昼','夜','深夜','昼夜','休養'].includes(x))||
    !list(s.logs,null,x=>obj(x)&&int(x.t)&&text(x.text)&&['info','good','warn'].includes(x.kind))||!s.logs.length)fail();
 const m=s.market,rank=s.rank,known=e=>obj(e)&&idx(e.z,D.zones)&&text(e.type)&&Object.hasOwn(M.balance.eventSpecs,e.type);
 if(!nums(m,['seed','rng','next','rev'])||!int(s.rain,0,3)||!(m.fixed===null||int(m.fixed,0,3))||
    !list(m.backlog,D.zones.length,finite)||!table(m.cooldown)||!table(s.cooldowns)||
    !list(m.waves,null,e=>known(e)&&nums(e,['start','clear','end','power']))||
    !list(m.agenda,null,e=>known(e)&&int(e.t)&&text(e.title))||
    !obj(rank)||!bool(rank.active)||!idx(rank.level,E().cfg.levels)||
    !list(rank.rows,null,r=>nums(r,['day','accept','reject','done','cancel'])))fail();
 const group=x=>nums(x,['gross','count','minutes','km']);
 const shift=x=>nums(x,['start','gross','work','count','km','fuel','bonus','mindCost','bodyCost']);
 if(!list(s.sessions,null,q=>shift(q)&&int(q.end,q.start,s.t))||
    !list(s.history,s.day+1,(h,i)=>nums(h,['gross','count','work','expenses','bonus','km','free','sat','assets','bodyCost','mindCost'])&&
      h.day===i&&idx(h.quest,M.quests)&&list(h.met,3,bool)&&list(h.hours,24,group)&&
      list(h.areas,D.zones.length,group)&&list(h.platforms,M.platforms.length,group)&&
      nums(h.costs,['living','rent','fuel','repair','fun','buy'])&&obj(h.stores)&&
      Object.entries(h.stores).every(([k,v])=>idx(Number(k),M.stores)&&nums(v,['wait','count']))))fail();
 if(!['time','distance','quiet','gentle','vehicle'].includes(s.routeMode)||!int(s.decisionSec,8,90)||!table(s.alerts)||
    !list(s.arrivals,4,t=>t===null||int(t,0,s.t))||!list(s.inbox,null,x=>nums(x,['id','t','pay','n','km','wait'])&&idx(x.p,M.platforms)&&idx(x.z,D.zones)&&text(x.result))||
    s.lastPulse&&(!text(s.lastPulse.text)||!int(s.lastPulse.t)))fail();
 if(!list(s.trips,null,x=>nums(x,['start','end','paid','count','cancel','estimate','km'])&&table(x.delays)&&
    idx(x.from,D.zones)&&idx(x.to,D.zones)&&idx(x.p,M.platforms)&&Object.hasOwn(T.modes,x.policy)))fail();
 if(m.trail!==undefined&&!list(m.trail,null,x=>list(x,9,r=>list(r,2,finite))))fail();
 if(s.last&&(!table(s.last.delays)||!nums(s.last,['initialEta','addedEta','cancelled'])))fail();
 if(s.steps?.some?.(x=>x.trail!==undefined&&!list(x.trail,null,n=>idx(n,D.nodes))))fail();
 const j=s.job, o=s.offer, l=s.leg, mode=s.mode;
 const road=['delivery','move','return'].includes(mode);
 const active=road||['idle','break','nap'].includes(mode);
 const timed=['sleep','rest','hobby','wait','break','nap'].includes(mode);
 if(!active&&!timed&&mode!=='home'||(active?(!shift(s.session)||s.session.end!==null):s.session!==null)||
    (timed?!int(s.until,s.t+1):s.until!==0)||!list(s.steps)||!!s.steps.length!==road||
    (mode==='delivery'?!obj(j):j!==null)||
    (s.last!==null&&(!nums(s.last,['at','count','earned','bonus','minutes'])||!idx(s.last.p,M.platforms))))fail();
 if(l!==null&&(!road||!nums(l,['km','slope','delay','total','remaining'])||l.from!==s.loc||!text(l.reason)||
    !D.adj[s.loc].some(e=>e.to===l.to)||!int(l.remaining,1,l.total)||!int(l.delay)))fail();
 const seen=new Set();
 function batch(b,max){
  if(!obj(b)||!idx(b.p,M.platforms)||!s.enabled[b.p]||!list(b.orders)||!int(b.orders.length,1,max))fail();
  for(const x of b.orders){
   if(!obj(x)||!int(x.id,1,s.seq)||seen.has(x.id)||!idx(x.store,M.stores)||!idx(x.to,D.nodes)||!int(x.prep,1))fail();
   seen.add(x.id);
  }
 }
 if(j){
  batch(j,C.maxOrders);
  if(!idx(j.from,D.zones)||!Object.hasOwn(T.modes,j.policy)||!finite(j.startKm)||!table(j.delays)||!nums(j,['initialEta','addedEta','cancelled','start','earned','total','bonus'])||!bool(j.goal))fail();
  // Every pending order needs exactly one drop, with its pickup first.
  const pending=new Map();
  for(const x of j.orders){
   if(!int(x.pay)||!bool(x.done)||!bool(x.cancelled)||x.done&&x.cancelled||
      x.picked!=null&&(!bool(x.picked)||x.picked&&!int(x.hour,0,23)))fail();
   if(!x.done&&!x.cancelled)pending.set(x.id,{...x});
  }
  for(const [i,b] of s.steps.entries()){
   if(!obj(b)||!idx(b.node,D.nodes)||!int(b.wait,1)||b.tip!=null&&!int(b.tip)||!list(b.ids)||!b.ids.length||
      (b.remaining!=null&&(i!==0||!int(b.remaining,1)||!int(b.spent))))fail();
   for(const id of b.ids){
    const x=pending.get(id);
    if(!x)fail();
    if(b.type==='pickup'&&!x.picked&&b.store===x.store&&b.node===M.stores[x.store].node)x.picked=true;
    else if(b.type==='drop'&&x.picked&&x.to===b.node)pending.delete(id);
    else fail();
   }
  }
  if(pending.size)fail();
 }else if(road&&(s.steps.length!==1||s.steps[0].type!=='move'||!idx(s.steps[0].node,D.nodes)))fail();
 if(o!==null){
  batch(o,j?1:C.maxOrders);
  if(!finite(o.leftMs)||o.leftMs<=0||o.leftMs>o.windowMs||!int(o.windowMs,1000,95000)||!int(o.id,1,s.seq)||!int(o.expires,s.t+1)||!nums(o,['km','eta','routeEta','pay'])||o.addon!==!!j||
     (j?j.p!==o.p||j.orders.length>=C.maxOrders||s.returnNext:mode!=='idle'))fail();
 }
 if(![null,'reluctant','incident'].includes(s.prompt)||s.prompt==='reluctant'&&mode!=='home'||
    (s.prompt==='incident'?(!j||s.steps[0].type!=='pickup'||!s.steps[0].remaining||
      !obj(s.incident)||!text(s.incident.title)||!text(s.incident.text)):s.incident!==null))fail();
 // Exercise the same map read as a normal resume before returning ownership.
 try{view(s)}catch{fail()}
 return s;
}
D.game={create,day,period,act,tick,skip,view,encode,decode,quest,elapseOffer};
})();
