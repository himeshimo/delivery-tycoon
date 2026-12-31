'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
// Two continuous, bidirectional routes. Airport coordinates in metres.
const lobby=[[-31.7,33],[-31.7,6.34],[6.7,6.34],[6.7,-7],[-15,-7],[-15,-2],[1,-2]];
const gate=[[15.4,-2],[15.4,-15],[13,-15],[13,-24.5],[0,-24.5],[0,-29.5],[42,-29.5],[42,-45]];
const deck=[[15.4,-2],[15.4,-8.6],[-3.8,-8.6],[-3.8,-30.7],[7,-30.7]];
module.exports={lobby,gate,deck};
if(require.main===module){
 const src=fs.readFileSync('src/air18/main.js','utf8'),led=fs.readFileSync('src/station16/led.js','utf8');
 assert(src.includes(led.slice(led.indexOf('function picture('),led.indexOf('// The sample timetable')).trim()));
 const S={air:false,drive:false,cab:false,h:1.81};
 const A=new Function('S',src+'\nreturn Air18')(S);
 const place=(x,z)=>{[S.x,S.z]=A.point(x,z)};
 let steps=0,peak=0;
 function go(path){
   for(const [x,z] of path){
     const [u,v]=A.uv(),n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.066));
     for(let i=1;i<=n;i++){
       const old={...S};place(u+(x-u)*i/n,v+(z-v)*i/n);A.resolve(old.x,old.z);
       peak=Math.max(peak,Math.abs(S.h-old.h));steps++;
       const [xx,zz]=A.uv();assert(Math.hypot(u+(x-u)*i/n-xx,v+(z-v)*i/n-zz)<.001,JSON.stringify({x,z,xx,zz,h:S.h}));
     }
   }
 }
 for(const [name,target,y] of [['gate',gate,6.29],['deck',deck,13.16]]){
   const trip=[...lobby,...target];
   place(...trip[0]);go(trip);
   assert(Math.abs(S.h-y)<.001);assert(A.canTransfer());assert(A.inside());
   go(trip.slice().reverse());assert(Math.abs(S.h-1.81)<.001);assert(!A.inside());
 }
 assert(peak<.04);assert.equal(A.walk(6.7,2,.2,true),null);
 assert.equal(A.walk(31,2,.2),null);assert.equal(A.walk(17,-17,.2),null);
 assert.equal(A.walk(7,-21,4.68),null);assert.equal(A.walk(42,-50,4.68),null);
 assert.equal(A.walk(6,-27,11.55),null);assert.equal(A.walk(-4,-33.4,11.55),null);
 for(const [i,shot] of A.stops().entries()){
   const [x,h,z]=shot[3];Object.assign(S,{x,h,z});
   assert.equal(A.canTransfer(),i>=4);assert(A.near());
   assert.notEqual(A.walk(...A.uv(),h-1.61),null,shot[0]);
 }
 console.log(JSON.stringify({steps,peakRiseM:peak,shots:A.stops().length,returnTrips:2,blocked:7}));
}
