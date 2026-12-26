'use strict';
const assert=require('node:assert/strict');
const {click,save,env,elapse,get,getText,locals}=require('./controls')();
const D=env.DT,G=D.game,M=D.market;
function scene(id){click('open','scenes');click('try71',id)}
const snapshot=s=>{const x=JSON.parse(G.encode(s));delete x.appView;return JSON.stringify(x)};
scene('multi');
const ref=snapshot(save());
for(let n=0;n<4;n++){
 click('appView',n);const s=save();
 assert.equal(s.appView,n);assert.equal(snapshot(s),ref);
 const p=G.day(s).platforms[n];
 assert.ok(p.count>0);
 assert.ok(getText('apps72').includes('¥'+p.gross.toLocaleString('ja-JP')));
 click('open','partner');assert.ok(getText('mbody').includes(M.platforms[n].desc));
 click('close');assert.equal(snapshot(save()),ref);
}
click('platform',1);click('appView',1);click('open','settings');click('save',1);click('close');click('platform',1);
click('open','settings');click('load',1);assert.equal(save().enabled[1],false);assert.equal(save().appView,1);
const a=G.decode(ref),b=G.decode(ref);
for(let k=0;k<150;k++){
 b.appView=k%4;
 for(const s of [a,b]){
  if(s.offer)G.act(s,s.job?'reject':'accept',s.offer.id);
  if(s.prompt)G.act(s,'resolve','wait');
  if(s.reroute)G.act(s,'reroute','keep');
  G.tick(s);
 }
 assert.equal(snapshot(a),snapshot(b));
}
console.log('PASS   4 app accounts, toggle vs view, manual save, no simulation or RNG effect');
for(const [p,id] of ['go','back','flash','nex'].entries()){
 scene(id);const s=save(),o=s.offer;
 assert.equal(o.p,p);
 const html=get('bid').innerHTML;
 assert.ok(html.includes('identity'+p)&&html.includes('推定案件時給'));
 for(const action of ['accept','reject'])assert.ok(html.includes('data-act="'+action+'"'));
 click('appView',(p+1)%4);assert.equal(snapshot(s),snapshot(save()));
 click('reject');assert.equal(save().appView,(p+1)%4);
 scene(id);click('accept');assert.equal(save().appView,p);
 click('appView',(p+1)%4);const x=save();assert.equal(x.job.p,p);
 assert.equal(G.act(x,'platform',p),false);
 const f=JSON.parse(JSON.stringify(o));f.addon=true;f.p=(p+1)%4;f.orders=f.orders.slice(0,1);x.offer=f;
 assert.equal(G.act(x,'accept',f.id),false);
}
for(const n of [1,2]){
 scene('back');assert.equal(save().appView,0);
 click('speed',n);elapse(5000);click('appView',3);click('speed',0);
 assert.equal(save().offer.leftMs,15000);elapse(120000);assert.equal(save().offer.leftMs,15000);
 click('accept');assert.equal(save().job.p,1);
 for(let k=0;save().job&&k<25;k++){
  const s=save();if(s.reroute)click('reroute','keep');else if(s.offer){assert.equal(s.offer.p,1);click('reject')}
  else if(s.prompt)click('resolve','wait');else click('skip');
 }
 const s=save();assert.ok(!s.job&&G.online(s)&&s.enabled.every(Boolean));
}
console.log('PASS   background offers, reject/accept, exclusive assignment, waiting resumes, 1x/2x');
function replay(key,choice){
 scene(key);const x=save();assert.ok(x.reroute&&x.leg.wave);
 assert.match(getText('bid'),/〜/);
 click('reroute',choice);
 let re=0;
 for(let k=0;save().job&&k<25;k++){
   let s=save();
   if(s.reroute){
    if(s.reroute.retry){
      re++;assert.ok(s.t-x.t>=4);assert.match(getText('bid'),/再判断/);
      assert.equal(s.session.km,x.session.km);
      const copy=G.encode(s);click('open','settings');click('save',2);click('close');
      click('open','settings');click('load',2);assert.equal(G.encode(save()),copy);
    }
    click('reroute','keep');
   }else if(s.offer)click('reject');else if(s.prompt)click('resolve','wait');else click('skip');
 }
 assert.equal(save().job,null);
 return {minutes:save().t-x.t,re};
}
const short=replay('early','keep'),wide=replay('early','change'),long=replay('long','keep'),turn=replay('long','change');
assert.ok(short.minutes<wide.minutes&&long.minutes>turn.minutes&&long.re===1);
assert.deepEqual(replay('long','keep'),long);
console.log('PASS   traffic outcomes and replay',short,wide,long,turn);
scene('long');click('reroute','keep');click('skip');assert.ok(save().reroute.retry);
click('reroute','change');click('skip');assert.match(getText('bid'),/迂回先で渋滞が発生|迂回先でも混雑が発生/);
assert.ok(save().job.delays['渋滞']>=6);
while(save().job){
 const s=save();
 if(s.offer)click('reject');else if(s.prompt)click('resolve','wait');else if(s.reroute)click('reroute','keep');else click('skip');
}
assert.match(getText('bid'),/判断後 15分/);
const old=G.create(123);old.enabled[1]=false;
locals.set('tycoon.aonagi.07.auto',G.encode(old));click('open','settings');click('load','seven');
assert.equal(save().enabled[1],false);assert.equal(locals.get('tycoon.aonagi.07.auto'),G.encode(old));
console.log('PASS   0.7 automatic slot retained');
