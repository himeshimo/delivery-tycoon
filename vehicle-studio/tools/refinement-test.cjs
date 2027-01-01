// Run against an unpacked release. Both revisions use identical cameras and workload.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const poses={
 bus:['bus',[-9,2.7,-12],[0,1.38,-.4],36],
 rail:['rail',[-13,3.4,-22],[0,1.85,-1.3],35],
 air:['air',[36,8,-41],[0,4.1,-.4],37],
 'bus-front':['bus',[-4.4,2.4,-14],[0,1.43,-.9],31],
 'bus-side':['bus',[-16,2.9,-5],[0,1.48,0],32],
 'air-side':['air',[44,7,-23],[0,4.1,0],34],
 'bus-passenger':['bus',[-.88,2.15,3.55],[-2.04,2.06,2.07],53],
 'rail-passenger':['rail',[-.55,2.375,-.466],[-2.08,2.30,-4.1],53]
};
poses['rail-night']=poses.rail;poses['rail-old']=poses.rail;
async function main(){
 const url=pathToFileURL(path.resolve(process.argv[2],'Library.html')).href,out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const results={browser:browser.version(),startup:[],camera:[],selection:[],multi:[]},errors=[],network=[];
 try{
 for(let attempt=0;attempt<3;attempt++){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,offline:true});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.addInitScript(()=>{requestAnimationFrame(function ready(){if(!window.TransitStudio){requestAnimationFrame(ready);return}TransitStudio.renderer.getContext().finish();window.firstFrameMs=performance.now()})});
  await page.goto(url);await page.waitForFunction(()=>!!window.firstFrameMs);
  results.startup.push(await page.evaluate(()=>firstFrameMs));
  if(attempt<2){await ctx.close();continue}
  for(const mode of ['bus','rail','air']){
   results.selection.push(await page.evaluate(async(mode)=>{
    const before=await new Promise(requestAnimationFrame);TransitStudio.select(mode);TransitStudio.renderer.getContext().finish();
    return {mode,first:performance.now()-before,next:(await new Promise(requestAnimationFrame))-before}
   },mode));
   for(const view of (mode==='air'?['platform','outside']:['passenger','driver','outside'])){
    results.camera.push(await page.evaluate(async({mode,view})=>{
     const s=TransitStudio,frame=()=>new Promise(requestAnimationFrame),start=await frame();s.setView(view);
     let prior=start;const frames=[];for(let i=0;i<24;i++){const t=await frame();frames.push(t-prior);prior=t}
     const sorted=[...frames].sort((a,b)=>a-b);return {mode,view,first:frames[0],p95:sorted[22],worst:sorted.at(-1)}
    },{mode,view}));
   }
  }
  for(const [name,[mode,eye,target,fov]] of Object.entries(poses)){
   const jpg=await page.evaluate(async({name,mode,eye,target,fov})=>{
    const s=TransitStudio,T=THREE;s.select(mode);
    if((name==='rail-night')!==s.state.night)document.querySelector('#light').click();
    const paint=document.querySelector('#paint');paint.selectedIndex=Number(name==='rail-old');paint.dispatchEvent(new Event('change'));
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    const c=new T.PerspectiveCamera(fov,s.camera.aspect,.045,16000),r=s.active.root;
    c.position.copy(r.localToWorld(new T.Vector3(...eye)));c.lookAt(r.localToWorld(new T.Vector3(...target)));s.renderer.render(s.world,c);
    return s.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
   },{name,mode,eye,target,fov});fs.writeFileSync(path.join(out,name+'.jpg'),Buffer.from(jpg,'base64'));
  }
  if(await page.evaluate(()=>TransitStudio.state.night))await page.click('#light');
  for(const low of [false,true]){
   const data=await page.evaluate(async low=>{
    const T=THREE,s=TransitStudio,renderer=s.renderer,scene=new T.Scene();
    scene.background=new T.Color(0xcbd5dc);scene.environment=s.world.environment;
    scene.add(new T.HemisphereLight(0xffffff,0x878376,1));const light=new T.DirectionalLight(0xfff2df,2);light.position.set(-35,40,-25);scene.add(light);
    const cam=new T.PerspectiveCamera(37,s.camera.aspect,.1,400);cam.position.set(-9,32,-82);cam.lookAt(0,2,0);cam.updateMatrixWorld(true);
    const vehicles=['bus','rail','air'].map((mode,i)=>{const v=TransitModels[mode](low);v.root.position.x=[-28,-7,24][i];v.root.rotation.y=.47;scene.add(v.root);return v});
    scene.updateMatrixWorld(true);const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const visible=vehicles.map(v=>frustum.intersectsBox(new T.Box3().setFromObject(v.root)));
    const original=renderer.render;let tick=0;
    renderer.render=function(world,camera){if(world!==s.world)return original.call(this,world,camera);
     tick++;vehicles.forEach(v=>v.update({time:tick/60,speed:3,distance:tick*.05,steer:0,doors:0,lights:false,livery:0,destination:0,gear:1,platformSide:-1}));return original.call(this,scene,cam)};
    let frames=[];try{let prev=await new Promise(requestAnimationFrame);for(let i=0;i<150;i++){const now=await new Promise(requestAnimationFrame);if(i>=30)frames.push(now-prev);prev=now}
     frames.sort((a,b)=>a-b);return {low,visible,frames:frames.length,fps:1000*frames.length/frames.reduce((a,b)=>a+b,0),p95:frames[113],worst:frames.at(-1),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
    }finally{renderer.render=original}
   },low);assert(data.visible.every(Boolean));results.multi.push(data);
  }
  await ctx.close()
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);Object.assign(results,{errors,network});fs.writeFileSync(path.join(out,'measurements.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
