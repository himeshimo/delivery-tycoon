// Run with node station/layout13.cjs. No browser or external packages needed.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/obihiro.js'),'utf8'),ctx);
const buildings=require('../src/gsi.json').b;
const retired=buildings.flatMap((b,i)=>ctx.stationRetired13(i)?[i]:[]);
assert.deepEqual(retired,[75195,75196,75201,75204]);
assert.deepEqual(buildings[74516][1].slice(0,2),[2306,2306]);
assert.deepEqual(buildings[74516][1].slice(-2),[2541,1924]);
for(let i of retired){
  const f=buildings[i][1];
  for(let j=0;j<f.length;j+=2)assert(f[j]>=-1560&&f[j]<=256&&f[j+1]>=1246&&f[j+1]<=3362);
}
const [x,h,z]=ctx.stationStops12()[3][2];
assert(z>=93&&x>197&&h>20,'North aerial camera should clear the hotel');
for(let side of [-1,1]){
  let previous=-Infinity;
  for(let j=0;j<=380;j++){
    const z=137.8+j/10,X=ctx.stationRampAxis12(z);
    const y=ctx.stationRamp12(X+side*2.79,z);
    assert(y>previous&&Math.abs(y-(z-175.8)*.115)<1e-7);
    assert.equal(ctx.stationRamp12(X+side*5.4,z),0);
    previous=y;
  }
}
console.log('Footprints, north camera and 762 ramp samples verified.');
