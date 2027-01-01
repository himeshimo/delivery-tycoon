const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
const url=require('url').pathToFileURL(path.resolve(process.env.OUT||'test.html')).href;
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-timer-throttling']});
 try{
  const p=await b.newPage({viewport:{width:1360,height:768},offline:true});
  const errors=[],net=[],report={edge:b.version(),viewport:[1360,768],errors,net,tests:[]};
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  let t=Date.now();await p.goto(url,{timeout:90000});
  await p.waitForFunction(()=>window.ready,null,{timeout:35000});report.boot=Date.now()-t;
  await p.keyboard.press('c');
  assert(await p.evaluate(()=>S.cab&&!S.air));
  for(let i=25;i<67;i++){
   await p.keyboard.press('n');
   assert(await p.evaluate(i=>S.area===i&&S.cab&&!S.air,i))
  }
  await p.keyboard.press('n');assert(await p.evaluate(()=>S.area===25));
  await p.click('#air');await p.click('#road');assert(await p.evaluate(()=>!S.air&&!S.cab));
  await p.click('#cab');await p.click('#go');await p.waitForTimeout(440);await p.keyboard.press('Space');
  assert(await p.evaluate(()=>S.cab&&S.drive&&!S.run&&S.s>0));
  await p.click('#exit');report.controls='pass';
  for(let lo of [false,true]){
   if(lo){await p.click('#help');await p.click('#quality')}
   for(let index of [0,1,2,3,29]){
    let row=await p.evaluate(async index=>{
     S.cab=true;
     let t=performance.now();if(index===0){beginTour(0,false);S.rate=2}
     else {selectSpot(index,false);
       if(index===1){S.yaw=-.098;S.x=2978;S.z=354.45}
       if(index===2){S.yaw=3.057;S.x=-2821;S.z=-1026.1}
       if(index===3){S.yaw=3.047;S.x=-76;S.z=3587.1}
       if(index===29){S.x=68.3;S.z=228;S.yaw=-1.422}
     }
     fullRender=true;draw();
     const gl=renderer.getContext(),px=new Uint8Array(4);
     gl.readPixels(680,382,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
     let jumpMS=performance.now()-t;
     let f=[],samples=[],move=0,peak=0,prev=0,cur=0,start=0,n=0,tiles=0,clicks=0,prevTile=key(S.x,S.z),updates=(typeof engine17==='undefined'?lastPos:engine17.city.last),live=renderer.info.render.frame;
     let memory=[renderer.info.memory.geometries];
     const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     for(let j=0;j<5;j++)await tick();
     if(index===0)S.run=true;else {S.v=10.5;keys.add('KeyW')}
     start=prev=performance.now();let before=[S.x,S.z];
     do{
      await tick();
      gl.readPixels(680,382,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      cur=performance.now();let ms=cur-prev;prev=cur;
      if(live===renderer.info.render.frame)throw Error('frame missing');
      live=renderer.info.render.frame;
      if(ms>16.7)samples.push([+ms.toFixed(2),+S.x.toFixed(1),+S.z.toFixed(1),queue.length]);
      f.push(ms);move+=dst(before,[S.x,S.z]);before=[S.x,S.z];
      if(key(S.x,S.z)!==prevTile){tiles++;prevTile=key(S.x,S.z)}
      if(updates!==(typeof engine17==='undefined'?lastPos:engine17.city.last)){clicks++;updates=(typeof engine17==='undefined'?lastPos:engine17.city.last)}
      peak=max(peak,renderer.info.memory.geometries);
      n++;
     }while(cur-start<4250);
     keys.clear();S.run=false;S.v=0;
     f.sort((a,b)=>a-b);memory.push(peak,renderer.info.memory.geometries);
     return {index,name:stops[index][0],low,jumpMS,frames:n,metres:move,ms:cur-start,fps:n*1000/(cur-start),p95:f[floor(n*.95)],worst:f.at(-1),slow:samples.length,tiles,updates:clicks,memory,stalls:samples.sort((a,b)=>b[0]-a[0]).slice(0,12),err:gl.getError(),lost:gl.isContextLost()}
    },index);
    report.tests.push(row);
    console.log(row.name,lo,row.fps.toFixed(2),row.p95.toFixed(1),row.worst.toFixed(1),row.slow);
    assert(!row.err&&!row.lost&&row.metres>15);
   }
  }
  fs.writeFileSync('motion.json',JSON.stringify(report,null,2));assert(!net.length&&!errors.length);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
