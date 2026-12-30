const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-station.html';
const before=process.env.BEFORE||(fs.existsSync('before.html')?'before.html':'REAL-CITY-TOKACHI-0.1.5.html');
// Four stops in each section. Both releases use the new build's stops.
const chosen=[44,45,63,48, 47,60,24,46, 0,28,55,58, 59,37,1,62, 61,3,12,13, 49,52,4,39];
const versions={pre:'0.1.5',post:'0.1.6-station'};
const viewport={width:1536,height:864};
const fingerprint=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
(async()=>{
 assert.equal(new Set(chosen).size,24);
 const sha256={pre:fingerprint(before),post:fingerprint(out)};
 assert.equal(sha256.pre,'8337c606142afc4ca7a774af9fba269d1332427213dd1965d7baabf9d24d61ee','Use the preserved 0.1.5 HTML');
 fs.mkdirSync('views',{recursive:true});
 let b=await chromium.launch({channel:'msedge',headless:true});
 let buttons=[],errors=[],net=[],list=[];
 try{
 for(const [tag,file] of [['post',out],['pre',before]]){
 let p=await b.newPage({viewport,deviceScaleFactor:1,offline:true});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 await p.goto(require('url').pathToFileURL(path.resolve(file)).href,{timeout:90000});
 await p.waitForFunction(()=>window.ready,null,{timeout:90000});
 assert((await p.title()).endsWith('TOKACHI '+versions[tag]),'Unexpected build version');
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
    Object.assign(S,{air,area:idx,drive:false,run:false});
    pose(...point);
    fullRender=true;refresh(true);
    if(queue.length)drain(999);
    if(queue.length)throw Error('Unfinished scenery at '+idx);
    draw();
    // Match the archived camera even if the road surface height changes.
    const surfaceDelta=match?camera.position.y-match[1]:0;
    if(Math.abs(surfaceDelta)>1e-7){
     camera.position.y=match[1];sky.position.copy(camera.position);
     renderer.render(scene,camera);
     if(S.cab)(drawCab12||(drawCab12=driverRig12()))()
    }
    const eye=camera.position.toArray(),target=camera.getWorldDirection(new T.Vector3()).toArray();
    return {eye,surfaceDelta,target,fov:camera.fov,aspect:camera.aspect,
     postProcessing:tag==='post'&&!!engine16.post&&!low,
     gl:renderer.getContext().getError(),triangles:renderer.info.render.triangles}
   },{tag,mode,point:pose,idx,match});
   if(tag==='pre'){
    let post=list.find(x=>x.mode===mode&&x.idx===idx&&x.tag==='post');
    assert.deepEqual(post.eye,rec.eye);assert.deepEqual(post.target,rec.target);assert.equal(post.fov,rec.fov);assert.equal(post.aspect,rec.aspect)
   }
   assert(!rec.gl&&rec.triangles>0);
   const image='views/'+name+'.jpg';
   await p.screenshot({path:image,quality:92,timeout:30000});
   list.push({tag,mode,idx,name,sha256:fingerprint(image),...rec})
  }
 }
 await p.close();console.log(tag,list.length,errors,net)
 }
 assert.equal(list.length,144);assert(!errors.length&&!net.length);
 fs.writeFileSync('views/poses.json',JSON.stringify({versions,sha256,viewport,buttons,chosen,list,errors,net},null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
