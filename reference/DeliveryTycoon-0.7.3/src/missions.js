
'use strict';
(()=>{
 const D=globalThis.DT,{game:G}=D;
 D.missions=[
  {id:'A',title:'近隣エリア攻略',desc:'11:01　桜凪町 → 川見。短距離で川沿いへ抜けるか、ここで次を待つか。降りた先の受信率にも注目。'},
  {id:'B',title:'移動中の高単価案件',desc:'18:34　潮路中央へ向かう途中、風待丘行きの依頼が届いた。A で予定変更、R で都心へ。'},
  {id:'C',title:'昼・午後・夜の4社比較',desc:'11:02　昼の DELIPORT を起点に「配達アプリ」で切り替えよう。午後と夜にも同じ地区をチェック。'},
  {id:'D',title:'自宅に届く雨クエスト',desc:'15:44　自宅の自由時間。1倍で再生して、臨時クエストの新着を開こう。出発を早める？'},
  {id:'E',title:'昼と夜の二部制',desc:'昼の稼働から帰宅。家で食事と休養を取り、夕方に再出発しよう。終了を選んでも再出発は自由。'},
  {id:'F',title:'長引く調理待ち',desc:'11:49　同じ店で2件待ち。当初の目安を過ぎて1件だけ完成。問い合わせるか、一部を取り消すか。'},
  {id:'G',title:'迂回の結果を比べる',desc:'11:59　前方の渋滞。経路を決め、配達後の「内訳を見る」で時間と経費を確認。もう一方も試そう。'},
  {id:'H',title:'空腹と稼働継続',desc:'19:15　川見の単価は上昇中。昼から走って空腹に。今のうちに何か食べる？'}
 ];
 // Only replay ordinary player inputs and simulation ticks up to a decision.
 const entries={A:[3,660,5,661],B:[98,1110,3,1114],C:[10,660,5,662],D:[7,944],E:[1,660,5,840],F:[1,660,5,709],G:[6,660,5,719],H:[1,660,5,1155]};
 D.mission=(id,approach=false)=>{
  if(!Object.hasOwn(entries,id))throw Error('シナリオがありません');
  const [seed,at,z,until]=entries[id],s=G.create(seed);s.market.legacyDemo=true;
  function act(a,v){if(!G.act(s,a,v))throw Error('再生できません '+id+' '+a)}
  function step(){if(!G.tick(s)||s.t>1400)throw Error('経過エラー '+id)}
  if(id==='E'||id==='D')act('style',1);
  if(at>s.t){act('wait',at-s.t);while(s.t<at)step()}
  if(id==='D'){act('living','free');return s}
  act('depart',z);if(s.prompt)act('resolve','push');
  while(s.t<until-(approach?1:0)||id==='E'&&s.job){
   if(s.prompt)act('resolve','wait');
   if(s.reroute)act('reroute','keep');
   if(s.offer)act(s.offer.addon?'reject':'accept',s.offer.id);
   step();
  }
  if(id==='E'){if(s.offer)act('reject',s.offer.id);act('return');while(s.mode==='return')step()}
  if(id==='F')act('kitchen','review');
  return s;
 };
})();

