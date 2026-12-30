'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright'),esbuild=require('esbuild');
const code=esbuild.buildSync({stdin:{contents:'export * from '+JSON.stringify(require.resolve('three/examples/jsm/loaders/GLTFLoader.js')),resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'glTools',write:false,minify:true}).outputFiles[0].text;
(async()=>{
 const b=await chromium.launch({headless:true,channel:'msedge'});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:800}});
 await p.goto(pathToFileURL(path.resolve('index.html')).href);
 await p.waitForSelector('body[data-ready=true]');await p.addScriptTag({content:code});
 const results=[];
 for(let name of ['PCX-125','DURVAN','PCX-125-game','DURVAN-game','GYRO-CANOPY','GYRO-CANOPY-game']){
  const read=n=>fs.readFileSync('assets/'+n+'.glb').toString('base64');
  const row=await p.evaluate(async([name,src,pack])=>{
   const parse=async b=>new glTools.GLTFLoader().parseAsync(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,'');
   const a=VehicleLibrary.fromGLB(await parse(src),pack?await parse(pack):null);
   const id=a.def.code,low=a.low;
   Studio.choose(id);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));Studio.scene.remove(Studio.active.root);Studio.scene.add(a.root);
   a.paint(0x478595,true);a.apply({speed:29,clock:"19:28",fuel:.23,odometer:392.1,highBeam:true,brake:true,head:true,signal:'left',steer:16,lean:id!=='van'?11:0,bag:true,wiper:true},.21);
   const caliper=a.axles[id!=='van'?'WheelF':'WheelFL'].node;
   const wheel=caliper.quaternion.x;
   const position=a.axles[id!=='van'?'Steer':'SteerFL'].node.quaternion.y;
   const ready={name,low,driver:a.model.userData.eye,lights:Object.keys(a.K.lights),lamp:a.K.lights.head?.[0].emissiveIntensity,wheel,steer:position,extras:pack?a.axles.DeliveryBag?.node.visible:a.axles.WiperL.node.quaternion.z,display:a.K.dial?.map.version||0};
   if(id==='gyro'){
    ready.dial={speed:a.axles.SpeedNeedle.node.rotation.z,fuel:a.axles.FuelNeedle.node.rotation.z};
    ready.display=2;
    for(const [key,amount] of [['SpeedNeedle',29/60],['FuelNeedle',.23]]){
     const needle=a.axles[key].node,[u,w]=needle.userData.range;
     if(Math.abs(Math.sin((needle.rotation.z-u-(w-u)*amount)/2))>1e-4)throw Error('Needle '+key)
    }
    ready.groundMm=a.contacts().map(n=>1000*n);
    if(ready.groundMm.some(x=>Math.abs(x)>1.25))throw Error('GYRO road contact '+ready.groundMm);
    ready.controls=[];a.model.traverse(o=>{if(o.userData.control)ready.controls.push(o.name)});
    for(const name of ['WheelRL','WheelRR','BladePivot','Odo2','Swing','FuelNeedle'])if(!a.axles[name])throw Error(name)
   }else{
   ready.dial=a.K.dial.userData.readout;
   if(!ready.dial.blue||ready.dial.speed!==29||ready.dial.clock!=='19:28')throw Error('Dynamic display');}
   const sign=a.model.getObjectByName('PlateMountR');
   const before=sign.children[0];
   const swapped=PlateStudio.build(a.K,id,{digits:'3521'});
   sign.remove(before);sign.add(swapped);
   ready.plateSwap=sign.children[0].userData.display.digits==='3521';
   if(!ready.plateSwap)throw Error('plate not exchangeable');
   sign.remove(swapped);sign.add(before);
   if(pack){
    a.root.updateMatrixWorld(true);
    ready.groundMm=['WheelF','WheelR'].map(key=>{
     const shape=a.axles[key].node.children.find(o=>/^(RadialTyre|PCX_Rubber_batch)(?:_\d+)?$/.test(o.name));
     return 1000*new THREE.Box3().setFromObject(shape,true).min.y
    });
    if(ready.groundMm.some(x=>!Number.isFinite(x)||Math.abs(x)>1.2))throw Error('Tyre height in mm '+ready.groundMm)
   }
   Studio.renderer.render(Studio.scene,Studio.camera);
   ready.photo=Studio.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
   Studio.scene.remove(a.root);Studio.scene.add(Studio.active.root);
   return ready
  },[name,read(name),name.startsWith('PCX')?read('DeliveryBag'):null]);
  fs.writeFileSync('evidence/import-'+name+'.jpg',Buffer.from(row.photo,'base64'));delete row.photo;
  if(!row.wheel||!row.steer||!row.lamp||!row.driver||!row.extras||row.display<2)throw Error(JSON.stringify(row));
  results.push(row);console.log(name,'controls ok');
 }
 fs.writeFileSync('evidence/roundtrip.json',JSON.stringify(results,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,510));process.exitCode=1})
