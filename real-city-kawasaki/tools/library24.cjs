'use strict';
const assert=require('node:assert/strict'),T=require('../vendor/three.min.js');
global.window={};
// Only geometry tested here. Pixel verification is done with the browser sample.
const noop=()=>{};
global.document={createElement:()=>({getContext:()=>({beginPath:noop,ellipse:noop,moveTo:noop,fill:noop,stroke:noop,quadraticCurveTo:noop})})};
for(const name of ['people','traffic','surface','grove','library'])require('../urban/'+name+'.js');
const lib=window.UrbanLibrary;
const all=lib.list();
assert.equal(new Set(all.map(a=>a.id)).size,24);
let count=0;
for(const a of all){
 for(const key of ['id','label','category','version','size','unit','origin','up','forward','model','material','texture','lod','collision','variants','source','license'])assert.ok(a[key],key);
 for(const region of ['kawasaki','tokachi'])for(const distance of [0,190]){
  const part=lib.create(T,a.id,{region,distance}),b=new T.Box3().setFromObject(part,true);
  const whd=b.getSize(new T.Vector3()).toArray();
  assert.ok(whd.every(n=>Number.isFinite(n)&&n>0),a.id);
  assert.ok(Math.abs(b.min.y)<.10,a.id+' ground '+b.min.y);
  if(region==='kawasaki'&&!distance)console.log(a.id,whd.map(t=>t.toFixed(2)).join(' × '));
  assert.equal(!!part.userData.collision,a.collision!=='none');
  assert.equal(part.userData.lod,distance?1:0);
  lib.dispose(part);count++
 }
}
for(const region of ['kawasaki','tokachi']){
 const plan=lib.plan(region);
 for(const {id,brand} of plan.lots){
  const a=all.find(r=>r.id===id);assert.ok(a);
  if(brand)assert.ok(a.variants.includes(brand))
 }
}
assert.throws(()=>lib.create(T,'not.real'));
assert.throws(()=>lib.create(T,'shop.panel',{brand:'unknown'}));
assert.throws(()=>lib.create(T,'road.signal',{region:'unknown'}));
all[0].size[0]=0;assert.ok(lib.list()[0].size[0]>0);
console.log('OK',count,'assets across two LODs and two regions');
