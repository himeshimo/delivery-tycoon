'use strict';
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict');
const {chromium}=require('playwright'),esbuild=require('esbuild');
(async()=>{
 const [viewer,folder,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
 const loader=require.resolve('three/examples/jsm/loaders/GLTFLoader.js');
 const code=esbuild.buildSync({stdin:{contents:'export {GLTFLoader} from '+JSON.stringify(loader),resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'CabCheck',write:false}).outputFiles[0].text;
 const b=await chromium.launch({channel:'msedge'}),results=[];
 try{
  const p=await b.newPage({offline:true,viewport:{width:1200,height:760}});
  await p.goto(pathToFileURL(path.resolve(viewer,'Library.html')).href);await p.waitForFunction(()=>window.TransitStudio);await p.addScriptTag({content:code});
  for(const lod of ['high','lite']){
   const bytes=fs.readFileSync(path.join(folder,'air-jal-'+lod+'.glb')).toString('base64');
   const model=await p.evaluateHandle(async str=>(await new CabCheck.GLTFLoader().parseAsync(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer,'')).scene,bytes);
   for(const side of [-1,1])for(const night of [false,true]){
    const {jpg,...sample}=await p.evaluate(({model,side,night})=>{
     const s=TransitStudio,T=THREE,scene=new T.Scene();scene.background=new T.Color(night?0x293947:0xc4d0d5);scene.environment=s.world.environment;
     scene.add(new T.HemisphereLight(0xffffff,0x7990a2,night?.3:1.1));const sun=new T.DirectionalLight(0xfff6e7,night?.22:2);sun.position.set(side*8,9,-5);scene.add(sun,model);
     const cam=s.camera.clone();cam.position.set(side*14,5.4,-7.95);cam.lookAt(0,4.9,-7.95);cam.fov=30;cam.updateProjectionMatrix();
     const word=model.getObjectByName('Paint_Title_'+(side<0?'L':'R'));if(!word)throw Error('missing fuselage title');
     const canvas=s.renderer.domElement,copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;const g=copy.getContext('2d',{willReadFrequently:true});
     const raster=()=>{s.renderer.render(scene,cam);g.drawImage(canvas,0,0);return g.getImageData(0,0,copy.width,copy.height).data};
     word.visible=false;const bare=raster();word.visible=true;const painted=raster();let n=0,x0=copy.width,x1=0,y0=copy.height,y1=0;
     for(let i=0;i<bare.length;i+=4){if(bare[i]-painted[i]<28)continue;const x=i/4%copy.width,y=Math.floor(i/4/copy.width);n++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)}
     return {side,night,pixels:n,fill:n/((x1-x0+1)*(y1-y0+1)),jpg:copy.toDataURL('image/jpeg',.92).split(',')[1]};
    },{model,side,night});
    assert(sample.pixels>50&&sample.fill>.16&&sample.fill<.84,JSON.stringify(sample));results.push({lod,...sample});
    fs.writeFileSync(path.join(out,[lod,side,night?'night':'day'].join('-')+'.jpg'),Buffer.from(jpg,'base64'));
   }
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
