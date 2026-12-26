'use strict';
// Replay normal actions and one-minute ticks. No custom payouts, scripted
// offers, traffic, market shocks, fatigue adjustments or future overrides.
(() => {
 const D=globalThis.DT, G=D.game;
 function check(ok){
  if(!ok)throw Error('シナリオが現在の設定と一致しません。');
 }
 function nextOffer(s){
  const start=s.t;
  while(!s.offer&&!s.prompt&&s.t<start+90)check(G.tick(s));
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
  const s=start(114,6,18*60+12);
  check(G.act(s,'accept',s.offer.id));
  nextOffer(s);
  check(s.offer.addon&&s.offer.p===s.job?.p&&s.market.waves.some(w=>w.type==='live'&&w.z===6));
  return s;
 };
 // 生坂の踏切。短い道は二度線路を横切る。同額で別ルートを試せる。
 D.routeShow=()=>start(4150,4);

 // Only the preceding shift is replayed. On opening a scene the player is
 // free to change routes, turn apps off or leave immediately.
 D.scenes=[
  {id:'A',title:'夕暮れの帰宅ラッシュ',desc:'17:57　新川中央。受取後、前方に渋滞。短い道を進むか、遠回りで早く着くか。'},
  {id:'B',title:'目標達成後の高騰',desc:'18:51　新川中央。今日の目標を達成。今帰るか、高単価を狙ってもう一件走るか。'},
  {id:'C',title:'渋い一日',desc:'19:53　遠野市。約9時間走って目標に届かない。帰路の体力を残せそうだろうか。'},
  {id:'D',title:'市場の終息',desc:'21:35　川見。夜の波が引いてきた。ここで待つか、移動するか、休むか、帰るか。'},
  {id:'E',title:'疲労と休憩',desc:'18:43　桜町。長時間の稼働で集中力が落ちてきた。高騰中に休憩を取るならいつか。'}
 ];
 const playback={
  // Seed, starting district, departure minute, decision minute, route preference.
  A:[65,6,1050,1077,'distance'],
  B:[141,5,660,1131],
  C:[94,0,660,1193],
  D:[39,6,1120,1295],
  E:[58,5,660,1123]
 };
 D.scene=id=>{
  if(!Object.hasOwn(playback,id))throw Error('不明な試遊シナリオです。');
  const [seed,z,startAt,until,route]=playback[id];
  const s=G.create(seed);
  if(startAt>s.t){
   check(G.act(s,'wait',startAt-s.t));
   while(s.t<startAt)check(G.tick(s));
  }
  if(route)check(G.act(s,'route',route));
  check(G.act(s,'depart',z));
  if(s.prompt==='reluctant')check(G.act(s,'resolve','push'));
  while(s.t<until){
   if(s.prompt==='incident')check(G.act(s,'resolve','wait'));
   if(s.reroute)check(G.act(s,'reroute','keep'));
   if(s.offer)check(G.act(s,s.offer.addon?'reject':'accept',s.offer.id));
   check(G.tick(s));
  }
  // B only: show the normal home suggestion at the goal even if another
  // suggestion was shown recently. No effect on subsequent offer generation.
  if(id==='B')G.suggest(s,true);
  check(s.session&&!s.offer&&!s.prompt&&!s.reroute);
  check(id==='A'?s.mode==='delivery':s.mode==='idle');
  return s;
 };
})();
