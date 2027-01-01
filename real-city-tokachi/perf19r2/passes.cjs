// Same-frame ablation. Synthetic stalls from readPixels stay out of bench.cjs.
'use strict';
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
(async()=>{
 const html=process.argv[2],sha256=createHash('sha256').update(fs.readFileSync(html)).digest('hex');
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 try{
  const viewport={width:1360,height:768},p=await b.newPage({viewport,offline:true});
  const errors=[];
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(html)).href,{timeout:120000});
  await p.waitForFunction(()=>window.ready,null,{timeout:120000});
  const info=await p.evaluate(async()=>{
    const gl=renderer.getContext(),tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const area=gl.drawingBufferWidth*gl.drawingBufferHeight,ref=new Uint8Array(area*4),probe=new Uint8Array(area*4);
    const {rcRanges,rcReuse,rcScope}=renderer;
    // Lock only the final pass grain phase. It normally advances every
    // 42 ms, including during the first GPU readback.
    const finish=engine17.post.finish,paint=finish.render;
    finish.render=function(r){this.material.uniforms.tick.value=7;return paint.call(this,r)};
    const points=[];
    for(const index of [0,1,2,3,14,51,106,140,141]){
      selectSpot(index,false);
      for(let i=0;i<500&&(queue.length||i<6);i++)await tick();
      // Station clock, traffic, water, auto-exposure & shadow maps do not
      // advance between reads. Warm a full redraw before the paired draws.
      const fire=(fast,pixels)=>{
        renderer.rcScope=fast?rcScope:null;
        renderer.rcRanges=fast?rcRanges:null;
        renderer.rcReuse=fast?rcReuse:null;
        fullRender=true;engine17.snap();draw();
        gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return renderer.info.render.triangles
      };
      fire(false,ref);
      const all=fire(false,ref),reduced=fire(true,probe);
      let peak=0,sum=0,changed=0;
      for(let i=0;i<ref.length;i+=4){
        const delta=Math.max(Math.abs(ref[i]-probe[i]),Math.abs(ref[i+1]-probe[i+1]),Math.abs(ref[i+2]-probe[i+2]));
        peak=Math.max(peak,delta);sum+=delta;if(delta>4)changed++;
      }
      points.push({index,name:stops[index][0],all,reduced,peak,mean:sum/area,changed,area,err:gl.getError()})
    }
    return {points,stats:renderer.rcOpt,ext:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),multi:renderer.extensions.has('WEBGL_multi_draw')}
  });
  console.log(info.points.map(v=>[v.index,v.changed,v.peak]));console.log(info.stats,errors);
  fs.writeFileSync(path.join(__dirname,'pixels.json'),JSON.stringify({sha256,viewport,...info,errors},null,1)+'\n');
  assert.deepEqual(errors,[]);
  assert(info.stats.hidden>0&&info.stats.trimmed>0);
  for(const r of info.points){
    assert(!r.err&&r.reduced>0&&r.reduced<=r.all);
    assert(r.changed/r.area<.001,'Review difference at '+r.index)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
