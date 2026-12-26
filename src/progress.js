'use strict';
(()=>{
 const D=globalThis.DT,G=D.game,M=D.market,E=D.events;
 // A zero-wait stop begins and ends inside one tick. Preview that tick on
 // a private snapshot so the UI never commits an arrival or advances the RNG.
 let cache;
 function site(s){
   const b=s.steps[0];
   if(!b||b.type==='move'||s.leg||s.loc!==b.node)return null;
   if(b.remaining!=null)return b;
   if(cache?.b===b&&cache.t===s.t&&cache.rng===s.rng)return cache.copy;
   const v=JSON.parse(JSON.stringify({...s,history:[],sessions:[],trips:[]}));
   const copy=v.steps[0];
   copy.spent=0;
   E.arrive(v,copy,v.job.orders.find(o=>o.id===copy.ids[0]));
   cache={b,t:s.t,rng:s.rng,copy};
   return copy;
 }
 function duration(s){
   const b=site(s);
   return b?.remaining===1?(b.type==='drop'?1250:b.spent?1200:1650):D.config.msPerMinute;
 }
 // Wall time only. Keep the simulation and its random stream independent.
 const reading={
   classic:{label:'従来',handoff:0,short:0,sweep:1.6},
   clear:{label:'ゆっくり',handoff:3600,short:2400,sweep:3.2},
   long:{label:'じっくり',handoff:5500,short:3800,sweep:4.8}
 };
 D.reading=reading;
 function wallTime(s,mode,speed,trip){
   const cfg=reading[mode],normal=duration(s)/speed;
   if(!cfg.handoff||!s.steps.length)return normal;
   const p=site(s),b=s.steps[0],l=s.leg;
   if(p?.remaining===1)return cfg.handoff;
   // Stretch short journeys and kitchen estimates across their existing ticks.
   // Uncertain stops get extra reading time once, without revealing a future ETA.
   const target=cfg.short*(speed===2?0.7:1);
   if(p){
     if(p.type==='drop')return !p.spent?target:normal;
     return Math.max(normal,target/Math.max(1,(p.spent||0)+E.estimate(p)-1));
   }
   if(l?.delay||l?.last73===s.t)return l.held73===1?Math.max(normal,target*.75):normal;
   const elapsed=Math.max(0,s.t-(b.from73??s.job?.leg73??s.job?.start??s.t));
   return Math.max(normal,target/Math.max(1,elapsed+(trip?.firstMinutes||1)));
 }
 function steps(s){
   const j=s.job;
   // Derive missing legacy stops if a save predates stop tracking.
   const done=Array.isArray(j.done73)?j.done73:[];
   const seq=[...done,...s.steps];
   let n=0;
   return '<div class="stages73">'+seq.map((b,i)=>{
     const pick=b.type==='pickup',qty=b.qty||b.ids?.length||1;
     const label=pick?'受取'+(qty>1?'×'+qty:''):'お届け'+(++n);
     return `<span class="${i<done.length?'past':i===done.length?'here':''}">${i<done.length?'✓ ':i===done.length?'▶ ':''}${label}</span>`;
   }).join('')+'</div>';
 }
 D.progress73=({btn,I,km,yen,hh})=>{
  const bar=(type,n,total)=>`<div class="track73 ${type}" ${type==='flow'?'':'role="progressbar" aria-label="'+(type==='whole'?'配達全体':'現在の行動')+'" aria-valuenow="'+Math.round(100*n/Math.max(1,total))+'"'}><i ${type==='flow'?'':'id="'+(type==='whole'?'total73':'fill73')+'" data-past="'+n+'" data-span="'+total+'" style="width:'+Math.min(100,100*n/Math.max(1,total))+'%"'}></i></div>`;
  const head=(icon,title,time)=>`<div class="title73"><strong>${I(icon,19)}${title}</strong><b>${time}</b></div>`;
  const line=(a,b)=>`<div class="split73"><span>${a}</span><span>${b}</span></div>`;
  const at=(s,n)=>(s.minute+n>=1440?'翌日 ':'')+D.clock(s.t+n);
  function whole(s,t){
   const j=s.job;if(!j)return '';
   const spent=s.t-j.start,est=spent+t.minutes,diff=est-j.initialEta-j.addedEta;
   return `<div class="overall73">${line('配達全体　<b>残り 約'+t.minutes+'分</b>',at(s,t.minutes)+' 完了予定')}${bar('whole',spent,est)}${line('経過 '+spent+'分 ／ 見込み '+est+'分',j.legacy?'当初記録なし':(j.addedEta?'追加込み ':'当初 ')+(j.initialEta+j.addedEta)+'分 ・ '+(diff===0?'予定通り':Math.abs(diff)+'分'+(diff>0?'超過見込':'短縮見込')))}${steps(s)}</div>`;
  }
  function crowd(b){
   if(!b?.visit)return '';
   const lv=b.visit.level,shop=M.stores[b.store];
   return btn('store72',`<span>${M.badge(b.store)}${shop.name}</span><strong><i>${'▮'.repeat(lv+1)}<em>${'▮'.repeat(3-lv)}</em></i>${M.crowds[lv]}</strong><small>${['余裕あり','平常の注文量','注文が集中','厨房がフル稼働'][lv]} ›</small>`,b.store,'load73 lv'+lv);
  }
  function action(s,t){
   const b=s.steps[0],l=s.leg,p=site(s);
   const target=b.type==='pickup'?M.badge(b.store)+M.stores[b.store].name:b.type==='drop'?D.address(b.node):s.mode==='return'?'桜凪町の自宅':D.zones[D.nodes[b.node].z].name;
   const elapsed=Math.max(0,s.t-(b.from73??s.job?.leg73??s.job?.start??s.t));
   if(p){
     const n=p.spent||0,pick=b.type==='pickup';
     const name=p.visit?'':target;
     if(p.remaining===1)return crowd(p)+head('box',pick?'商品受け取り中':'商品お渡し中',pick?'調理完了':'まもなく完了')+bar('exact',0,1)+line(name|| (n?'調理待ち '+n+'分':'待ち時間なし'),pick?'注文内容を確認':'お届け先で引き渡し');
     if(pick)return crowd(p)+head('clock',p.reason==='店舗への確認待ち'?'店舗へ確認中':'調理待ち','受取まで '+E.waitLabel(p))+bar('forecast73',n,n+E.estimate(p))+line(name||p.kitchen?.update||'調理中',n+'分経過');
     return head('clock',p.reason||'配達先で待機中',n+'分経過')+bar('flow')+line(target,'お渡しの準備中');
   }
   if(l?.delay||l?.last73===s.t){
     const topic=l.reason||'渋滞';
     return head('clock',topic+(l.delay?(topic.endsWith('待ち')?'中':'で停車中'):'終了'),(l.held73||0)+'分経過')+
      (l.delay?bar('flow'):bar('forecast73',1,1))+line(l.road+' ・ '+(l.delay?'解消時刻は未定':'通行再開'),target);
   }
   const time=Math.max(1,t.firstMinutes);
   const title=l?.cause==='渋滞'?'渋滞通過中':l?.cause==='工事徐行'?'工事区間を徐行中':b.type==='pickup'?'店舗へ移動中':b.type==='drop'?'配達先へ移動中':s.mode==='return'?'帰宅中':'エリア移動中';
   return head('motorcycle',title,'あと約'+time+'分 ・ '+km(t.firstKm))+bar('forecast73',elapsed,elapsed+time)+line(target,(l?l.road+' '+Math.round(l.speedKmh)+' km/h ・ ':'')+elapsed+'分経過');
  }
  function waiting(s){
   const start=s.session?.idleSince??(G.online(s)&&s.enabled.some(Boolean)?s.t:null);
   if(start==null)return '';
   const today=G.day(s),silent=s.inbox[0]?.t;
   return '<div class="waiting73">'+head('tower','オファー待機中', (s.t-start)+'分経過')+bar('flow')+
    line(s.enabled.filter(Boolean).length+'社オンライン ・ '+(silent==null?'初回受信前':'最終受信から '+(s.t-silent)+'分'),'本日 '+(today.wait73||0)+'分 ／ 稼働の'+Math.round(100*(today.wait73||0)/Math.max(today.work,1))+'%')+'</div>';
  }
  function life(s,name){
   const a=s.clock73||{start:s.activity?s.activityAt:s.t},n=s.t-a.start,m=s.until-s.t;
   const pair=(k,tag)=>tag+' '+(a[k]!=null?Math.round(a[k])+' → ':'')+Math.round(s[k]);
   const changes=s.activity&&D.living.actions(s).find(x=>x.id===s.activity)?.food||/食|補給/.test(name)?pair('hunger','空腹')+'　'+pair('mind','精神疲労'):pair('body','身体疲労')+'　'+(s.mode==='sleep'||s.mode==='nap'?pair('sleepy','眠気'):pair('mind','精神疲労'));
   const next=D.living.agenda(s).next;
   return head('cup',name.endsWith('中')?name:name+'中','残り '+m+'分')+bar('exact',n,n+m)+line(n+'分 ／ '+(n+m)+'分',at(s,m)+' 終了予定')+
    line(changes,!s.session&&next?'次の予定 '+D.clock(next.from)+' ・ あと'+hh(next.from-s.t):'');
  }
  function paint(credit){
   for(const id of ['fill73','total73']){
    const el=document.getElementById(id);
    if(!el?.dataset?.span)continue;
    const pct=Math.min(100,100*(Number(el.dataset.past)+credit)/Number(el.dataset.span));
    el.style.width=pct+'%';
    el.parentElement?.setAttribute('aria-valuenow',Math.round(pct));
   }
  }
  return {whole,action,waiting,life,paint,site,duration,bar,wallTime};
 };
 D.duration73=duration;
})();

