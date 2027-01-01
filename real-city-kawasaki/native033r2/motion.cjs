// A feedback driver using only native scooter keys after choosing the initial position.
// drive.py appends the timestamped screen recorder from the approved previous road test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {test}=require('../../../native031/test.cjs')
const out=path.resolve(__dirname,'../tests')
const [,,port,...keys]=process.argv
const paths={...require('../nobo/paths.json'),seki:require('../seki/paths.json')['e-w'],
 tama:require('../tama/routes.json')['nw-se'],approach:require('../tama/routes.json')['sw-ne']}
const data=k=>paths[k]
async function setup({route,name}){
 const r=RC031,w=r.walker
 const tick=()=>new Promise(ok=>requestAnimationFrame(ok))
 w.keys.clear()
 if(w.riding)await RCViews.set('ground')
 const [x,z]=route[0],[u,v]=route[9],face=Math.atan2(u-x,v-z)
 const y=(['bridge','reverse','approach'].includes(name)?r.overpasses.height(19,x,z):null)??r.terrain.roadAt(x,z)??r.terrain.at(x,z)-.6
 if(!Number.isFinite(y))throw Error('unknown origin')
 const move=()=>{w.far=.35;w.place(x,y+.18,z,face);w.pitch=.095}
 const jump=Math.hypot(w.at.x-x,w.at.z-z)>125
 move()
 if(jump){await r.prepare(0);r.world.updateMatrixWorld(true);move()}
 for(let i=0;i<12;i++)await tick()
 const light={seki:[57,1],nobo:[6,0],tama:[105,1],approach:[105,0]}[name]
 const [id,group]=light??[null,null]
 {
  const t0=performance.now()
  while(true){
   const time=(r.streetcars.clock+id*17.3)%56
   // Keep live traffic and its clock. Choose an entry gap, never relocate a car.
   if(!light||(!group&&time<9)||(group&&time>=30&&time<37)||name==='tama'&&time>20&&time<30){
    let clear=true
    for(const car of r.streetcars.cars){
     const [cx,cz]=r.streetcars.point(car,car.s)
     const along=(cx-x)*Math.sin(face)+(cz-z)*Math.cos(face)
     if(Math.abs((cx-x)*Math.cos(face)-(cz-z)*Math.sin(face))<1.6&&along>-6.0-car.half&&along<(name==='tama'?Math.max(11,58-(performance.now()-t0)/2000):8)+car.half){clear=false;break}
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
 return {x,z,face,y,at:w.at.toArray(),addr:RCViews.state().address,id,group,grade:r.current().grade,shadows:r.post.shading}
}
async function follow({route,name,group,id}){
 const r=RC031,w=r.walker,tick=()=>new Promise(ok=>requestAnimationFrame(ok))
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
 const deckId=name==='seki'?8:19
 const knots=r.overpasses.chains.find(c=>c.id===deckId).pts
 const crossings=[0,-1].map(j=>{
  const [x,,z]=knots.at(j),[u,,v]=knots.at(j?-2:1),len=hyp(u-x,v-z)
  return {x,z,u:(u-x)/len,v:(v-z)/len}
 })
 const start=await tick()
 let stop=false,gateOpen=false,rear=0,close=0,minGap=null,braking=0,last=start,progress=0,index=0,air=0,off=0,maxY=0,error=0,wheel=0,distM=0,stuck=0,light=null,hit=false
 try{
  while(progress<max-1.15){
   const {x,z,y}=at,v=w.pace
   {
    if(w.braking)braking++
    const fx=Math.sin(w.face),fz=Math.cos(w.face)
    for(const car of r.streetcars.cars){
     const [a,b]=r.streetcars.point(car,car.s),dx=a-x,dz=b-z
     const d=dx*fx+dz*fz
     if(d<-8||d>28||Math.abs(dx*fz-dz*fx)>1.35)continue
     const [u,j]=r.streetcars.point(car,car.s+.5)
     if(((u-a)*fx+(j-b)*fz)<.82*hyp(u-a,j-b))continue
     if(d<=0){if(-d-car.half-1.15<0)rear++;continue}
     const gap=d-car.half-1.15
     minGap=Math.min(minGap??Infinity,gap)
     if(gap<0)close++
    }
   }
   const heading=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])
   const turn=t=>{
    const p=aim(t),q=aim(t+4),m=heading(p,q)-heading(q,aim(t+8))
    return t+6<max?Math.abs(Math.atan2(Math.sin(m),Math.cos(m))):0
   }
   const curve=Math.max(turn(progress),turn(progress+3)),ahead=Math.max(turn(progress+7),turn(progress+11))
   let target=curve>.35?3:curve>.16?4.7:ahead>.22?5.5:8
   // Hold at the upstream edge of the Tama crossing if the approach is red.
   // The simulator leaves signal compliance to the driver. Never edit the phase.
   if(name==='tama'&&!gateOpen){
    const remaining=max/2-18.8-progress
    const time=(r.streetcars.clock+id*17.3)%56
    if(r.streetcars.state(id,group)===0&&time<46){
     if(remaining<1.3)gateOpen=true
    }else target=Math.min(target,remaining<.6?0:Math.sqrt(6.4*(remaining-.58)))
   }
   if(name==='side'&&!stop){
    const d=(at.x+9793.8)*.653+(at.z+7261.2)*.757-12.3
    if(d>0&&d<18)target=Math.min(target,Math.sqrt(7*d))
    if(d<=.7&&d>=-3){target=0;if(v<.12)stop=true}
   }
   const look=curve>.25?Math.max(1.45,v*.55):Math.max(2.8,Math.min(8,v*.64))
   const [a,b]=aim(progress+look)
   const h=Math.atan2(a-x,b-z)-w.face
   const desired=Math.atan2(2*1.18*Math.sin(h),Math.max(.75,hyp(a-x,b-z)))
   const diff=desired-w.bend*.58
   w.key('KeyW',v<target);w.key('Space',!target||v>target+.43)
   w.key('ShiftLeft',true);w.key('KeyA',diff>.005);w.key('KeyD',diff<-.005)
   const now=await tick(),dt=now-last;ms.push(dt);last=now
   const moved=hyp(at.x-x,at.z-z)
   distM+=moved;stuck=moved<.005?stuck+dt:0
   maxY=Math.max(maxY,Math.abs(at.y-y))
   const old=index
   for(let j=old+1;j<Math.min(route.length,old+30);j++)if(dist(j)<dist(index))index=j
   const prev=route[Math.max(0,index-1)],next=route[Math.min(index+1,s.length-1)]
   const du=next[0]-prev[0],dv=next[1]-prev[1],l=hyp(du,dv)
   const dx=at.x-route[index][0],dz=at.z-route[index][1]
   progress=s[index]+(dx*du+dz*dv)/l
   const side=Math.abs(dx*dv-dz*du)/l
   error=Math.max(error,side)
   if(!w.grounded)air++
   const past=crossings.some(c=>{
    const d=(at.x-c.x)*c.u+(at.z-c.z)*c.v
    return d<0&&d>-21
   })
   const deck=past?null:r.overpasses.height(deckId,at.x,at.z)
   const road=r.terrain.roadAt(at.x,at.z)
   const floor=deck??road
   if(floor==null)off++;else wheel=Math.max(wheel,Math.abs(at.y-floor))
   if(id!==null&&progress>=max/2-12&&light===null)light=r.streetcars.state(id,group)
   if(ms.length%10===1)samples.push([+(now-start).toFixed(1),+at.x.toFixed(2),+at.y.toFixed(3),+at.z.toFixed(2),+v.toFixed(2),+w.face.toFixed(4),+side.toFixed(3),+w.tilt.toFixed(3)])
   if(!mem.length||now-start-mem.at(-1).t>5000)mem.push({t:now-start,metres:distM,heap:performance.memory.usedJSHeapSize/1048576,...r.renderer.info.memory})
   if(error>3.45||stuck>110000||now-start>180000||!Number.isFinite(progress)||!w.riding){hit=true;break}
  }
 }finally{w.keys.clear();w.key('Space',true)}
 return {name,gateOpen,stop,rear,close,minGap,braking,ok:!hit&&progress>=max-1.15,air,off,wheel,error,maxY,light,seconds:(last-start)/1000,metres:distM,progress,max,finish:at.toArray(),samples,mem,ms}
}
test(+port,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Performance.enable')
 for(const key of keys){
  const route=data(key),name=key,params={route,name}
  const a=await p.evaluate(setup,params)
  const movie=process.env.RC_NOVIDEO?null:recorder(cdp,key)
  if(movie)await movie.start()
  const d=await p.evaluate(follow,{...params,group:a.group,id:a.id})
  if(movie){await p.waitForTimeout(210);d.film=await movie.stop()}
  d.setup=a;d.errors=run.errors;d.browser=run.browser
  fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(d))
  console.log(key,d.ok,d.air,d.off,d.wheel.toFixed(4),d.error.toFixed(3),d.metres.toFixed(1),d.seconds.toFixed(2),d.light,d.stop,d.rear,d.close,d.minGap,d.braking,d.finish)
  if(movie)movie.encode()
 }
 assert.deepEqual(run.errors,[])
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack);process.exitCode=1})
