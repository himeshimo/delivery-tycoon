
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


(()=>{
 const D=globalThis.DT,G=D.game;
 D.trials=[
 ['A','好調日の短時間稼働','18:10　桜凪町。高効率の依頼をつないで日商6,000円に挑む。'],
 ['B','不調日の撤退判断','16:40　待機を続けるか、駅前へ移るか。夜を待つ手も。'],
 ['C','夕方・夜型の一日','10:30　自由時間から16:30の予定まで。途中の募集で予定を変える？'],
 ['D','オフピークの配達','15:00　店への移動中に調理が進む。受取と実績を確認。'],
 ['E','昼と夜の二部制','昼の部を終えて一時帰宅。食事と休憩から17:30の再出発へ。'],
 ['F','通知と2倍速','達成まであと少し。精算後も時計は動き、次の受信で判断できる。'],
 ['G','雨の募集はあと42分','追加額と累計を比較。完了が締切に間に合いそうな依頼を探す。'],
 ['H','週間の戦略','月曜の起床から。日商と週75,000円のどちらを優先する？'],
 ['I','40日目の家計簿','実際の自動試遊の記録。資産・収支で基準を変更し、分析で得意な街を探す。']
 ];
 D.trial=id=>{
  if(!D.trials.some(x=>x[0]===id))throw Error('試遊を選んでください');
  if(id==='I')return G.decode(D.reviewSave);
  const seed={A:6,B:3,C:7,D:1,E:1,F:6,G:7,H:8812}[id];
  const s=G.create(seed,true);
  const act=(a,v)=>{if(!G.act(s,a,v))throw Error(id+' '+a)};
  function until(goal){
   for(let i=0;i<2000;i++){
    if(goal())return;
    if(s.reroute)act('reroute','keep');
    if(s.prompt)act('resolve',s.prompt==='incident'?'wait':'push');
    if(s.offer)act(s.offer.addon?'reject':'accept',s.offer.id);
    G.tick(s);
   }
   throw Error('試遊開始位置に到達できません');
  }
  act('style',id==='E'||id==='H'?1:3);act('quest',0);act('start');
  if(id==='H'){act('goals',[13000,75000,300000]);return s}
  if(id==='C')return s;
  if(id==='G'){
   until(()=>s.special.list.some(q=>q.kind==='rain'&&q.end-s.t===42));
   return s;
  }
  if(id==='E'){
   until(()=>s.t===660);act('depart');
   until(()=>s.t>=803&&s.mode==='idle'&&!s.prompt&&!s.job);
   if(s.offer)act('reject');
   act('backPlan','direct');until(()=>s.mode==='home');
   return s;
  }
  until(()=>s.t>=({A:1090,B:1000,D:900,F:1090})[id]);
  if(id==='A'||id==='F')act('goals',[id==='A'?6000:1200,75000,300000]);
  act('depart');
  if(id==='F')until(()=>s.job&&s.steps.length===1&&s.steps[0].type==='drop'&&s.loc===s.steps[0].node&&!s.leg&&!s.prompt&&!s.offer);
  return s;
 };
})();
