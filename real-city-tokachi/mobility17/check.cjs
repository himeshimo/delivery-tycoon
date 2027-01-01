// Exercise the packaged file on Windows Edge. No server and no network.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const file=resolve(process.argv[2]||'REAL-CITY-TOKACHI-0.1.7.html');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.EDGE||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1160,height:680}});
    const faults=[],external=[];
    p.on('pageerror',e=>{faults.push(e.message);console.error(e.message)});
    p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,200))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
    await p.goto(pathToFileURL(file).href);
    await p.waitForFunction(()=>!!window.ready,null,{timeout:60000});
    const boot=await p.evaluate(()=>Mobility17.stats());
    assert.ok(boot.visible&&boot.people>0&&boot.vehicles>0&&boot.heads>0);
    const before=await p.evaluate(()=>[S.x,S.z]);
    await p.keyboard.down('w');
    await p.waitForFunction(([x,z])=>Math.hypot(S.x-x,S.z-z)>.3,before);
    await p.keyboard.up('w');await p.keyboard.press('Space');
    const travel=await p.evaluate(()=>{
      const place=(x=2996,z=354.5,cab=false)=>{
        Object.assign(S,{x,z,cab,yaw:0,h:1.81,v:0,drive:false,air:false});
        keys.clear();Mobility17.stop();
      };
      function run(codes,n=60){
        for(const k of codes)Mobility17.key(k,true);
        for(let i=0;i<n;i++)Mobility17.move(1/60);
        for(const k of codes)Mobility17.key(k,false);
        return {x:S.x,z:S.z,speed:S.v,yaw:S.yaw,offset:Mobility17.eyeOffset()};
      }
      place();const walk=run(['KeyW']);
      place();const cross=run(['KeyD']);
      place();const sprint=run(['KeyW','ShiftLeft']);
      place();const rotate=run(['ArrowRight']);
      place(2996,354.5,true);const accelerate=run(['ArrowUp']);
      const steer=run(['ArrowUp','ArrowRight'],15);
      const reverse=run(['ArrowDown'],105);
      // Synthetic 1 m x 5 m footprint in a disposable page only, 2 m ahead on the same street.
      // Touch a real proxy region first, then displace and rebuild the same Solid grid.
      place(200,210);run(['KeyW'],2);
      const cell=cells.get(key(2998,354.5));
      const wall=[29980,3520,29990,3520,29990,3570,29980,3570];
      cell.b.push([2998.5,354.5,1,5,3101,wall,-1]);
      place();const collision=run(['KeyW','ShiftLeft'],120);
      const triangles=Mobility17.stats().triangles;
      place(2996,354.5,true);const chassis=run(['KeyW'],120);
      cell.b.pop();
      keys.clear();Mobility17.stop();
      return {walk,cross,sprint,rotate,accelerate,steer,reverse,collision,chassis,triangles};
    });
    console.log({boot,travel});
    assert.ok(travel.walk.x>2997&&travel.walk.x<2997.7);
    assert.ok(travel.cross.z>355.5&&travel.cross.z<356.2);
    assert.ok(travel.sprint.x>3000&&travel.sprint.x<3003);
    assert.ok(travel.rotate.yaw>1.8&&travel.rotate.yaw<2);
    assert.ok(travel.accelerate.speed>2&&travel.steer.yaw>0&&travel.reverse.speed<0);
    assert.ok(travel.collision.x>2997.71&&travel.collision.x<2997.75&&travel.triangles>10&&travel.collision.speed<.01);
    assert.ok(travel.chassis.x>2997.14&&travel.chassis.x<2997.18);
    const sample=await p.evaluate(()=>{
      selectSpot(23,false);draw();
      const initial=Mobility17.stats(),colors=new Set(),stages=[];
      const light=world.children.find(m=>m.isInstancedMesh&&m.geometry.type==='CircleGeometry'&&m.instanceColor&&m.count===initial.heads*3);
      for(let i=0;i<=1200;i++){
        Mobility17.tick(.1);Mobility17.populate();
        if(i%5===0&&light)colors.add([...light.instanceColor.array.slice(0,9)].map(v=>v.toFixed(2)).join(','));
        if(i%200===0){
          const s=Mobility17.stats();
          stages.push([i/10,s.cars,s.vehicles,s.heads]);
        }
      }
      return {stages,colors:colors.size};
    });
    console.log({sample:JSON.stringify(sample)});
    assert.equal(sample.colors,3);
    assert.ok(sample.stages.every(([,n,v,heads])=>n>0&&n<=95&&v<=n&&heads>0));
    if(process.env.CAPTURE17)await p.screenshot({path:resolve(process.env.CAPTURE17)});
    const landmarks=await p.evaluate(()=>{
      const samples=[];
      for(const n of [58,52,4]){selectSpot(n,false);draw();samples.push(Mobility17.stats())}
      beginTour(0,true,false);draw();samples.push(Mobility17.stats());
      return samples.map(s=>[s.visible,s.people,s.vehicles,s.heads])
    });
    console.log({landmarks,external,faults,edge:browser.version()});
    assert.ok(landmarks[0][0]&&landmarks[0][1]>=14&&landmarks[1][2]>0&&!landmarks[2][0]&&!landmarks[3][0]);
    assert.deepEqual(external,[]);assert.deepEqual(faults,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
