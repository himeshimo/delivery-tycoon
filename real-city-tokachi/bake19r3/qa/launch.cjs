// Edge smoke test. Pass the extracted edition directory, or separate viewer
// and module paths while preparing it. No web server is needed.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2],target=process.argv[3]||dir;
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
  try{
    const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
    const issues=[];
    p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('network')});
    p.on('pageerror',e=>issues.push(e.message));
    p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,180))});
    const viewer=pathToFileURL(path.resolve(dir,'ベイク比較.html')).href;
    for(const mode of ['lite','full']){
      await p.goto(viewer);
      const link=p.locator(mode==='lite'?'#playLite':'#playFull');
      const href=await link.getAttribute('href');
      assert(href.startsWith('REAL-CITY-TOKACHI-0.1.9-R3.html#bake='+mode+'&place=142'));
      if(target===dir)await link.click({timeout:120000});
      else await p.goto(new URL(href,pathToFileURL(path.resolve(target,'index.html'))).href,{timeout:120000});
      await p.waitForFunction(()=>window.ready&&window.BakeR3?.status().ready,null,{timeout:120000});
      const reading=await p.evaluate(async()=>{
        const tick=()=>new Promise(requestAnimationFrame);
        for(let i=0;i<80&&(queue.length||i<6);i++)await tick();
        const gl=renderer.getContext(),state=BakeR3.status();
        function meter(day,lamp){
          // Eliminate the Nambu post-process exposure history between readings.
          BakeR3.lighting(day,lamp);engine17.snap();draw();
          const px=new Uint8Array(4*512*256);
          gl.readPixels((gl.drawingBufferWidth-512)>>1,(gl.drawingBufferHeight-256)>>1,
              512,256,gl.RGBA,gl.UNSIGNED_BYTE,px);
          let y=0;for(let i=0;i<px.length;i+=4)y+=px[i+1];
          return y*4/px.length
        }
        hideUI(true,false);
        const baseline=meter(1,1),noDay=meter(0,1),noLamp=meter(1,0),both=meter(1,1);
        return {at:Air18.uv(),inside:Air18.inside(),mode:state.mode,loaded:state.loaded,
          parts:state.parts,baseline,noDay,noLamp,both,error:gl.getError()}
      });
      console.log(JSON.stringify(reading));
      assert.deepEqual(issues,[]);assert.equal(reading.mode,mode);
      assert(reading.inside&&reading.parts===11&&reading.loaded===5&&!reading.error);
      assert(reading.noDay<reading.baseline-1&&reading.noLamp<reading.baseline-1);
      assert(Math.abs(reading.both-reading.baseline)<.1)
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
