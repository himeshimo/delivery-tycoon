
'use strict';
// A timing model with actual buttons from each release and a deterministic scheduler.
// Wall times are scripted decision delays, not measured human reactions.
const harness=require('./controls'),assert=require('node:assert/strict');
function run(version,n,tempo='normal'){
 const h=harness(false,{observe:true,version,tempo,fresh:true}),{env,get,click}=h;
 let elapsed=0,ordered=0,started=0,post=null,first=null,expired=0;
 let stops=0,checks=0,last=null;
 const waits=[],starts=[];
 const step=n=>{elapsed+=n;h.elapse(n)};
 const read=env.readState;
 const respond=(a,v)=>{for(let j=0;j<40;j++)step(50);click(a,v)};
 click('speed',n);click('depart');
 for(let i=0;i<36000;i++){
  const {s,speed}=read();
  if(s.mode==='home'&&!s.prompt)break;
  if(s.last&&last!==s.last){post=elapsed;last=s.last}
  if(s.offer){
   if(!s.offer.addon){
    if(first===null)first=elapsed;
    if(post!==null){waits.push(elapsed-post);post=null}
    starts.push(elapsed);ordered++;
   }
   checks++;if(!speed)stops++;
   const o=s.offer;
   respond(o.addon?'reject':'accept');
   if(!o.addon&&!s.job)expired++;
   continue;
  }
  if(s.prompt||s.reroute){
   stops++;checks++;
   if(s.reroute)respond('reroute','keep');
   else respond('resolve',s.prompt==='incident'?'wait':'push');
   continue;
  }
  if(s.mode==='idle'&&s.t>=1140){
   click('speed',0);if(version===6){click('open','returnPlan');respond('backPlan','direct')}else respond('return');continue;
  }
  if(!speed){stops++;respond('speed',n);continue}
  step(50);
 }
 const {s}=read();
 assert.equal(s.mode,'home');assert.ok(ordered>5);assert.equal(expired,0);
 const sorted=waits.slice().sort((a,b)=>a-b);
 return {version,n,km:+s.sessions.at(-1).km.toFixed(3),fuel:s.sessions.at(-1).fuel,body:+s.body.toFixed(5),mind:+s.mind.toFixed(5),tempo:version>=4?tempo:'original',ordered,checks,stops,expired,first,waits,median:sorted[Math.floor(sorted.length/2)],totalSec:elapsed/1000,gross:s.sessions.at(-1).gross,work:s.sessions.at(-1).work};
}
const out=[run(5,1),run(5,40),run(6,1),run(6,2)];
for(const pair of [[0,1],[2,3]])for(const field of ['gross','ordered','work','km','fuel','body','mind'])assert.equal(out[pair[0]][field],out[pair[1]][field]);
console.log(JSON.stringify({protocol:'Seed 77123, first Monday 11:00 to first idle at/after 19:00 then home. Speeds 1 and 40 (0.5), 1 and 2 (0.6), 50ms simulated steps, 2s per input. Take all regular, decline extra, wait, keep. Stops including incidents and reroute, excluding final home and running decision clocks. Waits from observed completion to next offer in ms including any pauses. No human measurement.',out},null,2));

