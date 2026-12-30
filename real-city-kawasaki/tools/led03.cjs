// Run with "node tools/led03.cjs". No renderer, network or third-party
// testing packages. Loads the same local Three.js, rail and terrain definitions.
'use strict';
const assert=require('node:assert/strict');
const T=require('../vendor/three.min.js'),Geo=require('./prepare.js'),Railway=require('../railway.js');
const osm=require('../data/osm.json'),dem=require('../data/dem.json'),pl=require('../data/plateau.json');
const bundle=Geo.prepare(osm,dem,pl),buildings=pl.buildings;
const w=require('../integrity.js').prepare(bundle,buildings).width;
const {H}=require('../landscape.js').prepare(osm,dem,w,Geo);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(),rail=Railway.create({T,scene,osm,H,w,buildings});
const Led03=require('../engine/led03.js');
const led=Led03(T,rail);
const cues={'JR登戸':'station','宿河原':'shuku','小田急登戸':'odakyu','向ヶ丘遊園':'yuen'};
const reports={};
const tick=(dt,config={})=>{
  rail.update(dt,cam,{full:true,volume:0});
  led.update(dt,config);
};
for(const [name,cue] of Object.entries(cues)){
  const active=()=>led.stats().stations[name];
  rail.cue(cue);
  tick(0);
  const first=active();
  assert.equal(first.state,'接近');
  assert.ok(Math.abs(first.etaSeconds-16.4)<.01);
  assert.ok(first.nextSeconds>first.etaSeconds+60);
  assert.ok(first.departure && first.next && first.departure!==first.next);
  assert.equal(first.destination,cue==='station'||cue==='shuku'?'立川':'新宿');
  const train=rail.trains.find(t=>t.stops.some(s=>s.name===name));
  const d=train.d;
  led.update(0,{phase:'night'});
  assert.equal(train.d,d);
  assert.equal(led.stats().clock,'20:00');
  assert.equal(active().departure,'20:00');
  tick(4.5,{phase:'day'});
  assert.equal(active().state,'停車中');
  assert.equal(active().etaSeconds,train.wait);
  tick(9.5);
  assert.equal(active().state,'発車間近');
  tick(2.6);
  assert.equal(active().state,'発車');
  const err=first.nextSeconds-(16.6+active().etaSeconds);
  assert.ok(Math.abs(err)<.3,err);
  tick(first.nextSeconds-16.6-1);
  const actual=active();
  assert.equal(actual.state,'発車間近');
  assert.ok(Math.abs(actual.etaSeconds-1)<.6,actual.etaSeconds);
  reports[name]={cue,cycles:train.cycles,error:+(actual.etaSeconds-1).toFixed(3)};
}
led.update(0,{phase:'morning'});
assert.equal(led.stats().clock,'08:00');
led.update(0,{phase:'evening'});
assert.equal(led.stats().clock,'17:30');
led.update(6.5*3600);
assert.equal(led.stats().clock,'00:00');

// Canvas API smoke test only. Actual text shaping and colours require a browser.
const text=[];
let arcs=0;
const ctx={
  fillText(t){text.push(t);}, measureText(t){return {width:t.length*30};},
  getImageData(){return {data:new Uint8Array(64*64*4)};},
  save(){},restore(){},scale(){},fillRect(){},fill(){},beginPath(){},moveTo(){},
  arc(x,y){arcs++; assert.ok(x>=16 && x<=864 && y>=74 && y<=288);}
};
global.document={createElement(){return {getContext(){return ctx;}};}};
for(const station of Object.keys(cues)){
  const unit=led.create({station,double:true});
  const size=new T.Box3().setFromObject(unit).getSize(new T.Vector3());
  assert.ok(size.distanceTo(new T.Vector3(1.90,1.03,.16))<1e-6);
  assert.equal(unit.children[1].material,unit.children[2].material);
  const other=led.create({station,hang:0});
  assert.equal(unit.children[1].material,other.children[1].material);
  led.create({station,reverse:true});
}
assert.ok(arcs>4*128*32,'LED dot raster was not exercised');
assert.ok(text.includes('新宿') && text.includes('片瀬江ノ島方面'));
assert.equal(led.stats().screens,8);
assert.equal(led.stats().boards,12);
assert.equal(led.stats().redraws,8);
led.update(0,{enabled:false});
assert.equal(led.stats().visible,0);
led.update(0,{camera:cam});
assert.equal(led.stats().visible,12);
assert.equal(led.stats().redraws,8);
cam.position.set(400,0,0);
led.update(0,{camera:cam});
assert.equal(led.stats().visible,0);
led.update(0,{phase:'night'});
assert.equal(led.stats().redraws,16);
led.dispose();
assert.equal(led.stats().boards,0);
delete global.document;
console.log(JSON.stringify({reports,arcs,ok:true}));
