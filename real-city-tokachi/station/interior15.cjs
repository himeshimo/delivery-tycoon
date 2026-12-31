// Run from module root after assembly. OUT points to the standalone build.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:1024,height:576},offline:true});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message,e.stack);errors.push(e.message)});
  p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-1500));errors.push(m.text())}});
  await p.goto(pathToFileURL(path.resolve(process.env.OUT)).href,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:30000});
  const stops15=await p.evaluate(()=>{hideUI(true,false);return interiorStops15().map(r=>stops.findIndex(q=>q[0]===r[0]))});
  assert.equal(stops15.length,5);
  for(const mode of ['ground','air','cab'])for(const [j,i] of stops15.entries()){
   const result=await p.evaluate(([i,c])=>{
    S.cab=c==='cab';jump(i,c==='air');draw();
    return [stops[i][0],camera.position.y-ground(camera.position.x,camera.position.z),renderer.getContext().getError()]
   },[i,mode]);
   console.log(mode,...result);
   assert.ok(result[1]>(j===4?9.4:0.19));
   assert.equal(result[2],0);
   if(process.argv[2])await p.screenshot({path:path.join(process.argv[2],`hall-${mode}${j}.jpg`),quality:90})
  }
  const blocked=await p.evaluate(()=>{
   const g=new Batch();obihiro(g);
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(g.p,3));
   geometry.setIndex(g.idx);
   const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
   const frame=local(null,149.01,188.42,.553889);
   function point(a,b){
    const [x,z]=frame.point(a,b);
    return new T.Vector3(x,ground(x,z)+1.8,z)
   }
   const paths=[[0,-.5,0,35],[74.4,-.5,74.4,35],[0,17.25,74.4,17.25]];
   // The former fascia and backing wall crossed both banks from 2.62 m.
   // Shoot through the entire aperture, avoiding the independent turnstiles,
   // platform arrows above the aisle, and the LED deeper in the paid hall.
   for(const side of [-1,1])for(const h of [2.56,2.7,3.17,3.49,3.68]){
    for(let i=-6;i<=6;i++){
     const u=37.2+i*.44,v=17.25+side*4.25;
     const a=point(u,v-side*.71),b=point(u,v+side*.71);
     a.y+=h-1.8;b.y+=h-1.8;
     const d=b.sub(a),dist=d.length();
     if(new T.Raycaster(a,d.normalize(),0,dist).intersectObject(mesh).length)
       throw Error('Blocked gate opening '+JSON.stringify({side,h,u}));
    }
   }
   return paths.map(([u,v,x,z])=>{
    const a=point(u,v),d=point(x,z).sub(a),dist=d.length();
    const ray=new T.Raycaster(a,d.normalize(),0,dist);
    return ray.intersectObject(mesh).map(r=>[r.distance,r.faceIndex])
   })
  });
  console.log('130 rays clear over ticket gates. Through passages',JSON.stringify(blocked));
  assert.deepEqual(blocked,[[],[],[]]);
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
