// A feedback driver using only native scooter keys after choosing the initial position.
// check.py appends the timestamped screen recorder from the approved previous road test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {test}=require('../../../native031/test.cjs')
const out=path.resolve(__dirname,'../tests')
const [,,port,...keys]=process.argv
const paths=require('../seki/paths.json')
const phase=process.env.RC_ENDURANCE||'joined'
if(!['base','after','joined'].includes(phase))throw Error('Expected base, after or joined')
const data=key=>key==='endurance'?require('../terrain/route.json'):paths[key]
async function setup({route,name}){
 const r=RC031,w=r.walker
 const tick=()=>new Promise(ok=>requestAnimationFrame(ok))
 w.keys.clear()
 if(w.riding)await RCViews.set('ground')
 const [x,z]=route[0],[u,v]=route[name==='endurance'?2:9],face=Math.atan2(u-x,v-z)
 const y=name.startsWith('w-')?r.overpasses.height(8,x,z):r.terrain.at(x,z)-.6
 if(!Number.isFinite(y))throw Error('unknown origin')
 const move=()=>{w.far=.35;w.place(x,y+.18,z,face);w.pitch=.095}
 const jump=Math.hypot(w.at.x-x,w.at.z-z)>125
 move()
 if(jump){await r.prepare(0);r.world.updateMatrixWorld(true);move()}
 for(let i=0;i<12;i++)await tick()
 const group=/^(nw|se)-/.test(name)?0:1
 if(name!=='endurance'){
  const t0=performance.now()
  while(true){
   const time=(r.streetcars.clock+57*17.3)%56
   // Keep live traffic and its clock. Choose an entry gap, never relocate a car.
   if((!group&&time>=4&&time<16)||(group&&time>=35&&time<42)){
    let clear=true
    for(const car of r.streetcars.cars){
     const [cx,cz]=r.streetcars.point(car,car.s)
     const along=(cx-x)*Math.sin(face)+(cz-z)*Math.cos(face)
     if(Math.abs((cx-x)*Math.cos(face)-(cz-z)*Math.sin(face))<1.6&&along>-1.6-car.half&&along<4.2+car.half){clear=false;break}
    }
    if(clear)break
   }
   if(performance.now()-t0>140000)throw Error('signal timeout')
   await tick()
  }
 }
 if(!await RCViews.set('driver')||!w.riding)throw Error('driver mount')
 w.pitch=.108
 for(let i=0;i<35||RCViews.state().changing;i++)await tick()
 return {x,z,face,y,at:w.at.toArray(),addr:RCViews.state().address,group,grade:r.current().grade,shadows:r.post.shading}
}
async function follow({route,name,group}){
 const r=RC031,w=r.walker,far=name==='endurance',tick=()=>new Promise(ok=>requestAnimationFrame(ok))
 const samples=[],ms=[],mem=[],at=w.at,hyp=Math.hypot
 const s=[0]
 for(let i=1;i<route.length;i++)s.push(s.at(-1)+hyp(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]))
 const max=s.at(-1),dist=i=>hyp(at.x-route[i][0],at.z-route[i][1])
 const aim=t=>{
  let j=Math.max(1,index-2)
  while(j<s.length-1&&s[j]<t)j++
  const f=Math.min(1,Math.max(0,(t-s[j-1])/(s[j]-s[j-1])))
  return [0,1].map(k=>route[j-1][k]+f*(route[j][k]-route[j-1][k]))
 }
 const start=await tick()
 let close=0,minGap=null,braking=0,last=start,progress=0,index=0,air=0,off=0,maxY=0,error=0,wheel=0,distM=0,stuck=0,light=null,hit=false
 try{
  while(progress<max-1.15){
   const {x,z,y}=at,v=w.pace
   if(!far){
    if(w.braking)braking++
    const fx=Math.sin(w.face),fz=Math.cos(w.face)
    for(const car of r.streetcars.cars){
     const [a,b]=r.streetcars.point(car,car.s),dx=a-x,dz=b-z
     const d=dx*fx+dz*fz
     if(d<=0||d>28||Math.abs(dx*fz-dz*fx)>1.35)continue
     const [u,j]=r.streetcars.point(car,car.s+.5)
     if(((u-a)*fx+(j-b)*fz)<.82*hyp(u-a,j-b))continue
     const gap=d-car.half-1.15
     minGap=Math.min(minGap??Infinity,gap)
     if(gap<0)close++
    }
   }
   const bend=Math.abs(progress-max/2)
   const curved=far||!['e-w','w-e','nw-se','se-nw'].includes(name)
   const corner=far?(bend<7||progress>max-8):(curved&&bend<12)
   const speed=far?(corner?2.5:bend<41||progress>max-43?5.8:15.3):(corner?(name==='w-nw'?2.2:3.95):curved&&bend<21?5.4:8)
   const brake=name==='w-nw'?Math.sqrt(2.2**2+8*Math.max(0,bend-11)):far?Math.sqrt(2.1**2+2*4.2*Math.max(0,Math.min(bend-7,max-progress-7))):Math.sqrt(3.5**2+8*Math.max(0,bend-9))
   const target=curved?Math.min(speed,brake):speed
   const look=corner&&name==='w-nw'?2.7:corner?Math.max(1.45,v*.55):Math.max(2.8,Math.min(8,v*.64))
   const [a,b]=aim(progress+look)
   const h=Math.atan2(a-x,b-z)-w.face
   const desired=Math.atan2(2*1.18*Math.sin(h),Math.max(.75,hyp(a-x,b-z)))
   const diff=desired-w.bend*.58
   w.key('KeyW',v<target);w.key('Space',v>target+.43)
   w.key('ShiftLeft',!far);w.key('KeyA',diff>.005);w.key('KeyD',diff<-.005)
   const now=await tick(),dt=now-last;ms.push(dt);last=now
   const moved=hyp(at.x-x,at.z-z)
   distM+=moved;stuck=moved<.005?stuck+dt:0
   maxY=Math.max(maxY,Math.abs(at.y-y))
   const old=index
   for(let j=old+1;j<Math.min(route.length,old+14);j++)if(dist(j)<dist(index))index=j
   const prev=route[Math.max(0,index-1)],next=route[Math.min(index+1,s.length-1)]
   const du=next[0]-prev[0],dv=next[1]-prev[1],l=hyp(du,dv)
   const dx=at.x-route[index][0],dz=at.z-route[index][1]
   progress=s[index]+(dx*du+dz*dv)/l
   const side=Math.abs(dx*dv-dz*du)/l
   error=Math.max(error,side)
   if(!w.grounded)air++
   const deck=far?null:r.overpasses.height(8,at.x,at.z)
   const road=r.terrain.roadAt(at.x,at.z)
   const floor=deck??road
   if(floor==null)off++;else wheel=Math.max(wheel,Math.abs(at.y-floor))
   if(!far&&progress>=max/2-12&&light===null)light=r.streetcars.state(57,group)
   if(ms.length%10===1)samples.push([+(now-start).toFixed(1),+at.x.toFixed(2),+at.y.toFixed(3),+at.z.toFixed(2),+v.toFixed(2),+w.face.toFixed(4),+side.toFixed(3),+w.tilt.toFixed(3)])
   if(!mem.length||now-start-mem.at(-1).t>5000)mem.push({t:now-start,metres:distM,heap:performance.memory.usedJSHeapSize/1048576,...r.renderer.info.memory})
   if(error>3.45||stuck>(far?2600:60000)||now-start>(far?400000:95000)||!Number.isFinite(progress)||!w.riding){hit=true;break}
  }
 }finally{w.keys.clear();w.key('Space',true)}
 return {name,close,minGap,braking,ok:!hit&&progress>=max-1.15,air,off,wheel,error,maxY,light,seconds:(last-start)/1000,metres:distM,progress,max,finish:at.toArray(),samples,mem,ms}
}
test(+port,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Performance.enable')
 for(const key of keys){
  const route=data(key),name=key,params={route,name}
  const a=await p.evaluate(setup,params)
  const movie=key==='endurance'||process.env.RC_NOVIDEO?null:recorder(cdp,key)
  if(movie)await movie.start()
  const d=await p.evaluate(follow,{...params,group:a.group})
  if(movie){await p.waitForTimeout(210);d.film=await movie.stop()}
  d.setup=a;d.errors=run.errors;d.browser=run.browser
  fs.writeFileSync(path.join(out,(key==='endurance'&&phase!=='base'?'endurance-'+phase:name)+'.json'),JSON.stringify(d))
  console.log(key,d.ok,d.air,d.off,d.wheel.toFixed(4),d.error.toFixed(3),d.metres.toFixed(1),d.seconds.toFixed(2),d.light,d.close,d.minGap,d.braking,d.finish)
  if(movie)movie.encode()
 }
 assert.deepEqual(run.errors,[])
},{width:1600,height:900},phase==='base'?'?playtest=1&noSignPrep=1':'?playtest=1').catch(e=>{console.error(e.stack);process.exitCode=1})
