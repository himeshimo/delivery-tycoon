
'use strict';
(()=>{
 const D=globalThis.DT,{game:G}=D;
 D.missions=[
  {id:'A',title:'閑散時間のエリア攻略',desc:'15:08　夕凪台。静かな住宅街で待つ？ 近隣の受信率と移動時間を見比べよう。'},
  {id:'B',title:'雨の降り始め',desc:'16:29　桜凪町。再生すると空模様が変わる。単価と体調の両方に注目。'},
  {id:'C',title:'雨天の大当たり',desc:'18:20　雨の中、意欲34から出発。まず2組を受けてみよう。追加は見送り、調理は待機。'},
  {id:'D',title:'雨天の不発',desc:'15:09　夕凪台。雨なのに静かな午後。S で時間を送り、精神疲労と帰り道を確認。'},
  {id:'E',title:'目標達成と一日の終了',desc:'17:44　あと1分でお届け。S で日商目標に到達したら、帰宅して就寝時刻を選ぼう。'},
  {id:'F',title:'帰宅後の再出発',desc:'昼の短い稼働から帰宅。市場と体調を読み、もう一度出発するか、夕方まで休むか。'}
 ];
 // Only C begins with a reduced drive score. All weather, offers and subsequent decisions are ordinary.
 const entries={A:[6,900,7],B:[7,989,5],C:[114,1100,5],D:[74,900,7],E:[6,660,5,1064],F:[1,660,5,723]};
 D.mission=id=>{
  if(!Object.hasOwn(entries,id))throw Error('シナリオがありません');
  const [seed,at,z,until]=entries[id],s=G.create(seed);
  function act(a,v){if(!G.act(s,a,v))throw Error('再生できません '+id+' '+a)}
  function step(){if(!G.tick(s))throw Error('経過エラー '+id)}
  if(at>s.t){act('wait',at-s.t);while(s.t<at)step()}
  if(id==='C')s.motivation=34;
  act('depart',z);if(s.prompt)act('resolve','push');
  while(s.mode==='move'||s.t<until){
   if(s.prompt)act('resolve','wait');
   if(s.reroute)act('reroute','keep');
   if(s.offer)act(s.offer.addon?'reject':'accept',s.offer.id);
   step();
  }
  if(id==='F'){act('return');while(s.mode==='return')step()}
  return s;
 };
})();

