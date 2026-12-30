'use strict';
/* State machine. A tick represents the interval [t, t+1); the handoff posts at t+1.
 * Clock and decisions are independent of rendering. Map and panel reads never draw RNG.
 */
(() => {
const D=globalThis.DT,C=D.config,M=D.market,L=D.life,T=D.traffic;
const E=()=>D.events;
const zone=s=>T.zone?T.zone(s):D.nodes[s.loc].z;
function online(s){
 if(!s.session||s.session.forced||Math.max(s.body,s.sleepy)>=100)return false;
 if(s.mode==='return')return s.homeOnline&&!s.session.closed;
 return s.mode==='idle'||s.mode==='move'&&s.moveOnline;
}
const stats=()=>({gross:0,count:0,minutes:0,km:0});
const day=s=>s.history[s.day];
function record(s){
 return {emptyKm:0,unscheduled:0,planned:0,day:s.day,gross:0,count:0,work:0,expenses:0,costs:{living:0,rent:0,fuel:0,repair:0,fun:0,buy:0},bonus:0,km:0,free:0,
  sat:s.sat,assets:s.cash+s.savings,bodyCost:0,mindCost:0,platforms:Array.from({length:4},stats),
  areas:Array.from({length:9},stats),hours:Array.from({length:24},stats),stores:{},quest:s.quest,met:[false,false,false]};
}
const update=s=>{const r=day(s);r.sat=s.sat;r.assets=s.cash+s.savings;r.quest=s.quest};
const period=(s,n)=>s.history.slice(Math.floor(s.day/n)*n).reduce((v,d)=>v+d.gross,0);
// Separating duty, dispatch and civil time prevents midnight from erasing a long shift.

// A short inbox of decisions, distinct from the full chronological news log.
// Presentation chooses which events to stop for, with no RNG side effects.

const shifts={
 '早朝':['FIRST LIGHT','開店前の店が多い時間。朝食を出す店はどこだろう。'],
 '朝ピーク':['BREAKFAST','朝食の小さな波。営業中の店と競合を確認しよう。'],
 '昼ピーク':['LUNCH PEAK','ランチの時間。注文が増えやすいが、配達員も集まりやすい。'],
 'アイドルタイム':['OFF PEAK','食事の波が小さい時間。移動や休憩を考える余裕がありそうだ。'],
 '夜ピーク':['DINNER PEAK','一日の中で最も需要が高まりやすい時間。今いる地区の反応は？'],
 '夜間':['EVENING','夕食の波が引く時間。帰り道と、もう一件の価値を見比べよう。'],
 '深夜':['LATE NIGHT','深夜料金に切り替わる時間帯。営業店は減り、都心ではタクシーが増える。']
};
function weatherChange(s,was){
 if(was===s.rain)return;
 const msg=s.rain===0?'雨が上がった。配達員が戻ると、単価や鳴りが変わりそうだ。':
   (was===0?s.weather+'が降り出した。':s.weather+'に変化。'+(s.rain>was?'雨脚が強まった。':'雨脚が弱まった。'))+
    '注文増・競合減で割増の可能性。移動は遅くなり、心身に負担。';
 emit(s,'rain',msg,{was,level:s.rain});
 if(s.session)D.log(s,msg,s.rain>=2?'warn':'info');
}
function clockChange(s,oldRain){
 const name=M.periodOf(s.day,s.minute);
 if(name!==M.periodOf(Math.floor((s.t-1)/1440),(s.t+1439)%1440)){
  const msg=name+'　'+shifts[name][1];emit(s,'phase',msg,{name,en:shifts[name][0]});
  D.log(s,msg);
 }
 weatherChange(s,oldRain);
}
// Home supper is included in the daily bill. All clock transitions use the
// normal tick function: e.g. returning at 03:00 can sleep and wake the same date.
function nightPlan(s,bed,wake){
 if(![bed,wake].every(x=>Number.isInteger(x)&&x>=0&&x<1440))return null;
 const free=(bed-s.minute+1440)%1440, sleep=(wake-bed+1440)%1440||1440;
 return {start:s.t,bedAt:s.t+free,wakeAt:s.t+free+sleep,free,sleep,meal:Math.min(free,30)};
}
function overnight(s,v){
 if(!v||s.mode!=='home'||s.prompt||s.session||!s.ready||s.awaitQuest)return false;
 const n=nightPlan(s,v.bed,v.wake);
 if(!n||n.wakeAt>=(C.maxSaveDays+1)*1440)return false;
 const before=s.cash;
 for(const [mode,time] of [['rest',n.meal],['wait',n.free-n.meal],['sleep',n.sleep]]){
  if(!time)continue;
  activity(s,mode,time);if(mode==='rest')D.living?.supper(s,time);
  for(let i=0;i<time;i++)tick(s);
 }
 s.morning={...n,cost:before-s.cash,body:Math.round(s.body),mind:Math.round(s.mind),quality:Math.round(s.sleepQuality)};
 const msg='起床　'+D.clock(s.t)+'　睡眠 '+n.sleep+'分 ・ 生活費などの支出 '+yen(before-s.cash);
 emit(s,'wake',msg);D.log(s,msg,'good');
 return true;
}

const flowState=()=>({morning:null,managed:false,ready:true,awaitQuest:false,explicitQuest:false,flow:[],flowSeq:0,
 marketCoolUntil:0,marketCoolZone:-1,advice:null,nextAdvice:0,lastAdvice:-999,again:0,
 reroute:null,breakStyle:-1,receipt:null,latestGoal:null});
function emit(s,type,text,data=null){
 const f={id:++s.flowSeq,type,t:s.t,text,data};
 s.flow.unshift(f);s.flow.length=Math.min(120,s.flow.length);
 return f;
}
function quietAdvice(s,delay=80){
 s.advice=null;
 s.nextAdvice=s.t+delay;
}
function suggest(s,force=false){
 if(!s.session||s.mode!=='idle'||s.offer||s.prompt||s.again||s.advice||!L.advice)return;
 if(!force&&(s.t<s.nextAdvice||s.t-s.lastAdvice<65))return;
 const msg=L.advice(s,T.home(s).minutes);
 if(!msg||!['home','rest'].includes(msg.kind))return;
 s.advice={kind:msg.kind,text:msg.text,t:s.t};s.lastAdvice=s.t;
 emit(s,msg.kind,msg.text);
 D.log(s,msg.text);
 return s.advice;
}
function stampGoal(s,index,n,target){
 const h=s.history.slice(Math.floor(s.day/n)*n),gross=period(s,n);
 const span=h.reduce((a,d)=>a+d.work,0),name=['今日','今週','今月'][index];
 const prior=s.motivation;
 L.achievement?.(s,index);
 const data={index,name,target,gross,pct:Math.floor(100*gross/target),work:span,duty:s.dutyMin,
  rate:Math.round(60*gross/Math.max(1,span)),body:Math.round(s.body),mind:Math.round(s.mind),
  motivation:Math.round(s.motivation),delta:Math.round(s.motivation-prior),sat:Math.round(s.sat)};
 s.latestGoal=emit(s,'goal',name+'の目標達成　'+yen(gross)+' ／ '+yen(target),data);
}
// Use the day we set off for home, even if the return crosses midnight.
function homeIntent(s){
 const d=s.session?.backDay??s.day,r=s.history[d],target=s.session?.backGoal??s.goals[0];
 return {day:d,hit:target>0&&r.gross>=target,target,gross:r.gross,work:r.work,count:r.count,forced:!!s.session?.forced};
}
function wrap(s,q){
 q.fareExpenses=q.fuel+(q.breakCost||0);
 const risk=L.risk(s),r=day(s),target=s.goals[0],hourly=Math.round((q.gross-q.fareExpenses)*60/Math.max(1,q.work));
 const summary=homeIntent(s);
 s.ended=summary.hit||summary.forced;
 const text=summary.hit?(summary.forced?'目標を達成して限界で帰宅。まずは回復しよう。':'日商目標を達成。ここからは自分の時間です。'):
 !q.forced&&target>0?'一時帰宅。食事や休憩のあとでも続きから出発できます。':
 q.forced?'今日はここまで。まずは心身を休めよう。':
  q.work===0?'出発を見送った。次の予定はゆっくり考えよう。':
  q.work>=525?'長い一日だった。帰り道までよく走った。今日はしっかり眠ろう。':
  target&&r.gross>=target&&r.work<390?'短い時間で今日の目標を達成。残った時間は自分のために使おう。':
  hourly>=2250&&q.count>=2?'注文の波にうまく乗れた。どの街でつながったか、記録を見ておこう。':
  q.work>=120&&hourly<1300?'今日は思うようにつながらなかった。次は時間か場所を変えてみよう。':
  risk.level>=3?'無理が重なる前に戻ってこられた。ひと息ついてから次を決めよう。':
  q.work<240?'早めに切り上げた。散歩でも、コーヒーでも、好きな時間を過ごせそうだ。':
  '今日もおつかれさま。今週の残りと体調を見て次の出発を決めよう。';
 s.receipt={t:s.t,summary,text,work:q.work,gross:q.gross,net:q.gross-q.fareExpenses,rate:hourly,
  breaks:q.breakMin,fees:q.fareExpenses,count:q.count,sat:Math.round(s.sat),body:Math.round(s.body),
  mind:Math.round(s.mind),carry:risk.carry,week:period(s,7),weekGoal:s.goals[1],
  today:r.gross,target,todayWork:r.work,todayCount:r.count,free:r.free,todayCost:r.costs.fuel+r.costs.repair+(r.breakCost||0)};
 emit(s,'recap',text);
}
function flowTick(s,previousZ){
 const observed=M.observe?.(s);
 if(s.marketCoolZone!==D.nodes[s.loc].z)s.marketCoolUntil=0;
 if(observed&&s.session&&s.mode!=='return'){
  s.marketCoolUntil=observed.key==='cool'?s.t+50:0;s.marketCoolZone=observed.z;
  D.log(s,observed.text,observed.key==='surge'?'good':'info');
  emit(s,observed.key,observed.text,{z:observed.z});
 }
 if(!s.session)return;
 const job=s.job;
 if(job&&!s.offer&&!s.prompt&&!s.reroute&&T.review){
  const review=T.review(s);
  if(review){
   s.reroute=review;
   const message=review.reason+' ・ '+(review.retry?'迂回を再検討':'この先の経路を確認');
   emit(s,'traffic',message);D.log(s,message,'warn');
  }
 }
 if(s.mode==='idle'&&!s.offer&&!s.prompt){
  if(s.advice&&s.t-s.advice.t>=35)quietAdvice(s,55);
  if(s.last?.at===s.t||s.t%5===0||observed?.key==='cool')suggest(s);
 }
}


const initial=()=>({...flowState(),autoRoutes:false,homeward:false,afterBreak:false,thenRest:false,moveOnline:true,homeOnline:false,routeMode:'time',decisionSec:C.decisionSec,streakMin:0,dutyMin:0,breakMin:0,offMin:0,
 idleMin:0,quietAt:0,warnLevel:0,warnAt:-1000,farZone:-1,lastPulse:null,noticeSeq:0,
 trips:[],inbox:[],arrivals:[null,null,null,null],lastWait:0,alerts:{},marketWatch:null});
const yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP');
function alert(s,key,text,kind='info',minutes=30,interrupt=false){
 if(s.t-(s.alerts[key]??-100000)<minutes)return;
 s.alerts[key]=s.t;D.log(s,text,kind);
 s.lastPulse={id:++s.noticeSeq,t:s.t,text,kind,interrupt,key};
 const type=key.startsWith('traffic')?'traffic':key.startsWith('risk')?'fatigue':key.startsWith('quest')?'quest':key.startsWith('closed')?'restriction':key.startsWith('far')?'far':key;
 if(['forced','rain','fatigue','quest','silent','restriction','far','traffic'].includes(type))emit(s,type==='traffic'?'congestion':type,text,{interrupt});
}
function quest(s){
 const start=Math.floor(s.day/7)*10080,end=start+10080;
 if(s.quest===-1)return {start,end,remaining:end-s.t,bonus:0,count:0,name:s.awaitQuest?'未選択':'不参加',done:0,left:0,pct:0,per:0};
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
function create(seed=C.seed,prepare=false){
 seed=Number(seed)>>>0;
 const s={...initial(),version:C.version,seed,rng:seed,day:0,t:660,minute:660,loc:C.home,logs:[],enabled:[true,true,true,true],
  weekCounts:[0,0,0,0],quest:1,goals:C.goals.slice(),plan:['自由','自由','自由','自由','自由','自由','自由'],
  history:[],sessions:[],session:null,mode:'home',prompt:null,incident:null,offer:null,job:null,seq:0,
  steps:[],leg:null,until:0,untilShort:0,returnNext:false,alerted:false,next:0,visited:[5],last:null,destination:null};
 if(prepare){s.ready=false;s.managed=true;s.quest=-1;s.awaitQuest=true}
 L.init(s);s.history.push(record(s));M.init(s);E().init(s);D.living?.init(s);D.special?.init(s);
 D.log(s,'桜凪町で新生活。原付を受け取り、4社に登録しました。','good');
 return s;
}
function begin(s,choice){
 if(s.autoRoutes)s.routeMode='auto';
 s.homeward=false;s.afterBreak=false;
 L.start(s,choice);
 s.morning=null;s.receipt=null;s.again=0;s.advice=null;s.breakStyle=-1;
 s.session={start:s.t,end:null,breakCost:0,breakMin:0,maxStreak:0,gross:0,work:0,count:0,km:0,fuel:0,bonus:0,mindCost:0,bodyCost:0};
 s.idleMin=0;s.mode='idle';s.next=s.t+1;s.alerted=false;s.returnNext=false;
 s.untilShort=choice==='short'?s.t+C.shortShift:0;
 if(s.destination!=null&&s.loc!==s.destination*9+4){
  s.mode='move';s.idleMin=0;s.steps=[{type:'move',ids:[],node:s.destination*9+4}];
 }
 s.destination=null;
}
function end(s){
 discard(s);
 const q=s.session;q.end=s.t;wrap(s,q);s.sessions.push(q);s.session=null;s.homeward=false;
 s.advice=null;s.again=0;s.reroute=null;s.breakStyle=-1;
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
 D.living?.stop(s);
 s.reroute=null;s.advice=null;s.again=0;s.breakStyle=-1;if(forced)s.session.forced=true;
 if(s.mode==='nap')L.wake(s,'nap');
 s.until=0;s.untilShort=0;discard(s);
 if(forced){
  if(s.job?.p===0)E().record(s,'cancel',s.job.orders.filter(x=>!x.done&&!x.cancelled).length);
  if(s.job)archiveTrip(s,true);
  s.job=null;s.prompt=null;s.incident=null;
  alert(s,'forced','疲労限界。新規受注を停止して帰宅します。未完了分は無報酬です。','warn',0);
 }
 s.session.backDay=s.day;s.session.backGoal=s.goals[0];
 s.afterBreak=false;if(forced)s.homeward=false;
 s.mode='return';s.steps=[{type:'move',node:C.home,ids:[]}];s.returnNext=false;
 if(s.loc===C.home&&!s.leg)end(s);
}
function activity(s,mode,duration){
 if(!L.action(s,mode))return false;
 discard(s);if(s.session)quietAdvice(s,duration+75);s.breakStyle=-1;s.mode=mode;s.until=s.t+duration;return true;
}
// The open interval follows availability, independently of silence or app selection.
function track(s){
 const q=s.session;
 if(q){
   if(online(s)&&s.enabled.some(Boolean))q.idleSince??=s.t;
   else delete q.idleSince;
 }
 if(s.until>s.t){
  if(s.clock73?.end!==s.until||s.clock73.mode!==s.mode)
   s.clock73={start:s.activity?s.activityAt:s.t,end:s.until,mode:s.mode,body:s.body,mind:s.mind,hunger:s.hunger??0,sleepy:s.sleepy};
 }else if(s.clock73)delete s.clock73;
}
function act(s,a,v){
 const ok=applyAction(s,a,v);
 if(ok)track(s);
 return ok;
}
function applyAction(s,a,v){
 if(a==='specialRead'||a==='specialJoin')return D.special?.act(s,a,v)===true;
 if(!s.ready&&!['style','schedule','quest','start','goals','plan','decision','platform','gear','vehicle','transfer'].includes(a))return false;
 if(a==='kitchen')return D.trips?.act(s,a,v)===true;
 if(s.prompt&&a!=='resolve'&&a!=='confirmQuest')return false;
 if(a==='todayPlan'||a==='style'||a==='schedule'||a==='living'||a==='endDay'){
  const handled=D.living?.act(s,a,v);
  if(handled)update(s);return handled===true;
 }
 const home=s.mode==='home',idle=s.mode==='idle',integer=(lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 switch(a){
 case 'overnight':return overnight(s,v);
 case 'start':
  if(s.ready||!s.explicitQuest||s.awaitQuest)return false;
  s.ready=true;s.autoRoutes=true;s.routeMode="auto";D.living?.first(s);D.log(s,'準備完了。最初の出発時刻は自分で決めよう。','good');break;
 case 'confirmQuest':
  if(!s.ready||!s.awaitQuest||!integer(-1,M.quests.length-1))return false;
  s.quest=v;s.awaitQuest=false;s.explicitQuest=true;D.log(s,v===-1?'今週のGOクエストは不参加。':'GO週間クエスト　'+M.quests[v].name+' に参加。');break;
 case 'reroute':
  if(!s.reroute||!s.job||!['keep','change'].includes(v)||!T.choose(s,s.reroute,v==='change'))return false;
  D.trips?.route?.(s,s.reroute,v==='change');s.reroute=null;break;
 case 'advice':
  if(!idle||!s.advice||!['more','continue'].includes(v))return false;
  s.again=v==='more'?1:0;quietAdvice(s,90);
  D.log(s,v==='more'?'あと1組。配達が終わったら、帰るか決めよう。':'もう少し続けてみよう。');break;
 case 'takeBreak':{
  if(!idle||!integer(0,L.breaks.length-1)||!L.startBreak(s,v))return false;
  const b=L.breaks[v];discard(s);s.session.breakCost=(s.session.breakCost||0)+b.cost;
  day(s).breakCost=(day(s).breakCost||0)+b.cost;
  s.breakStyle=v;s.mode='break';s.until=s.t+b.minutes;quietAdvice(s,b.minutes+75);break;
 }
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
    if(!s.steps.length)finish(s);else {s.reroute=null;T.refresh?.(s)}
   }
  }else return false;break;
 case 'route':
  if(!Object.hasOwn(T.modes??{time:1},v))return false;
  if(s.job&&s.routeMode!==v)s.job.switched=true;
  s.routeMode=v;if(s.job){s.reroute=null;T.refresh?.(s)}break;
 case 'decision':
  if(s.offer||!integer(8,90))return false;
  s.decisionSec=v;break;
 case 'moveOnline':case 'homeOnline':{
  const current=s.mode===(a==='moveOnline'?'move':'return');
  if(s.session?.forced||s.session?.closed&&a==='homeOnline'||(v!=null&&typeof v!=='boolean'))return false;
  s[a]=v??!s[a];if(a==="homeOnline")s.homeward=false;
  if(current&&!s[a]&&s.offer)discard(s);
  break;
 }
 case 'platform':
  if(s.job||!integer(0,3))return false;
  if(s.offer?.p===v)discard(s);s.enabled[v]=!s.enabled[v];s.market.rev++;break;
 case 'quest':
  if(!integer(-1,M.quests.length-1)||s.weekCounts[0]||s.job?.p===0)return false;
  s.quest=v;s.awaitQuest=false;s.explicitQuest=true;break;
 case 'accept':{
  const o=s.offer;
  if(!o||o.id!==v||o.expires<=s.t||!(o.leftMs>0)||!s.enabled[o.p]||!o.orders.length)return false;
  if(s.job){
   if(s.mode!=='delivery'||!o.addon||o.p!==s.job.p||s.returnNext||o.orders.length!==1||s.job.orders.length>=C.maxOrders)return false;
  }else if(!online(s)||o.addon||o.orders.length>C.maxOrders)return false;
  const route=T.plan(s,o.orders);
  if(!s.job&&s.again===1)s.again=2;
  s.advice=null;s.reroute=null;
  if(!s.job)s.job={p:o.p,orders:[],start:s.t,done73:[],startKm:s.session.km,startFuel:s.session.fuel,from:zone(s),policy:s.routeMode,earned:0,total:0,bonus:0,goal:false,delays:{},initialEta:route.minutes,addedEta:0,cancelled:0};
  else s.job.addedEta+=route.extraTime;
  if(!o.addon)D.trips?.start(s,s.job);
  noteOffer(s,o,'受諾');s.idleMin=0;
  let left=o.pay;
  o.orders.forEach((x,i)=>{
   const pay=i===o.orders.length-1?left:Math.floor(o.pay/o.orders.length);left-=pay;
   s.job.orders.push({...x,pay,acceptedAt:s.t,done:false,cancelled:false});
  });
  s.homeward=false;delete s.session.backDay;delete s.session.backGoal;
  if(o.addon&&s.steps[0]?.node!==route.steps[0]?.node)s.job.leg73=s.t;
  s.job.total+=o.pay;s.steps=route.steps;s.mode='delivery';s.offer=null;s.next=s.t+2;T.refresh?.(s);
  if(o.p===0)E().record(s,'accept');
  D.log(s,M.platforms[o.p].name+'　'+(o.addon?'追加受諾・経路更新':o.orders.length+'件受諾')+'　¥'+o.pay.toLocaleString('ja-JP'));
  break;
 }
 case 'reject':if(!s.offer||v!=null&&s.offer.id!==v)return false;discard(s);break;
 case 'backPlan':{
  if((!idle&&s.mode!=='move'&&s.mode!=='break')||s.offer||s.prompt||s.session.forced||!['direct','online','toward','rest'].includes(v))return false;
  if(v==='rest'){
   if(!idle||!act(s,'break',C.returnBreak))return false;
   s.afterBreak=true;break;
  }
  if(v!=='direct'&&(s.session.closed||!s.enabled.some(Boolean)))return false;
  s.homeOnline=v!=='direct';s.homeward=v==='toward';
  goHome(s);break;
 }
 case 'mealRest':
  if(!home||!D.living?.act(s,'living','homeMeal'))return false;
  s.thenRest=true;break;
 case 'return':
  if(s.mode==='delivery'){s.returnNext=!s.returnNext;if(s.returnNext)discard(s)}
  else if(idle||s.mode==='move'||s.mode==='break')goHome(s);
  else return false;break;
 case 'move':
  if(!idle||!integer(0,8)||s.loc===9*v+4)return false;
  discard(s);quietAdvice(s,35);s.mode='move';s.idleMin=0;s.steps=[{type:'move',ids:[],node:v*9+4}];break;
 case 'break':if(!idle||!activity(s,'break',v==null?C.break:integer(1,720)?v:C.break))return false;break;
 case 'nap':if(!idle||!integer(15,180)||!activity(s,'nap',v))return false;break;
 case 'sleep':if(!home||!integer(1,24)||!activity(s,'sleep',v*60))return false;break;
 case 'sleepMin':if(!home||!integer(1,1440)||!activity(s,'sleep',v))return false;break;
 case 'wait':if(!home||!integer(1,1440)||!activity(s,'wait',v))return false;break;
 case 'hobby':case 'rest':if(!home||!activity(s,a,C[a]))return false;break;
 case 'resume':if(!['wait','sleep','nap','hobby','break','rest'].includes(s.mode))return false;s.afterBreak=false;s.thenRest=false;wakeup(s);break;
 case 'gear':case 'vehicle':if(!L.buy(s,a,v))return false;break;
 case 'transfer':if(!L.transfer(s,v))return false;break;
 case 'benchmarks':if(!v||!['reserve','budget','hourly'].every(k=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<=1e8))return false;
  s.benchmarks={reserve:v.reserve,budget:v.budget,hourly:v.hourly};break;
 case 'goals':if(!Array.isArray(v)||v.length!==3||!v.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8))return false;s.goals=v.slice();break;
 case 'plan':if(!Array.isArray(v)||v.length!==7||!v.every(x=>['自由','朝','昼','夜','深夜','昼夜','休養'].includes(x)))return false;s.plan=v.slice();break;
 default:return false;
 }
 update(s);return true;
}
function wakeup(s){
 const actionId=D.living?.stop(s);
 const mode=s.mode;
 if(mode==='sleep'&&s.sleepRun>=L.cfg.mainSleep){
  s.dutyMin=0;s.breakMin=0;s.streakMin=0;s.warnLevel=0;s.warnAt=-1000;
 }
 if(mode==='sleep'||mode==='nap'){L.wake(s,actionId==='nap'?'nap':mode);D.special?.wake(s)}
 s.idleMin=0;
 s.breakStyle=-1;s.mode=s.session?'idle':'home';s.until=0;s.next=s.t+1;
 if(s.afterBreak){s.afterBreak=false;s.homeOnline=false;goHome(s);return}
 if(s.thenRest){s.thenRest=false;D.living.act(s,'living','rest');D.log(s,'食事を終えました。続けて自宅で休憩します。');return}
 D.log(s,(mode==='sleep'||mode==='nap'?'起床。':mode==='wait'?'指定時刻になりました。':'休憩を終えました。')+' 身体疲労 '+Math.round(s.body)+' / 精神疲労 '+Math.round(s.mind));
}
function generate(s){
 if(s.t<s.next||s.offer||s.prompt||s.returnNext)return;
 const j=s.job;
 if(!(online(s)||(j&&j.orders.length<C.maxOrders&&s.steps[0]?.remaining==null)))return;
 const o=M.generate(s,zone(s),j?.p??null,C.maxOrders-(j?.orders.length??0));
 if(!o)return;
 if(s.homeward&&s.mode==='return'){
  const proposal=T.plan(s,o.orders.map((x,i)=>({...x,id:i+1})));
  const remaining=T.path(s,proposal.steps.at(-1).node,C.home);
  if(remaining.km+C.nearerKm>T.home(s).km)return;
 }
 o.id=++s.seq;o.addon=!!j;o.during=s.mode;o.z=zone(s);
 o.orders.forEach(x=>x.id=++s.seq);
 // A deliberately longer route must never increase the company's fare.
 const r=T.plan(s,o.orders,'time');
 o.km=r.extraKm;o.eta=r.extraTime;o.routeEta=r.minutes;
 o.pay=Math.round(M.pay(s,o,o.km,o.eta)*(o.p===0?E().multiplier(s):1));
 o.expires=s.t+C.offerMinutes+(s.gear.includes(2)?C.phoneExtension:0);
 // Replays imported from 0.1–0.4 and the scripted 0.5 lessons keep their original opening day.
 if(!((s.market.legacyDemo||s.origin<=4)&&s.day===0))o.orders.forEach((x,i)=>M.prepare(s,x,i));
 arm(s,o);s.offer=o;L.offerMood?.(s,o);s.arrivals[o.p]=s.t;
 s.lastWait=s.idleMin;s.idleMin=0;
 s.inbox.unshift({id:o.id,p:o.p,t:s.t,pay:o.pay,n:o.orders.length,km:o.km,addon:o.addon,hot:M.value(s,o,r).hot,z:o.z,during:s.mode,result:'提示中',wait:s.lastWait});
 s.inbox.length=Math.min(s.inbox.length,32);
}
function credit(s,o,tip){
 const r=day(s),j=s.job,p=j.p,q=M.quests[s.quest];
 const pay=o.pay+tip;
 o.done=true;s.weekCounts[p]++;
 if(p===0)E().record(s,'done');
 const bonus=q&&p===0&&s.weekCounts[p]===q.count?q.bonus:0;
 if(bonus)emit(s,'questWin','GO週間クエスト達成　＋'+yen(bonus));
 if(bonus)D.log(s,'週間クエスト達成！ 特別報酬 ¥'+bonus.toLocaleString('ja-JP'),'good');
 const extra=o.specialBonus=D.special?.payout(s,o,p)??0;
 for(const x of [r,s.session,j])x.specialBonus=(x.specialBonus||0)+extra;
 for(const x of [r,s.session]){x.gross+=pay+bonus+extra;x.bonus+=bonus+extra;x.count++}
 j.earned+=pay;j.bonus+=bonus+extra;s.cash+=pay+bonus+extra;
 D.trips?.credit(s,o,tip);
 const z=D.nodes[M.stores[o.store].node].z;
 for(const x of [r.platforms[p],r.areas[z],r.hours[o.hour??Math.floor(s.minute/60)]]){
  x.gross+=pay;x.count++;
 }
 r.platforms[p].gross+=bonus+extra;
 for(const [i,n] of [1,7,28].entries()){
  const target=s.goals[i],first=s.history[Math.floor(s.day/n)*n];
  if(target&&!first.met[i]&&period(s,n)>=target){
   first.met[i]=true;j.goal=true;stampGoal(s,i,n,target);D.log(s,['日次','週間','月間'][i]+'の売上目標を達成！','good');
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
  policy:j.policy??s.routeMode,finalPolicy:s.routeMode,switched:!!j.switched,routeGain:j.routeGain||0,legacy:!!j.legacy,p:j.p,forced,km:Math.max(0,s.session.km-(j.startKm??s.session.km)),
  paid:j.earned+j.bonus,count:n,cancel:j.orders.length-n,estimate:j.initialEta+j.addedEta,delays:{...j.delays}});
 D.trips?.finish(s,j,s.trips[0]);
 s.trips.length=Math.min(s.trips.length,40);
}
function finish(s){
 const j=s.job,n=j.orders.filter(x=>x.done).length;
 if(n)L.reward(s,j.earned,n,j.bonus>0);
 archiveTrip(s);
 s.last={at:s.t,fuel:j.startFuel==null?null:s.session.fuel-j.startFuel,p:j.p,count:n,earned:j.earned,bonus:j.bonus,minutes:s.t-j.start,routeGain:j.routeGain||0,initialEta:j.initialEta,addedEta:j.addedEta,delays:j.delays,cancelled:j.cancelled};
 if(s.offer)noteOffer(s,s.offer,'受付終了');
 s.job=null;if(s.autoRoutes)s.routeMode="auto";s.mode='idle';s.idleMin=0;s.offer=null;s.next=s.t+1;
 s.reroute=null;
 if(s.returnNext)goHome(s);
 else if(s.again===2){
  s.again=0;s.lastAdvice=s.t;s.advice={t:s.t,kind:'again',text:'最後の1組が終わった。ここで帰る？　それとも、もう少し走ろうか。'};
  emit(s,'again',s.advice.text);D.log(s,s.advice.text);
 }
}
function completeStop(s){
 const b=s.steps.shift();
 if(b.type==='move'){
  if(s.mode==='return')end(s);
  else {s.mode='idle';s.next=s.t+1;D.log(s,D.zones[D.nodes[s.loc].z].name+'に到着。待機を再開します。')}
  return;
 }
 s.job.leg73=s.t;
 (s.job.done73??=[]).push({type:b.type,qty:b.ids.length,node:b.node,store:b.store,ids:b.ids.slice()});
 const items=s.job.orders.filter(o=>b.ids.includes(o.id));
 if(b.type==='pickup'){
  for(const o of items){o.picked=true;o.hour=Math.floor(s.minute/60)}
  const w=day(s).stores[b.store]??={wait:0,count:0};w.count++;w.wait+=b.spent;
  if(b.visit){
   const v=(s.visits??={})[b.store]??={n:0,total:0,zero:0,periods:{}};
   const mins=Math.max(0,b.spent-1),period=v.periods[b.visit.period]??={n:0,total:0};
   v.n++;v.total+=mins;v.zero+=+(mins===0);period.n++;period.total+=mins;
   s.lastShop={...b.visit,mins,finish:s.t};
  }
  D.log(s,M.stores[b.store].name+'で受取完了。調理待ち '+Math.max(0,b.spent-1)+'分。');
 }else for(const o of items)credit(s,o,b.tip||0);
 if(!s.steps.length)finish(s);
}
function midnight(s){
 const prev=day(s);s.day++;s.minute=0;
 if(s.day%7===0){
  const q=quest(s);s.weekCounts.fill(0);
  const msg='週の更新　'+(s.quest===-1?'前週は不参加。':'前週のGOは '+q.done+' / '+q.count+'件。'+(q.left?'未達で終了。':'達成済み。'))+'新しいコースを選べます。';
  D.log(s,msg);emit(s,'week',msg);
  if(s.managed){s.quest=-1;s.awaitQuest=true;s.explicitQuest=false}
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
 const z=zone(s);
 if(s.t%60===0){
  const q=quest(s);
  if(q.left&&[1440,360,60].includes(q.remaining))alert(s,'quest'+q.remaining,'週間クエスト期限まで残り'+q.remaining/60+'時間。あと'+q.left+'件で'+yen(q.bonus),'info',120);
 }
 if(!s.session)return;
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
 if(!s.ready||s.prompt)return false;
 if(s.reroute){T.choose?.(s,s.reroute,false);s.reroute=null}
 const r=day(s),q=s.session,b=s.steps[0],anchored=s.loc===b?.node&&!s.leg;
 const active=!!q&&!['break','nap'].includes(s.mode);
 if(anchored&&b.type!=='move'&&b.remaining==null){
  b.spent=0;
  E().arrive(s,b,s.job.orders.find(o=>o.id===b.ids[0]));
  if(s.prompt){discard(s);return true}
 }
 track(s);
 if(q?.idleSince!=null)r.wait73=(r.wait73||0)+1;
 if(b)b.from73??=s.t;
 const previousZ=zone(s),previousRain=s.rain;
 const pendingDelay=s.leg?.delay;
 const motion=b?T.moveMinute(s):null,km=motion?.km||0;
 if(motion&&!km&&s.leg&&!pendingDelay&&s.leg.reason){
  const reason=s.leg.reason,duration=s.leg.delay+1;
  if(duration>=2||reason==='踏切待ち')emit(s,'delay',(s.leg.road||'走行中')+' ・ '+reason+'で停車中');
 }
 if(s.leg&&motion){
  if(!km&&s.leg.reason){
   s.leg.held73=(s.leg.held73||0)+1;
   s.leg.last73=s.t+1;
  }
 }
 const body=s.body,mind=s.mind,fuel=r.costs.fuel;
 const mode=s.mode;
 updateDuty(s,active,mode);
 if(r.emptyKm!=null&&s.schedule&&D.living){
  if(active&&!s.job)r.emptyKm+=km;
  const plan=D.living.windowAt(s);
  if(plan.planned)r.planned++;
  if(active&&plan.fixed&&!plan.planned)r.unscheduled++;
  if(plan.fixed)r.tracked=true;else if(active)r.freePlan=true;
  r.target=s.goals[0];
 }
 if(mode==='wait')s.mode='home';
 L.tick(s,motion||{});s.mode=mode;
 D.trips?.tick(s,mode,b,motion);
 if(active){
  for(const x of [r,q]){x.work++;x.km+=km;x.bodyCost+=Math.max(s.body-body,0);x.mindCost+=Math.max(s.mind-mind,0)}
  q.fuel+=r.costs.fuel-fuel;
  for(const entry of [r.areas[zone(s)],r.hours[Math.floor(s.minute/60)],s.job&&r.platforms[s.job.p]]){
   if(entry){entry.minutes++;entry.km+=km}
  }
 }else if(!['sleep','nap'].includes(mode))r.free++;
 update(s);
 s.t++;if(++s.minute===1440)midnight(s);
 M.tick(s);D.special?.tick(s);
 if(b&&s.loc===b.node&&!s.leg){
  if(b.type==='move')completeStop(s);
  else if(anchored){
   b.spent++;
   if(b.spent>b.wait){
    const key=b.type==='pickup'?'調理待ち':'受け渡し';
    s.job.delays[key]=(s.job.delays[key]||0)+1;
   }
   if(--b.remaining<=0)completeStop(s);
   else if(b.type==='pickup')D.trips?.progress(s,b);
  }
 }
 if(s.until&&s.t>=s.until)wakeup(s);
 if(s.offer&&s.offer.expires<=s.t)discard(s,true);
 if(s.session&&s.mode!=='return'){
  const x=Math.max(s.body,s.sleepy);
  if(x>=100)goHome(s,true);
  else if(s.untilShort&&s.t>=s.untilShort){
   s.session.closed=true;
   if(s.job){s.returnNext=true;discard(s)}else goHome(s);
   s.untilShort=0;D.log(s,'短時間プラン終了。配達を終え次第、帰宅します。');
  }else if(!s.alerted&&x>=85){s.alerted=true;D.log(s,'疲労が限界に近づいています。休憩か帰宅を。','warn')}
 }
 if(s.mode==='return'&&s.session&&!s.session.forced&&Math.max(s.body,s.sleepy)>=100){
  s.session.forced=true;s.homeward=false;discard(s);
  alert(s,'forced','帰宅中に疲労限界。受信を停止し、そのまま自宅へ向かいます。','warn',0);
 }
 if((online(s)||s.mode==='delivery')&&!s.awaitQuest)generate(s);
 clockChange(s,previousRain);
 signals(s,previousZ,previousRain);
 flowTick(s,previousZ);track(s);
 update(s);return true;
}
function skip(s,maxMinutes=1440,stop=null){
 const mode=s.mode,start=s.t;
 if(!s.ready||s.offer||s.prompt)return 0;
 let i=0;
 while(i<maxMinutes&&s.mode===mode&&!s.prompt&&!s.offer){
  tick(s);i++;
  if(stop?stop(s):s.lastPulse?.interrupt&&s.lastPulse.t===s.t)break;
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
 const alt=s.reroute&&!compare?s.reroute.alternative:compare&&steps.length&&compare!==s.routeMode?(preview?T.plan(s,s.offer.orders,compare):T.itinerary(s,steps,compare)):null;
 return {t:s.t,weather:s.weather,wind:s.wind,leg:s.leg,pos,mode,selected,markets:D.zones.map(z=>M.read(s,z.id)),preview,minute:s.minute,rain:s.rain,vehicle:s.vehicle,
  routeMode:s.routeMode,steps,altRoute:alt?[pos,...alt.nodes.map(n=>D.nodes[n])]:[],route:steps.length?[pos,...trip.nodes.map(n=>D.nodes[n])]:[],stops:steps.map((b,i)=>({...D.nodes[b.node],type:b.type,number:i+1+(!preview&&s.job?(s.job.done73?.length||0):0)})),trip};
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
 scan(s);const oldVersion=s?.version;
 if(s?.version===1){s=migrate(s);s.origin=1}
 else if(s?.version===6){s={...s,version:C.version,origin:6}}
 else if(s?.version===5){s={...s,version:C.version,origin:5}}
 else if(s?.version===4){s={...s,version:C.version,origin:4}}
 else if(s?.version===3){s={morning:null,...s,version:C.version,origin:3}}
 else if(s?.version===2){s={...flowState(),...s,version:C.version,origin:2}}
 if(s?.origin&&s.job&&s.managed==null)s.managed=false;
 if(!obj(s)||s.version!==C.version||!int(s.day,0,C.maxSaveDays)||!int(s.minute,0,1439)||
    s.t!==1440*s.day+s.minute||!idx(s.loc,D.nodes)||!int(s.seed,0,0xffffffff)||!int(s.rng,0,0xffffffff))fail();
 if(s.benchmarks&&!['reserve','budget','hourly'].every(k=>int(s.benchmarks[k],0,1e8)))fail();
 if(Array.isArray(s.history)&&s.history.some(r=>r?.emptyKm!=null&&(!Number.isFinite(r.emptyKm)||r.emptyKm<0||!int(r.unscheduled,0,1440)||!int(r.planned,0,1440))))fail();
 if(oldVersion<6){
  Object.assign(s,{homeward:false,afterBreak:false,thenRest:false,autoRoutes:true});

  if(s.mode==='home'&&s.receipt?.t===s.t&&s.goals[0]>0&&day(s).gross>=s.goals[0]){s.ended=true;s.receipt.summary=homeIntent(s)}
 }
 if(oldVersion<5){
  s.moveOnline=s.mode!=='move';s.homeOnline=false;
  D.living?.migrate(s);D.special?.migrate(s);
 }
 if(s.homeward&&(s.mode!=='return'||!s.homeOnline||s.session?.forced)||s.afterBreak&&s.mode!=='break'||s.thenRest&&s.activity!=='homeMeal')fail();
 if(s.session?.backDay!=null&&(!int(s.session.backDay,0,s.day)||!int(s.session.backGoal,0,1e8)))fail();
 if(s.receipt?.rested!=null&&!bool(s.receipt.rested))fail();
 if(s.receipt?.summary){
  const x=s.receipt.summary;
  if(!bool(x.hit)||!bool(x.forced)||!int(x.day,0,s.day)||!nums(x,['target','gross','work','count']))fail();
 }
 if(!bool(s.moveOnline)||!bool(s.homeOnline))fail();
 // Scalar fields also include accumulated sleep pressure and fractional fuel costs.
 for(const [key,value] of Object.entries(create(s.seed))){
  if(!Object.hasOwn(s,key)||typeof value!=='object'&&typeof s[key]!==typeof value)fail();
 }
 if(![s.body,s.mind,s.motivation,s.sleepy,s.sat].every(x=>x>=0&&x<=100)||
    !list(s.owned,null,i=>idx(i,L.vehicles))||!s.owned.includes(s.vehicle)||
    !list(s.gear,null,i=>idx(i,L.gear))||!list(s.visited,null,i=>idx(i,D.zones))||
    (s.destination!=null&&!idx(s.destination,D.zones))||!list(s.enabled,4,bool)||!list(s.weekCounts,4,x=>int(x))||!int(s.quest,-1,M.quests.length-1)||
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
      h.day===i&&int(h.quest,-1,M.quests.length-1)&&list(h.met,3,bool)&&list(h.hours,24,group)&&
      list(h.areas,D.zones.length,group)&&list(h.platforms,M.platforms.length,group)&&
      nums(h.costs,['living','rent','fuel','repair','fun','buy'])&&obj(h.stores)&&
      Object.entries(h.stores).every(([k,v])=>idx(Number(k),M.stores)&&nums(v,['wait','count']))))fail();
 if(!Object.hasOwn(T.modes,s.routeMode)||!int(s.decisionSec,8,90)||!table(s.alerts)||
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
 const sight=x=>obj(x)&&idx(x.store,M.stores)&&int(x.level,0,3)&&int(x.time,0,s.t)&&text(x.period);
 if(s.observed!==undefined&&(!obj(s.observed)||!Object.entries(s.observed).every(([i,x])=>sight(x)&&String(x.store)===i)))fail();
 if(s.visits!==undefined&&(!obj(s.visits)||!Object.entries(s.visits).every(([i,x])=>M.stores[i]&&int(x?.n,1)&&int(x.total)&&int(x.zero,0,x.n)&&obj(x.periods)&&Object.values(x.periods).every(y=>int(y?.n,1)&&int(y.total)))))fail();
 if(s.lastShop!==undefined&&(!sight(s.lastShop)||!int(s.lastShop.finish,s.lastShop.time,s.t)||!int(s.lastShop.mins)))fail();
 if(s.steps.some(b=>b?.visit!==undefined&&(!sight(b.visit)||b.store!==b.visit.store)))fail();
 const seen=new Set();
 function batch(b,max){
  if(!obj(b)||!idx(b.p,M.platforms)||!s.enabled[b.p]||!list(b.orders)||!int(b.orders.length,1,max))fail();
  for(const x of b.orders){
   if(!obj(x)||!int(x.id,1,s.seq)||seen.has(x.id)||!idx(x.store,M.stores)||!idx(x.to,D.nodes)||!int(x.prep,1))fail();
   if(x.readyAt!==undefined&&(!int(x.startedAt,-60,s.t)||!int(x.orderedAt,-90,x.startedAt)||!int(x.recipeMin,1,90)||!int(x.readyAt,x.startedAt+x.recipeMin,x.startedAt+x.recipeMin+60)||!bool(x.redo)))fail();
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
     (j?j.p!==o.p||j.orders.length>=C.maxOrders||s.returnNext:!online(s)))fail();
 }
 if(![null,'reluctant','incident'].includes(s.prompt)||s.prompt==='reluctant'&&mode!=='home'||
    (s.prompt==='incident'?(!j||s.steps[0].type!=='pickup'||!s.steps[0].remaining||
      !obj(s.incident)||!text(s.incident.title)||!text(s.incident.text)):s.incident!==null))fail();
 // Exercise the same map read as a normal resume before returning ownership.

 const goalValid=e=>obj(e)&&e.type==='goal'&&int(e.t,0,s.t)&&text(e.text)&&nums(e.data,['index','target','gross','pct','work','duty','rate','body','mind','motivation','delta','sat'])&&text(e.data.name);
 if(s.morning&&(!nums(s.morning,['start','bedAt','wakeAt','sleep','free','meal','cost','body','mind','quality'])||s.morning.wakeAt>s.t))fail();
 if(!int(s.flowSeq)||!int(s.marketCoolZone,-1,8)||!int(s.marketCoolUntil)||!int(s.nextAdvice)||!finite(s.lastAdvice)||
    s.awaitQuest&&(s.quest!==-1||s.explicitQuest)||!s.ready&&(s.session||s.offer||s.job||s.prompt||!s.awaitQuest&&!s.explicitQuest))fail();

 if(!list(s.flow,null,e=>obj(e)&&int(e.id,1,s.flowSeq)&&int(e.t,0,s.t)&&text(e.text)&&text(e.type)&&(e.type!=='goal'||goalValid(e)))||s.flow.length>120||
    !int(s.again,0,2)||!int(s.breakStyle,-1,3)||!s.ready&&(!s.managed||mode!=='home')||
    s.advice&&(!text(s.advice.text)||!int(s.advice.t)||!['rest','home','again'].includes(s.advice.kind))||
    s.reroute&&(!j||!nums(s.reroute,['saved','extraKm'])||!text(s.reroute.reason)||!list(s.reroute.alternative?.nodes,null,n=>idx(n,D.nodes)))||
    s.receipt&&(!text(s.receipt.text)||!nums(s.receipt,['work','gross','t','net','rate','breaks','fees','count','sat','body','mind','week','weekGoal','today','target','todayWork','todayCount','free','todayCost'])||!text(s.receipt.carry))||
    s.latestGoal&&!goalValid(s.latestGoal))fail();
 if(D.special&&!D.special.valid(s)||D.living&&!D.living.valid(s)||D.trips&&!D.trips.valid(s))fail();
 D.special?.tidy(s);
 if(s.job&&!s.job.done73){
  const done=s.job.done73=[];
  const seen=new Set();
  for(const o of s.job.orders)if(!o.cancelled&&o.picked&&!seen.has(o.store)){
    seen.add(o.store);done.push({type:'pickup',qty:s.job.orders.filter(p=>p.picked&&p.store===o.store).length});
  }
  for(const o of s.job.orders)if(o.done)done.push({type:'drop',qty:1});
 }
 if(s.job&&!list(s.job.done73,null,x=>x&&['pickup','drop'].includes(x.type)&&int(x.qty,1,3)&&(x.node==null||idx(x.node,D.nodes))&&(x.store==null||idx(x.store,M.stores))&&(x.ids==null||list(x.ids,x.qty,id=>int(id,1)))))fail();
 if(s.session?.idleSince!=null&&!int(s.session.idleSince,0,s.t)||day(s).wait73!=null&&!int(day(s).wait73,0,day(s).work))fail();
 if(s.clock73&&(!int(s.clock73.start,0,s.t)||!['body','mind','hunger','sleepy'].every(k=>Number.isFinite(s.clock73[k]))))fail();
 if(!s.steps.every(b=>b.from73==null||int(b.from73,0,s.t))||s.leg?.held73!=null&&!int(s.leg.held73,0,999))fail();
 try{if(T.valid&&!T.valid(s))fail();view(s)}catch{fail()}
 return s;
}
// Use ordinary ticks during the jump. No implied food, rest or sleep.
function toPlan(s,quiet=false){
 if(!s.ready||s.session||s.job||s.prompt||s.offer||s.awaitQuest||!D.living)return null;
 const h=D.living.hint(s),target=h.agenda.next?.from??h.nextPeak;
 if(!target||target<=s.t||target>s.t+8*1440)return null;
 let reason='',seq=s.flowSeq;
 while(s.t<target){
  const rain=s.rain,hunger=s.hunger,drowsy=s.sleepy;
  if(!tick(s))break;
  if(s.awaitQuest){reason='週間の更新';break}
  if(s.t===target)break;
  const event=s.flow.find(x=>x.id>seq&&x.type==='newQuest');
  if(!quiet&&event)reason='臨時クエストの新着';
  else if(!quiet&&((rain===0)!==(s.rain===0)||s.rain===3&&rain!==3))reason='天候の変化';
  else if(hunger<80&&s.hunger>=80||drowsy<85&&s.sleepy>=85)reason='空腹・眠気に注意';
  if(reason)break;
  seq=s.flowSeq;
 }
 const reached=s.t===target;
 return {target,reached,reason:reached?(h.agenda.next?'稼働予定の時刻です':'次のピークです'):reason};
}
D.game={track,toPlan,homeIntent,zone,online,nightPlan,weatherChange,shifts,create,day,period,suggest,emit,act,tick,skip,view,encode,decode,quest,elapseOffer};
})();
