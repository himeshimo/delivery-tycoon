'use strict';
// node tests/roads.js — no packages, DOM or archived installation required.
const assert=require('node:assert/strict');
for(const name of ['base','market','life','traffic','events','game'])require('../src/'+name+'.js');
const D=globalThis.DT,G=D.game,M=D.market,T=D.traffic;
const modes=['time','distance','quiet','gentle','vehicle'];
const link=(a,b)=>D.adj[a].find(n=>n.to===b)?.e;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' <> '+b);
const centers=D.zones.map(z=>z.id*9+4);
function state(seed=9955,vehicle=2,hour=18,rain=1){
  const s=G.create(seed);
  s.vehicle=vehicle;
  s.t=s.minute=hour*60;
  M.weather(s,rain);
  return s;
}
// Independent, exhaustive Dijkstra oracle for the km policy.
function distances(s,start){
  const markets=D.zones.map(z=>M.read(s,z.id));
  const remaining=new Set(D.nodes.map(n=>n.id)),dist=D.nodes.map(()=>Infinity);
  dist[start]=0;
  while(remaining.size){
    let node;
    for(const n of remaining)if(node==null||dist[n]<dist[node])node=n;
    remaining.delete(node);
    for(const {to,e} of D.adj[node]){
      if(T.street(e,markets,s.minute).closed)continue;
      dist[to]=Math.min(dist[to],dist[node]+e.km);
    }
  }
  return dist;
}
function verifyGraph(){
  assert.deepEqual(Object.keys(T.modes),[...modes,'auto']);
  const keys=new Set();
  for(const e of D.edges){
    assert.equal(link(e.a,e.b),e);assert.equal(link(e.b,e.a),e);
    assert.ok(e.km>0&&e.slope>=0&&e.slope<=1&&T.roads[e.kind]);
    keys.add([e.a,e.b].sort().join());
  }
  assert.equal(keys.size,D.edges.length);
  // A v0.1 save may be on any doorstep or partway along any original edge.
  for(let n=0;n<81;n++){
    assert.equal(D.nodes[n].z,Math.floor(n/9));
    if(n%3!==2)assert.ok(link(n,n+1));
    if(n%9<6)assert.ok(link(n,n+3));
  }
  for(const [a,b] of [[5,12],[7,37],[14,21],[17,48],[16,46],[23,30],[25,55],[24,47],[26,33],[34,56],[41,48],[43,63],[38,15],[50,57],[52,65],[53,60],[61,73],[35,74],[68,75],[60,65],[59,33],[44,51],[20,27]])
    assert.ok(link(a,b));
  const s=state();
  for(const z of D.zones)M.force(s,'festival',z.id);
  const markets=D.zones.map(z=>M.read(s,z.id));
  assert.ok(markets.every(m=>m.closed));
  let routes=0;
  for(const a of centers){
    const expected=distances(s,a);
    for(const {id:b} of D.nodes){
      const p=T.path(s,a,b,'distance');
      near(expected[b],p.km);
      if(a!==D.config.home)continue;
      for(const mode of modes){
        const r=T.path(s,a,b,mode);
        assert.equal(r.nodes[0],a);
        assert.equal(r.nodes.at(-1),b);
        assert.equal(r.nodes.length,new Set(r.nodes).size);
        assert.ok(Number.isFinite(r.minutes));
        for(let i=1;i<r.nodes.length;i++)assert.ok(!T.street(link(r.nodes[i-1],r.nodes[i]),markets,s.minute).closed);
        routes++;
      }
    }
  }
  console.log('PASS  '+D.nodes.length+' nodes, '+D.edges.length+' undirected links, 131 legacy links, '+D.edges.filter(x=>x.bridge).length+' bridges, '+D.edges.filter(x=>x.cross).length+' crossings');
  console.log('PASS  All station closures active: '+centers.length*D.nodes.length+' shortest-distance comparisons, '+routes+' connected policy paths');
}
// 9 dispatch centers → 80 other addresses. Deterministic route previews, not
// measured earnings. Compare the same weather and traffic under every policy.
function compare(){
  let total=0;
  const stats={};
  for(let v=0;v<D.life.vehicles.length;v++){
    const s=state(9955,v),before=G.encode(s);
    const rows=modes.map(mode=>({mode,changed:0,km:0,min:0,congestedKm:0,hillKm:0,crossings:0}));
    let count=0;
    for(const from of centers)for(let dest=0;dest<81;dest++){
      if(from===dest)continue;
      const trips=modes.map(mode=>T.path(s,from,dest,mode));
      const [fast,short]=trips;
      trips.forEach((r,i)=>{
        assert.ok(r.km+1e-7>=short.km);
        assert.ok(r.minutes+1e-7>=fast.minutes);
        const row=rows[i],x=r.exposure;
        row.changed+=+(r.nodes.join()!==fast.nodes.join());
        row.km+=r.km;
        row.min+=r.minutes;
        row.congestedKm+=x.jamKm;
        row.hillKm+=x.hillKm;
        row.crossings+=x.crossings;
      });
      count++;
    }
    total+=count*rows.length;
    assert.equal(G.encode(s),before);
    for(const row of rows.slice(1))assert.ok(row.changed>count*.1);
    assert.ok(rows[2].congestedKm<rows[0].congestedKm*.8);
    assert.ok(rows[3].hillKm<rows[0].hillKm);
    assert.ok(rows[3].crossings<rows[1].crossings);
    stats[v]=rows;
    if(v===2){
      for(const r of rows)for(const k of ['km','min','congestedKm','hillKm'])r[k]=+(r[k]/count).toFixed(2);
      console.log('50cc, Monday 18:00, light rain, seed 9955, '+count+' routes: means per trip, counts of changed paths and crossings');
      console.table(rows);
    }
  }
  assert.ok(stats[5][0].min<stats[0][0].min);
  console.log('PASS  '+total+' route previews across all six vehicles and five policies');
}
function updates(){
  const s=state(33,2,10,0);
  const normal=T.path(s,49,40);
  M.force(s,'works',5);
  const works=T.path(s,49,40);
  assert.ok(works.minutes>normal.minutes);
  M.weather(s,3);
  assert.ok(T.path(s,49,40).minutes>works.minutes);
  s.vehicle=0;
  assert.ok(T.path(s,49,40).minutes>works.minutes);
  // A closure is discovered mid-edge. Finish the current edge before turning.
  const x=state(2,2,11,0);
  x.loc=48;x.routeMode='distance';x.steps=[{node:50}];x.job={delays:{}};
  assert.deepEqual(T.path(x,48,50).nodes,[48,49,50]);
  T.moveMinute(x);x.t++;x.minute++;
  assert.equal(x.leg?.to,49);
  near(T.home(x).km,x.leg.km*x.leg.remaining/x.leg.total);
  M.force(x,'festival',5);
  const detour=T.itinerary(x,x.steps);
  assert.equal(detour.nodes[0],49);
  assert.ok(detour.exposure.detour&&detour.nodes.length>2);
  assert.deepEqual(x.job.delays,{});
  while(x.loc!==50){
    assert.ok(x.minute<11*60+40);
    T.moveMinute(x);x.t++;x.minute++;
  }
  assert.ok(x.job.delays['通行止め迂回']>0);
  assert.ok(x.steps[0].trail.length>2);
  console.log('PASS  Same-minute rerouting, weather, construction, vehicle, partial return and in-flight closure');
}
function motion(){
  const totals={};
  let journeys=0;
  for(let seed=1;seed<=72;seed++){
    const s=state(seed,seed%6,seed%2?8:17,seed%4);
    s.routeMode=modes[seed%modes.length];
    const [from,to]=[[40,41],[49,58],[31,67],[4,76],[22,40],[58,49]][seed%6];
    if(seed%3===0)s.routeMode='distance';
    if(seed%2===1)M.force(s,'works',5);
    s.loc=from;s.job={delays:{}};s.steps=[{node:to}];
    let elapsed=0,accounted=0,km=0;
    while(s.loc!==to){
      assert.ok(++elapsed<360,'non-terminating path '+seed);
      const result=T.moveMinute(s);
      km+=result.km;
      const charged=sum(Object.values(s.job.delays));
      assert.ok(charged-accounted>=0&&charged-accounted<=1);
      accounted=charged;
      if(s.leg)assert.ok(s.leg.speedKmh>0&&T.roads[s.leg.kind]);
      s.t++;s.minute++;
    }
    const nodes=[...s.steps[0].trail,to];
    near(km,sum(nodes.slice(1).map((n,i)=>link(nodes[i],n).km)));
    assert.ok(accounted<elapsed);
    for(const [k,v] of Object.entries(s.job.delays))totals[k]=(totals[k]||0)+v;
    journeys++;
  }
  for(const k of ['踏切待ち','信号待ち','渋滞','工事徐行','車線規制'])assert.ok(totals[k]>0,k);
  console.log('PASS  '+journeys+' seeded journeys; no stuck trips, lost km or duplicate delay minutes',totals);
}
function forcedReturn(){
  let n=0;
  for(let v=0;v<D.life.vehicles.length;v++)for(const [i,mode] of modes.entries()){
    const s=G.create(161+v*modes.length+i);
    s.vehicle=v;s.owned=[...new Set([0,2,v])];
    M.weather(s,i%4);
    assert.ok(G.act(s,'route',mode));
    assert.ok(G.act(s,'moveOnline',false));
    assert.ok(G.act(s,'homeOnline',true)); // hard limit must override return preferences
    assert.ok(G.act(s,'depart',v%2?0:8));
    if(s.prompt)assert.ok(G.act(s,'resolve','push'));
    for(let j=0;j<200&&s.mode==='move';j++){
      G.tick(s);
      if(s.leg?.total>=7)break;
    }
    assert.ok(s.leg);
    M.force(s,'festival',5);
    s.body=99.9999;
    G.tick(s);
    assert.equal(s.mode,'return');
    const start=s.t;
    const rider=G.decode(G.encode(s));
    while(rider.mode==='return'&&rider.t-start<360){
      assert.ok(T.home(rider).minutes>0);
      assert.equal(rider.offer,null);
      G.tick(rider);
    }
    assert.equal(rider.mode,'home');
    assert.equal(rider.loc,D.config.home);
    assert.equal(T.home(rider).minutes,0);
    n++;
  }
  console.log('PASS  '+n+' mid-leg forced returns after reloading at the fatigue limit');
}
verifyGraph();
compare();
updates();
motion();
forcedReturn();
