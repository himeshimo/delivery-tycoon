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
function create(seed=C.seed){
 seed=Number(seed)>>>0;
 const s={version:C.version,seed,rng:seed,day:0,t:660,minute:660,loc:C.home,logs:[],enabled:[true,true,true,true],
  weekCounts:[0,0,0,0],quest:1,goals:C.goals.slice(),plan:['自由','自由','自由','自由','自由','自由','自由'],
  history:[],sessions:[],session:null,mode:'home',prompt:null,incident:null,offer:null,job:null,seq:0,
  steps:[],leg:null,until:0,untilShort:0,returnNext:false,alerted:false,next:0,visited:[5],last:null,destination:null};
 L.init(s);s.history.push(record(s));M.init(s);E().init(s);
 D.log(s,'桜町で新生活。原付を受け取り、4社に登録しました。','good');
 return s;
}
function begin(s,choice){
 L.start(s,choice);
 s.session={start:s.t,end:null,gross:0,work:0,count:0,km:0,fuel:0,bonus:0,mindCost:0,bodyCost:0};
 s.mode='idle';s.next=s.t+1;s.alerted=false;s.returnNext=false;
 s.untilShort=choice==='short'?s.t+C.shortShift:0;
 if(s.destination!=null&&s.loc!==s.destination*9+4){
  s.mode='move';s.steps=[{type:'move',ids:[],node:s.destination*9+4}];
 }
 s.destination=null;
}
function end(s){
 const q=s.session;q.end=s.t;s.sessions.push(q);s.session=null;
 s.mode='home';s.until=0;s.untilShort=0;s.returnNext=false;s.alerted=false;s.steps=[];s.leg=null;s.loc=C.home;
 D.log(s,'帰宅。今回 '+q.count+'件・売上 ¥'+q.gross.toLocaleString('ja-JP')+'・稼働 '+q.work+'分','good');
}
function discard(s,expired=false){
 if(!s.offer)return;
 if(s.offer.p===0)E().record(s,'reject');
 if(expired)D.log(s,M.platforms[s.offer.p].name+' のオファーは期限切れ。');
 s.offer=null;s.next=s.t+1;
}
function goHome(s,forced=false){
 if(s.mode==='nap')L.wake(s,'nap');
 s.until=0;s.untilShort=0;discard(s);
 if(forced){
  if(s.job?.p===0)E().record(s,'cancel',s.job.orders.filter(x=>!x.done&&!x.cancelled).length);
  s.job=null;s.prompt=null;s.incident=null;
  D.log(s,'疲労限界。受注を停止し、自動で帰宅します。未完了分は精算対象外。','warn');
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
   E().resolve(s,v);
   if(v==='cancel'){
    const ids=s.steps[0].ids;
    for(const o of s.job.orders)if(ids.includes(o.id))o.cancelled=true;
    s.steps=s.steps.filter(x=>!x.ids.some(id=>ids.includes(id)));
    if(s.job.p===0)E().record(s,'cancel',ids.length);
    if(!s.steps.length)finish(s);
   }
  }else return false;break;
 case 'platform':
  if(s.job||!integer(0,3))return false;
  if(s.offer?.p===v)discard(s);s.enabled[v]=!s.enabled[v];s.market.rev++;break;
 case 'quest':
  if(!integer(0,M.quests.length-1)||s.weekCounts[0]||s.job?.p===0)return false;
  s.quest=v;break;
 case 'accept':{
  const o=s.offer;
  if(!o||o.id!==v||o.expires<=s.t||!s.enabled[o.p]||!o.orders.length)return false;
  if(s.job){
   if(s.mode!=='delivery'||!o.addon||o.p!==s.job.p||s.returnNext||o.orders.length!==1||s.job.orders.length>=C.maxOrders)return false;
  }else if(!idle||o.addon||o.orders.length>C.maxOrders)return false;
  const route=T.plan(s,o.orders);
  if(!s.job)s.job={p:o.p,orders:[],start:s.t,earned:0,total:0,bonus:0,goal:false};
  let left=o.pay;
  o.orders.forEach((x,i)=>{
   const pay=i===o.orders.length-1?left:Math.floor(o.pay/o.orders.length);left-=pay;
   s.job.orders.push({...x,pay,done:false,cancelled:false});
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
  discard(s);s.mode='move';s.steps=[{type:'move',ids:[],node:v*9+4}];break;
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
 if(mode==='sleep'||mode==='nap')L.wake(s,mode);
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
 const r=T.plan(s,o.orders);
 o.km=r.extraKm;o.eta=r.extraTime;o.routeEta=r.minutes;
 o.pay=Math.round(M.pay(s,o,o.km,o.eta)*(o.p===0?E().multiplier(s):1));
 o.expires=s.t+C.offerMinutes+(s.gear.includes(2)?C.phoneExtension:0);
 s.offer=o;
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
function finish(s){
 const j=s.job,n=j.orders.filter(x=>x.done).length;
 if(n)L.reward(s,j.earned,n,j.goal||j.bonus>0);
 s.last={at:s.t,p:j.p,count:n,earned:j.earned,bonus:j.bonus,minutes:s.t-j.start};
 s.job=null;s.mode='idle';s.offer=null;s.next=s.t+1;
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
 if(s.day%7===0){s.weekCounts.fill(0);D.log(s,'新しい週。GO EATS のコースを選び直せます。')}
 s.history.push(record(s));L.daily(s,prev);E().daily(s);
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
 const motion=b?T.moveMinute(s):null,km=motion?.km||0;
 const body=s.body,mind=s.mind,fuel=r.costs.fuel;
 const mode=s.mode;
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
  else if(anchored){b.spent++;if(--b.remaining<=0)completeStop(s)}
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
 update(s);return true;
}
function skip(s,maxMinutes=1440){
 const mode=s.mode;
 if(s.offer||s.prompt)return 0;
 let i=0;
 while(i<maxMinutes&&s.mode===mode&&!s.prompt&&!s.offer){
  tick(s);i++;
  if(mode==='idle'&&(!s.enabled.some(Boolean)||i>=120))break;
 }
 return i;
}
function view(s,selected=null,mode='demand'){
 const pos=T.position(s),preview=!!s.offer,steps=preview?T.plan(s,s.offer.orders).steps:s.steps;
 const trip=steps.length?T.itinerary(s,steps):{nodes:[],minutes:0,km:0};
 return {pos,mode,selected,markets:D.zones.map(z=>M.read(s,z.id)),preview,minute:s.minute,rain:s.rain,vehicle:s.vehicle,
  route:steps.length?[pos,...trip.nodes.map(n=>D.nodes[n])]:[],stops:steps.map(b=>({...D.nodes[b.node],type:b.type})),trip};
}
function encode(s){return JSON.stringify(s)}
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
 const s=JSON.parse(str);
 scan(s);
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
  if(!nums(j,['start','earned','total','bonus'])||!bool(j.goal))fail();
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
  if(!int(o.id,1,s.seq)||!int(o.expires,s.t+1)||!nums(o,['km','eta','routeEta','pay'])||o.addon!==!!j||
     (j?j.p!==o.p||j.orders.length>=C.maxOrders||s.returnNext:mode!=='idle'))fail();
 }
 if(![null,'reluctant','incident'].includes(s.prompt)||s.prompt==='reluctant'&&mode!=='home'||
    (s.prompt==='incident'?(!j||s.steps[0].type!=='pickup'||!s.steps[0].remaining||
      !obj(s.incident)||!text(s.incident.title)||!text(s.incident.text)):s.incident!==null))fail();
 // Exercise the same map read as a normal resume before returning ownership.
 try{view(s)}catch{fail()}
 return s;
}
D.game={create,day,period,act,tick,skip,view,encode,decode};
})();
