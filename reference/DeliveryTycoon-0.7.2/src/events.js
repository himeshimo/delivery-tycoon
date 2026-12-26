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
      serious:.024, seriousCooldown:200, ready:.665, delay:D.config.lateChance,
      delayMax:D.config.lateMax, delayCooldown:45,
      elapsedWeight:.058, prepWeight:.033, crowdWeight:.048, bundlePenalty:.075,
      offReady:.86, offDelay:.035, offSerious:.007, cookCredit:.74, contactSuccess:.46, phoneBenefit:.12,
      cancelMind:.5, cancelMotivation:1,
      reviseMin:5, revisionDelay:.14, revisionCrowd:.12, revisionEarly:.20, delayRange:[2,5]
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
  // A quote is a range. Save it along with the hidden duration so reopening
  // a panel or restoring a save cannot reroll a restaurant's answer.
  function quote(s,step,confirmed=false){
    const uncertainty=confirmed?1:step.remaining>=10?4:2;
    const floor=Math.max(1,step.remaining-random(s,0,uncertainty+1));
    // Keep the range relative to arrival, including late inquiries.
    step.waitLo=(step.spent||0)+floor;
    step.waitHi=(step.spent||0)+Math.max(step.remaining,floor+uncertainty+1);
  }
  function waitLabel(step){
    if(!step?.waitLo)return step?.remaining===1?'まもなく':'約'+(step?.remaining??step?.wait??1)+'分';
    const spent=step.spent||0;
    const lo=Math.max(1,step.waitLo-spent),hi=Math.max(1,step.waitHi-spent);
    return hi===1?'まもなく':'約'+lo+'〜'+hi+'分';
  }
  function estimate(step){
    return step.waitLo ? Math.max(1,Math.round((step.waitLo+step.waitHi)*.5)-(step.spent||0))
      : step.remaining??step.wait??0;
  }
  function pickup(s,step,store,market,order){
    const c=cfg.pickup, roll=D.rand(s);
    const crowd=D.clamp((market.demand-1.1)*store.pop,0,2);
    const mall=store.z===6 && [4,5,7].includes(store.node%9);
    const n=step.ids.length;
    const batch=(s.job?.orders||[]).filter(o=>step.ids.includes(o.id));
    if(!batch.length)batch.push(order||{});
    // Each additional order starts its own clock. A late addition cannot inherit
    // preparation time from the first pickup at that store.
    const calm=!(s.market?.legacyDemo&&s.day===0)&&market.peakName&&!['昼ピーク','夜ピーク'].includes(market.peakName)&&!market.busy&&!market.shock&&crowd<.85;
    let lead=-Infinity,unmade=0;
    for(const o of batch){
      const elapsed=Math.max(0,s.t-(o.acceptedAt??s.job?.start??s.t));
      const prep=(o.prep??step.wait??store.prep)-(o.prepAdvance||0);
      lead=Math.max(lead,prep-elapsed);
      unmade=Math.max(unmade,prep-(calm?1:c.cookCredit)*elapsed);
    }
    let serious=false,delayed=false;
    if(batch.every(x=>Number.isInteger(x.readyAt))){
      const level=D.market.loadAt(s,store,market).level;
      step.visit={store:store.id,time:s.t,level,period:market.peakName};
      (s.observed??={})[store.id]=step.visit;
      const left=Math.max(...batch.map(x=>x.readyAt-s.t),0);
      step.remaining=1+left;
      if(!left){step.reason='調理済み';return}
      serious=batch.some(x=>x.redo&&x.readyAt>s.t);
      delayed=left>=7;
      step.reason=serious?'商品の作り直し':level>=2?'注文の集中':'調理待ち';
      if(left<=3){
        step.waitLo=Math.max(1,left);step.waitHi=left+2;
        D.trips?.arrive(s,step,crowd);
        return;
      }
    }else{
    const severe=(calm?c.offSerious:c.serious)*(1+crowd*.58);
    const late=(calm?c.offDelay:c.delay)+crowd*.065;
    const ready=D.clamp((calm?c.offReady:c.ready)-c.elapsedWeight*lead+(4.5-store.prep)*c.prepWeight
      -crowd*c.crowdWeight-(n-1)*c.bundlePenalty,.16,.965);
    serious=roll<severe&&available(s,'incident');
    delayed=!serious && roll<severe+late && available(s,'late');
    if(!serious&&!delayed&&(roll>=1-ready||lead<=0&&market.peakName&&calm)){
      step.remaining=1;
      step.reason='調理済み';
      return;
    }
    step.remaining=Math.max(2,Math.round(unmade)+random(s,0,2)+n-1);
    step.reason='調理待ち';
    if(serious){
      cool(s,'incident',c.seriousCooldown);
      step.reason=pick(s,['注文の確認漏れ','商品の作り直し','受け渡しの手違い','厨房の一時停止']);
      step.remaining+=random(s,10,19);
    }else if(delayed){
      cool(s,'late',c.delayCooldown);
      step.reason=mall?'施設内での受渡し待ち':crowd>.5?'注文の集中':'調理の遅れ';
      step.remaining+=random(s,2,c.delayMax);
    }
    }
    quote(s,step);
    const askChance=Math.round(100*D.clamp(c.contactSuccess+(s.gear.includes(2)?c.phoneBenefit:0)
         +(serious ? .20 : delayed ? .07 : 0)-crowd*.055,.2,.92));
    const forfeit=batch.reduce((v,o)=>v+(o.pay||0),0);
    const go=s.job?.p===0&&s.rank.active;
    const text=store.name+'　受取まで'+waitLabel(step)+'。問い合わせで短縮できる確率は'+askChance+'％。失敗すると＋1〜3分。'
      +'取消でこの店の'+n+'件（¥'+forfeit.toLocaleString('ja-JP')+'）は無報酬。意欲−'+n*c.cancelMotivation+'、精神疲労＋'+n*c.cancelMind
      +(go?'、GOの取消率に反映。':'。');
    s.incident={title:step.reason,text,lo:step.waitLo,hi:step.waitHi,askChance,forfeit,count:n};
    s.prompt='incident';
    D.trips?.arrive(s,step,crowd);
    D.log(s,store.name+'｜'+step.reason+'。受取まで'+waitLabel(step)+'。',delayed||serious?'warn':'info');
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
      const reason=step.reason=pick(s,reasons);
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
    if(step.type==='pickup')pickup(s,step,D.market.stores[step.store??order.store],market,order);
    else if(step.type==='drop')drop(s,step,market);
  }
  function cancel(s,n){
    const c=cfg.pickup;
    s.mind=D.clamp(s.mind+c.cancelMind*n,0,100);
    s.motivation=D.clamp(s.motivation-c.cancelMotivation*n,0,100);
    D.log(s,'この店の'+n+'件を取消。無報酬・意欲−'+n*c.cancelMotivation+'。','warn');
  }
  function resolve(s,choice){
    const step=s.steps[0];
    if(s.prompt!=='incident' || step?.type!=='pickup' || !['wait','ask','cancel'].includes(choice))return false;
    const c=cfg.pickup;
    if(choice==='ask'){
      if(step.asked||step.kitchen?.ready.every(r=>r.at<=step.spent))return false;
      step.asked=true;
      const chance=s.incident?.askChance??Math.round((c.contactSuccess+(s.gear.includes(2)?c.phoneBenefit:0))*100);
      const fast=D.rand(s)*100<chance;
      // Net of the conversation. Short waits have little upside, while a lost
      // order can often be recovered by alerting the kitchen immediately.
      const gain=step.remaining>=10?random(s,4,9):random(s,1,3);
      step.remaining=fast?Math.max(1,step.remaining-gain):step.remaining+random(s,1,3);
      quote(s,step,true);
      if(!fast)step.reason='店舗への確認待ち';
      D.trips?.asked(s,step,fast);
      D.log(s,(fast?'受け取りを優先してくれました。':'窓口が混雑しています。')+'受取まで'+waitLabel(step)+'。',fast?'good':'warn');
    }else if(choice==='wait'){
      D.log(s,'店頭で待機。受取まで'+waitLabel(step)+'。');
    }else{
      cancel(s,step.ids.length);
    }
    s.prompt=null;
    s.incident=null;
    return true;
  }
  D.events={init,daily,record,multiplier,summary,arrive,resolve,cancel,cfg,metrics,estimate,waitLabel};
})();
