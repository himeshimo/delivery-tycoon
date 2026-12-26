
'use strict';
(()=>{
 const D=globalThis.DT,G=D.game;
 D.practiceList=[
  ['A','はじめての配達','通常速度で桜凪町から。受信したら A で受諾。配達後の内訳も確認。'],
  ['B','夕方の高単価タイム','2倍で都心へ移動中。好条件の依頼で予定を変える？'],
  ['C','昼と夜の二部制','起床から開始。昼の帰宅後に食事と休憩を取り、夕方もう一度街へ。'],
  ['D','雨の臨時クエスト','自宅で過ごす午後。新着を開いて、あと何件でいくらか確認。'],
  ['E','遠方から帰る','遠方の街で待機中。直帰、受信しながら帰宅、現地での休憩を比較。'],
  ['F','走行中の迂回','道路状況が変わる直前から。予測時間と経費の差を見て決めよう。']
 ].map(([id,title,desc])=>({id,title,desc}));
 D.practice=id=>{
  if(!D.practiceList.some(x=>x.id===id))throw Error('試遊を選択してください');
  if(id==='D')return D.mission('D');
  if(id==='B'||id==='F')return D.mission(id==='B'?'B':'G',true);
  const s=G.create(id==='E'?841:77123,true);
  function act(a,v){if(!G.act(s,a,v))throw Error(a)}
  act('style',id==='C'?1:6);act('quest',0);act('start');
  if(id==='C')return s;
  if(id==='E')act('moveOnline',false);
  act('depart',id==='E'?8:5);
  if(s.prompt)act('resolve','push');
  if(id==='E'){G.skip(s,180,()=>false);act('moveOnline',true)}
  return s;
 };
})();

