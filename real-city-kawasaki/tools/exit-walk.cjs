// Physical keyboard/mouse events against the offline release. Read poses only.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),url=require('url'),assert=require('node:assert/strict');
const folder='evidence/detail';
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 const result={version:b.version(),errors:[],trips:[]};
 try{
  fs.mkdirSync(folder,{recursive:true});
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',e=>result.errors.push(e.message));p.on('request',r=>{if(/^http/.test(r.url()))result.errors.push(r.url())});
  const src=url.pathToFileURL(path.resolve('work/portable-check/REAL-CITY-0.2.3-Detail1-Play.html')).href+'#exit';
  const where=()=>p.evaluate(()=>{
   const q=CityDemo.noboritoInfo();
   return {uv:NoboritoPassage.to(...q.eye),eyeZ:q.eye[2],yaw:q.yaw,nob:q.nob,pitch:q.pitch}
  });
  const advance=async(axis,to,sign)=>{
   await p.keyboard.down('w');
   try{
    await p.waitForFunction(([axis,to,sign])=>sign*(NoboritoPassage.to(...CityDemo.noboritoInfo().eye)[axis]-to)>=0,[axis,to,sign],{timeout:55000})
   }finally{await p.keyboard.up('w')}
   return where()
  };
  for(let [side,end] of [['left',7.52],['right',-13.65]]){
   if(!result.trips.length)await p.goto(src);else await p.reload();
   await p.waitForSelector('#map[data-ready=true]',{state:'attached',timeout:55000});
   await p.waitForTimeout(820);
   const start=await where(); assert.equal(start.nob,4);
   await p.keyboard.press('p');
   let turn=await advance(1,9.18,-1);
   const desired=await p.evaluate(end=>{
    let a=CityDemo.noboritoInfo().eye,b=NoboritoPassage.from(end,8.43-.102*end);
    return Math.atan2(b[0]-a[0],b[1]-a[1])
   },end);
   let delta=Math.atan2(Math.sin(desired-turn.yaw),Math.cos(desired-turn.yaw));
   assert(side==='left'?delta<0:delta>0);
   await p.mouse.move(725,431);await p.mouse.down();
   await p.mouse.move(725+delta/.006,431+(turn.pitch+.012)/.005,{steps:14});await p.mouse.up();
   await p.waitForTimeout(330);await p.screenshot({path:folder+'/'+side+'-turn.jpg',quality:94});
   const finish=await advance(0,end,side==='left'?1:-1);
   await p.screenshot({path:folder+'/'+side+'-end.jpg',quality:94});
   console.log(side,start.uv,turn.uv,finish.uv);
   result.trips.push({side,start,turn,delta,finish});
   assert(Math.abs(finish.uv[1]-(8.43-.102*end))<.65);assert(Math.abs(turn.uv[1]-8.9)<.72)
  }
  assert.equal(result.errors.length,0)
 }finally{fs.writeFileSync(folder+'/walk.json',JSON.stringify(result,null,2));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
