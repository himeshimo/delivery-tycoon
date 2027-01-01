const qa=require('./test.cjs'),{open,run,visit,shot,save,wait,ev,press}=qa;
const assert=require('node:assert/strict');
const until=(fn,ms=26000)=>qa.page.waitForFunction(fn,null,{timeout:ms});
run(async()=>{
 await open();
 const points=[],saveStep=async name=>{
   const record=await ev(()=>({s:V20.status(),x:S.x,z:S.z,h:S.h,ms:performance.now()}));
   points.push({name,...record});save('ride',points);
   console.log(name,record.s.bus.passenger,Math.round(record.x),Math.round(record.z),record.s.road.id||'');
   return record.s
 };
 await press('t');await qa.page.click('[data-vehicle="bus"]',{timeout:7000});
 assert((await saveStep('door')).bus.near);
 await press('e');
 await until(()=>Bus20.status().passenger==='seated');
 assert((await saveStep('aboard')).bus.seat);
 await press('e');await qa.page.keyboard.down('s');await wait(950);await qa.page.keyboard.up('s');
 const b=(await saveStep('aisle')).bus;assert(b.standing&&b.walkZ>-.93);
 await press('e');await wait(450);
 if(await ev(()=>Bus20.status().standing)){await qa.page.keyboard.down('w');await wait(950);await qa.page.keyboard.up('w');await press('e')}
 assert(!(await saveStep('reseat')).bus.standing);
 await press('b');
 await until(()=>Bus20.status().speed>3);
 const on=(await saveStep('rolling'));assert(on.bus.requested===1&&on.audio.bell>0);
 await shot('riding',true);
 await until(()=>Bus20.status().ready&&Bus20.status().front>.96,80000);
 await saveStep('exit');await press('e');await wait(480);
 const exit=await saveStep('frontDoor');assert.equal(exit.bus.passenger,'alighting');
 await until(()=>!Bus20.onboard());await shot('alighted',true);
 const result=await saveStep('outside');assert(!result.bus.requested);assert(result.audio.busDoor>1);
 await visit('railCab');await press('e');assert((await saveStep('railSeat')).rail.seated);
 await press('e');assert(!(await saveStep('railAisle')).rail.seated);
 await until(()=>Rail20.status().speed>1,72000);
 const train=(await saveStep('railMoving')).rail;assert(train.doors===0&&train.following);
 await press('Escape');assert(!(await saveStep('platform')).rail.following);
 for(const id of ['van','pcx','gyro']){
   await visit(id,550);
   await press('c');await wait(480);assert((await saveStep(id+'-park')).road.stopped);
   await press('c');await wait(450);assert((await saveStep(id+'-drive')).road.active);
   await qa.page.keyboard.down('w');await wait(1320);
   await qa.page.keyboard.up('w');const car=(await saveStep(id+'-move')).road;assert(car.speed>.3);
   await visit('garage',350);
 }
 assert((await saveStep('garage')).road.parked===3);
 await visit('airDoor');await saveStep('airDoor');
 await visit('airRise',7510);await shot('flying');await saveStep('airRise')
})
