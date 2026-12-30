// Verify dirty rectangles and read back the actual GPU sign atlas offline.
const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});
try{const p=await b.newPage({viewport:{width:1080,height:608},offline:true});const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
await p.goto(require('url').pathToFileURL(path.resolve(process.env.OUT||'REAL-CITY-TOKACHI-0.1.6-station.html')).href,{timeout:90000});
await p.waitForFunction(()=>window.ready,null,{timeout:90000});
const report=await p.evaluate(()=>{
 const gl=renderer.getContext(),cp=renderer.copyTextureToTexture,updates=[];
 renderer.copyTextureToTexture=function(a,b,c){updates.push([a.x,a.y,b.image.width,b.image.height]);cp(a,b,c)};
 for(let i of [45,3,37,4,0]){jump(i,false);draw()}
 while(signs.size%64!==0)label('fill'+signs.size,ivory,coal,2);
 const id=label('init',ivory,coal,2),page=signPage14(id>>6);
 renderer.initTexture(page.labelMap);
 const read=(idx)=>{
   const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,renderer.properties.get(page.labelMap).__webglTexture,0);
   const pix=new Uint8Array(4);
   gl.readPixels(idx%4*512+28,2048-(idx>>2&15)*128-28,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);
   return Array.from(pix)
 };
 const initial=read(id);
 const k=label('',0x3366ff,coal,3);page.luminous.onBeforeRender(renderer);
 const first=read(k);
 for(let i=0;i<6;i++)label('',0xaabb00+i,coal,.4);
 page.material.onBeforeRender(renderer);
 return {initial,first,firstAgain:read(k),last:read(k+6),initialAgain:read(id),updates,gl:gl.getError()}
});
const assert=require('node:assert/strict');
assert.deepEqual(errors,[]);
assert.equal(report.gl,0);
assert.deepEqual(report.initial,report.initialAgain);
assert.deepEqual(report.first,[51,102,255,255]);
assert.deepEqual(report.last,[170,187,5,255]);
assert.deepEqual(report.first,report.firstAgain);
assert(report.updates.some(([, ,w,h])=>w===512&&h===128));
console.log(JSON.stringify(report));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
