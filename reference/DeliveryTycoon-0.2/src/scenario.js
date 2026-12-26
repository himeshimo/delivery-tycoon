'use strict';
// Each branch is reached using the same actions and one-minute ticks as normal
// play. No event overrides, handcrafted offers or cash adjustments.
(() => {
 const D=globalThis.DT, G=D.game;
 function check(ok){
  if(!ok)throw Error('シナリオが現在の設定と一致しません。');
 }
 function nextOffer(s){
  const start=s.t;
  while(!s.offer&&!s.prompt&&s.t<start+90)G.tick(s);
  check(s.offer&&!s.prompt);
 }
 function start(seed,district,departure){
  const s=G.create(seed);
  check(G.act(s,'quest',0));
  if(departure>s.t){
   check(G.act(s,'wait',departure-s.t));
   while(s.t<departure)check(G.tick(s));
  }
  check(G.act(s,'depart',district));
  nextOffer(s);
  return s;
 }
 // ライブの夜。川見に向かう途中、さっきの店から折り返しの依頼が入る。
 D.liveShow=()=>{
  const s=start(114,6,18*60+10);
  check(G.act(s,'accept',s.offer.id));
  nextOffer(s);
  check(s.offer.addon&&s.offer.p===s.job?.p&&s.market.waves.some(w=>w.type==='live'&&w.z===6));
  return s;
 };
 // 生坂の踏切。短い道は二度線路を横切る。同額で別ルートを試せる。
 D.routeShow=()=>start(4150,4);
})();
