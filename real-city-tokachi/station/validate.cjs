const {chromium}=require('playwright'), path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 try{
  const page=await b.newPage({viewport:{width:1160,height:640},offline:true});
  page.on('pageerror',e=>console.error(e.stack));
  await page.goto(require('url').pathToFileURL(path.resolve(__dirname,'..',process.env.OUT||'test.html')).href,{timeout:90000});
  await page.waitForFunction(()=>window.ready,null,{polling:50,timeout:30000});
  const result=await page.evaluate(()=>{
   let pieces=[];
   const g=new Batch();obihiro(g);
   const geo=g.finish().children.find(m=>m.geometry?.attributes.level12).geometry;
   const positions=geo.attributes.position.array,indices=geo.index.array;
   const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),Q=new T.Vector3(),r=new T.Ray();
   let pushed=0;
   for(let j=0;j<indices.length;j+=3){
    let tri=[0,1,2].map(i=>v.fromArray(positions,3*indices[j+i]).clone());
    if(Math.max(...tri.map(p=>p.y))<37||Math.min(...tri.map(p=>p.y))>50)continue;
    if(Math.max(...tri.map(p=>p.x))<148||Math.min(...tri.map(p=>p.x))>230)continue;
    if(Math.max(...tri.map(p=>p.z))<101||Math.min(...tri.map(p=>p.z))>199)continue;
    pieces.push(tri)
   }
   const check=(start,end,step,fn)=>{
    let hits=[];
    for(let i=start;i<end;i+=step){
     let A=fn(i),B=fn(i+step),d=A.distanceTo(B);
     r.set(A,B.clone().sub(A).normalize());
     for(let tri of pieces)if(r.intersectTriangle(...tri,false,Q)&&Q.distanceTo(A)<=d){
      hits.push([i,...Q.toArray().map(k=>k.toFixed(2))]);break;
     }
    }
    return hits
   };
   let testTour=[],testRamp=[];
   S.air=false;S.drive=true;
   for(let offset of [0,.77,-.77])for(let h of [.55,1.36,1.86]){
    let collisions=check(0,146,.5,s=>{
     S.s=s;setTourPose();
     return new T.Vector3(S.x+sin(S.yaw)*offset,ground(S.x,S.z)+h,S.z-cos(S.yaw)*offset)
    });
    testTour.push({offset,h,collisions:collisions.slice(0,8)});
    for(let side of [-1,1]){
     let collisions=check(138.5,175.5,.5,z=>{
      const x=stationRampAxis12(z)+side*2.79+offset;
      return new T.Vector3(x,ground(x,z)+stationRamp12(x,z)+h,z)
     });
     testRamp.push({offset,h,side,collisions:collisions.slice(0,8)})
    }
   }
   // Cars are GPU instances. Independently check their local footprints.
   const carHits=[];
   for(const car of g.cars13){
    const [w,,d]=fleet13.kinds[car.kind].size;
    const inverse=car.transform.clone().invert();
    for(let i=0;i<293;i++){
     S.s=i*.5;setTourPose();
     for(let offset of [0,.77,-.77]){
      const p=new T.Vector3(S.x+sin(S.yaw)*offset,ground(S.x,S.z),S.z-cos(S.yaw)*offset).applyMatrix4(inverse);
      if(abs(p.x)<w/2&&abs(p.z)<d/2)carHits.push([car.x,car.z,S.s])
     }
    }
   }
   return {triangles:indices.length/3,clippedTriangles:pieces.length,testTour,testRamp,cars:g.cars13.length,carHits}
  });
  console.log(b.version(),JSON.stringify(result));
  if(result.carHits.length||result.testTour.concat(result.testRamp).some(v=>v.collisions.length))process.exitCode=1;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
