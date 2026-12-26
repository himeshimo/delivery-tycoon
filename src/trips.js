
'use strict';
/* Delivery receipts and decisions made at the restaurant. The quote is public,
 * while the individual completion times are private to the kitchen simulation. */
(() => {
  const D=globalThis.DT;
  const batch=(s,b)=>s.job.orders.filter(o=>b.ids.includes(o.id)&&!o.done&&!o.picked&&!o.cancelled);
  const total=(a,f)=>a.reduce((v,x)=>v+f(x),0);
  const isWaiting=(s,b)=>s.mode==='delivery'&&s.job&&b?.type==='pickup'&&b.remaining>0&&
     b.reason!=='調理済み'&&!s.offer&&!s.leg&&s.loc===b.node;
  function arrive(s,b,crowd=0){
    if(b.kitchen)return;
    // This separate stream keeps menu queries and repeated reloads from changing
    // the next offer. The last dish determines the total wait for the batch.
    const rand={rng:(s.seed^Math.imul(s.job.start,31)^Math.imul(b.ids[0],2654435761))>>>0};
    const p=D.events.cfg.pickup, roll=D.rand(rand), [min,max]=p.delayRange;
    const slow=(p.revisionDelay+p.revisionCrowd*crowd)*(b.visit?.43:1);
    const delta=roll<slow?min+Math.floor(D.rand(rand)*(b.visit?2:max-min+1)):
      roll<slow+p.revisionEarly?-Math.min(4,Math.ceil(b.remaining*.3)):0;
    const spent=b.spent||0;
    const due=o=>o.prep-(o.prepAdvance||0)-Math.max(0,s.t-(o.acceptedAt??s.job.start))*p.cookCredit;
    const orders=batch(s,b).sort((a,c)=>due(a)-due(c));
    const ready=orders.map((o,i)=>({id:o.id,at:b.visit?spent+Math.max(1,o.readyAt-s.t+1):spent+Math.max(1,Math.floor(b.remaining*(i+1)/orders.length))}));
    b.kitchen={lo:b.waitLo??spent+b.remaining,hi:b.waitHi??spent+b.remaining,
      chance:s.incident?.askChance??Math.round((p.contactSuccess+(s.gear.includes(2)?p.phoneBenefit:0))*100),
      revise:b.remaining>=p.reviseMin&&delta?spent+Math.floor(b.remaining*.45):0,
      delta,update:'',ready};
  }
  // An inquiry or a change in load only affects dishes still being prepared.
  function retime(b){
    const due=b.kitchen.ready.filter(r=>r.at>b.spent);
    if(due.length){
      const base=Math.max(...due.map(r=>r.at))-b.spent;
      for(const r of due)r.at=b.spent+Math.max(1,Math.round((r.at-b.spent)*b.remaining/base));
    }
  }
  function asked(s,b,fast){
    if(!b.kitchen)arrive(s,b);
    b.kitchen.revise=0;
    b.kitchen.update=fast?'優先して調理中':'窓口が混雑中';
    retime(b);
  }
  function requote(b){
    const end=b.spent+b.remaining;
    b.waitLo=Math.max(b.spent+1,end-1);
    b.waitHi=end+1;
  }
  function progress(s,b){
    if(!b.kitchen)return; // A pickup already in progress on an older save.
    const k=b.kitchen;
    if(k.revise!==b.spent)return;
    const was=b.remaining;
    b.remaining=Math.max(1,b.remaining+k.delta);
    k.revise=0;
    retime(b);
    requote(b);
    k.update=b.remaining>was?'注文集中で遅れ':'調理が進み前倒し';
    const text=D.market.stores[b.store].name+'　'+k.update+'。受取まで'+D.events.waitLabel(b)+'。';
    D.log(s,text,b.remaining>was?'warn':'good');
    D.game.emit(s,'kitchen',text);
  }
  function review(s,b){
    if(!b.kitchen)arrive(s,b);
    const k=b.kitchen,items=batch(s,b);
    s.incident={title:b.reason||'調理待ち',text:D.market.stores[b.store].name+'　受取まで'+D.events.waitLabel(b)+'。',
      lo:Math.max(1,(b.waitLo??k.lo)-b.spent),hi:Math.max(1,(b.waitHi??k.hi)-b.spent),
      askChance:k.chance,count:items.length,forfeit:total(items,o=>o.pay)};
    s.prompt='incident';
    return true;
  }
  function partial(s,b,id){
    const j=s.job,items=batch(s,b),o=items.find(r=>r.id===id);
    if(!o||items.length<2||!s.steps.some(x=>x.type==='drop'&&x.ids.includes(id)))return false;
    if(!b.kitchen)arrive(s,b);
    const k=b.kitchen, mind=s.mind, was=b.remaining;
    o.cancelled=true;
    j.cancelled++;
    for(const step of s.steps)step.ids=step.ids.filter(n=>n!==id);
    s.steps=s.steps.filter(step=>step.ids.length);
    k.ready=k.ready.filter(x=>x.id!==id);
    b.remaining=Math.max(1,...k.ready.map(x=>x.at-b.spent));
    if(b.remaining<was){
      k.update=b.remaining===1?'残りの商品を受取中':'残りの商品に合わせて更新';
      k.revise=0;
      requote(b);
    }
    D.events.cancel(s,1);
    for(const ledger of [s.session,D.game.day(s)])ledger.mindCost+=Math.max(0,s.mind-mind);
    if(j.p===0)D.events.record(s,'cancel',1);
    s.reroute=null;
    D.traffic.refresh?.(s);
    return review(s,b);
  }
  function act(s,a,v){
    if(a!=='kitchen')return null;
    const b=s.steps[0];
    if(!isWaiting(s,b)||s.reroute)return false;
    if(v==='review')return !s.prompt&&review(s,b);
    if(s.prompt!=='incident')return false;
    if(['wait','ask','cancel'].includes(v))return D.game.act(s,'resolve',v);
    if(v==='minute'){
      // One *real game tick*, preserving expenses, day changes and safety exits.
      s.prompt=null;s.incident=null;
      D.game.tick(s);
      if(!s.awaitQuest&&!s.prompt&&!s.reroute&&s.steps[0]===b&&isWaiting(s,b))review(s,b);
      return true;
    }
    if(typeof v==='string'&&/^[1-9][0-9]*$/.test(v))v=Number(v);
    return Number.isSafeInteger(v)&&partial(s,b,v);
  }
  function items(s,b){
    const k=b.kitchen;
    return batch(s,b).map(o=>({o,ready:k?.ready.some(r=>r.id===o.id&&r.at<=b.spent)??false}));
  }

  // Each minute belongs to exactly one phase. Delays are overlapping causes,
  // never additional minutes to be added to the phase totals.
  function start(s,j){
    j.detail={body:s.body,mind:s.mind,motivation:s.motivation,sleepy:s.sleepy,
      shopMin:0,cookMin:0,dropMin:0,doorMin:0,vehicle:s.vehicle,hillKm:0};
  }
  function tick(s,mode,b,motion){
    const d=s.job?.detail;
    if(!d||mode!=='delivery'||!b)return;
    if(b.type==='pickup')b.remaining==null?d.shopMin++:d.cookMin++;
    else if(b.type==='drop')b.remaining==null?d.dropMin++:d.doorMin++;
    if(motion?.slope>=.5)d.hillKm+=motion.km||0;
  }
  // Keep both predictions from the decision screen. Only one of those
  // routes can be observed, and later traffic or a new drop can change it.
  function route(s,r,change){
    const d=s.job?.detail;
    if(!d||!r)return;
    const nav=d.nav??=[];
    nav.push({at:s.t,reason:r.reason,change,ranges:r.ranges,keep:r.current.minutes,alternate:r.alternative.minutes,
      keepKm:r.current.km,alternateKm:r.alternative.km,cost:r.extraCost});
  }
  function credit(s,o,tip){
    o.tipPaid=tip;
    o.deliveredAt=s.t;
    if(s.job.p===0&&s.quest!==-1){
      const {done,count,start,bonus}=D.game.quest(s);
      o.weekly={done,count,start,bonus:done===count?bonus:0};
    }
  }
  function finish(s,j,entry){
    const d=j.detail;
    if(!d)return; // An in-flight pre-0.5 job has no baseline or phase ledger.
    const z=D.market.read(s,entry.to),day=D.game.day(s);
    const orders=j.orders.map(o=>({store:o.store,to:o.to,amount:o.pay,done:o.done,tip:o.tipPaid||0,
      deliveredAt:o.deliveredAt??null,weekly:o.weekly??null,special:o.special||[]}));
    entry.detail={...d,body:s.body-d.body,mind:s.mind-d.mind,motivation:s.motivation-d.motivation,
      sleepy:s.sleepy-d.sleepy,orders,initial:j.initialEta,added:j.addedEta,
      fuel:s.session.fuel-j.startFuel,bonus:j.bonus,specialBonus:j.specialBonus||0,
      gross:day.gross,goal:s.goals[0],work:day.work,price:z.price,open:z.open,frequency:z.frequency};
  }
  const n=x=>Number.isSafeInteger(x)&&x>=0;
  const fields=(d,keys,f=n)=>keys.every(k=>f(d[k]));
  function ledger(d,minutes){
    if(d.nav!==undefined&&(!Array.isArray(d.nav)||!d.nav.every(r=>r&&typeof r.change==='boolean'&&(!r.ranges||Array.isArray(r.ranges)&&r.ranges.length===2&&r.ranges.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)))&&
      typeof r.reason==='string'&&fields(r,['at','keep','alternate'])&&Number.isSafeInteger(r.cost)&&
      fields(r,['keepKm','alternateKm'],Number.isFinite)&&r.keepKm>=0&&r.alternateKm>=0)))return false;
    return fields(d,['shopMin','cookMin','dropMin','doorMin','vehicle'])&&
      !!D.life.vehicles[d.vehicle]&&d.shopMin+d.cookMin+d.dropMin+d.doorMin===minutes&&
      fields(d,['body','mind','motivation','sleepy','hillKm'],Number.isFinite)&&d.hillKm>=0;
  }
  function payout(o){
    return (o.weekly==null||fields(o.weekly,['done','count','start','bonus']))&&
      (o.special==null||Array.isArray(o.special)&&o.special.every(q=>q&&typeof q.title==='string'&&fields(q,['done','target','bonus'])));
  }
  function receipt(x){
    const d=x.detail;
    if(d===undefined)return true;
    return d&&ledger(d,x.end-x.start)&&fields(d,['gross','goal','work','bonus','specialBonus','open','fuel'])&&
      fields(d,['price','frequency','initial','added'],Number.isFinite)&&Array.isArray(d.orders)&&
      d.orders.length===x.cancel+x.count&&d.orders.every(o=>o&&fields(o,['store','to','amount','tip'])&&
        D.market.stores[o.store]&&D.nodes[o.to]&&typeof o.done==='boolean'&&Array.isArray(o.special)&&payout(o)&&
        (o.done?n(o.deliveredAt)&&o.deliveredAt>=x.start&&o.deliveredAt<=x.end:o.deliveredAt===null&&!o.tip))&&
      d.orders.filter(o=>o.done).length===x.count&&
      total(d.orders,o=>o.done?o.amount+o.tip:0)+d.bonus===x.paid;
  }
  function valid(s){
    const j=s.job,b=s.steps[0];
    if(!s.trips.every(receipt))return false;
    if(s.prompt==='incident'&&!isWaiting(s,b))return false;
    if(j?.detail!==undefined&&(!j.detail||!ledger(j.detail,s.t-j.start)||!j.orders.every(payout)))return false;
    if(!b||b.kitchen===undefined)return true;
    const k=b.kitchen;
    return !!(j&&b.type==='pickup'&&b.remaining>0&&k&&fields(k,['lo','hi','chance','revise'])&&
      k.hi>=k.lo&&k.lo>0&&k.chance<=100&&Number.isInteger(k.delta)&&typeof k.update==='string'&&
      Array.isArray(k.ready)&&k.ready.length===b.ids.length&&
      b.ids.every(id=>k.ready.some(x=>x&&x.id===id&&n(x.at)))&&
      Math.max(1,...k.ready.map(x=>x.at-b.spent))===b.remaining);
  }
  D.trips={start,tick,route,credit,finish,arrive,asked,progress,act,valid,isWaiting,items};
})();

