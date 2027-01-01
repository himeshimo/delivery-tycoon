'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {pathToFileURL}=require('url'),{chromium}=require('playwright');
(async()=>{
 const [folder,out,version,scope='public']=process.argv.slice(2);
 fs.mkdirSync(out,{recursive:true});const records=[],errors=[],requests=[];
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(folder,'Library.html')).href);await page.waitForFunction(()=>window.TransitStudio);
  const env=await page.evaluate(()=>{const gl=TransitStudio.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');gl.finish();return {initialMs:performance.now(),renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}});
  if(scope==='public')for(const id of ['tokachi','kawasaki','tokyu','odakyu','takushoku']){
   if(id!=='tokachi')await page.selectOption('#fleet',id);
   for(const low of [false,true]){
    await page.selectOption('#detail',{index:+low});await page.click('[data-view=driver]');
    // Match even the original viewer which defaulted to a nearly horizontal driver camera.
    await page.evaluate(()=>{
     const s=TransitStudio,m=s.active.meta,a=m.cameras.driver;
     m.cameras.driverLook=[a[0],1.30,a[2]-.82];s.camera.fov=65;s.camera.updateProjectionMatrix();
    });
    records.push(await page.evaluate(async({id,low})=>{
     const s=TransitStudio,tex=new Set();s.active.root.traverse(o=>{if(o.material)for(const m of [].concat(o.material))for(const k of ['map','aoMap','roughnessMap','metalnessMap','normalMap'])if(m[k])tex.add(m[k])});
     const next=()=>new Promise(requestAnimationFrame);await next();let t=await next(),ms=[];
     for(let i=0;i<75;i++){const x=await next();if(i>=15)ms.push(x-t);t=x}
     const fps=60000/ms.reduce((a,b)=>a+b);ms.sort((a,b)=>a-b);
     return {id,low,fps,p95:ms[56],max:ms.at(-1),calls:s.renderer.info.render.calls,triangles:s.renderer.info.render.triangles,textureCount:tex.size,rgba8MipEstimate:Math.round([...tex].reduce((n,m)=>n+m.image.width*m.image.height*4*4/3,0)),heap:performance.memory?.usedJSHeapSize};
    },{id,low}));
    for(const view of (low?['driver']:['driver','passenger','footwell','bake'])){
     const variants=view==='bake'&&version==='R2'?['on','off']:['on'];
     for(const bake of variants){
      const jpg=await page.evaluate(({view,bake})=>{
       const s=TransitStudio,r=s.active.root,m=s.active.meta,cam=s.camera.clone(),eye=new THREE.Vector3(),at=new THREE.Vector3(),a=m.cameras.driver;
       const pts={driver:[[a[0],a[1],a[2]+.035],[a[0],1.225,a[2]-.70],66],passenger:[[-.32,1.72,a[2]+.83],[.49,1.21,a[2]-.52],59],footwell:[[.36,.85,a[2]+.035],[.74,.55,a[2]-.56],58],bake:[[.07,1.61,a[2]-.56],[.69,1.06,a[2]+.06],57]}[view];
       r.updateMatrixWorld(true);cam.position.copy(r.localToWorld(eye.fromArray(pts[0])));cam.lookAt(r.localToWorld(at.fromArray(pts[1])));cam.fov=pts[2];cam.updateProjectionMatrix();
       const affected=new Map();
       if(bake==='off')r.traverse(o=>{const m=o.material;if(m?.name==='Cab_trim_atlas'&&!affected.has(m)){affected.set(m,[m.aoMap,m.normalMap,m.roughnessMap]);m.aoMap=m.normalMap=m.roughnessMap=null;m.needsUpdate=true}});
       s.renderer.render(s.world,cam);const data=s.renderer.domElement.toDataURL('image/jpeg',.92);
       for(const [m,v] of affected){[m.aoMap,m.normalMap,m.roughnessMap]=v;m.needsUpdate=true}
       return data.split(',')[1];
      },{view,bake});
      fs.writeFileSync(path.join(out,id+'-'+(low?'lite':'high')+'-'+view+'-'+bake+'.jpg'),Buffer.from(jpg,'base64'));
     }
    }
   }
  }
  if(scope==='public'){
   await page.selectOption('#detail',{index:0});await page.click('#light');
   for(const [i,id] of ['tokachi','kawasaki','tokyu','odakyu','takushoku'].entries()){
    await page.selectOption('#fleet',{index:i});await page.click('[data-view=driver]');
    await page.evaluate(()=>{const s=TransitStudio,a=s.active.meta.cameras.driver;s.active.meta.cameras.driverLook=[a[0],1.30,a[2]-.82];s.camera.fov=65;s.camera.updateProjectionMatrix()});
    await page.locator('#scene').screenshot({path:path.join(out,id+'-night.jpg'),quality:90});
   }
   await page.click('#light');
  }
  await page.click('[data-mode=air]');await page.selectOption('#fleet','jal');
  for(const low of [false,true]){
   await page.selectOption('#detail',{index:+low});
   for(const night of [false,true]){
    if(await page.evaluate(()=>TransitStudio.state.night)!==night)await page.click('#light');
    for(const side of [-1,1]){
     const rec=await page.evaluate(({side,low,night})=>{
      const s=TransitStudio,r=s.active.root,mesh=r.getObjectByName('Paint_Title_'+(side<0?'L':'R')),m=mesh.material;
      const tex=m.map.image,ctx=tex.getContext('2d'),d=ctx.getImageData(0,0,tex.width,tex.height).data;
      let x0=tex.width,y0=tex.height,x1=0,y1=0,n=0;
      for(let i=3;i<d.length;i+=4)if(d[i]>127){const x=(i>>2)%tex.width,y=Math.floor((i>>2)/tex.width);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);n++}
      const cam=s.camera.clone();cam.position.copy(r.localToWorld(new THREE.Vector3(side*14,5.65,-8)));cam.lookAt(r.localToWorld(new THREE.Vector3(0,4.80,-7.95)));cam.fov=29;cam.updateProjectionMatrix();s.renderer.render(s.world,cam);
      return {id:'jal',side,low,night,alphaCutoff:m.alphaTest,textureSpace:m.map.colorSpace,ink:n/((x1-x0+1)*(y1-y0+1)),jpg:s.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]};
     },{side,low,night});
     const {jpg,...row}=rec;records.push(row);
     if(version==='R2')assert(row.ink>.15&&row.ink<.82,'wordmark mask '+row.ink);
     fs.writeFileSync(path.join(out,'jal-'+(low?'lite':'high')+'-'+(night?'night':'day')+'-'+(side<0?'left':'right')+'.jpg'),Buffer.from(jpg,'base64'));
    }
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify({version,scope,browser:browser.version(),env,records,errors,requests},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
