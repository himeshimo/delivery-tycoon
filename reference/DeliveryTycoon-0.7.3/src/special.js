
'use strict';
// Campaigns use the city seed, never the rider's random stream. All boundaries
// are absolute game minutes. A drop posted exactly at the end does not qualify.
(()=>{
 const D=globalThis.DT;
 const day=1440,history=32,reminder=30;
 const catalogue={
  rain:{p:0,title:'雨の日ボーナス',tiers:[[3,300],[6,800],[9,1500],[12,2400]],crowd:.38,rule:'雨の予報か降雨で開催。途中でやんでも終了時刻まで有効。'},
  lunch:{p:1,title:'ランチ便',tiers:[[2,230],[4,590]],crowd:.20},
  dinner:{p:1,title:'夕食ラッシュ',tiers:[[3,420],[6,1100]],crowd:.26,register:true},
  late:{p:2,title:'深夜チャレンジ',tiers:[[1,210],[3,810]],crowd:.16,register:true},
  weekend:{p:0,title:'週末の街巡り',tiers:[[8,700],[16,1800]],crowd:.15,register:true},
  local:{p:3,title:'地元の人気店',tiers:[[1,180],[3,780]],crowd:.29},
  rush:{p:1,title:'注文集中エリア',tiers:[[1,180],[3,770]],crowd:.27},
  supply:{p:0,title:'配達員急募',tiers:[[1,200],[3,680]],crowd:.32},
  expand:{p:3,title:'新エリア開拓',tiers:[[1,350],[3,1100]],crowd:.41},
  relay:{p:2,title:'地区をつなぐ便',tiers:[[1,200],[2,600]],crowd:.18,rule:'受取店舗の地区と配達先の地区が異なる注文が対象。'}
 };
 const yen=n=>'¥'+n.toLocaleString('ja-JP');
 const freshStats=()=>({announced:0,joined:0,completed:0,paid:0,byBrand:[0,0,0,0]});
 const init=s=>{
  if(s.special?.list?.length&&s.market)s.market.rev++;
  s.special={list:[],stats:freshStats(),unread:0,clock:-1,asleep:0,weeklyUntil:0,weeklyFresh:false};
 };
 const migrate=s=>{if(!s.special)init(s)};
 const area=q=>q.z===-1?'全市':D.zones[q.z].name;
 const max=q=>q.tiers.at(-1)[0];
 const next=q=>q.tiers.find(t=>t[0]>q.done);
 const running=(s,q)=>q.start<=s.t&&s.t<q.end;
 const eligible=(s,q)=>running(s,q)&&q.joined&&q.done<max(q);
 const state=(s,q)=>q.done>=max(q)?'達成':s.t>=q.end?'終了':s.t<q.start?'開催予定':'開催中';
 const hit=(q,o)=>{const z=D.market.stores[o?.store]?.z;return z!=null&&(q.z===-1||q.z===z)&&
   (q.kind!=='relay'||(D.nodes[o.to]&&z!==D.nodes[o.to].z))};
 const targets=(s,o,p)=>(s.special?.list||[]).filter(q=>q.p===p&&eligible(s,q)&&hit(q,o));
 const notice=(s,type,text,q)=>{
  const k=type==='questDeadline'?'warn':['newQuest','questWin'].includes(type)?'good':'info';
  D.log(s,text,k);
  if(s.mode==='sleep'||s.mode==='nap'){
   if(type==='newQuest')s.special.asleep++;
   return;
  }
  D.game.emit(s,type,text,{id:q?.id||0,p:q?.p??0});
 };
 const wake=s=>{
  const m=s.special;
  if(!m?.asleep)return;
  const text='睡眠中にクエストが'+m.asleep+'件発表されました。予定と締切を確認しよう。';
  D.log(s,text,'good');D.game.emit(s,'newQuest',text,{sleep:true,count:m.asleep});m.asleep=0;
 };
 // Repeatable day and platform rotation, independent from dispatch lottery.
 function chance(s,slot){
  let a=(s.market.seed^Math.imul(s.day+113,0x85ebca6b)^Math.imul(slot,0xc2b2ae35))>>>0;
  a=Math.imul(a^(a>>>16),0x7feb352d);
  a=Math.imul(a^(a>>>15),0x846ca68b);
  return ((a^(a>>>16))>>>0)/4294967296;
 }
 function issue(s,kind,start,end,z=-1){
  const m=s.special,d=catalogue[kind];
  if(m.list.some(q=>q.kind===kind&&(q.end>s.t||q.start===start)))return;
  const q={id:++m.stats.announced,kind,p:d.p,title:d.title,z,announced:s.t,start,end,
   tiers:d.tiers.map(t=>t.slice()),joined:!d.register,fresh:true,done:0,paid:0,ids:[]};
  if(q.joined)m.stats.joined++;
  m.list.unshift(q);m.unread++;
  if(m.list.length>history&&m.list.pop().fresh)m.unread--;
  const date=Math.floor(start/day)>s.day?'明日 ':'';
  notice(s,'newQuest',D.market.platforms[q.p].name+'　'+q.title+' ・ '+area(q)+'　'+date+D.clock(start)+'〜'+(Math.floor((end-1)/day)>Math.floor(start/day)?'翌':'')+D.clock(end)+'　'+q.tiers[0][0]+'件から、'+q.tiers.at(-1)[0]+'件で最大 '+yen(q.tiers.at(-1)[1])+(d.register?'。開始前に参加登録。':'。自動参加。'),q);
  s.market.rev++;
 }
 function announce(s){
  const t=s.t,m=s.minute,market=D.market,weekDay=s.day%7,st=s.special;
  // One meal rush on most days. Advance sign-up for dinner, automatic for lunch.
  if(m===675&&chance(s,1)<.43)issue(s,'lunch',t+30,t+165);
  if(m===900&&chance(s,1)>=.43&&chance(s,1)<.85)issue(s,'dinner',t+150,t+360);
  if(m===1200&&(weekDay===4||weekDay===5||chance(s,2)<.27))issue(s,'late',t+120,t+360);
  if(m===1020&&weekDay===4)issue(s,'weekend',t+900,t+3180);
  if(m===780&&chance(s,3)<.24)issue(s,'relay',t+60,t+300);
  if(m===600&&chance(s,4)<.38){
   const zones=D.zones.filter(x=>market.hasNex(s,x.id));
   if(zones.length)issue(s,'local',t+60,t+510,zones[Math.floor(chance(s,5)*zones.length)].id);
  }
  // A rollout refers to the area that becomes eligible on the next Monday.
  if(m===1140&&weekDay===6){
   const upcoming=D.zones.filter(x=>!market.hasNex(s,x.id)&&market.hasNex({day:s.day+1},x.id));
   if(upcoming.length)issue(s,'expand',t+840,t+1560,upcoming[0].id);
  }
  if(m===1260&&weekDay===6){
   st.weeklyUntil=t+180;st.weeklyFresh=true;st.unread++;
   notice(s,'newQuest','GO EATS　月曜0時に週間クエストを更新。来週の件数を考えよう。');
  }
  if(m===0&&weekDay===0&&st.weeklyFresh){st.weeklyFresh=false;st.unread--}
  // One weather call per civil day. The fixed time window is honored even if the forecast changes.
  if(m%15===0&&!st.list.some(q=>q.kind==='rain'&&(q.announced>=t-m||q.end>t-360))){
   const lead=s.rain?15:45;
   if(s.rain||market.forecast(s,lead).includes('雨'))issue(s,'rain',t+lead,t+lead+240);
  }
  // City disruptions may create a short call. A separate deadline never reveals the wave's end.
  if(!s.market.waves.length)return;
  const wave=s.market.waves.find(w=>w.start===t&&['rush','shortage'].includes(w.type));
  if(!wave||chance(s,t+42)>.4||st.list.some(q=>['rush','supply'].includes(q.kind)&&q.announced>=t-m))return;
  issue(s,wave.type==='rush'?'rush':'supply',t+10,t+130,wave.z);
 }
 function tidy(s){
  const st=s.special;if(!st)return;
  for(const q of st.list)if(q.fresh&&(q.end<=s.t||q.done>=max(q)))q.fresh=false;
  if(st.weeklyUntil<=s.t)st.weeklyFresh=false;
  st.unread=st.list.filter(q=>q.fresh).length+Number(st.weeklyFresh);
 }
 function tick(s){
  if(!s.special)init(s);
  const st=s.special;
  if(st.clock===s.t)return;
  st.clock=s.t;
  if(s.minute%15===0||s.market.waves.length)announce(s);
  for(const q of st.list){
   if(s.t-q.announced>day*3)break;
   const heading=D.market.platforms[q.p].name+'　'+q.title;
   if(q.start===s.t){
    s.market.rev++;
    notice(s,'questStart',heading+'が開始。'+(q.joined?area(q)+'の店舗からの配達が対象。':'事前登録なし。競合の増加に注意。'),q);
   }
   if(q.end-s.t===reminder&&q.joined&&next(q)){
    const [goal,reward]=next(q);
    notice(s,'questDeadline',heading+'　残り'+reminder+'分。あと'+(goal-q.done)+'件で＋'+yen(reward-q.paid)+'。',q);
   }
   if(q.end===s.t){
    if(q.fresh){q.fresh=false;st.unread--}
    s.market.rev++;
    notice(s,'questEnd',heading+'が終了。'+(q.joined?q.done+'件 ・ 獲得 '+yen(q.paid):'未参加。'),q);
   }
  }
 }
 // Competitors react independently of the player's choice or completion.
 function pressure(s,z){
  const out=[0,0,0,0];if(!s.special)return out;
  for(const q of s.special.list){
   if(s.t-q.announced>day*3)break;
   if(!running(s,q)||(q.z!==-1&&q.z!==z))continue;
   if(q.p===3&&!D.market.hasNex(s,z))continue;
   const response=.75+chance(s,q.start+301)*.55;
   out[q.p]=Math.min(.9,out[q.p]+catalogue[q.kind].crowd*response);
  }
  return out;
 }
 function act(s,key,v){
  if(key!=='specialJoin'&&key!=='specialRead')return null;
  const m=s.special;
  if(!m)return false;
  if(key==='specialRead'){
   for(const q of m.list)q.fresh=false;
   m.unread=0;m.weeklyFresh=false;
   return true;
  }
  const q=m.list.find(x=>x.id===Number(v));
  if(!q||q.joined||s.t>=q.start)return false;
  q.joined=true;m.stats.joined++;
  if(q.fresh){q.fresh=false;m.unread--}
  D.log(s,q.title+'に登録。'+D.clock(q.start)+'開始。','good');
  return true;
 }
 function payout(s,order,p){
  if(!order.done||order.cancelled||!Number.isSafeInteger(order.id)||order.id<=0||order.special!=null)return 0;
  order.special=[];
  let amount=0;
  for(const q of targets(s,order,p)){
   if(q.ids.includes(order.id))continue;
   const [count,accumulated]=next(q);
   q.ids.push(order.id);q.done++;
   const bonus=q.done===count?accumulated-q.paid:0;
   if(bonus){
    amount+=bonus;q.paid+=bonus;s.special.stats.paid+=bonus;s.special.stats.byBrand[p]+=bonus;
    if(q.done===max(q)){s.special.stats.completed++;if(q.fresh){q.fresh=false;s.special.unread--}}
    notice(s,'questWin',q.title+'　'+count+'件達成！ ＋'+yen(bonus)+'（累計 '+yen(q.paid)+'）',q);
   }
   order.special.push({id:q.id,p,title:q.title,done:q.done,target:count,bonus,paid:q.paid});
  }
  return amount;
 }
 function summary(s){
  const st=s.special,list=st?.list||[];
  const active=list.filter(q=>eligible(s,q)).sort((a,b)=>a.end-b.end);
  const future=list.filter(q=>s.t<q.start).sort((a,b)=>a.start-b.start);
  const first=list.find(q=>q.fresh&&q.announced+12>=s.t&&q.start>s.t)||future.find(q=>!q.joined&&q.start-s.t<=45)||active[0]||future[0];
  const weekly=!!st?.weeklyFresh;
  const left=first?first.end-s.t:0,remaining=left<60?left+'分':Math.floor(left/60)+'時間'+(left%60?left%60+'分':'');
  const text=!first?(weekly?'月曜0時に週間更新':st?.unread?'過去の募集を確認':'新しい募集を待とう'):s.t<first.start?(first.joined?'開始 ':'登録期限 ')+(Math.floor(first.start/day)>s.day?'明日 ':'')+D.clock(first.start):
   'あと'+(next(first)[0]-first.done)+'件で＋'+yen(next(first)[1]-first.paid)+' ・ 残り'+remaining;
  return {unread:st?.unread||0,active:active.length,upcoming:future.length,title:first?.title||(weekly?'週間予告':''),p:first?.p??(weekly?0:null),end:first?.end??null,text};
 }
 function valid(s){
  const st=s.special,m=st?.stats,int=(k,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(k)&&k>=min&&k<=max;
  if(!st||!m||!['announced','joined','completed','paid'].every(k=>int(m[k]))||m.joined>m.announced||m.completed>m.joined||
   !Array.isArray(m.byBrand)||m.byBrand.length!==4||!m.byBrand.every(x=>int(x))||m.byBrand.reduce((a,b)=>a+b,0)!==m.paid||
   !int(st.clock,-1)||!int(st.asleep)||!int(st.unread)||!int(st.weeklyUntil)||typeof st.weeklyFresh!=='boolean'||
   !Array.isArray(st.list)||st.list.length!==Math.min(history,m.announced)||st.list.filter(q=>q?.fresh).length+Number(st.weeklyFresh)!==st.unread)return false;
  return st.list.every((q,i)=>{
   if(!q||!Object.hasOwn(catalogue,q.kind))return false;
   const d=catalogue[q.kind],local=['rush','supply','local','expand'].includes(q.kind);
   if(q.p!==d.p||q.title!==d.title||q.id!==m.announced-i||typeof q.fresh!=='boolean'||typeof q.joined!=='boolean'||
     !int(q.z,local?0:-1,local?8:-1)||!int(q.announced)||!int(q.start,q.announced+1)||!int(q.end,q.start+1,q.announced+day*3)||
     !Array.isArray(q.tiers)||q.tiers.length!==d.tiers.length||!q.tiers.every((row,k)=>Array.isArray(row)&&row.length===2&&row[0]===d.tiers[k][0]&&row[1]===d.tiers[k][1])||
     !int(q.done,0,max(q))||!Array.isArray(q.ids)||q.ids.length!==q.done||!q.ids.every(id=>int(id,1))||new Set(q.ids).size!==q.done||
     (!q.joined&&(!d.register||q.done)))return false;
   return q.paid===(q.tiers.filter(([n])=>n<=q.done).at(-1)?.[1]||0);
  });
 }
 D.special={tidy,init,migrate,tick,wake,act,pressure,payout,targets,valid,summary,area,state,eligible,next,running,catalogue};
})();

