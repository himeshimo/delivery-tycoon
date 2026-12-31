const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('assert');
(async()=>{
 fs.mkdirSync('preview',{recursive:true});
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 let page=await b.newPage({viewport:{width:1360,height:820},offline:true}),errors=[],p=async f=>page.evaluate(f);
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(require('url').pathToFileURL(path.join(__dirname,process.env.OUT||'test.html')).href,{timeout:90000});
 await page.waitForFunction(()=>window.ready,null,{polling:50,timeout:45000});
 let result={browser:b.version(),offline:true,errors};
 assert(await p(()=>window.ready));console.log(await p(()=>[T.REVISION,signs.size,links.length,S.area]));
 if(!process.env.SKIPUI){
 // Allow a cold GPU quality change to finish. Frame delays are measured separately.
 const click=async s=>await page.click('#'+s,{timeout:30000});
 await click('road');assert(!await p(()=>S.air));await page.keyboard.down('w');await page.waitForTimeout(600);await page.keyboard.up('w');
 assert(await p(()=>S.v>0));await page.keyboard.press('Space');
 await page.keyboard.press('2');await click('air');assert(await p(()=>S.area===1&&S.air));
 await click('openMap');await page.screenshot({path:path.join(__dirname,'preview/map.jpg')});
 await click('corridor');await page.screenshot({path:path.join(__dirname,'preview/corridor.jpg')});
 await page.keyboard.press('Escape');await click('help');await click('quality');assert(await p(()=>low));
 await click('help');await click('quality');await click('go');await page.waitForTimeout(750);
 assert(await p(()=>S.run&&S.drive&&S.s>0));await click('rate');await page.keyboard.press('Space');assert(await p(()=>S.rate===8&&!S.run));
 await page.locator('#seek').fill('16800');await page.locator('#seek').dispatchEvent('change');
 assert(await p(()=>S.s===16800&&!S.run));await page.screenshot({path:path.join(__dirname,'preview/route.jpg')});
 await click('go');await click('air');assert(await p(()=>S.run&&S.air));await click('exit');await click('place');
 await page.locator('#places button').nth(3).click();assert(await p(()=>S.area===3&&!S.drive));
 await page.keyboard.press('v');await page.keyboard.press('h');assert(await p(()=>$('hud').hidden));await page.keyboard.press('h');
 result.controls='pass';console.log('controls pass');
 }
 let check=await p(()=>{
  const memo=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),r=new T.Ray(),Q=new T.Vector3(),broad=new T.Box3(),point=new T.Vector3(),hits=[];
  S.drive=true;S.air=false;S.run=false;const eyes=[1.36,1.84];let frames=0,activeMax=0,prev=null,total=0;
  for(let start=0;start<pathLength;start+=180){
   S.s=start+90;setTourPose();stream(S.x,S.z,true);activeMax=Math.max(activeMax,active.size);
   const pieces=[];scene.traverseVisible(o=>{
     if(!o.isMesh||!o.castShadow||!o.geometry.index)return;
     const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();
     point.set(S.x,1.8+roadElevation(S.x,S.z),S.z);
     if(g.boundingBox.distanceToPoint(point)>98)return;
     const v=g.attributes.position,idx=g.index.array;
     for(let j=0;j<idx.length;j+=3){
       a.fromBufferAttribute(v,idx[j]);b.fromBufferAttribute(v,idx[j+1]);c.fromBufferAttribute(v,idx[j+2]);
       if(Math.max(a.y,b.y,c.y)<point.y-18||Math.min(a.y,b.y,c.y)>point.y+18)continue;
       if(Math.abs(a.x-S.x)>150||Math.abs(a.z-S.z)>150)continue;
       pieces.push([a.clone(),b.clone(),c.clone()])
     }
   });
   for(let s=start;s<Math.min(start+180,pathLength);s+=2){
     for(let height of eyes){S.s=s;setTourPose();let A=new T.Vector3(S.x,height+roadElevation(S.x,S.z),S.z);S.s=Math.min(pathLength,s+2);setTourPose();let B=new T.Vector3(S.x,height+roadElevation(S.x,S.z),S.z);
     let dist=A.distanceTo(B);if(height===eyes[0])total+=dist;if(dist>4)memo.push([s,dist]);
     r.set(A,B.clone().sub(A).normalize());
     for(let tri of pieces){
       if(r.intersectTriangle(...tri,false,Q)&&Q.distanceTo(A)<=dist){hits.push([s,height,Math.round(Q.x*100)/100,Math.round(Q.z*100)/100]);break}
     }
     }
     frames++
   }
   if(start%900===0){fullRender=true;draw()}
  }
  return {eyes,intervals:frames,collisions:hits,stepsOver4m:memo,renderedPath:total,peakTiles:activeMax,atlas:signs.size}
 });
 result.drive=check;console.log(JSON.stringify(check).slice(0,2100));
 await p(()=>{beginTour(pathLength-1,true);S.rate=16});
 await page.waitForTimeout(550);result.arrival=await p(()=>[S.run,S.s,S.x,S.z,travelName()]);console.log('arrival',result.arrival,errors);
 fs.writeFileSync(path.join(__dirname,'validation.json'),JSON.stringify(result,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
