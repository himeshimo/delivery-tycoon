
'use strict';
(()=>{
 const D=globalThis.DT;
 // All lengths below are real milliseconds. No simulation state, clock or RNG.
 const presets={
  fast:{name:'テンポ',cap:40,entry:0,after:0,reject:0},
  normal:{name:'標準',cap:2,entry:1800,after:3500,reject:900},
  think:{name:'熟考',cap:.5,entry:3500,after:6000,reject:1800}
 };
 const importance={newQuest:2.8,questStart:2,questEnd:1.5,questDeadline:2.2,kitchen:2.4,forced:4,restriction:4,traffic:3,incident:3,goal:3,rain:2.9,cool:2,questWin:2,surge:2,fatigue:2,again:2,home:2,rest:2};
 const decisionMs=2700;
 function feed(){
  let pending=[],current=null;
  function sort(){pending.sort((a,b)=>b.priority-a.priority)}
  function choose(deciding){
   if(current&&((pending[0]?.priority||0)>current.priority||(deciding&&current.priority===1))){
    pending.push(current);current=null;sort();
   }
   if(!current&&pending.length&&(!deciding||pending[0].priority>1))current=pending.shift();
   return current;
  }
  function push(item){
   const priority=importance[item.kind]??1;
   if(priority===1&&item.kind)pending=pending.filter(n=>n.kind!==item.kind);
   pending.push({...item,priority,ms:item.kind==='goal'?5400:priority>1?4600:3600});
   sort();
   // Recent advisory messages supersede old observations. History remains intact.
   if(pending.length>10)pending=pending.filter((n,i)=>i<10||n.priority>1);
  }
  function tick(ms,deciding){
   if(current&&(current.ms-=ms)<=0)current=null;
   return choose(deciding);
  }
  function dismiss(kinds){
   pending=pending.filter(e=>!kinds.includes(e.kind));
   if(current&&kinds.includes(current.kind))current=null;
  }
  return {push,tick,dismiss,reset(){pending=[];current=null}};
 }
 D.rhythm={presets,decisionMs,importance,feed};
})();

