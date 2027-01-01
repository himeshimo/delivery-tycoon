const q=require('../vehicle20/test.cjs'),{open,ev,visit,shot,press,run,wait,save}=q;
const assert=require('node:assert/strict');
run(async()=>{
 await open();
 const log=[],tick=t=>ev(t=>{for(let i=0;i<Math.round(t*20);i++)advanceTokachi17(.05)},t);
 const read=async label=>{const r=await ev(()=>Rail20.status());log.push([label,r]);console.log(label,r.station,r.next,r.speed,r.aisle,r.seated,r.following,r.doors);return r};
 for(const k of ['airJal','airAna','air','airDoor','airPush','airTaxi','airRise','airLand','airReturn','airDeck','airLounge']){
   await visit(k,850);await shot(k);
   const r=await ev(()=>Air20.status());console.log(k,r.operator,r.phase,r.anchor);log.push([k,r])
 }
 await visit('railBoard',900);await shot('platform',true);
 await read('board');await press('e');assert((await read('entry')).following);
 await q.page.keyboard.down('w');await tick(4.5);await q.page.keyboard.up('w');await read('aisle');await shot('aisle');
 await press('e');assert((await read('seat')).seated);await tick(1);await shot('seat');
 await tick(26);assert((await read('moving')).speed>0);await shot('moving');
 await press('f');assert(!(await read('locked')).leaving);
 await ev(()=>{for(let i=0;i<8500&&!Rail20.status().station;i++)advanceTokachi17(.05)});
 await tick(2);const stop=await read('station');assert.equal(stop.station,'札内');
 await press('f');await tick(6);assert(!(await read('exit')).following);await shot('exit',true);
 await visit('railFast');await shot('express');await read('fast');save('tour',log)
})
