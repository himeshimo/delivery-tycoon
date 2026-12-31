const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const folder=process.argv[2],errors=[],requests=[];
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const output={browser:browser.version(),offline:true,errors,requests};
 try{
  const p=await browser.newPage({viewport:{width:1366,height:768},offline:true});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  const snap=async name=>{if(folder)await p.screenshot({path:path.join(folder,name+'.jpg'),quality:95})};
  const press=key=>p.keyboard.press(key);
  const click=id=>p.click('#'+id);
  const wait=fn=>p.waitForFunction(fn,null,{timeout:45000});
  await p.goto(pathToFileURL(path.resolve(process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-open.html')).href,{timeout:90000});
  await wait(()=>window.ready);
  const pose=()=>p.evaluate(()=>[S.area,S.x,S.z,S.h,S.yaw,S.pitch,S.drive,S.air,S.cab]);
  const before=await pose();
  await click('gates');
  await wait(()=>Hall16.active&&Hall16.turnstiles.lanes.size===8);
  await snap('north');
  await press('f');await wait(()=>Hall16.status.mode==='hall');await snap('hall');
  const projected=()=>p.evaluate(()=>{
   const materialSide=Hall16.leds.filter(m=>m.material.userData.id==='east'||m.material.userData.id==='west');
   return materialSide.filter(m=>m.getWorldDirection(new T.Vector3()).dot(camera.position.clone().sub(m.position))>0)
    .map(m=>[m.material.userData.id,m.position.clone().project(camera).x]).sort((a,b)=>a[1]-b[1])
  });
  output.east=await projected();
  assert.deepEqual(output.east.map(m=>m[0]),['west','east']);
  await click('switchPanel');await snap('reverse');output.west=await projected();
  assert.deepEqual(output.west.map(m=>m[0]),['east','west']);
  await click('gateView');
  await press('w');
  await wait(()=>!!Hall16.turnstiles.tap);
  await snap('reader');
  await wait(()=>[...Hall16.turnstiles.lanes.values()].some(l=>l.turn===1));
  await snap('entry');
  await wait(()=>Hall16.status.stage==='done');
  await wait(()=>[...Hall16.turnstiles.lanes.values()].every(l=>l.turn===0));
  await click('walkGate');
  await wait(()=>Hall16.status.stage==='done'&&Hall16.status.exit);
  await press('r');await press('ArrowRight');
  await click('walkGate');
  await wait(()=>Hall16.status.stage==='refused');
  await snap('refused');
  assert.equal(await p.evaluate(()=>Hall16.status.slot),2);
  await click('railAudio');assert.equal(await p.evaluate(()=>GateAudio16.muted),true);
  await press('Escape');assert.deepEqual(await pose(),before);
  await press('g');await click('south');await click('boardView');await snap('vision');
  await click('switchPanel');await snap('concourse');
  await click('platformView');await click('switchPanel');await snap('track4');
  assert.match(await p.textContent('#railNote'),/4 番線/);
  await click('north');await click('switchPanel');await snap('track1');
  output.platformSightlines=await p.evaluate(()=>{
   const batch=new Batch();obihiro(batch);
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));geom.setIndex(batch.idx);
   const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide}));
   const results=[];
   for(const name of ['north','south']){
    $(name).click();$('platformView').click();
    for(let side=0;side<2;side++){
     if(side)$('switchPanel').click();
     draw();
     const ids=name==='north'?[1,2]:[3,4];
     const panels=Hall16.leds.filter(m=>ids.includes(m.material.userData.id)
       &&m.getWorldDirection(new T.Vector3()).dot(camera.position.clone().sub(m.position))>0);
     if(panels.length!==2)throw Error('Missing platform panel');
     const points=[panels[0].position.clone().lerp(panels[1].position,.5)];
     for(const panel of panels)for(const x of [-.96,.96])for(const y of [-.22,.22])
      points.push(panel.localToWorld(new T.Vector3(x,y,0)));
     for(const point of points){
      const ndc=point.clone().project(camera),v=point.clone().sub(camera.position),l=v.length();
      if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||ndc.z>1||
        new T.Raycaster(camera.position,v.normalize(),0,l-.02).intersectObject(mesh).length)
       throw Error('Obscured time or platform number '+[name,side,ndc.x,ndc.y]);
     }
     results.push(points.length)
    }
   }
   geom.dispose();mesh.material.dispose();return results
  });
  assert.deepEqual(output.platformSightlines,[9,9,9,9]);
  await click('gateView');
  output.matrix=await p.evaluate(()=>{
   const rows=[],ts=Hall16.turnstiles,lanes=[...ts.lanes.values()];
   for(const side of ['north','south'])for(const exit of [false,true])for(let i=0;i<4;i++){
    $(side).click();
    if(exit!==Hall16.status.exit)$('reverseGate').click();
    $('lane'+i).click();$('walkGate').click();
    const open=new Set();let peak=0,touch=false;
    for(let j=0;j<480;j++){
     const {x,z}=S,dt=j%3===0?.0625:.02;
     Hall16.step(dt);Hall16.tick(dt,x,z);
     if(ts.tap)touch=true;
     lanes.forEach((l,k)=>{if(l.turn>0)open.add(k);peak=Math.max(peak,l.turn)});
     if(['done','refused'].includes(Hall16.status.stage))break
    }
    const {stage,distance,passed}=Hall16.status;
    rows.push({side,exit,lane:i+1,stage,distance:+distance.toFixed(3),passed,peak,touch,
     open:[...open],closed:lanes.every(l=>l.turn===0)});
   }
   return rows
  });
  for(const r of output.matrix){
   const ok=r.lane===2||(r.exit?r.lane===3:r.lane!==3);
   assert(r.touch&&r.closed&&r.peak===+ok&&r.passed===ok&&r.stage===(ok?'done':'refused')&&r.open.length===+ok,JSON.stringify(r));
   if(!ok)assert(r.exit?r.distance<=-1.58:r.distance>=.51,JSON.stringify(r));
  }
  output.led=await p.evaluate(()=>{
   const displays=Hall16.leds.map(m=>m.material),n=displays.find(m=>m.userData.id==='east');
   Led16.update(0);const time=()=>n.userData.list[0].time;
   const first=time(),version=n.map.version;
   const stable=!Led16.update(1)&&version===n.map.version;
   Led16.update(5.5);const en=displays.every(m=>m.userData.english);
   Led16.update(30.1);const next=time();
   Led16.update(600);const loop=time()===first&&displays.every(m=>!m.userData.english);
   Led16.update(Hall16.status.elapsed);
   return {faces:displays.length,materials:new Set(displays).size,stable,first,en,next,loop}
  });
  assert.deepEqual(output.led,{faces:16,materials:8,stable:true,first:'10:14',en:true,next:'10:30',loop:true});
  await click('north');await click('lane1');await p.setViewportSize({width:390,height:844});
  await snap('mobile');
  assert(await p.evaluate(()=>[...$('hall').querySelectorAll('button')].every(el=>{
   const box=el.getBoundingClientRect();return box.left>=0&&box.right<=innerWidth&&box.bottom<=innerHeight
  })));
  await click('leaveGate');assert.deepEqual(await pose(),before);
  for(const width of [390,719,820,1000,1025,1366]){
   await p.setViewportSize({width,height:844});
   assert(await p.evaluate(()=>{
    const rect=id=>$(id).getBoundingClientRect(),b=rect('placeBox'),t=rect('tools'),g=rect('gates');
    return (b.right<=t.left||b.bottom<=t.top)&&g.right<=innerWidth&&g.left>=0
   }), 'HUD collision width '+width)
  }
  output.pedestrian=await p.evaluate(()=>{
   const f=Hall16.banks[0],saved={...S};
   Object.assign(S,{h:1.8,cab:false,air:false,drive:false});
   const positions=[1.075,0,-.53].map(x=>{
    Hall16.turnstiles.update(1,null,new THREE.Vector3());
    [S.x,S.z]=f.point(x,-3);
    Hall16.pan(...f.point(x,3));
    return +f.project(S.x,S.z)[1].toFixed(3)
   });
   Object.assign(S,saved);
   return positions
  });
  const [closed,open,wall]=output.pedestrian;
  assert(closed>=.51&&open===-3&&wall>=.51,JSON.stringify(output.pedestrian));
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  output.roundTrip=true;output.restore=true;output.mobile=true;
  if(folder)fs.writeFileSync(path.join(folder,'test.json'),JSON.stringify(output,null,2)+'\n');
  console.log(output.browser,'offline OK, 16 directions, 2-way trip, refusal, audio toggle, 16 faces, mobile, restore, pedestrian',output.pedestrian);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message,e.stack?.slice(0,420));process.exitCode=1})
