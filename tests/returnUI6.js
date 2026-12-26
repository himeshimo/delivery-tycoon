'use strict';
// Boundary rounding, two ready-to-play return states, UI restore and opt-out.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=require('./controls')(false,{observe:true,fresh:true}),{env,getText,locals,click}=h,G=env.DT.game;
const read=()=>env.readState().s;
const restore=s=>{locals.set('tycoon.aonagi.073.3',G.encode(s));click('open','settings');click('load',3)};
const branch=(file,ended)=>{
 const s=G.decode(fs.readFileSync(path.join(__dirname,'../examples/'+file+'.json'),'utf8'));
 restore(s);
 assert.equal(read().ended,ended);
 assert.equal(s.mode,'home');
 assert.equal(read().receipt.summary.hit,ended);
 const r=G.day(s),pct=Math.floor(100*r.gross/s.goals[0])+'%';
 assert.ok(getText('sales').includes(pct));
 assert.match(getText('bid'),ended?/目標達成.*稼働終了.*振り返り.*入浴.*就寝.*再出発/:/一時帰宅.*食事＋休憩.*仮眠.*再出発.*今日は終了/);
 click('open','recap');assert.ok(getText('mbody').includes(pct));click('close');
 click('endDay');assert.equal(read().ended,!ended);
 click('depart');if(read().prompt)click('resolve','push');
 assert.equal(read().ended,false);assert.equal(read().mode,'idle');
 assert.equal(G.day(read()).work,r.work);
 assert.equal(G.day(read()).gross,r.gross);assert.equal(read().cash,s.cash);
 assert.equal(read().sat,s.sat);
 assert.deepEqual(G.day(read()).met,r.met);
 return s;
};
const a=branch('Home-1408',false),b=branch('Home-1902',true);
assert.equal(a.receipt.summary.gross,4393);assert.equal(b.receipt.summary.gross,13749);
a.goals[0]=G.day(a).gross+1;restore(a);assert.match(getText('sales'),/99%.*あと ¥1/);assert.doesNotMatch(getText('sales'),/100%/);
console.log('PASS   1 yen short never reads 100%, dashboard, recap, voluntary close, real save examples and re-entry.');
