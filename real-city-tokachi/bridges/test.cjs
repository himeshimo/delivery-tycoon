// Usage: set OUT to an assembled offline HTML. Optional argv[2] is an existing preview folder.
const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1080,height:608},offline:true}),errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,350))});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,150))});
  await page.goto(pathToFileURL(path.resolve(process.env.OUT)).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{timeout:30000});
  const data=await page.evaluate(()=>{
   const {tok,sat}=bridges15,results=[];
   const check=(name,path)=>{
    let last=null,maxDelta=0,at,count=0;
    for(let j=1;j<path.length;j++){
     const [x,z]=path[j-1],[X,Z]=path[j],n=Math.ceil(hypot(X-x,Z-z)*2);
     for(let i=0;i<=n;i++){
      const a=mix(x,X,i/n),b=mix(z,Z,i/n),h=roadElevation(a,b);
      if(!Number.isFinite(h))throw Error('invalid y');
      if(last!=null&&abs(h-last)>maxDelta){maxDelta=abs(h-last);at=[a,b,last,h]}
      last=h;count++
     }
    }
    results.push({name,count,maxDelta,at})
   };
   for(const b of [tok,sat]){
    for(let v of b.main?[-8.64,-4.99,4.99,8.64]:[-7.02,-3.45,3.45,7.02]){
     check(b.en+v,[b.point(-b.inset-2,v),b.point(b.length+b.inset+2,v)]);
    }
   }
   const route=[];
   for(let id of [1354861095,177181808,177181845,177181840,177181804,177181936]){
    const path=unpack(OSM.roads.find(r=>r[0]===id)[7]);
    if(route.length&&route.at(-1).some((coord,k)=>coord!==path[0][k]))throw Error('OSM road endpoints differ');
    route.push(...path.slice(route.length?1:0));
    check('access '+id,path);
   }
   check('Obihiro-Otofuke-Obihiro',route);
   for(const b of [tok,sat]){
    const [x,z]=b.point(b.length/2,0);
    const zone=staticAreas.find(l=>l.x===x&&l.z===z);
    if(!zone)throw Error('static area missing for '+b.en);
    const t0=performance.now();
    const batch=new Batch(),oldSeed=seed;
    // Cached bridge batches may finish while the airport autopilot is on.
    // Check their elevations after returning to free driving.
    const oldDrive=S.drive;
    try{S.drive=true;zone.fn(batch)}finally{seed=oldSeed;S.drive=oldDrive}
    // In span coordinates, u increases on the outbound carriageway. Read
    // the actual text quads from the batch to catch inverted back plates,
    // swapped directions, missing slices and boards drifting off their posts.
    const fronts=[];
    for(const p of batch.boards14.filter(Boolean).map(panel=>panel.p)){
     for(let j=0;j<p.length;j+=18){
      const [u,v]=b.local15((p[j]+p[j+6])/2,(p[j+2]+p[j+8])/2);
      const [,v0]=b.local15(p[j],p[j+2]),[,v1]=b.local15(p[j+3],p[j+5]);
      fronts.push({u,v,w:v1-v0,y:p[j+1],top:p[j+7]})
     }
    }
    const board=(u,s,v,w,count)=>{
     const panels=fronts.filter(p=>abs(p.u-u-s*(count===4 ? .255 : .216))<.001&&
      abs(p.v-s*v)<.001&&abs(p.w+s*w)<.001).sort((a,b)=>a.y-b.y);
     if(panels.length!==count)throw Error('sign orientation/offset '+[b.en,u,panels.length]);
     for(let j=1;j<count;j++)if(abs(panels[j].y-panels[j-1].top)>.0001)
      throw Error('discontinuous sign '+[b.en,u,j]);
     const h=panels[0].y-roadElevation(...b.point(u,s*(b.main?8.64:7.02)));
     if(count===4?h<5||h>5.2:h<2.2||h>3)throw Error('sign clearance '+[b.en,u,h])
    };
    if(b.main){
     board(-3.28,-1,11.63,2.16,1);
     board(b.length+4.70,1,12.15,2.16,1);
     board(b.length+4.70,1,9.30,3.12,4);
     board(-6.34,1,9.24,3.12,4)
    }else{
     board(18,-1,11.005,1.945,1);
     board(b.length-18,1,11.005,1.945,1);
     board(259.4,1,7.879,2.35,4)
    }
    const group=batch.finish();
    const buildMS=performance.now()-t0;
    const ray=new T.Raycaster();
    ray.ray.direction.set(0,-1,0);ray.far=3;
    let count=0,maxDelta=0;
    for(let v of b.main?[-8.64,-4.99,4.99,8.64]:[-7.02,-3.45,3.45,7.02]){
     for(let i=0;i<=32;i++){
      const u=.25+(b.length-.5)*i/32,[X,Z]=b.point(u,v);
      ray.ray.origin.set(X,roadElevation(X,Z)+2,Z);
      const hit=ray.intersectObject(group,true)[0];
      if(!hit)throw Error('no deck '+[b.en,u,v]);
      const cell=Math.floor((hit.uv.x+.001)/512);
      // These two decks are drawn as separate single-lane strips.
      // The pavement shader repeats each lane using cell - 16.
      if(cell!==17)throw Error('road obscured '+[b.en,u,v,cell,2-hit.distance]);
      count++;maxDelta=max(maxDelta,abs(2-hit.distance-.082))
     }
    }
    group.traverse(o=>o.geometry?.dispose());
    results.push({name:b.en+' mesh',count,maxDelta,buildMS})
   }
   return results
  });
  console.log(JSON.stringify(data));
  for(let i=0;i<5;i++)for(let type of ['street','cab','air']){
   const pose=await page.evaluate(([i,type])=>{
    hideUI(true,false);S.cab=type==='cab';
    const k=stops.findIndex(t=>t[0]===window.bridgeStops15()[i][0]);
    if(k<0)throw Error('stop missing');
    jump(k,type==='air');draw();return [stops[k][0],...camera.position.toArray(),renderer.info.render.triangles]
   },[i,type]);
   assert(pose.slice(1).every(Number.isFinite)&&pose[4]>0);
   if(type==='cab')console.log(pose);
   if(process.argv[2])await page.screenshot({path:path.join(process.argv[2],'bridge'+i+'-'+type+'.jpg'),quality:90});
  }
  if(process.env.BRIDGE_DRIVE==='1'){
   await page.evaluate(()=>{
    hideUI(true,false);S.cab=true;
    jump(stops.findIndex(t=>t[0]===window.bridgeStops15()[0][0]),false);draw()
   });
   await page.keyboard.down('w');
   try{
    await page.waitForFunction(()=>S.z< -2280,null,{timeout:165000});
    const result=await page.evaluate(()=>[S.x,S.z,S.v,roadElevation(S.x,S.z),...bridges15.tok.local15(S.x,S.z)]);
    assert(result.every(Number.isFinite)&&result[4]>600&&Math.abs(result[5]+8.64)<.1);
    console.log('W Otofuke',result);
    if(process.argv[2])await page.screenshot({path:path.join(process.argv[2],'bridge-otofuke.jpg'),quality:90});
   }finally{await page.keyboard.up('w')}
  }
  assert.deepEqual(errors,[]);
  assert(data.every(r=>r.maxDelta<.14));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
