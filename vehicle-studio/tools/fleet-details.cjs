'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const out=path.resolve(process.argv[2]),b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});await p.goto(pathToFileURL(path.resolve('Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);
  const capture=async(id,name,eye,target,fov)=>{
   const data=await p.evaluate(({eye,target,fov})=>{const s=TransitStudio,root=s.active.root,c=s.camera.clone();c.fov=fov;c.updateProjectionMatrix();
    const world=a=>root.localToWorld(new THREE.Vector3(...a));c.position.copy(world(eye));c.lookAt(world(target));s.renderer.render(s.world,c);return s.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]},{eye,target,fov});
   fs.writeFileSync(path.join(out,id+'-'+name+'.jpg'),Buffer.from(data,'base64'));
  };
  for(const id of ['kawasaki','tokyu','odakyu','takushoku']){
   await p.selectOption('#fleet',id);await capture(id,'sidebody',[-18,2.1,0],[0,1.5,0],33);
   const data=await p.evaluate(()=>{let image;TransitStudio.active.root.getObjectByName('Cabin_Information').traverse(o=>{if(o.material?.map?.image instanceof HTMLCanvasElement)image=o.material.map.image});return image.toDataURL('image/jpeg',.96).split(',')[1]});
   fs.writeFileSync(path.join(out,id+'-monitor.jpg'),Buffer.from(data,'base64'));
  }
  await p.click('[data-mode=air]');
  for(const id of ['jal','ana']){
   await p.selectOption('#fleet',id);await capture(id,'sidebody',[48,7,-3],[0,4.3,0],38);
   await capture(id,'aft',[34,11,42],[0,4,0],37);await capture(id,'gear',[8,1.4,6],[1.5,1.0,2.4],46);
   await p.click('#play');await p.waitForFunction(()=>TransitStudio.state.time>2.4);await p.click('#play');
   await capture(id,'bridge',[-13,7,-24],[-2,3.5,-14.85],34);
  }
  await p.click('[data-mode=rail]');await p.click('#formation');
  await capture('formation','coupling',[-7,1.9,10.8],[0,1.35,10.835],35);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
