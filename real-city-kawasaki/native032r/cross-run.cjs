// Edge integration trial. Only the initial locations and the phase of the
// oncoming timetable are fixed. Production code and the two clocks' rate stay intact.
const {test}=require('../native031/test.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const out=path.resolve(__dirname,'../work/native032r/tests')
fs.mkdirSync(out,{recursive:true})
test(+(process.argv[2]||9041),async(p,run)=>{
 const bootMs=Date.now()-run.time
 const setup=await p.evaluate(async()=>{
   const r=RC031,w=r.walker,cars=r.streetcars,bridges=cars.overpasses,tr=r.others
   const deck=bridges.chains.find(c=>c.rcFlare),id=deck.id
   const lanes=cars.lanes.filter(l=>l.deck===id)
   const out=lanes.find(l=>l.from===1958&&l.to===94)
   const back=lanes.find(l=>l.from===94&&l.to===1958)
   const mark=558.5
   if(!out||!back||!tr)throw Error('Missing traffic graph, bridge or train test binding')
   const [x,z]=cars.spot(out,124),yaw=out.start,top=bridges.height(id,x,z)
   await r.startWalk()
   w.place(x,top+.03,z,yaw)
   w.pitch=.125
   await r.prepare(0)
   r.world.updateMatrixWorld(true)
   w.place(x,top+.03,z,yaw)
   for(let i=0;i<9;i++)await new Promise(requestAnimationFrame)
   const crossing=r.route.at(mark)
   const floor=w.solid.floor(crossing.x,crossing.z,top+1)
   const crossingHeight=bridges.height(id,crossing.x,crossing.z)
   // Use a real timetable trip from the active oncoming direction. Translate
   // its time only, so it passes the crossing five seconds into the W input.
   const dir=-tr.way
   const trip=tr.tables[dir].find(j=>j.at(j.begin).s<dir*mark&&j.at(j.end).s>dir*mark)
   if(!trip)throw Error('No through trip on this timetable')
   let lo=trip.begin,hi=trip.end
   for(let i=0;i<45;i++){
     const t=(lo+hi)/2
     if(trip.at(t).s<dir*mark)lo=t
     else hi=t
   }
   const hit=(lo+hi)/2
   const test={frames:0,maxGap:0,carStart:0,carEnd:0,under:0,shared:0,
     trainMin:Infinity,trainMax:-Infinity,carClearance:Infinity,carDeckMin:Infinity,
     trainAtCrossing:null,scooterAtCrossing:null,trainObjects:0,start:w.at.toArray()}
   const original=tr.update
   let epoch=null,car
   tr.update=function(position,clock,dt,seen){
     if(epoch===null && w.keys.has('KeyW')){
       epoch=clock
       // Clear both test lanes once. An empty rider lane isolates the rail
       // clearance trial. Native Cars.step drives one seeded oncoming vehicle.
       for(const other of [...out.cars,...back.cars])cars.drop(other)
       cars.cars=cars.cars.filter(c=>!c.gone)
       cars.put(cars.lanes.indexOf(back),70)
       car=back.cars[0]
       test.carStart=car.s
     }
     const time=epoch===null?clock:hit-5+clock-epoch
     original.call(this,position,time,dt,seen)
     if(epoch===null)return
     const elapsed=clock-epoch
     const point=w.at
     const h=bridges.height(id,point.x,point.z)
     test.frames++
     test.seconds=elapsed
     test.end=point.toArray()
     test.travel=Math.hypot(point.x-x,point.z-z)
     test.maxGap=Math.max(test.maxGap,Math.abs(point.y-(h??-1000)))
     test.carEnd=car.s
     const [cx,cz]=cars.spot(back,car.s)
     test.carDeckMin=Math.min(test.carDeckMin,bridges.height(id,cx,cz)??-1000)
     const train=tr.list.find(t=>t.way===dir&&Math.abs(t.center-mark)<230)
     if(train){
       test.trainMin=Math.min(test.trainMin,train.center)
       test.trainMax=Math.max(test.trainMax,train.center)
       if(Math.abs(train.center-mark)<55){
         test.under++
         const dist=Math.hypot(point.x-crossing.x,point.z-crossing.z)
         if(dist<6&&w.riding){
           test.shared++
           test.scooterAtCrossing=point.toArray()
         }
         for(const f of tr.pool)if(f.root.visible)for(const {node} of f.cars){
           const q=node.position
           if(Math.hypot(q.x-crossing.x,q.z-crossing.z)<8){
             test.trainObjects++
             test.trainAtCrossing=q.toArray()
             test.carClearance=Math.min(test.carClearance,bridges.height(id,q.x,q.z)-1.1-q.y)
           }
         }
       }
     }
   }
   window.cross032r=test
   return {deck:id,lanes:lanes.length,gates:lanes.reduce((n,l)=>n+l.gates.length,0),
     dead:lanes.filter(l=>l.dead).length,nearCrossings:r.route.crossings.filter(s=>Math.abs(s-mark)<25),
     crossingHeight,rail:crossing.h,floor,tripSecond:hit,dir,
     startHeight:top,pierCount:bridges.piers.filter(([px,,pz])=>Math.hypot(px-crossing.x,pz-crossing.z)<116).length}
 })
 console.log('Bridge setup',setup)
 await p.keyboard.press('r')
 assert.ok(await p.evaluate(()=>RC031.walker.riding),'Unable to mount')
 await p.keyboard.down('w')
 try{
   await p.waitForFunction(()=>cross032r.seconds>9.5||cross032r.travel>109,null,{timeout:28000})
 }catch(e){console.log('Incomplete',await p.evaluate(()=>cross032r));throw e}
 finally{await p.keyboard.up('w')}
 const result=await p.evaluate(()=>cross032r)
 const record={browser:run.browser,bootMs,setup,result,
   conditions:'Traffic.update phase shifted; both test lanes initially cleared; one oncoming car seeded; R/W scooter; normal clock rate.'}
 fs.writeFileSync(path.join(out,'cross-run.json'),JSON.stringify(record,null,2))
 console.log('Bridge travel',result)
 await p.screenshot({path:path.join(out,'cross-run.jpg'),quality:94,timeout:25000})
 assert.equal(setup.gates+setup.dead+setup.nearCrossings.length,0)
 assert.ok(setup.lanes>=2 && setup.pierCount>0)
 assert.ok(Math.abs(setup.floor-setup.crossingHeight)<.06)
 assert.ok(result.travel>65 && result.maxGap<.25 && result.shared>0)
 assert.ok(result.trainMin<558.5 && result.trainMax>558.5 && result.trainObjects>0 && result.carClearance>5.8)
 assert.ok(result.carStart<115 && result.carEnd>122 && result.carDeckMin>27)
},{width:1600,height:900}).catch(e=>{console.error(e.stack?.slice(0,780));process.exitCode=1})
