'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const [folder,output]=process.argv.slice(2);fs.mkdirSync(output,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true}),errors=[],external=[],samples=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1});
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await p.goto(pathToFileURL(path.resolve(folder,'Library.html')).href);await p.waitForFunction(()=>!!window.TransitStudio);
  const initial=await p.evaluate(()=>{TransitStudio.renderer.getContext().finish();return performance.now()});
  for(const [kind,ids] of Object.entries({bus:['kawasaki','tokyu','odakyu','takushoku'],air:['jal','ana']})){
   await p.click('[data-mode='+kind+']');
   for(const id of ids){
    await p.selectOption('#detail',{index:0});await p.evaluate(()=>{window.changeTime=performance.now()});await p.selectOption('#fleet',id);
    for(const low of [false,true]){
     if(low){await p.evaluate(()=>{window.changeTime=performance.now()});await p.selectOption('#detail',{index:1})}
     samples.push(await p.evaluate(async({id,low})=>{
      const s=TransitStudio;s.renderer.getContext().finish();const construction=performance.now()-window.changeTime;
      const next=()=>new Promise(requestAnimationFrame);const start=await next();s.setView('platform');
      const switch1=await next();s.setView('outside');const switch2=await next();
      let last=await next(),ms=[];for(let i=0;i<70;i++){const t=await next();if(i>=10)ms.push(t-last);last=t}
      const maps=new Set();s.active.root.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.map?.image)maps.add(m.map)});
      const texels=[...maps].reduce((n,t)=>n+t.image.width*t.image.height,0);ms.sort((a,b)=>a-b);
      return {id,low,construction,viewMax:Math.max(switch1-start,switch2-switch1),fps:60000/ms.reduce((a,b)=>a+b),p95:ms[56],max:ms[59],triangles:s.renderer.info.render.triangles,draws:s.renderer.info.render.calls,texels};
     },{id,low}));
     if(low)continue;
     const views=['front','rear','left','right','front-quarter','rear-quarter',...(kind==='air'?['title-left','title-right','tail-left','tail-right','tip-left','tip-right']:['open-side','destination'])];
     for(const name of views){
      const jpg=await p.evaluate(({kind,name})=>{
       const s=TransitStudio,plane=kind==='air',T=THREE,v=s.active;
       const scene=new T.Scene();scene.background=new T.Color(0xd3dce0);scene.environment=s.world.environment;
       scene.add(new T.HemisphereLight(0xffffff,0xa09e91,1.2));const sun=new T.DirectionalLight(0xfff5e8,2.0);sun.position.set(-25,38,-32);scene.add(sun);
       const root=v.root.clone();root.position.set(0,0,0);root.rotation.set(0,0,0);scene.add(root);
       if(name==='open-side'){const mid=root.getObjectByName('Door_Middle_Slide');mid.position.z+=1.16;mid.position.x+=.106;root.getObjectByName('Door_Front_Fore').rotation.y=1.46;root.getObjectByName('Door_Front_Aft').rotation.y=-1.46}
       const camera=s.camera.clone(),h=plane?5.15:1.65,scale=plane?3.8:1;
       const dir={front:[0,2,-13],rear:[0,2,13],left:[-14,1.8,0],right:[14,1.8,0],'open-side':[-14,1.8,0],'front-quarter':[-10,3,-12],'rear-quarter':[10,3,12]};
       let at=[0,h,0],pos=(dir[name]||[0,0,0]).map(k=>k*scale);camera.fov=plane?29:31;
       if(name==='front'||name==='rear'){pos[1]=plane?7:2.4}
       if(name==='destination'){pos=[-2.6,2.7,-10];at=[0,1.8,-5.1];camera.fov=30}
       if(/^(title|tail|tip)-/.test(name)){const side=name.endsWith('left')?-1:1,loc=name.split('-')[0];at=loc==='tail'?[0,8.5,16]:loc==='tip'?[17.28*side,5.42,4.65]:[1.45*side,4.6,-9.3];pos=[at[0]+side*(loc==='title'?11:loc==='tail'?12:4),at[1]+.7,at[2]-.8];camera.fov=loc==='title'?29:loc==='tail'?39:43}
       camera.position.set(...pos);camera.lookAt(...at);camera.updateProjectionMatrix();s.renderer.render(scene,camera);
       return s.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1];
      },{kind,name});
      fs.writeFileSync(path.join(output,id+'-'+name+'.jpg'),Buffer.from(jpg,'base64'));
     }
    }
   }
  }
  fs.writeFileSync(path.join(output,'measurements.json'),JSON.stringify({browser:browser.version(),initial,samples,errors,external},null,2));
  if(errors.length||external.length)throw Error(JSON.stringify({errors,external}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});