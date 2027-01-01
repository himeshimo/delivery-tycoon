// Offline integration test for procedural materials, sign page rollover and streaming.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),url=require('node:url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true}),errors=[],net=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto(url.pathToFileURL(path.resolve(process.env.OUT||'test.html')).href+'#place=46&view=d',{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:45000});
  assert.equal(await p.evaluate(()=>S.area),46);
  const report=await p.evaluate(()=>{
   const gl=renderer.getContext(),views=[];
   const sites=[46,24,47,45,48,44,1,37,3,0,104,105,106,107,46];
   for(const n of sites){
    jump(n,false);draw();
    const pixels=new Uint8Array(4);
    gl.readPixels(10,10,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    const panels=new Set();
    scene.traverseVisible(obj=>{
     if(!obj.isMesh)return;
     for(const [i,m] of signPages14.entries()){
      if(obj.material===m.material)panels.add(i)
     }
    });
    // Since 0.1.7 the three car lenses and two walking figures are separate
    // textured instances, no longer labels on the luminous sign-page atlas.
    const heads=Mobility17.stats().heads;
    const lights=world.children.filter(o=>o.isInstancedMesh&&o.visible&&o.instanceColor&&
      o.material.isMeshBasicMaterial&&o.material.map?.isCanvasTexture&&o.count>0);
    const lit=(mesh,n)=>{
     const rgb=new T.Color();
     for(let i=0;i<n;i++){
      mesh.getColorAt(i,rgb);
      if(Math.max(rgb.r,rgb.g,rgb.b)>1)return true
     }
     return false
    };
    const car=lights.find(o=>o.geometry.type==='CircleGeometry'&&o.count===3*heads);
    const walk=lights.filter(o=>o.geometry.type==='PlaneGeometry'&&o.count===heads);
    views.push({n,panels:panels.size,heads,lenses:car?.count||0,pedestrian:walk.length,
       litCar:!!car&&lit(car,3),litWalk:walk.some(o=>lit(o,1)),labels:signs.size,error:gl.getError()})
   }
   const keys=new Set([...signs.keys()].map(k=>k.split('|')[0]));
   const sample=['@street14A','@street14B','@junction19','@disc1940','@disc19park','@drinks14-1','館 内 案 内','ラーメン光林坊','@parking14'];
   const missing=sample.filter(k=>!keys.has(k));
   // 0.1.9 retires radius-based names. Check the actual plate keys,
   // including both languages, even after a complete atlas rollover.
   const plates=[...new Set([...signs.keys()].filter(k=>k.startsWith('@junction19|')).map(k=>k.split('|').slice(1,3).join('/')))].sort();
   if([...keys].some(k=>k.startsWith('@plate14')))missing.push('obsolete radius plate');
   const id=label('@street14A',0x006252,ivory,1.024/2.149),page=signPage14(id>>6);
   const snapshot=()=>page.ink.getImageData(id%4*512,(id>>2&15)*128,512,128).data;
   // Temporary test entries live only in this isolated browser.
   const before=snapshot(),count=signs.size;
   for(let i=0;i<135;i++)label('test'+i,coal,ivory,i%2?.5:3.5);
   const after=snapshot(),stable=after.every((u,i)=>u===before[i]);
   return {views,missing,plates,count,stable,materials:Object.keys(Facade14),normal:reflectionQuality14.value,
           field:[roofs14.image.width,roofs14.image.height],afterStress:signs.size,pages:signPages14.length,
           unchangedIndex:id===label('@street14A',0x006252,ivory,1.024/2.149)}
  });
  await p.click('#help');await p.click('#quality');
  report.lite=await p.evaluate(()=>{draw();return low&&!reflectionQuality14.value});
  assert.ok(report.lite&&report.normal&&report.stable&&report.unchangedIndex);
  assert.equal(report.materials.length,16);assert.equal(report.afterStress-report.count,135);
  assert.deepEqual(report.field,[1536,1536]);
  assert.ok(report.views.every(v=>v.error===0&&v.panels>0));
  const signal=report.views.find(v=>v.n===45);
  assert.ok(signal.heads>0&&signal.lenses===3*signal.heads&&signal.pedestrian===2&&
    signal.litCar&&signal.litWalk,JSON.stringify(signal));
  assert.deepEqual(report.plates,['西 2 南 9/West 2 South 9','西2南11/West 2 South 11','西 2 南 14/West 2 South 14'].sort());
  assert.deepEqual(report.missing,[]);assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  fs.writeFileSync('quality14.json',JSON.stringify({...report,errors,net},null,2)+'\n');
  console.log(report.materials.length,'facades,',report.count,'labels,',report.views.length,'stops OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
