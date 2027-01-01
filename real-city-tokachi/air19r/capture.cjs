// Usage: node air19r/capture.cjs {post|pre} HTML output-dir
const {chromium}=require("playwright"),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const poses=require('./poses.json'),{pathToFileURL}=require('node:url');
const [side,file,dir]=process.argv.slice(2),digest=f=>require("crypto").createHash('sha256').update(fs.readFileSync(f)).digest('hex');
(async()=>{
 assert(['pre','post'].includes(side));fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const errors=[],results=[];
 try{
  const p=await b.newPage({viewport:{width:1536,height:864},offline:true});
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(-337))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-450));console.log(errors.at(-1))}});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:120000});await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  console.log('ready',await p.evaluate(()=>[stops.length,typeof TerminalKit==='object'?TerminalKit.library.size:0]));
  await p.evaluate(()=>{hideUI(true,false);$('caption').style.display='none'});
  for(const pose of poses){
   const data=await p.evaluate(async ({place,camera:cam,side})=>{
     const [x,h,z,u,t,v]=cam;
     const [X,Z]=Air18.point(x,z),[U,V]=Air18.point(u,v);
     if(side==='pre'){
       Object.assign(S,{cab:false,drive:false,air:false,run:false});pose(X,h,Z,U,t,V);refresh(true);
     }else jump(place,false);
     $('caption').style.display='none';draw();
     for(let i=0;i<4||queue.length&&i<100;i++)await new Promise(requestAnimationFrame);
     draw();
     const floor=Air18.walk(x,z,h-1.61);
     return {pose:[S.x,S.h,S.z,S.yaw,S.pitch,camera.fov],inside:Air18.inside(),err:renderer.getContext().getError(),floor,height:h-1.61,gpu:[renderer.info.render.calls,renderer.info.render.triangles],loaded:typeof TerminalKit==='object'?TerminalKit.library.size:null}
   },{...pose,side});
   const image=path.join(dir,pose.id+'-'+side+'.jpg');
   await p.locator('#world').screenshot({path:image,quality:94,timeout:30000});
   console.log(pose.id,data.floor,data.height,data.gpu,data.loaded);
   results.push({id:pose.id,...data,sha256:digest(image)});
   assert(!data.err && data.inside && !errors.length)
  }
  if(side==='post'){
   await p.keyboard.press('i');assert.equal(await p.evaluate(()=>S.area),poses[0].place);
   await p.keyboard.press('Shift+i');assert.equal(await p.evaluate(()=>S.area),poses.at(-1).place)
  }
  fs.writeFileSync(path.join(dir,side+'.json'),JSON.stringify({sha256:digest(file),edge:b.version(),errors,results},null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
