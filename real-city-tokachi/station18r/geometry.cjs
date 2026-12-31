// Walk every escalator in variable-sized frames. Check actual model headroom.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const dir=process.argv[2];
 if(dir)fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const errors=[];
 try{
 const p=await b.newPage({offline:true,viewport:{width:1120,height:630}});
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-640));errors.push(m.text().slice(0,160))}});
 await p.goto(pathToFileURL(path.resolve(process.env.OUT||'REAL-CITY-TOKACHI-0.1.8-R.html')).href,{timeout:90000});
 await p.waitForFunction(()=>window.ready,null,{timeout:120000});
 const log=await p.evaluate(()=>{
   hideUI(true,false);
   window.pose18=(u,v,h,a,pitch)=>{
     const [x,z]=StationWalk18R.point(u,v);
     Object.assign(S,{x,z,h,yaw:.553889+a,pitch,air:false,cab:false,look:0,v:0,drive:false});
     Mobility17.stop();keys.clear();refresh(false);
   };
   const g=new Batch();obihiro(g);
   const solid=g.finish().children.find(m=>m.geometry?.attributes.level12);
   const model=new T.Mesh(solid.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));
   const check={machines:[],count:0,minHead:20,minAt:[],failures:[]};
   const test=(u,v,h)=>{
     const [x,z]=StationWalk18R.point(u,v),y=h+ground(x,z);
     const ray=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,1,0),.04,5);
     const hit=ray.intersectObject(model)[0];check.count++;
     if(!hit)return;
     if(hit.distance<check.minHead){check.minHead=hit.distance;check.minAt=[u,v,h]}
     if(hit.distance<2.05)check.failures.push([u,v,h,hit.distance]);
   };
   for(const v of [10.1,24.3])for(const [a,b,,h] of StationWalk18R.steps)
     for(const d of [-.84,0,.84])test((a+b)/2,v+d,h);
   for(const {lane,z} of StationWalk18R.machines){
     for(let j=0;j<=64;j++){
       const d=lane.long*j/64,y=lane.level(d)-ground(...StationWalk18R.point(40.1+d,z));
       test(40.1+d,z,y);
     }
     const up=lane.up;
     pose18(up?38.72:61.38,z,up?1.8:11.01,up?0:Math.PI,0);
     keys.add('KeyW');let elapsed=0,release=null,previous=S.h,delta=0;
     for(let i=0;i<5000;i++){
       const dt=[1/144,1/60,1/30,1/22,1/60][i%5];
       advanceTokachi17(dt);elapsed+=dt;
       delta=Math.max(delta,Math.abs(previous-S.h));previous=S.h;
       const u=StationWalk18R.uv(S.x,S.z)[0];
       if(!release&&(up?u>41.3:u<58.8)){keys.clear();release=elapsed}
       if(up?u>=60:u<=40.1)break;
     }
     check.machines.push({up,z,elapsed,release,delta,u:StationWalk18R.uv(S.x,S.z)[0],h:S.h});
   }
   return check
 });
 console.log(JSON.stringify(log).slice(0,1400));
 if(dir){
   fs.writeFileSync(path.join(dir,'geometry.json'),JSON.stringify(log,null,2)+'\n');
   for(const [name,u,v,h,a,pitch] of [['up',37.2,9.335,1.8,0,.1],['mid',50,9.335,6.1,0,.14],['down',60.7,10.865,11.01,Math.PI,-.33],['stairs',37.2,10.1,1.8,Math.PI,.2],['exit',25.22,10.1,6.41,0,-.43]]){
     await p.evaluate(args=>pose18(...args),[u,v,h,a,pitch]);await p.waitForTimeout(180);
     await p.screenshot({path:path.join(dir,name+'.jpg'),quality:91});
   }
 }
 assert.deepEqual(errors,[]);assert.equal(log.machines.length,4);
 assert.equal(log.failures.length,0);
 for(const run of log.machines){
   assert.ok(run.release&&run.elapsed<52&&run.elapsed>35);
   assert.ok(run.delta<.2&&Math.abs(run.h-(run.up?11.01:1.793))<.06);
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
