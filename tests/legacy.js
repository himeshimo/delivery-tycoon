'use strict';
// Build real 0.1–0.6 saves in an isolated VM, never read or write player storage.
// Usage: node tests/legacy.js [--old /path/to/tycoon] [--json]
const {readFileSync,existsSync,readdirSync}=require('node:fs');
const {resolve,join}=require('node:path');
const vm=require('node:vm'),assert=require('node:assert/strict');

function load(dir) {
  const context=vm.createContext({});
  const modules=['base','market','life','traffic','events'];
  if(existsSync(join(dir,'src','living.js')))modules.push('special','trips','living');
  for(const name of [...modules,'game']){
    const file=join(dir,'src',name+'.js');
    vm.runInContext(readFileSync(file,'utf8'),context,{filename:file});
  }
  return context.DT;
}
const send=(G,s,a,v)=>assert.ok(G.act(s,a,v),[s.seed,s.t,s.mode,a,v].join(' '));
const tick=(G,s,n)=>{for(let i=0;i<n;i++)assert.ok(G.tick(s))};
const sum=(s,key)=>s.history.reduce((n,r)=>n+r[key],0);
const snap=x=>JSON.parse(JSON.stringify(x));
const eq=(a,b,label)=>assert.deepEqual(snap(a),snap(b),label);

function fixtures(D){
  const old=D.game,rows=new Map();
  const keep=(name,s)=>{
    if(rows.has(name))return;
    const raw=old.encode(s);
    assert.equal(old.encode(old.decode(raw)),raw,'valid original '+name);
    rows.set(name,raw);
  };
  function depart(s,z){
    send(old,s,'depart',z);
    if(s.prompt==='reluctant'){
      keep('reluctant',s);
      send(old,s,'resolve','push');
    }
  }
  const home=old.create();
  assert.ok([1,2,3,4,5,6,7].includes(home.version));
  keep('home',home);
  send(old,home,'transfer',5000);
  send(old,home,'gear',2);
  send(old,home,'platform',1);
  send(old,home,'quest',2);
  send(old,home,'plan',['夜','深夜','朝','休養','自由','昼夜','昼']);
  send(old,home,'goals',[12000,58000,250000]);
  keep('plan',home);
  for(const mode of ['rest','hobby','wait','sleep']){
    const s=old.decode(old.encode(home));
    send(old,s,mode,mode==='sleep'?8:70);tick(old,s,17);keep(mode,s);
  }
  const trip=old.create(939);
  D.market.force(trip,'festival',2);
  D.market.weather(trip,2);
  depart(trip,2);tick(old,trip,1);
  keep('relocate',trip);
  while(trip.mode==='move')old.tick(trip);
  send(old,trip,'break',30);tick(old,trip,20);keep('break',trip);
  tick(old,trip,10);send(old,trip,'nap',30);tick(old,trip,12);keep('nap',trip);
  tick(old,trip,18);send(old,trip,'return');tick(old,trip,1);keep('return',trip);
  while(trip.session)old.tick(trip);
  keep('closedShift',trip);

  const night=old.create(16);
  send(old,night,'sleepMin',760);tick(old,night,760);
  depart(night);
  while(night.day===0){
    if(night.offer)send(old,night,'reject',night.offer.id);
    old.tick(night);
  }
  keep('crossMidnight',night);
  send(old,night,'return');
  for(let i=0;i<8;i++){
    send(old,night,'sleep',24);tick(old,night,1440);
  }
  keep('nextWeek',night);

  // Collect snapshots from ordinary sessions, including the rare 0.1 order issue.
  // No market or fatigue edits. Repeated runs pick the same first instance.
  for(let seed=1;seed<=64;seed++){
    const s=old.create(seed);
    depart(s);
    keep('idle',s);
    for(let i=0;i<325&&s.session;i++){
      if(s.offer){
        keep(s.offer.addon?'addOffer':'offer',s);
        if(!s.offer.addon&&s.offer.orders.length===3)keep('tripleOffer',s);
        const addon=s.offer.addon;
        send(old,s,'accept',s.offer.id);
        keep(addon?'addAccepted':'accepted',s);
      }
      if(s.prompt==='incident'){
        keep('incident',s);
        if(s.job.orders.length>1)keep('bundleIncident',s);
        send(old,s,'resolve',s.job.orders.length>1?'cancel':'wait');
        if(s.job?.orders.some(o=>o.cancelled))keep('partCancelled',s);
      }
      if(s.mode==='delivery'){
        if(s.leg){
          keep('enRoute',s);
          if(s.leg.delay>0)keep('trafficDelay',s);
        }
        const step=s.steps[0];
        if(step.remaining!=null)keep(step.type==='pickup'?'pickup':'handoff',s);
        if(s.job.orders.some(o=>o.picked))keep('picked',s);
        if(s.job.orders.some(o=>o.done))keep('partDelivered',s);
      }
      if(s.last&&!s.job)keep('lastReceipt',s);
      old.tick(s);
    }
    if(['incident','partCancelled','partDelivered','trafficDelay','tripleOffer','addOffer','handoff'].every(k=>rows.has(k)))break;
  }
  const held=old.decode(rows.get('enRoute'));
  send(old,held,'return');keep('returnQueued',held);
  if(home.version>=2){
    const switched=old.decode(rows.get('enRoute'));
    send(old,switched,'route','gentle');
    keep('switched',switched);
    const expiring=old.decode(rows.get('offer'));
    old.elapseOffer(expiring,expiring.offer.leftMs-1200);
    assert.equal(expiring.offer.leftMs,1200);
    keep('shortOffer',expiring);
  }
  // 0.1 exposes fatigue adjustment. A certain refusal covers a pending decision.
  const reluctant=old.create(665);
  reluctant.mind=99;depart(reluctant);
  for(const name of ['incident','partCancelled','partDelivered','pickup','trafficDelay','addOffer','handoff','lastReceipt','tripleOffer'])assert.ok(rows.has(name),'missing '+name);
  return rows;
}

function replay(D,raw,choice='wait'){
  const original=JSON.parse(raw),G=D.game;
  let s=G.decode(raw);
  assert.equal(s.version,7);
  assert.ok(D.special.valid(s)&&D.living.valid(s)&&D.trips.valid(s));
  assert.equal(s.special.stats.paid,original.special?.stats?.paid??0);
  assert.equal(s.homeOnline,original.homeOnline??false);
  if(original.mode==='move')assert.equal(s.moveOnline,original.version>=5?original.moveOnline:false);
  if(original.version===7)assert.equal(s.version,7);else assert.equal(s.origin,original.version);
  assert.ok(s.ready&&!s.awaitQuest);
  if(original.version>=2){
    for(const k of ['dutyMin','streakMin','breakMin','routeMode','decisionSec','inbox','arrivals','trips','leg','steps'])
      eq(s[k],original[k],k+' retained');
    if(original.offer)assert.equal(s.offer.leftMs,original.offer.leftMs);
  }
  for(const k of ['t','day','minute','loc','seed','rng','mode','prompt','savings','cash','body','mind','sleepy','motivation','sat','debt','sleepDeficit','sleepRun','vigil','lastWake','plan','goals','owned','gear','vehicle','enabled','quest','weekCounts','rank','history','visited','until','returnNext']){
    eq(s[k],original[k],k+' retained');
  }
  for(const q of [...s.sessions,s.session].filter(Boolean)){
    assert.equal(q.work+q.breakMin,(q.end??s.t)-q.start,'break reconstruction');
  }
  if(original.job){
    assert.equal(s.job.p,original.job.p);
    assert.equal(s.job.total,original.job.total);
    assert.equal(s.job.earned,original.job.earned);
    assert.ok(s.job.initialEta>0);
    eq(s.job.orders.map(o=>o.pay),original.job.orders.map(o=>o.pay),'accepted fare');
    assert.equal(s.job.cancelled,original.job.orders.filter(o=>o.cancelled).length);
  }
  function reload(){
    const prior=G.encode(s);
    const view=G.view(s),risk=D.life.risk(s);
    assert.ok(Number.isFinite(risk.mins)&&Number.isFinite(view.trip.minutes));
    assert.equal(G.encode(s),prior,'opening the map changed a save');
    s=G.decode(prior);
    assert.equal(G.encode(s),prior,'0.7 reload changed a migrated save');
    assert.equal(s.cash+s.savings,D.life.cfg.wallet+D.life.cfg.reserve+sum(s,'gross')-sum(s,'expenses'),'cash conservation');
  }
  reload();
  const startCount=sum(s,'count'),startGross=sum(s,'gross');
  if(s.offer){
    const o=s.offer;
    assert.equal(o.pay,original.offer.pay);
    assert.ok(o.leftMs>0&&o.leftMs<=o.windowMs);
    if(o.addon)assert.equal(o.p,s.job.p);
    if(choice==='expire'){
      G.elapseOffer(s,o.leftMs);
      assert.equal(s.offer,null);
      assert.equal(G.act(s,'accept',o.id),false);
    }else{
      send(G,s,'accept',o.id);assert.equal(s.job.p,o.p);
    }
  }
  let cancelled=[],pending=s.job?.orders.filter(x=>!x.done&&!x.cancelled)||[];
  if(s.prompt==='incident'){
    if(choice==='cancel')cancelled=s.steps[0].ids.slice();
    send(G,s,'resolve',choice);
  }else if(s.prompt==='reluctant')send(G,s,'resolve','push');
  const remaining=pending.filter(o=>!cancelled.includes(o.id));
  const due=remaining.reduce((v,o)=>v+o.pay,0);
  reload();
  for(let step=0;step<1600;step++){
    if(s.mode==='home')break;
    if(s.prompt==='incident')send(G,s,'resolve','wait');
    if(s.offer)send(G,s,'reject',s.offer.id);
    if(s.mode==='idle'){send(G,s,'return');continue}
    assert.ok(G.tick(s),'migration blocked '+s.mode);
    if(step===0||step%45===0)reload();
  }
  assert.equal(s.mode,'home');
  assert.equal(sum(s,'count')-startCount,remaining.length,'orders credited once');
  assert.ok(sum(s,'gross')-startGross>=due,'fare loss on migration');
  if(!remaining.length)assert.equal(sum(s,'gross'),startGross,'unearned payout');
  assert.ok(!s.session&&!s.job&&!s.offer&&!s.prompt);
  send(G,s,'rest');tick(G,s,D.config.rest);
  assert.equal(s.mode,'home');
  reload();
  return {seed:s.seed,at:original.t,mode:original.mode,choice,paid:sum(s,'gross')-startGross};
}

function check(oldPath){
  const D=load(resolve(__dirname,'..')),results=[],errors=[];
  const original=!!oldPath&&existsSync(join(oldPath,'src','game.js'));
  let cases=new Map(),version=1;
  if(original){
    const old=load(oldPath);version=old.config.version;
    // Existing position IDs, restaurant IDs and in-progress edges must still resolve.
    for(const n of old.nodes)assert.equal(D.nodes[n.id].z,n.z);
    old.adj.forEach((row,i)=>row.forEach(e=>assert.ok(D.adj[i].some(x=>x.to===e.to),'missing old link '+i+' -> '+e.to)));
    for(const a of old.market.stores){
      const b=D.market.stores[a.id];
      assert.equal(a.node,b.node);assert.equal(a.name.replaceAll('生坂','鈴坂').replaceAll('桜町','桜凪町').replaceAll('南野','夕凪台').replaceAll('遠野','帆見野').replaceAll('青葉','風待').replaceAll('東都','潮路').replaceAll('港南','南帆'),b.name);
    }
    cases=fixtures(old);
  }
  if(original&&existsSync(join(oldPath,'examples'))){
    for(const file of readdirSync(join(oldPath,'examples')).sort()){
      if(!file.endsWith('.json'))continue;
      const raw=readFileSync(join(oldPath,'examples',file),'utf8');
      const saved=JSON.parse(raw);
      if(saved.version===version)cases.set(file+(saved.offer?' Offer':''),raw);
    }
  }else if(!original)throw new Error('Reference engine missing: '+oldPath);
  for(const [name,raw] of cases){
    const choices=/incident/i.test(name)?['wait','ask','cancel']:/offer/i.test(name)?['accept','expire']:['wait'];
    for(const choice of choices){
      try{results.push({name,...replay(D,raw,choice)})}
      catch(err){errors.push(name+' / '+choice+'\n'+err.stack.slice(0,680))}
    }
  }
  if(errors.length)throw new Error(errors.join('\n'));
  return {version,original,fixtures:cases.size,runs:results.length,results};
}
if(require.main===module){
  const args=process.argv.slice(2),arg=args.indexOf('--old');
  const roots=arg===-1?[1,2,3,4,5,6,7].map(v=>resolve(__dirname,'../reference/DeliveryTycoon-0.'+v)):[resolve(args[arg+1])];
  const suites=roots.map(check);
  const result={fixtures:suites.reduce((n,x)=>n+x.fixtures,0),runs:suites.reduce((n,x)=>n+x.runs,0),suites};
  if(args.includes('--json'))console.log(JSON.stringify(result,null,2));
  else for(const r of suites)console.log('PASS  0.'+r.version+' → 0.7.1 migration, '+r.fixtures+' saves, '+r.runs+' resume/replay branches');

}
module.exports={check};
