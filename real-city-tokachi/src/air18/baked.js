// R3. Two independent UV spaces: repeating material coordinates in metres,
// static UV1 for the actual gate/tooling, and terminal-space irradiance.
// Receives the Cycles GLB remap and packed atlases embedded by assemble.py.
const BakeR3=window.BakeR3=(()=>{
 const cfg=new URLSearchParams(location.hash.slice(1));
 const mode=cfg.get('bake')==='full'?'full':'lite';
 const maps=OBO_R3.maps[mode],toBytes=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const metric={mode,ready:false,error:'',bytes:0,gpuBytes:0,width:maps.base.width,loaded:0,parts:0};
 // Himeyama/nambu-simulator af340cc3 app/roomlight.js: supply an unlit
 // placeholder per atlas and request once. All R3 inputs are local blobs.
 const NONE=204;
 const blank=new T.DataTexture(new Uint8Array([NONE,NONE,NONE,255]),1,1);
 blank.needsUpdate=true;
 const shades=Object.fromEntries(Object.keys(maps).map(k=>['b3_'+k,{value:blank}]));
 const uniforms={...shades,b3Ready:{value:0},b3Floor:{value:0},b3Day:{value:1},b3Lamp:{value:1}};
 function strength(v){return v===null||!Number.isFinite(Number(v))?1:Math.min(1.6,Math.max(0,+v))}
 function lighting(day=1,lamp=1){
   uniforms.b3Day.value=strength(day);
   uniforms.b3Lamp.value=strength(lamp);
   if(metric.ready)dirty=true
 }
 lighting(cfg.get('day'),cfg.get('lamp'));
 let requested;
 async function upload(k,spec){
   const image=await createImageBitmap(new Blob([toBytes(spec.webp)],{type:'image/webp'}),
     {imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'});
   if(image.width!==spec.width||image.height!==spec.height)throw Error(k+' atlas dimensions');
   const map=new T.Texture(image);
   Object.assign(map,{name:'OBO bake · '+k,flipY:false,generateMipmaps:true,
      magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,anisotropy:mode==='full'?4:2});
   map.colorSpace=k==='base'?T.SRGBColorSpace:T.NoColorSpace;
   map.needsUpdate=true;
   return map
 }
 function load(){
   if(requested)return requested;
   const begin=performance.now();
   requested=(async()=>{
     const rows=Object.entries(maps);
     const textures=await Promise.all(rows.map(([k,d])=>upload(k,d)));
     for(let j=0;j<rows.length;j++){
       const [k,spec]=rows[j],map=textures[j];
       if(j)await new Promise(requestAnimationFrame);
       renderer.initTexture(map);
       uniforms['b3_'+k].value=map;
       metric.bytes+=spec.bytes;metric.gpuBytes+=spec.gpu;metric.loaded++
     }
     uniforms.b3Ready.value=1;
     metric.ready=true;metric.loadMs=performance.now()-begin;dirty=true
   })().catch(e=>{metric.error=String(e);console.error('OBO bake',e)});
   return requested
 }
 // UV seam splitting is shared across instances. The original coarse index
 // buffer remains attached to the original attribute set and never sees new IDs.
 function mesh(name,g){
   const row=OBO_R3.uv[name];
   if(!row)return;
   const source=g.attributes.position.data,seq=source.array;
   if(source.count!==row[0]||source.stride!==16)throw Error('re-bake geometry: '+name);
   const raw=new Uint16Array(toBytes(row[1]).buffer),ids=new Uint16Array(toBytes(row[2]).buffer);
   if(ids.length!==g.index.count)throw Error('incompatible indices: '+name);
   const buf=new Float32Array(raw.length/3*16),uv=new Uint16Array(raw.length/3*2);
   for(let j=0,i=0;j<raw.length;j+=3,i++){
     const n=raw[j]*16;
     buf.set(seq.subarray(n,n+16),i*16);
     uv[i*2]=raw[j+1];uv[i*2+1]=raw[j+2]
   }
   const data=new T.InterleavedBuffer(buf,16);
   for(const [key,at] of Object.entries(g.attributes))
     g.setAttribute(key,new T.InterleavedBufferAttribute(data,at.itemSize,at.offset));
   g.setAttribute('oboUv1',new T.BufferAttribute(uv,2,true));
   g.setIndex(new T.BufferAttribute(ids,1));metric.parts++
 }
 return {load,mesh,uniforms,mode,status:()=>({...metric}),lighting}
})();
