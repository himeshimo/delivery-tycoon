const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const out=process.env.OUT||'REAL-CITY-TOKACHI-0.1.8-R.html';
const before=process.env.BEFORE||'../../../outputs/TOKACHI-0.1.8/REAL-CITY-TOKACHI-0.1.8.html';
// Indoor stops use a separate existing curbside, entrance or apron stop for cab mode.
const chosen=[75,76,77,78,96,97,98,99,100,82,83,84,90,92,93,94,55,101,102,103];
const exterior={90:20,92:4,93:39,94:89,55:0,101:42,102:0,103:42};
const versions={pre:'0.1.8',post:'0.1.8-R'};
const viewport={width:1536,height:864};
const fingerprint=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
(async()=>{
 assert.equal(new Set(chosen).size,20);
 const sha256={pre:fingerprint(before),post:fingerprint(out)};
 assert.equal(sha256.pre,'0f2d9421755b2de084b18d230c6cca79a947225d2e673524a17fb04de1a3d2c4','Use the preserved 0.1.8 HTML');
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
  assert.equal(buttons[75][0],'十勝川・法尻から天端');
  assert.equal(buttons[95][0],'空港 3F 展望');
  await p.screenshot({path:'views/start.jpg',quality:94})
 }
 await p.evaluate(buttons=>{hideUI(true,false);for(let i=stops.length;i<buttons.length;i++)stops.push(buttons[i])},buttons);
 for(const idx of chosen){
  for(const mode of ['a','d','c']){
   const stop=mode==='c'?(exterior[idx]??idx):idx;
   let name=tag+'-'+idx+mode,pose=buttons[stop][mode==='a'?2:3];
   const match=tag==='pre'?list.find(v=>v.idx===idx&&v.mode===mode).eye:null;
   let rec=await p.evaluate(({tag,mode,point,idx,match})=>{
    let air=mode==='a';S.cab=mode==='c';
    Object.assign(S,{air,area:idx<stops.length?idx:0,drive:false,run:false});
    pose(...point);
    fullRender=true;refresh(true);
    if(queue.length)throw Error('Unfinished scenery at '+idx);
    engine17.snap();draw();
    // Identical plan coordinates, yaw, pitch and FOV. Height follows
    // the build's road or native terrain. Keep the real HDR pipeline.
    const surfaceDelta=match?camera.position.y-match[1]:0;
    const eye=camera.position.toArray(),target=camera.getWorldDirection(new T.Vector3()).toArray();
    return {eye,surfaceDelta,target,fov:camera.fov,aspect:camera.aspect,
     postProcessing:!!engine17.post&&!low,
     gl:renderer.getContext().getError(),triangles:renderer.info.render.triangles}
   },{tag,mode,point:pose,idx:stop,match});
   if(tag==='pre'){
    let post=list.find(x=>x.mode===mode&&x.idx===idx&&x.tag==='post');
    assert.deepEqual([post.eye[0],post.eye[2]],[rec.eye[0],rec.eye[2]]);assert(post.target.every((v,i)=>Math.abs(v-rec.target[i])<1e-7));assert.equal(post.fov,rec.fov);assert.equal(post.aspect,rec.aspect)
   }
   assert(!rec.gl&&rec.triangles>0);
   const image='views/'+name+'.jpg';
   const base64=await p.evaluate(()=>renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]);
   fs.writeFileSync(image,Buffer.from(base64,'base64'));
   list.push({tag,mode,idx,stop,name,sha256:fingerprint(image),...rec})
  }
 }
 await p.close();console.log(tag,list.length,errors,net)
 }
 assert.equal(list.length,120);assert(!errors.length&&!net.length);
 fs.writeFileSync('views/poses.json',JSON.stringify({versions,sha256,viewport,buttons,chosen,exterior,list,errors,net},null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
