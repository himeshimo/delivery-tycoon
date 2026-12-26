'use strict';
// Movement decisions are exercised via game commands. The same serialized rider
// takes each branch, including the natural end of the old trip after a decline.
const assert=require('node:assert/strict');
for(const name of ['base','market','life','traffic','events','game','special','trips']) require('../src/'+name+'.js');
const D=globalThis.DT,{game:G,market:M,traffic:T}=D;
const send=(s,a,v)=>assert.ok(G.act(s,a,v),a+' '+v+' at '+s.mode+' '+s.t);
const clone=s=>G.decode(G.encode(s));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' versus '+b);
const ledger=s=>JSON.stringify([s.t,s.loc,T.position(s),s.leg,s.cash,s.body,s.mind,s.sleepy,s.fuelResidue,
  s.session.start,s.session.work,s.session.km,s.session.fuel,G.day(s).km,G.day(s).costs]);
const depart=(s,z)=>{send(s,'depart',z);if(s.prompt)send(s,'resolve','push')};
function settle(s){
  if(s.prompt)send(s,'resolve',s.prompt==='incident'?'wait':'push');
  if(s.offer)send(s,'reject',s.offer.id);
  if(s.reroute)send(s,'reroute','keep');
}
function complete(s,mode=s.mode){
 const limit=s.t+350;
 while(s.mode===mode&&s.t<limit){settle(s);G.tick(s)}
 assert.notEqual(s.mode,mode,'trip failed to finish');
}
function fork(s){
 const {mode,offer:o}=s,on=mode==='move'?'moveOnline':'homeOnline',end=s.steps[0].node;
 const start=ledger(s),steps=structuredClone(s.steps);
 assert.equal(o.during,mode);
 assert.equal(o.z,T.zone(s));assert.equal(o.z,G.zone(s));
 assert.ok(o.orders.every(a=>M.stores[a.store].z===o.z));
 assert.ok(o.orders.every(a=>s.enabled[o.p]&&M.isOpen(s,a.store)));
 assert.equal(G.skip(s,50),0);
 assert.equal(ledger(s),start);
 assert.equal(G.elapseOffer(s,1e6,true),false);
 assert.equal(s.offer.leftMs,o.windowMs);
 assert.equal(G.elapseOffer(s,o.windowMs-1),false);
 assert.equal(s.offer.leftMs,1);
 for(const action of ['reject','expire','offline','disable']){
   const y=clone(s);
   if(action==='reject')send(y,'reject',o.id);
   if(action==='expire')assert.equal(G.elapseOffer(y,1),true);
   if(action==='offline')send(y,on,false);
   if(action==='disable')send(y,'platform',o.p);
   assert.equal(y.offer,null);
   assert.equal(G.act(y,'accept',o.id),false);
   assert.equal(y.mode,mode);
   assert.equal(ledger(y),start);
   assert.deepEqual(y.steps,steps);
   assert.equal(y.inbox[0].result,action==='expire'?'時間切れ':'見送り');
   complete(y);
   assert.equal(y.loc,end);
   assert.equal(y.mode,mode==='move'?'idle':'home');
 }
 const y=clone(s),preview=G.view(y),trip=T.plan(y,o.orders);
 assert.equal(preview.steps[0].type,'pickup');
 assert.ok(!preview.steps.some(b=>b.type==='move'));
 assert.ok(trip.extraKm>=s.leg.km*s.leg.remaining/s.leg.total);
 close(trip.km,o.km);close(trip.extraKm,o.km);
 assert.equal(trip.minutes,o.eta);
 assert.equal(preview.trip.nodes[0],s.leg.to);
 send(y,'accept',o.id);
 assert.equal(y.mode,'delivery');assert.equal(y.job.from,o.z);
 assert.equal(y.job.startKm,s.session.km);
 assert.equal(y.job.startFuel,s.session.fuel);
 assert.deepEqual(y.steps,preview.steps);
 assert.equal(ledger(y),start);
 assert.equal(G.act(y,'accept',o.id),false);
 assert.equal(G.act(y,'platform',(o.p+1)%4),false);
 // Inject an invalid add-on from another brand to verify the core lock,
 // even if a caller disregards the interface and the generator.
 const foreign=clone(y);
 foreign.offer={...o,p:(o.p+1)%4,addon:true,orders:o.orders.slice(0,1)};
 assert.equal(G.act(foreign,'accept',o.id),false);
 assert.equal(foreign.job.p,o.p);
 assert.throws(()=>clone(foreign));
 const live=clone(y);
 assert.equal(ledger(live),start);
 complete(live);
 assert.equal(live.mode,'idle');
 assert.ok(live.session.km>s.session.km);
 assert.equal(live.session.count,o.orders.length);
 assert.equal(live.session.work,live.t-live.session.start);
 close(live.session.fuel+live.fuelResidue,live.session.km*D.life.vehicles[live.vehicle].kmCost);
 assert.equal(live.trips[0].p,o.p);
 assert.equal(live.trips[0].count,o.orders.length);
 close(live.trips[0].km,live.session.km-s.session.km);
 const exhausted=clone(s);
 exhausted.body=100;
 assert.equal(G.act(exhausted,'accept',o.id),false);
 G.tick(exhausted);
 assert.equal(exhausted.mode,'return');
 assert.ok(exhausted.session.forced);
 assert.equal(G.online(exhausted),false);
 assert.equal(G.act(exhausted,'homeOnline',true),false);
 while(exhausted.mode==='return'){
   assert.ok(exhausted.t<s.t+350);
   assert.ok(!exhausted.offer&&!exhausted.job);G.tick(exhausted);
 }
 assert.equal(exhausted.mode,'home');
 assert.equal(exhausted.sessions.at(-1).count,0);
 return {seed:s.seed,mode,elapsed:s.session.work,km:s.session.km,zone:o.z,brand:o.p,chargeableKm:o.km};
}
function run(){
 const branches={};
 let offers=0,moving=0,crossing=0,arrivalWithOffer=false;
 for(let seed=1;seed<=32;seed++){
  const s=G.create(seed),target=seed%2?0:8;
  send(s,'moveOnline',true);send(s,'homeOnline',true);depart(s,target);
  for(const mode of ['move','return']){
    if(mode==='return')send(s,'return');
    const start=s.t;
    while(s.mode===mode){
      assert.ok(s.t-start<350);
      if(s.offer){
        offers++;
        assert.equal(s.offer.z,T.zone(s));
        const local=M.read(s,s.offer.z).frequency,actual=M.dispatchChance(s,s.offer.z);
        if(s.leg?.km>10)assert.ok(actual<local);
        else assert.equal(actual,local);
        // A direct simulation tick can advance without going through the UI's
        // real-time decision clock. Even then no offer may survive check-in.
        if(!arrivalWithOffer&&mode==='return'&&T.home(s).minutes<4){
          const arriving=clone(s),stale=arriving.offer.id;
          while(arriving.mode==='return'&&arriving.t<s.offer.expires)G.tick(arriving);
          if(arriving.mode==='home'&&arriving.t<s.offer.expires){
            assert.equal(arriving.offer,null);
            assert.equal(G.act(arriving,'accept',stale),false);
            assert.equal(clone(arriving).mode,'home');
            arrivalWithOffer=true;
          }
        }
        const edge=s.leg;
        if(edge&&edge.remaining<edge.total&&edge.remaining>=2&&D.nodes[edge.from].z!==s.offer.z){
          crossing++;
          assert.equal(D.nodes[edge.to].z,s.offer.z);
          assert.ok(edge.remaining<=edge.total/2);
          if(!branches[mode]&&s.offer.orders.length===1)branches[mode]=fork(s);
        }
        send(s,'reject',s.offer.id);
      }
      G.tick(s);
      if(s.mode===mode)moving++;
    }
    assert.equal(s.loc,mode==='move'?9*target+4:D.config.home);
  }
 }
 assert.ok(offers>0&&crossing>0&&branches.move&&branches.return&&arrivalWithOffer);
 // During offline relocation the rider's services stay enabled. They become
 // available again as soon as the rider is stationary.
 for(const mask of ['road','apps']){
  const s=G.create(8812);
  if(mask==='road'){send(s,'moveOnline',false);send(s,'homeOnline',false)}
  else for(let p=0;p<4;p++)send(s,'platform',p);
  depart(s,0);
  for(const mode of ['move','return']){
    if(mode==='return')send(s,'return');
    while(s.mode===mode){
      assert.ok(!s.offer&&s.t<1000);
      G.tick(s);
    }
    assert.equal(s.inbox.length,0);
    if(mode==='move'&&mask==='road')assert.equal(G.online(s),true);
  }
 }
 return {journeys:64,minutes:moving,offers,crossing,branches};
}
if(require.main===module)console.log(JSON.stringify(run(),null,2));
