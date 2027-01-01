'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
async function review(){
 const base=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'evidence/fleet-review');
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[],remote=[],records=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))remote.push(r.url())});
  await p.goto(pathToFileURL(path.join(base,'Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);
  const env=await p.evaluate(()=>{const gl=TransitStudio.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),startupMs:performance.now(),canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight]}});
  const shot=async name=>p.locator('#scene').screenshot({path:path.join(out,name+'.jpg'),quality:89});
  for(const [mode,ids] of Object.entries({bus:['kawasaki','tokyu','odakyu','takushoku'],air:['jal','ana'],rail:['formation']})){
   await p.click('[data-mode='+mode+']');
   for(const id of ids){
    if(mode!=='rail')await p.selectOption('#fleet',id);else await p.click('#formation');
    for(const low of [false,true]){
     await p.selectOption('#detail',{index:Number(low)});
     const measure=await p.evaluate(async({mode,id,low})=>{
      const s=TransitStudio,v=s.active,m=v.meta,frames=[],now=()=>new Promise(requestAnimationFrame);
      const start=performance.now();s.setView(mode==='air'?'platform':'passenger');await now();await now();const switchMs=performance.now()-start;
      s.setView('outside');await now();let t=await now();
      for(let i=0;i<72;i++){const n=await now();if(i>=12)frames.push(n-t);t=n}
      const sorted=frames.slice().sort((a,b)=>a-b),r=s.renderer.info.render;
      const row={id,low,switchMs,fps:1000*frames.length/frames.reduce((a,b)=>a+b),p95ms:sorted[56],worstMs:sorted.at(-1),draws:r.calls,triangles:r.triangles,name:m.name,length:m.length};
      if(mode==='bus'){
       const layout=m.layout,spec=TransitFleet.buses[id],ride=TransitBusRide(),stop=ride.motion(0,1000);
       const simulate=(exit)=>{ride.tick(0,stop,false,false,0,spec);if(!ride.start(exit,layout))throw Error('Boarding state');let front=0,middle=0;
        for(let i=0;i<240;i++){ride.tick(.05,stop,false,false,0,spec);front=Math.max(front,ride.state.frontDoor);middle=Math.max(middle,ride.state.middleDoor);ride.pose(.05,v.root,layout)}
        return {front,middle,passenger:ride.state.passenger}};
       row.board=simulate(false);row.request=ride.request();row.leave=simulate(true);row.seats=layout.seats.length;row.wheelbase=m.wheelbase;
       row.monitor=v.root.getObjectByName('Cabin_Information').userData.content.profile;
      }else if(mode==='air'){
       const g=s.world.getObjectByName('Passenger_boarding_bridge'),st=TransitFlight(3);g.userData.place(3,st,m);
       row.bridgeExtension=g.userData.extension;row.gateZ=g.position.z;row.targetZ=150+m.anchors.boardingLeftFront[2];row.registration=v.root.userData.registration;
      }else{
       const cars=s.world.children.filter(o=>/^(KiHa|KiRo)/.test(o.name));
       row.cars=cars.map(x=>x.name);row.gaps=cars.slice(1).map((car,i)=>{
        const end=n=>n.getWorldPosition(new THREE.Vector3());return end(cars[i].getObjectByName('CouplerRear')).distanceTo(end(car.getObjectByName(i===2?'CouplerRear':'CouplerFront')))});
      }
      return row
     },{mode,id,low});records.push(measure);console.log(id,low,measure.fps.toFixed(1));
     assert(measure.triangles>1000);
     if(mode==='bus'){assert.equal(measure.board.passenger,'seated');assert.equal(measure.leave.passenger,'outside');assert.equal(measure.monitor,id);assert(measure.request);assert.equal(measure.board.front>0.9,id!=='takushoku');}
     if(mode==='air'){assert.equal(measure.bridgeExtension,1);assert.equal(measure.gateZ,measure.targetZ)}
     if(mode==='rail'){assert.equal(measure.cars.length,4);assert(measure.gaps.every(x=>x<.005))}
     if(!low){
      await shot(id+'-outside');
      if(mode==='bus'){for(const view of ['aisle','reverse','front','seat','seated','side']){await p.selectOption('#inspect',view);await shot(id+'-'+view)}}
      if(mode==='air'){await p.click('[data-view=marking]');await shot(id+'-marking');await p.click('[data-view=platform]');await shot(id+'-deck')}
      if(mode==='rail'){await p.selectOption('#paint',{index:1});await shot(id+'-old');await p.selectOption('#paint',{index:0});await p.click('[data-view=passenger]');await shot(id+'-saloon')}
      await p.click('[data-view=outside]');
     }
    }
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({browser:browser.version(),env,records,errors,remote},null,2)+'\n');
 }finally{await browser.close()}
}
review().catch(e=>{console.error(e);process.exitCode=1});
