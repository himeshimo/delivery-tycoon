'use strict';
// node tests/sky.js [--paint [--out EXISTING_PATH]]
// Native raster checks optionally use @napi-rs/canvas. No browser globals or
// external packages are needed for the lighting and traffic regression tests.
const assert=require('node:assert/strict');
for(const file of ['base','market','life','traffic','events','game','city'])require('../src/'+file+'.js');
const D=globalThis.DT,{sky,flow}=D.city;
const at=(minute,rain=0)=>sky({minute,rain});
assert(at(360).dawn>.8);
assert(at(720).night===0&&at(720).lamps===0);
assert(at(1055).dusk>.95&&at(1055).lamps>.5);
assert(at(1230).lamps===1&&at(1230).late===0);
assert(at(180).late===1&&at(180).lamps<at(1230).lamps);
assert(at(720,3).wet===1&&at(720,1).wet<.5);
assert(sky({minute:720,weather:'曇り'}).sun<at(720).sun);
assert(at(720,1).sun>at(720,3).sun);
for(let m=0;m<1440;m++){
  const a=at(m),b=at((m+1)%1440);
  for(const k of ['dawn','dusk','night','lamps','late','cloud','wet','sun']){
    assert(a[k]>=0&&a[k]<=1,k+' out of range at '+m);
    assert(Math.abs(b[k]-a[k])<.02,k+' discontinuity at '+m);
  }
}
for(const k of new Set(D.edges.map(e=>e.kind))){
  const light=flow(k,{jam:.13},0),jam=flow(k,{jam:.8},0);
  assert(light.speed>jam.speed&&jam.density>light.density);
  assert(flow(k,{jam:.8,queue:4},0).speed<jam.speed);
  assert(flow(k,{jam:.13},1).speed<light.speed);
  assert(flow(k,{jam:.13,works:true},0).speed<light.speed);
  assert.deepEqual(flow(k,{jam:1,queue:5,closed:true},1),{density:0,speed:0});
}
function sample(minute,rain=0,mode='demand'){
  const s=D.game.create();
  s.minute=minute;s.t=minute;
  D.market.weather(s,rain);
  const v=D.game.view(s,null,mode);
  const open=v.markets.reduce((n,m)=>{
    assert.equal(m.open,m.openStores.length);return n+m.open;
  },0);
  const traffic=D.edges.reduce((n,e)=>n+flow(e.kind,D.traffic.street(e,v.markets,v.minute),v.rain/3).density,0);
  return {s,v,open,traffic};
}
const noon=sample(720),late=sample(156);
assert(noon.open>late.open&&noon.traffic>late.traffic);
console.log('Lighting continuity, weather, traffic and store activity OK');
if(!process.argv.includes('--paint'))process.exit(0);
const fs=require('node:fs'),path=require('node:path'),native=require('@napi-rs/canvas');
const out=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:null;
let pending=null,clock=0;
globalThis.performance={now:()=>clock};
globalThis.window={devicePixelRatio:1,setTimeout(f,ms){assert(!pending&&ms>=62.5);pending=f}};
globalThis.document={hidden:false,createElement:()=>native.createCanvas(1,1)};
globalThis.ResizeObserver=class {observe(){}};
const width=900,height=600;
const c=Object.assign(native.createCanvas(width,height),{
  style:{},addEventListener(){},getBoundingClientRect:()=>({width,height,left:0,top:0})
});
const city=D.city.mount(c,()=>{});
const data=()=>c.getContext('2d').getImageData(0,0,width,height).data;
const diff=(a,b)=>a.reduce((n,x,i)=>n+(x!==b[i]),0);
for(const [name,minute,level,mode] of [
  ['noon',720],['dusk',1055],['night',1200],['rain',1115,3],['late',156],['dawn',360],['traffic',1073,1,'traffic']
]){
  const {s,v,open}=sample(minute,level,mode),before=D.game.encode(s);
  city.draw({...v,speed:0,fx:true,freeze:true});
  assert(!pending);assert.equal(before,D.game.encode(s));
  const rgb=data();
  const avg=Math.round(rgb.reduce((n,x,i)=>n+(i%4===3?0:x),0)/width/height/3);
  console.log(name,D.clock(minute),v.weather,'open',open,'mean light',avg);
  if(out)fs.writeFileSync(path.join(out,'art04-'+name+'.png'),c.toBuffer('image/png'));
}
const run=()=>{const cb=pending;pending=null;clock+=80;cb()};
for(const weather of [0,3]){
  const {s,v}=sample(1090,weather),before=D.game.encode(s);
  const shot={...v,speed:1,fx:true,freeze:false};
  city.draw(shot);const a=data();
  run();const b=data();
  assert(diff(a,b)>1000,'vehicle and shower animation should run');
  city.draw({...shot,freeze:true});run();
  assert(!pending);assert.equal(diff(data(),b),0);
  city.draw({...shot,fx:false});assert(!pending);
  city.draw({...shot,speed:40});assert(!pending);
  assert.equal(before,D.game.encode(s));
}
console.log('Native Canvas snapshots, motion, pause, reduced FX, system clock isolation OK');
