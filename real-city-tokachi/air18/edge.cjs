'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {lobby,gate,deck,tunnel}=require('./check.cjs');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
   const p=await b.newPage({offline:true,viewport:{width:1360,height:768}});
   const errors=[],net=[],out=process.argv[3];
   if(out)fs.mkdirSync(out,{recursive:true});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-1200));errors.push(m.text().slice(-140))}});
   p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
   await p.goto(pathToFileURL(path.resolve(process.argv[2]||process.env.OUT)).href,{timeout:120000});
   await p.waitForFunction(()=>window.ready,null,{timeout:120000});
   const shots=await p.evaluate(()=>Air18.stops().map(([title])=>stops.findIndex(s=>s[0]===title)));
   assert(shots.length===7&&shots.every(x=>x>=0));
   for(const [i,id] of shots.entries()){
     const data=await p.evaluate(id=>{
       jump(id,false);draw();
       return [Air18.prompt(),Air18.canTransfer(),world.children.filter(m=>m.name.startsWith('OBO · ')&&m.visible).length]
     },id);
     assert.equal(data[1],false);assert(data[2]&&data[0]);
     if(out)await p.locator('#world').screenshot({path:path.join(out,'hall'+i+'.jpg'),quality:93});
     console.log(i,...data)
   }
   const trips=await p.evaluate(({lobby,gate,deck,first})=>{
     const roundTrips=[];
     const go=(path,direction=1)=>{
       let steps=0;
       for(const [u,v,scan] of path){
         const [x,z]=Air18.point(u,v);
         Mobility17.stop();
         Mobility17.key('KeyW',true);
         for(let j=0;j<700&&Math.hypot(x-S.x,z-S.z)>.08;j++){
           S.yaw=Math.atan2(z-S.z,x-S.x);
           advanceTokachi17(.05);steps++;
         }
         Mobility17.key('KeyW',false);Mobility17.stop();
         if(Math.hypot(x-S.x,z-S.z)>.08)throw Error(JSON.stringify({target:[u,v],actual:Air18.uv(),h:S.h}));
         if(scan===direction){
           Boarding3.interact();
           for(let j=0;j<16;j++)advanceTokachi17(.05);
           if(Air18.canTransfer()||$('transferChoice').open)throw Error('early transfer at gate 3');
         }
       }
       return steps;
     };
     for(const target of [gate,deck]){
       jump(first,false);S.cab=true;
       if(!Air18.alight()||S.cab)throw Error('alight');
       const steps=go([...lobby,...target]);
       const place=Air18.prompt(),canTransfer=Air18.canTransfer(),height=S.h;
       const back=go([...lobby,...target].reverse(),-1);
       roundTrips.push({steps,back,place,canTransfer,height,returned:!Air18.inside()&&Math.abs(S.h-1.81)<.01});
     }
     jump(first,false);draw();
     go([...lobby.slice(0,-2),[-15,-2.65],[-11.61,-2.65]]);
     const rides=[];
     function hold(up){
       const phase=Lift18R.phase,belt=Lift18R.belt,y0=S.h;
       let elapsed=0,delta=0,step=false,movingBelt=false;
       for(;elapsed<32;elapsed+=.05){
         const h=S.h;
         advanceTokachi17(.05);
         delta=Math.max(delta,Math.abs(S.h-h));
         step||=phase!==Lift18R.phase;movingBelt||=belt!==Lift18R.belt;
         if(up?Air18.uv()[0]>=-2:Air18.uv()[0]<=-13)break
       }
       rides.push({up,y0,y1:S.h,seconds:elapsed,maxDelta:delta,step,belt:movingBelt,uv:Air18.uv()});
       if(Math.abs(S.h-(up?6.29:1.81))>.06||elapsed>=32||delta>.15)throw Error(JSON.stringify(rides));
     }
     hold(true);
     go([[0,-2.65],[0,-1.55],[-3.44,-1.55]]);
     hold(false);
     return {roundTrips,rides}
   },{lobby,gate,deck,first:shots[0]});
   assert(trips.roundTrips.every(t=>t.returned&&!t.canTransfer));
   assert(trips.rides.every(t=>t.step&&t.belt));
   assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
   console.log(JSON.stringify({trips,shots,errors,net}))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
