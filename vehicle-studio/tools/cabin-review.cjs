// Photograph both releases using the same subject-local eye, target and lens.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const baseline=path.resolve(process.argv[2]),revision=path.resolve(process.argv[3]);
const output=path.resolve(process.argv[4]);
async function takePhotos(page,folder,shots,isRevision){
 const dir=path.join(output,isRevision?'current':'previous');fs.mkdirSync(dir,{recursive:true});
 await page.goto(pathToFileURL(path.join(folder,'Library.html')).href);
 await page.waitForFunction(()=>!!window.TransitStudio);
 await page.addStyleTag({content:'#scene{height:720px!important}'});
 const results=[];
 for(const shot of shots){
  const capture=await page.evaluate(async opts=>{
   const s=TransitStudio,T=THREE;
   const next=()=>new Promise(requestAnimationFrame);
   s.select(opts.mode);
   if(s.state.low!==!!opts.low){const select=document.querySelector('#detail');select.selectedIndex=Number(!!opts.low);select.dispatchEvent(new Event('change'))}
   if(s.state.night!==!!opts.night)document.querySelector('#light').click();
   if(opts.destination)document.querySelector('#dest').click();
   await next();await next();
   const {root}=s.active,cam=new T.PerspectiveCamera(opts.fov,1280/720,.045,8000);
   cam.position.copy(root.localToWorld(new T.Vector3(...opts.eye)));
   cam.lookAt(root.localToWorld(new T.Vector3(...opts.look)));
   const hidden=[];let plane;
   if(opts.studio){
    for(const o of s.world.children)if(o.visible&&o.isGroup&&o!==root){hidden.push(o);o.visible=false}
    plane=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshStandardMaterial({color:0xb5bcbe,roughness:.95}));
    plane.rotation.x=-Math.PI/2;plane.position.copy(root.position);plane.position.y-=.014;plane.receiveShadow=true;s.world.add(plane)
   }
   s.renderer.render(s.world,cam);
   const image=s.renderer.domElement.toDataURL('image/jpeg',.94);
   const info={size:[s.renderer.domElement.width,s.renderer.domElement.height],mode:s.state.mode,lod:s.state.low,night:s.state.night,triangles:s.renderer.info.render.triangles};
   if(plane){s.world.remove(plane);plane.geometry.dispose();plane.material.dispose();for(const o of hidden)o.visible=true}
   return {image,info}
  },shot);
  assert.deepEqual(capture.info.size,[1280,720]);
  fs.writeFileSync(path.join(dir,shot.key+'.jpg'),Buffer.from(capture.image.split(',')[1],'base64'));
  results.push({key:shot.key,...capture.info});
 }
 return results;
}
async function main(){
 const browser=await chromium.launch({channel:'msedge',headless:true});const errors=[],network=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(path.join(revision,'Library.html')).href);await page.waitForFunction(()=>!!window.TransitStudio);
  const details=await page.evaluate(()=>Object.fromEntries(['bus','rail','air'].map(mode=>{
   const m=TransitStudio.getVehicle(mode,false).meta;
   return [mode,{c:m.cameras,aisle:m.aisleFov||53,marking:m.markingFov||36}]
  })));
  const shot=(key,mode,eye,look,fov,studio=false,more={})=>({key,mode,eye,look,fov,studio,...more});
  function fromCamera(key,mode,id,studio=false,more={}){
   const m=details[mode];assert(Array.isArray(m.c[id])&&Array.isArray(m.c[id+'Look']),mode+' '+id);
   return shot(key,mode,m.c[id],m.c[id+'Look'],m[id],studio,more)
  }
  const shots=[
   shot('bus-front','bus',[-13.8,2.18,-7.7],[0,1.43,0],27,true),
   shot('bus-nose','bus',[-4.1,2.12,-11.3],[0,1.49,-3.45],31,true),
   shot('bus-wheel','bus',[-3.62,1.16,-3.99],[-1.10,.65,-3.18],40,true),
   shot('bus-rear','bus',[5.15,2.14,12.1],[0,1.42,1.6],33,true),
   fromCamera('bus-title','bus','marking',true),
   shot('bus-display','bus',[-1.1,2.75,-9.75],[0,2.65,-5.58],27,true),
   shot('bus-display-night','bus',[-1.1,2.75,-9.75],[0,2.65,-5.58],27,true,{night:true,destination:1}),
   fromCamera('bus-cabin','bus','aisle'),
   fromCamera('bus-cabin-lite','bus','aisle',false,{low:true}),
   fromCamera('rail-cabin','rail','aisle'),
   fromCamera('rail-night','rail','aisle',false,{night:true}),
   fromCamera('air-title','air','marking',true),
   shot('air-livery','air',[41,7.2,-16],[0,4.1,0],30,true)
  ];
  const previous=await takePhotos(page,baseline,shots,false),current=await takePhotos(page,revision,shots,true);
  const ui=[];
  for(const [mode,enabled] of [['bus',['aisle','marking']],['rail',['aisle']],['air',['marking']]]){
   await page.click('[data-mode='+mode+']');
   for(const view of ['aisle','marking']){
    const btn=page.locator('[data-view='+view+']');assert.equal(await btn.isVisible(),enabled.includes(view));
    if(!enabled.includes(view))continue;
    await btn.click();await page.waitForTimeout(100);
    const alignment=await page.evaluate(()=>{
     const s=TransitStudio,v=s.state.view,root=s.active.root,c=s.active.meta.cameras;
     const eye=root.worldToLocal(s.camera.position.clone());
     return {view:v,eyeError:eye.distanceTo(new THREE.Vector3(...c[v])),fov:s.camera.fov}
    });
    assert.equal(alignment.view,view);assert(alignment.eyeError<.001);ui.push({mode,...alignment});
   }
  }
  assert.equal(network.length,0);assert.equal(errors.length,0);
  fs.writeFileSync(path.join(output,'camera-qa.json'),JSON.stringify({browser:browser.version(),shots,previous,current,ui,errors,network},null,2)+'\n');
  console.log(shots.length+' matched pairs, '+ui.length+' inspection views, offline')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
