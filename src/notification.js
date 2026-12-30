'use strict';
(()=>{
 const D=globalThis.DT;
 const timing={enter:300,hold:6000,exit:300,gap:500,ttl:45000,gameTTL:45,limit:6};
 const allowed=new Set(['newQuest','questStart','questDeadline','questEnd','quest','questWin','goal','surge','cool','rain','phase','restriction','congestion','forced','fatigue','rest','far','home','demand','schedule','hunger']);
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 function queue(){
  let active=null,pending=[],age=0,gap=0,clock=0,seen=new Map();
  const stale=(x,t)=>clock-x.at>timing.ttl||t-x.t>timing.gameTTL||x.expires!=null&&t>=x.expires;
  function push(item,t){
   if(!allowed.has(item.kind)||stale({...item,at:clock},t))return;
   const contentKey=item.kind+'|'+item.source+'|'+item.text,key=item.key||contentKey;
   if([key,contentKey].some(k=>seen.has(k)&&clock-seen.get(k)<timing.ttl))return;
   seen.set(key,clock);seen.set(contentKey,clock);
   const group=item.group||key;
   // New observations replace only queued, similar observations, never interrupt the card.
   pending=pending.filter(x=>x.group!==group&&!stale(x,t));
   if(pending.length>=timing.limit)pending.shift();
   pending.push({...item,key,group,at:clock});
  }
  function tick(ms,t){
   clock+=Math.max(0,ms);
   for(const [k,v] of seen)if(clock-v>=timing.ttl)seen.delete(k);
   pending=pending.filter(x=>!stale(x,t));
   if(active){
    age+=ms;
    if(age>=timing.enter+timing.hold+timing.exit){gap=Math.max(0,timing.gap-(age-timing.enter-timing.hold-timing.exit));active=null;age=0;return {item:null,phase:'gap'}}
    return {item:active,phase:age<timing.enter?'enter':age<timing.enter+timing.hold?'hold':'exit'};
   }
   gap=Math.max(0,gap-ms);
   if(gap===0&&pending.length){active=pending.shift();age=0;return {item:active,phase:'enter'}}
   return {item:null,phase:'gap'};
  }
  return {push,tick,reset(){active=null;pending=[];age=gap=clock=0;seen.clear()},pending:()=>pending.length};
 }
 D.notification={timing,queue,allowed,esc};
})();
