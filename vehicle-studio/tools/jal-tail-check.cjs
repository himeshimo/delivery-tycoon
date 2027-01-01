// Exercise the normal file:// viewer, including the installed launcher and both levels of detail.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const [entry,expected,out]=process.argv.slice(2);
 assert(['public','personal'].includes(expected));fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'msedge'}),results=[],errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(entry)).href);await page.waitForFunction(()=>window.TransitStudio);
  await page.click('[data-mode=air]');await page.selectOption('#fleet','jal');
  for(const lod of ['high','lite']){
   await page.selectOption('#detail',{index:Number(lod==='lite')});
   for(const night of [false,true]){
    if(await page.evaluate(()=>TransitStudio.state.night)!==night)await page.click('#light');
    for(const side of [-1,1]){
     const sample=await page.evaluate(({side,night,lod})=>{
      const s=TransitStudio,r=s.active.root,half=side<0?'L':'R';
      const tail=r.getObjectByName('Paint_Tail_'+half),title=r.getObjectByName('Paint_Title_'+half);
      const texture=tail.material.map.image,w=texture.width,h=texture.height;
      const getAlpha=canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      const ref=window.VehicleLocalMarks?.crane;
      let mismatch=null;
      if(ref){
       // The expected alpha contains the cutouts in the wings, head and lettering.
       const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(ref,.06*w,.06*h,.88*w,.88*h);
       const a=getAlpha(c),b=getAlpha(texture);let diff=0;for(let j=3;j<a.length;j+=4)if((a[j]>127)!==(b[j]>127))diff++;
       mismatch=diff/(w*h);
      }
      const a=getAlpha(title.material.map.image),sw=title.material.map.image.width;
      let n=0,minX=sw,maxX=-1,minY=a.length,maxY=-1;
      for(let j=3;j<a.length;j+=4)if(a[j]>127){let x=(j>>2)%sw,y=Math.floor((j>>2)/sw);n++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
      const cam=s.camera.clone(),T=THREE;
      const centreZ=tail.userData.centreZ;
      cam.position.copy(r.localToWorld(new T.Vector3(side*14,9.6,centreZ-1.7)));cam.lookAt(r.localToWorld(new T.Vector3(0,9,centreZ)));cam.fov=31;cam.updateProjectionMatrix();
      const c=document.createElement('canvas'),src=s.renderer.domElement;c.width=src.width;c.height=src.height;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      function snap(){s.renderer.render(s.world,cam);ctx.drawImage(src,0,0);return ctx.getImageData(0,0,c.width,c.height).data}
      tail.visible=false;const bare=snap();tail.visible=true;const marked=snap();let count=0;
      for(let i=0;i<marked.length;i+=4)if(bare[i+1]-marked[i+1]>18 && marked[i]-marked[i+1]>15)count++;
      return {side,night,lod,personal:!!ref,mismatch,redPixels:count,titleInk:n/((maxX-minX+1)*(maxY-minY+1)),jpg:c.toDataURL('image/jpeg',.93).split(',')[1]};
     },{side,night,lod});
     const {jpg,...row}=sample;results.push(row);
     assert.equal(row.personal,expected==='personal');if(row.personal)assert.equal(row.mismatch,0);
     assert(row.titleInk>.15&&row.titleInk<.82&&row.redPixels>120,JSON.stringify(row));
     fs.writeFileSync(path.join(out,[lod,night?'night':'day',side<0?'left':'right'].join('-')+'.jpg'),Buffer.from(jpg,'base64'));
    }
   }
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({browser:browser.version(),expected,results},null,2)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
