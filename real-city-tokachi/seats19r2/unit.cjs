// Deterministic test for row orientation, repeat presses and obstruction.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const S={x:0,z:1.18,h:1.61,yaw:-1.5,pitch:-.2};
let clear=true;
const env={S,T:{Vector3:class{constructor(...p){this.set(...p)}set(x,y,z){Object.assign(this,{x,y,z})}}},
 mix:(a,b,t)=>a+(b-a)*t,clamp:(n,l,h)=>Math.max(l,Math.min(n,h)),
 stationRamp12:()=>0,roadElevation:()=>10,ground:()=>10,
 keys:new Set(),Hall16:{},Mobility17:{canStand:()=>clear,stop(){}},
 modal:()=>false,$:()=>({append(){}}),notify(){},
 document:{createElement:()=>({style:{},setAttribute(){},querySelector(){return {}}})}
};
const seats=vm.runInNewContext(fs.readFileSync('src/seats19r2.js','utf8')+'\nSeats19R2',env);
seats.controls();
const row={id:'park',origin:[0,0],title:'公園',yaw:0,count:3,pitch:.6,floor:0,height:.49};
seats.register(row);seats.register(row);
const press=(repeat=false)=>seats.key({code:'KeyE',repeat,preventDefault(){}});
function settle(){for(let i=0;i<65;i++)seats.tick(1/60)}
assert.equal(seats.status().seats,3);
clear=false;press();assert(!seats.active);
clear=true;press();press(true);settle();
assert(seats.active&&seats.status().progress===1);
assert(Math.abs(S.yaw-Math.PI/2)<1e-6&&S.x===0&&S.z===0);
assert(Math.abs(seats.eyeOffset()+.31)<1e-6);
clear=false;press();settle();assert(seats.active);
clear=true;press();settle();assert(!seats.active&&S.z===.92&&seats.eyeOffset()===0);
press();seats.tick(.01);press();settle();assert(!seats.active);
S.z=-1;press();assert(!seats.active);
seats.register({...row,both:true,offset:.31});
S.h=3;press();assert(!seats.active);
S.h=1.61;S.cab=true;press();assert(!seats.active);
S.cab=false;press();settle();assert(seats.active&&Math.abs(S.z+.31)<1e-7&&Math.sin(S.yaw)<-.999);
seats.reset();assert(!seats.active&&S.z===-.92);
seats.register({...row,both:true});
assert.equal(seats.status().directions,6);
assert.equal(seats.status().seats,3);
console.log('PASS: one/both faces, floor, cab, registration, snap, clearance, reversal, reset.');
