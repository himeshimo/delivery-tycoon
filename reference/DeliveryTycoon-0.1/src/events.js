/* GO EATS の制度改定と、現地で初めて判明する出来事。
 * 評価は暦日ベース。新規オファーの金額だけを変え、受諾済みの金額を変更しない。 */
(() => {
  'use strict';
  const D=globalThis.DT;
  const cfg={
    launchDay:3, window:7,
    levels:[
      {name:'レギュラー', done:0, accepted:0, cancel:1, boost:0},
      {name:'シルバー', done:10, accepted:.55, cancel:.10, boost:5},
      {name:'ゴールド', done:30, accepted:.75, cancel:.05, boost:12}
    ],
    pickup:{
      serious:.024, seriousCooldown:200, ready:.23, delay:D.config.lateChance,
      delayMax:D.config.lateMax, readyCooldown:24, delayCooldown:45,
      contactSuccess:.56, phoneBenefit:.12
    },
    drop:{tip:.076, tips:[80,100,150,200,300], smooth:.39, delay:.12, cooldown:28}
  };
  const pct=x=>Math.round(x*100)+'%';
  const random=(s,lo,hi)=>lo+Math.floor(D.rand(s)*(hi-lo+1));
  const pick=(s,list)=>list[random(s,0,list.length-1)];
  const blank=day=>({day, accept:0,reject:0,done:0,cancel:0});
  function init(s){
    s.rank={active:false,level:0,rows:[]};
    s.incident=null;
    s.cooldowns={};
  }
  function metrics(s){
    const r=blank(s.day);
    for(const row of s.rank.rows){
      if(row.day<=s.day-cfg.window)continue;
      for(const k of ['accept','reject','done','cancel'])r[k]+=row[k];
    }
    r.offers=r.accept+r.reject;
    r.orders=r.done+r.cancel;
    r.take=r.offers?r.accept/r.offers:0;
    r.loss=r.orders?r.cancel/r.orders:0;
    return r;
  }
  function review(s){
    const rank=s.rank,r=metrics(s);
    let next=0;
    cfg.levels.forEach((level,i)=>{
      if(r.done>=level.done && r.take>=level.accepted && r.loss<=level.cancel) next=i;
    });
    if(next===rank.level)return;
    const up=next>rank.level;
    rank.level=next;
    const level=cfg.levels[next];
    D.log(s,'GO EATS｜'+level.name+'に'+(up?'昇格。':'降格。')+
      (level.boost?'以降のオファーに＋'+level.boost+'%。':'通常の報酬に戻った。'),up?'good':'warn');
  }
  function daily(s){
    const rank=s.rank;
    if(s.day===cfg.launchDay-1) D.log(s,'GO EATS｜明日からランク制度がスタート。完了件数・受諾率・取消率で報酬が変わる。');
    if(!rank.active && s.day>=cfg.launchDay){
      rank.active=true;
      D.log(s,'GO EATS｜ランク制度が始まった。今日から集計、最高ランクは報酬＋'+cfg.levels.at(-1).boost+'%。','good');
    }
    if(rank.active){
      rank.rows=rank.rows.filter(row=>row.day>s.day-cfg.window);
      review(s);
    }
  }
  // Caller passes GO responses per offer, deliveries/cancellations per individual order.
  function record(s,type,count=1){
    if(!s.rank.active || !['accept','reject','done','cancel'].includes(type) || !Number.isSafeInteger(count) || count<1)return;
    const rows=s.rank.rows;
    if(rows.at(-1)?.day!==s.day)rows.push(blank(s.day));
    rows.at(-1)[type]+=count;
    review(s);
  }
  function multiplier(s){
    return s.rank.active ? 1+cfg.levels[s.rank.level].boost/100 : 1;
  }
  function summary(s){
    if(!s.rank.active){
      const announced=s.day===cfg.launchDay-1;
      return {name:announced?'ランク制度の予告':'通常契約',benefit:announced?'明日 0:00 開始':'通常報酬',
        desc:announced?'完了件数・受諾率・取消率に応じて受注単価が変わる。':'現在、ランクによる割増はありません。',
        details:announced?'開始前の実績は対象外。直近'+cfg.window+'日間の成績で判定。':'週間クエストは配達完了件数で判定。'};
    }
    const r=metrics(s),level=cfg.levels[s.rank.level];
    return {
      name:level.name,
      benefit:level.boost?'新規オファー ＋'+level.boost+'%':'通常報酬',
      desc:'直近'+cfg.window+'日間　完了 '+r.done+'件　受諾 '+(r.offers?pct(r.take):'—')+'　取消 '+(r.orders?pct(r.loss):'—'),
      details:cfg.levels.slice(1).map(l=>l.name+'（＋'+l.boost+'%）は'+l.done+'件以上・受諾'+pct(l.accepted)+'以上・取消'+pct(l.cancel)+'以下').join('。')+'。'
    };
  }
  // Cooldowns are part of the saved run. A single roll selects at most one timing event per stop.
  const available=(s,key)=>s.t>=(s.cooldowns[key]??0);
  function cool(s,key,minutes){s.cooldowns[key]=s.t+minutes}
  function pickup(s,step,store,market){
    const c=cfg.pickup, roll=D.rand(s);
    const crowd=D.clamp((market.demand-1.1)*store.pop,0,2);
    const mall=store.z===6 && [4,5,7].includes(store.node%9);
    const severe=c.serious*(1+crowd*.58);
    const late=c.delay+crowd*.065;
    const ready=c.ready*(store.prep<=3?1.45:.8)/(1+.4*crowd);
    if(roll<severe && available(s,'incident')){
      cool(s,'incident',c.seriousCooldown);
      const title=pick(s,['注文の確認漏れ','商品の作り直し','受け渡しの手違い','厨房の一時停止']);
      step.remaining+=random(s,10,19);
      const n=step.ids.length;
      s.incident={title,text:store.name+'で受け取りまで約'+step.remaining+'分。問い合わせると短縮できることもあるが、長引くことも。取り消すとこの店の'+n+'件は無報酬。'};
      s.prompt='incident';
      D.log(s,store.name+'｜'+title+'。対応を選んでください。','warn');
    }else if(roll<severe+late && available(s,'late')){
      cool(s,'late',c.delayCooldown);
      const reason=mall?'施設内の移動':crowd>.5?'注文の集中':'調理の遅れ';
      const extra=random(s,2,c.delayMax);
      step.remaining+=extra;
      D.log(s,store.name+'｜'+reason+'で＋'+extra+'分。','warn');
    }else if(roll>1-ready && available(s,'ready')){
      cool(s,'ready',c.readyCooldown);
      step.remaining=1;
      D.log(s,store.name+'｜すでに調理済み。すぐ受け取れる。','good');
    }
  }
  function drop(s,step,market){
    const c=cfg.drop;
    const z=D.nodes[step.node].z;
    const urban=z===3 || z===6;
    const roll=D.rand(s);
    if(roll<c.delay+(urban?.13:0) && available(s,'door')){
      cool(s,'door',c.cooldown);
      const reasons=['オートロックの解錠待ち','受取人からの連絡待ち','入口を探して回り道'];
      if(urban)reasons.push('タワーマンションの高層階','エレベーター待ち');
      if(s.vehicle===5 && market.traffic>.4)reasons.push('駐車場所探し','駐車場所探し');
      const reason=pick(s,reasons);
      const extra=random(s,2,reason.includes('高層')?8:5);
      step.remaining+=extra;
      D.log(s,reason+'で＋'+extra+'分。','warn');
    }else if(roll>1-c.smooth){
      step.remaining=1;
    }
    if(available(s,'tip') && D.rand(s)<c.tip+(s.rain>1?.045:0)){
      step.tip=pick(s,c.tips);
      cool(s,'tip',c.cooldown);
    }
  }
  function arrive(s,step,order){
    step.remaining=Math.max(1,Math.ceil(step.wait||1));
    const market=D.market.read(s,D.nodes[step.node].z);
    if(step.type==='pickup')pickup(s,step,D.market.stores[step.store??order.store],market);
    else if(step.type==='drop')drop(s,step,market);
  }
  function resolve(s,choice){
    const step=s.steps[0];
    if(s.prompt!=='incident' || step?.type!=='pickup' || !['wait','ask','cancel'].includes(choice))return false;
    if(choice==='ask'){
      const c=cfg.pickup;
      const fast=D.rand(s)<c.contactSuccess+(s.gear.includes(2)?c.phoneBenefit:0);
      step.remaining=fast?Math.max(2,step.remaining-random(s,6,11)):step.remaining+random(s,3,6);
      D.log(s,(fast?'店舗が優先対応。':'窓口が混雑。')+'受け取りまで約'+step.remaining+'分。',fast?'good':'warn');
    }else if(choice==='wait')D.log(s,'店頭で待つことにした。受け取りまで約'+step.remaining+'分。');
    else D.log(s,'この店舗の'+step.ids.length+'件を取り消した。','warn');
    s.prompt=null;
    s.incident=null;
    return true;
  }
  D.events={init,daily,record,multiplier,summary,arrive,resolve,cfg,metrics};
})();
