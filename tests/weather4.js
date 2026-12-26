
'use strict';
// Weather load, same 50cc, start, work and sleep. Waiting with all services disabled
// isolates exposure and accumulated burden from route and income differences.
const assert=require('node:assert/strict');
for(const n of ['base','market','life','traffic','events','special','living','trips','game','missions'])require('../src/'+n+'.js');
const D=globalThis.DT,{game:G,market:M,life:L}=D;
function state(s){
 return Object.fromEntries(['body','mind','motivation','debt','sleepy'].map(k=>[k,+s[k].toFixed(2)]));
}
function weather(rain,gear){
 const s=G.create(114);
 s.gear=gear;s.enabled.fill(false);
 M.weather(s,rain);
 const intent=L.departure(s).intention;
 // Equalize the departure roll before the exposure experiment.
 M.weather(s,0);s.gear=[];
 assert.ok(G.act(s,'depart'));
 if(s.prompt)assert.ok(G.act(s,'resolve','push'));
 M.weather(s,rain);s.gear=gear;
 const initial=state(s);
 for(let j=0;j<180;j++)assert.ok(G.tick(s));
 const after180=state(s);
 for(let j=180;j<460;j++)assert.ok(G.tick(s));
 assert.equal(s.mode,'idle');
 const end=state(s);
 assert.ok(G.act(s,'return'));assert.equal(s.mode,'home');
 assert.ok(G.act(s,'overnight',{bed:s.minute,wake:(s.minute+330)%1440}));
 return {rain,gear,intent:+intent.toFixed(2),initial,after180,end,afterSleep:state(s),cost:s.morning.cost};
}
function observe(mission){
 const s=G.decode(require('./archive')(mission)),initial=state(s),quotes=[];
 const start=s.t;
 while(s.t<start+(mission==='C'?40:20)){
  assert.ok(s.rain);
  if(s.offer){
   if(!s.offer.addon)quotes.push({pay:s.offer.pay,hot:M.value(s,s.offer).hot});
   assert.ok(G.act(s,s.offer.addon?'reject':'accept',s.offer.id));
  }
  if(s.prompt)assert.ok(G.act(s,'resolve','wait'));
  if(s.reroute)assert.ok(G.act(s,'reroute','keep'));
  assert.ok(G.tick(s));
 }
 return {mission,quotes,start,duration:s.t-start,initial,end:state(s),gross:s.session.gross};
}
const fixed=[weather(0,[]),weather(1,[]),weather(3,[]),weather(3,[1]),weather(3,[0,1])];
const [dry,light,storm,suit,both]=fixed;
assert.ok(dry.intent>light.intent&&light.intent>storm.intent&&storm.intent<suit.intent);
for(const k of ['body','mind']){
 assert.ok(storm.after180[k]>dry.after180[k]&&storm.after180[k]>suit.after180[k]&&suit.after180[k]>=both.after180[k]);
}
assert.ok(storm.end.motivation<dry.end.motivation&&storm.afterSleep.body>both.afterSleep.body);
const hot=observe('C'),quiet=observe('D');
assert.ok(hot.quotes.length===2&&hot.quotes.every(x=>x.hot)&&hot.initial.motivation<hot.end.motivation);
assert.ok(!quiet.quotes.length&&quiet.initial.mind<quiet.end.mind&&quiet.end.motivation<quiet.initial.motivation);
if(process.argv.includes('--json'))console.log(JSON.stringify({fixedMinutes:460,sleep:330,seed:114,fixed,hot,quiet},null,2));
else console.log('PASS   Fixed exposure, intention, recovery, rain gear, hot streak & quiet district');

