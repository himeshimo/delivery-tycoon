'use strict';
// node tests/living5.js
// Drive user actions through the actual game. Pin only weather, hunger and
// initial condition where a matched pair isolates the effect being tested.
const assert=require('node:assert/strict');
for(const name of ['base','market','life','traffic','events','special','living','trips','game'])require('../src/'+name+'.js');
const D=globalThis.DT,{game:G,market:M,living:H,life:L}=D;
const act=(s,a,v)=>assert.ok(G.act(s,a,v),[s.day,D.clock(s.minute),s.mode,a,v].join(' '));
const denied=(s,a,v)=>{
  const raw=G.encode(s);
  assert.equal(G.act(s,a,v),false,a+' '+v+' should be unavailable');
  assert.equal(G.encode(s),raw);
};
const tick=(s,n)=>{for(let i=0;i<n;i++)assert.ok(G.tick(s))};
const finish=s=>{assert.ok(s.until>s.t);tick(s,s.until-s.t)};
const saved=s=>{
  const raw=G.encode(s),again=G.decode(raw);
  assert.equal(G.encode(again),raw);
  return again;
};
function prepare(id,manual){
  const s=G.create(7301,true);
  act(s,'style',id);
  if(manual)act(s,'schedule',manual);
  act(s,'quest',0);
  act(s,'start');
  assert.equal(s.minute,s.schedule.wake);
  assert.equal(s.t,s.lastWake);
  assert.ok(s.logs.every(x=>x.t<=s.t));
  assert.ok(s.market.next>s.t);
  return s;
}
function leave(s){
  // No interruptions from offers when exercising time and recovery.
  for(let i=0;i<4;i++)if(s.enabled[i])act(s,'platform',i);
  act(s,'depart');
  if(s.prompt==='reluctant')act(s,'resolve','push');
  assert.equal(s.mode,'idle');
}
function back(s){
  act(s,'return');
  assert.equal(s.mode,'home');
  assert.equal(s.ended,false);
}
function at(id,minute){
  const s=prepare(id);
  M.weather(s,0);
  tick(s,(minute+1440-s.minute)%1440);
  return s;
}

assert.equal(H.styles.length,7);
for(const style of H.styles){
  const s=prepare(style.id),goals=s.goals.slice(),start=s.t;
  assert.equal(s.style,style.id);
  assert.deepEqual(goals,style.goals);
  assert.notEqual(s.goals,style.goals);
  assert.deepEqual(s.schedule,style.schedule);
  assert.notEqual(s.schedule,style.schedule);
  assert.equal(s.market.seed,G.create(7301).market.seed);
  const before=G.encode(s),advice=H.hint(s);
  assert.ok(advice.text&&advice.nextPeak>start&&advice.nextStart>start);
  assert.equal(M.periodOf(Math.floor(advice.nextPeak/1440),advice.nextPeak%1440),advice.peakName);
  assert.equal(G.encode(s),before,'render must not advance state');
  act(s,'style',(style.id+1)%7);
  assert.deepEqual(s.goals,goals);
  assert.equal(s.t,start);
  saved(s);
}
{
  const custom={wake:1000,start:1255,pause:1420,resume:2,end:275,bed:420};
  const s=prepare(4,custom);
  custom.wake=0;
  assert.equal(s.schedule.wake,1000);
  for(const v of [-1,7,'1',null,1.5])denied(s,'style',v);
  for(const v of [null,{},[],{...custom,end:1440},{...custom,resume:1410},{...custom,bed:55.1}])denied(s,'schedule',v);
  act(s,'schedule',{...custom,pause:550,resume:550});
  act(s,'schedule',{...custom,start:0,end:0});
  assert.equal(s.t,1000);
  saved(s);
}
{
  const s=at(1,805);
  leave(s);tick(s,55);
  assert.match(H.advice(s).text,/再出発/);
  denied(s,'endDay');
  back(s);
  const h=H.hint(s);
  assert.equal(h.night,false);
  assert.equal(h.nextStart,1050);
  assert.match(h.text,/夜ピーク/);
  const duty=s.dutyMin;
  act(s,'living','homeMeal');finish(s);
  act(s,'living','nap');finish(s);
  assert.equal(s.lastNap,true);
  assert.equal(s.dutyMin,duty);
  act(s,'living','rest');finish(s);
  tick(s,1020-s.t);
  assert.match(H.hint(s).text,/再出発/);
  leave(s);tick(s,60);back(s);
  assert.equal(s.sessions.length,2);
  assert.equal(G.day(s).work,115);
  assert.equal(s.dutyMin,115);
  act(s,'endDay');
  assert.equal(s.ended,true);
  assert.equal(s.t,1080);
  assert.ok(['free','meal','sleep'].includes(H.hint(saved(s)).kind));assert.equal(H.hint(s).phase,'稼働終了');
  act(s,'endDay');
  assert.equal(s.ended,false);
  act(s,'endDay');
  leave(s);
  assert.equal(s.ended,false);
  back(s);
  act(s,'endDay');
  act(s,'sleep',8);
  finish(s);
  assert.equal(s.ended,false);
  assert.equal(s.dutyMin,0);
  assert.equal(s.day,1);
}
{
  const s=at(4,1425);
  assert.equal(H.hint(s).night,false);
  assert.equal(H.hint(s).nextStart,1440);
  leave(s);tick(s,40);back(s);
  assert.equal(s.day,1);
  assert.equal(s.sessions[0].work,40);
  assert.deepEqual(s.history.map(d=>d.work),[15,25]);
  assert.equal(H.hint(s).night,false);
  act(s,'endDay');leave(s);tick(s,10);back(s);
  saved(s);
  const ordinary=at(1,1360);
  assert.equal(H.hint(ordinary).night,true);
  leave(ordinary);back(ordinary);
  const late=at(0,1400);
  assert.equal(H.hint(late).bed,1400);
}
{
  const s=prepare(2);
  tick(s,900-s.t);
  const read=M.read;
  try{
    M.read=(v,z)=>({...read(v,z),quiet:true,surge:false});
    assert.match(H.hint(s).text,/短く休み/);
    M.weather(s,0);
    M.read=(v,z)=>({...read(v,z),quiet:false,surge:true});
    assert.match(H.hint(s).text,/単価が上向き/);
  }finally{M.read=read}
  const rainy=G.create(42);
  M.weather(rainy,2);
  const rev=rainy.market.rev;
  act(rainy,'living','free');
  finish(rainy);
  assert.equal(rainy.t,720);
  assert.ok(rainy.special.list.some(x=>x.kind==='rain'));
  assert.ok(rainy.market.rev>rev);
  assert.ok(rainy.hunger>H.cfg.startingHunger);
  assert.ok(rainy.special.unread);
  saved(rainy);
}

const menu=H.actions(G.create(7301));
assert.equal(menu.length,10);
for(const item of menu){
  const s=G.create(7301);
  Object.assign(s,{hunger:95,body:66,mind:52,sleepy:57});
  const start=s.t,cash=s.cash,assets=s.cash+s.savings;
  act(s,'living',item.id);
  denied(s,'living',item.id);
  assert.ok(H.actions(s).every(x=>x.disabled));
  tick(s,3);
  const again=saved(s);
  finish(again);finish(s);
  assert.deepEqual(again,s);
  assert.equal(s.cash,cash-item.cost);
  assert.equal(G.day(s).assets,assets-item.cost);
  assert.equal(G.day(s).costs.living,item.cost);
  assert.equal(s.t,start+item.minutes);
  assert.equal(s.activity,null);
  assert.equal(s.mode,'home');
  assert.equal(s.meals,+!!item.food);
  if(item.food){
    assert.ok(Math.abs(s.hunger-(95-item.food))<.01);
    assert.equal(s.lastMeal,s.t);
  }
  if(item.id==='free')assert.ok(s.sat>68);
  if(item.id==='nap')assert.ok(s.lastNap&&s.sleepy<57);
  if(item.id==='prep')assert.ok(s.motivation>76);
}
for(const item of [...menu.filter(x=>x.food&&x.id!=='homeMeal'),L.breaks[2]]){
  const s=G.create(7301);
  s.hunger=93;
  leave(s);
  const start=s.t;
  assert.equal(H.actions(s).length,3);
  denied(s,'living','homeMeal');
  if(item.id)act(s,'living',item.id);else act(s,'takeBreak',2);
  tick(s,4);
  assert.ok(s.hunger>70&&s.hunger<93);
  saved(s);finish(s);
  assert.equal(s.mode,'idle');
  assert.equal(s.meals,1);
  assert.equal(s.lastMeal,start+item.minutes);
  assert.equal(s.session.breakCost,item.cost);
  assert.equal(s.session.breakMin,item.minutes);
  assert.equal(G.day(s).breakCost,item.cost);
  back(s);
  assert.equal(s.sessions[0].fareExpenses,item.cost);
}
{
  const s=G.create(7301);
  s.hunger=82;
  leave(s);
  act(s,'living','dine');
  tick(s,2);
  const h=s.hunger;
  back(s);
  assert.ok(h>75&&h<82);
  assert.equal(s.meals,0);
  assert.equal(s.activity,null);
  assert.equal(s.sessions[0].fareExpenses,780);
  saved(s);
  s.cash=-200;
  denied(s,'living','store');
  act(s,'living','homeMeal');finish(s);
  assert.equal(s.cash,-200);
  assert.equal(s.meals,1);
  denied(s,'living','homeMeal');
  denied(s,'living','dine');
  const sleepy=G.create(7301);
  Object.assign(sleepy,{body:90,sleepy:90,debt:45});
  for(let i=0;i<12;i++){act(sleepy,'living','rest');finish(sleepy)}
  assert.ok(sleepy.body>30&&sleepy.debt>30&&sleepy.sleepy>40);
}
{
  const s=G.create(55),f=saved(s);
  s.hunger=f.hunger=90;
  act(s,'overnight',{bed:720,wake:1200});
  act(f,'overnight',{bed:660,wake:1140});
  assert.equal(s.meals,1);
  assert.equal(f.meals,0);
  assert.ok(f.hunger>s.hunger+50);
  assert.equal(s.lastMeal,685);
  assert.equal(s.cash,f.cash);
  saved(s);
}
{
  const co=G.create(55);
  const from=(hungry,rain,gear=[])=>{
    const s=saved(co);
    leave(s);
    s.hunger=hungry;
    s.gear=gear;
    M.weather(s,rain);
    tick(s,120);
    return s;
  };
  const dry=from(20,0),empty=from(100,0),wet=from(20,3),raincoat=from(20,3,[1]);
  assert.ok(empty.body>dry.body&&empty.mind>dry.mind&&empty.motivation<dry.motivation);
  assert.ok(empty.body<dry.body*1.15&&empty.mind<dry.mind*1.15);
  assert.equal(empty.mode,'idle');
  assert.equal(H.advice(empty).kind,'rest');
  assert.ok(wet.mind>raincoat.mind&&raincoat.mind>dry.mind);
  assert.ok(wet.motivation<raincoat.motivation&&raincoat.motivation<dry.motivation);
  assert.ok(L.departure(wet).intention<L.departure(raincoat).intention);
  const normal=structuredClone(dry),rainy=structuredClone(dry);
  M.weather(rainy,2);
  L.reward(normal,1600,1);L.reward(rainy,1600,1);
  assert.ok(rainy.mind<normal.mind&&rainy.motivation>normal.motivation);
}
{
  const s=prepare(1);
  act(s,'living','coffee');
  for(const mod of [{style:9},{activityAt:s.t+1},{hunger:101},{activity:'nap'},{lastMeal:s.t+1},{homeCare:-1},{schedule:{}}]){
    assert.throws(()=>G.decode(G.encode({...s,...mod})));
  }
  const legacy=G.create();
  H.migrate(legacy);
  assert.ok(H.valid(legacy));
}
console.log('PASS   7 styles, plans, two shifts, night work, home time, 10 activities, roadside meals, hunger, weather and interrupted saves');
