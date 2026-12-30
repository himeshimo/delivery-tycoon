const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.env.OUT||'test.html';
const chosen=[49,50,51,52,53,54,55,56,57,58,0,28,59,37,60,44,45,47,61,3,12,13,62,63];
(async()=>{
 fs.mkdirSync('views',{recursive:true});
 let b=await chromium.launch({channel:'msedge',headless:true});
 let buttons=[],errors=[],net=[],list=[];
 try{
 for(const [tag,file] of [['post',out],['pre','before.html']]){
 let p=await b.newPage({viewport:{width:1536,height:864},offline:true});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 await p.goto(require('url').pathToFileURL(path.resolve(file)).href,{timeout:90000});
 await p.waitForFunction(()=>window.ready,null,{timeout:40000});
 if(tag==='post'){
  buttons=await p.evaluate(()=>stops);
  await p.screenshot({path:'views/start.jpg',quality:94})
 }
 await p.evaluate(()=>hideUI(true,false));
 for(const idx of chosen){
  for(const mode of ['a','d','c']){
   let name=tag+'-'+idx+mode,pose=buttons[idx][mode==='a'?2:3];
   const match=tag==='pre'?list.find(v=>v.idx===idx&&v.mode===mode).eye:null;
   let rec=await p.evaluate(({tag,mode,point,idx,match})=>{
    let air=mode==='a';S.cab=mode==='c';
    Object.assign(S,{air,area:tag==='post'?idx:0,drive:false,run:false});
    pose(...point);
    fullRender=true;refresh(true);draw();
    // Hold the same world-space eye even where the new deck or the
    // platform changes its height. Never modify the archived build.
    const surfaceDelta=match?camera.position.y-match[1]:0;
    if(Math.abs(surfaceDelta)>1e-7){
     camera.position.y=match[1];sky.position.copy(camera.position);
     renderer.render(scene,camera);
     if(S.cab)(drawCab12||(drawCab12=driverRig12()))()
    }
    const eye=camera.position.toArray(),target=camera.getWorldDirection(new T.Vector3()).toArray();
    return {eye,surfaceDelta,target,fov:camera.fov,gl:renderer.getContext().getError(),triangles:renderer.info.render.triangles}
   },{tag,mode,point:pose,idx,match});
   if(tag==='pre'){
    let post=list.find(x=>x.mode===mode&&x.idx===idx&&x.tag==='post');
    assert.deepEqual(post.eye,rec.eye);assert.deepEqual(post.target,rec.target);assert.equal(post.fov,rec.fov)
   }
   assert(!rec.gl&&rec.triangles>0);
   list.push({tag,mode,idx,name,...rec});
   await p.screenshot({path:'views/'+name+'.jpg',quality:92,timeout:30000})
  }
 }
 await p.close();console.log(tag,list.length,errors,net)
 }
 fs.writeFileSync('views/poses.json',JSON.stringify({buttons,chosen,list,errors,net},null,2));
 assert(!errors.length&&!net.length)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
