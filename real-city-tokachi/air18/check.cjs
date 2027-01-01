'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
// Two continuous, bidirectional routes. Airport coordinates in metres.
const lobby=[[-31.7,33],[-31.7,6.34],[6.7,6.34],[6.7,-7],[-15,-7],[-15,-4.15],[1,-4.15]];
const tunnel=[[42,-53],[26,-74],[24.72,-74]];
// A third value marks a reader stop for the outbound (+1) or return (-1) walk.
const gate=[[15.4,-2],[15.4,-15],[13,-15],[13,-24.5],[0,-24.5],[0,-29.5],[40.72,-29.5],
  [40.72,-30.6,1],[40.72,-34.35,-1],[40.72,-34.9],[42,-45]];
const deck=[[15.4,-2],[15.4,-8.6],[-3.8,-8.6],[-3.8,-30.7],[7,-30.7]];
module.exports={lobby,gate,deck,tunnel};
if(require.main===module){
 const src=fs.readFileSync('src/air18/main.js','utf8'),led=fs.readFileSync('src/station16/led.js','utf8');
 assert(src.includes(led.slice(led.indexOf('function picture('),led.indexOf('// The sample timetable')).trim()));
 // Optional provenance audit against a local checkout of the authorized original.
 if(process.argv[2]){
   const path=require('node:path');
   const finishes=fs.readFileSync('src/air18/finishes.js','utf8');
   for(const [module,ranges] of Object.entries({rooms:[[11,11],[65,72],[74,74],[93,96],[98,98]],azalea:[[19,26],[28,38]]})){
     const body=fs.readFileSync(path.join(process.argv[2],'app',module+'.js'),'utf8').split(/\r?\n/);
     for(const [lo,hi] of ranges)assert(finishes.includes(body.slice(lo-1,hi).join('\n')),module+' L'+lo+'-'+hi);
   }
 }
 const S={air:false,drive:false,cab:false,h:1.81};
 const [A,reader]=new Function('S',[
   fs.readFileSync('src/air18/pier.js','utf8'),fs.readFileSync('src/air18/boarding.js','utf8'),
   src,'return [Air18,Boarding3]'
 ].join('\n'))(S);
 const place=(x,z)=>{[S.x,S.z]=A.point(x,z)};
 let steps=0,peak=0;
 function go(path,direction=1){
   for(const [x,z,scan] of path){
     const [u,v]=A.uv(),n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.066));
     for(let i=1;i<=n;i++){
       const old={...S};place(u+(x-u)*i/n,v+(z-v)*i/n);A.resolve(old.x,old.z,.05);
       reader.update(.05);
       peak=Math.max(peak,Math.abs(S.h-old.h));steps++;
       const [xx,zz]=A.uv();assert(Math.hypot(u+(x-u)*i/n-xx,v+(z-v)*i/n-zz)<.001,JSON.stringify({x,z,xx,zz,h:S.h}));
     }
     if(scan===direction){
       S.yaw=Math.atan2(2448,922.5)-direction*Math.PI/2;
       reader.interact();
       for(let i=0;i<16;i++)reader.update(.05);
       assert(!A.canTransfer());
     }
   }
 }
 for(const [name,target,y] of [['gate',gate,6.29],['deck',deck,13.16]]){
   const trip=[...lobby,...target];
   place(...trip[0]);go(trip);
   assert(Math.abs(S.h-y)<.001);assert(!A.canTransfer());assert(A.inside());
   if(name==='gate'){
     go(tunnel);assert(A.canTransfer());assert(Math.abs(S.h-4.435)<.001);
     go([...tunnel].reverse().concat([gate.at(-1)]));assert(!A.canTransfer());
     A.resetTrip();go(tunnel);assert(!A.canTransfer());go(tunnel.slice().reverse().concat([gate.at(-1)]))
   }
   go(trip.slice().reverse(),-1);assert(Math.abs(S.h-1.81)<.001);assert(!A.inside());
 }
 assert(peak<.04);assert.equal(A.walk(6.7,2,.2,true),null);
 assert.equal(A.walk(31,2,.2),null);assert.equal(A.walk(17,-17,.2),null);
 assert.equal(A.walk(7,-21,4.68),null);assert.equal(A.walk(41,-58,4.68),null);
 assert.equal(A.walk(6,-27,11.55),null);assert.equal(A.walk(-4,-33.4,11.55),null);
 for(const [i,shot] of A.stops().entries()){
   const [x,h,z]=shot[3];Object.assign(S,{x,h,z});
   assert.equal(A.canTransfer(),false);assert(A.near());
   assert.notEqual(A.walk(...A.uv(),h-1.61),null,shot[0]);
 }
 console.log(JSON.stringify({steps,peakRiseM:peak,shots:A.stops().length,returnTrips:2,blocked:7}));
}
