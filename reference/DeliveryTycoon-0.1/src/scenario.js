'use strict';
// A short reproducible branch point, reached entirely via normal player commands.
(() => {
 const D=globalThis.DT,G=D.game;
 D.liveShow=()=>{
  const s=G.create(77123);
  G.act(s,'quest',0);G.act(s,'wait',408);G.skip(s);
  G.act(s,'depart');G.skip(s);
  G.act(s,'accept',s.offer.id);G.skip(s);
  G.skip(s);G.act(s,'accept',s.offer.id);G.skip(s);
  if(!s.offer?.addon||s.offer.p!==s.job.p)throw Error('シナリオが現在の設定と一致しません。');
  return s;
 };
})();
