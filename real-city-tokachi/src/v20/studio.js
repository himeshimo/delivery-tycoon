// Vehicle Studio 0.4-R3. Load only when a regional actor enters its range.
// A single low-cost motor voice per transport family. No recorded audio.
const Studio20=(()=>{
 const params=new URLSearchParams(location.hash.slice(1));
 const enabled=params.get('vehicles')!=='off';
 const allocations=[],pool=new Map();
 // R3's Cycles material set already resides in the offline file. Use the same
 // woven relief on the Studio moquette, without importing the airport lightmap.
 let fabric;
 function cloth(){
   if(fabric)return fabric;
   // Replace the placeholder with a repeatable, isolated material tile, so
   // mipmaps cannot pull adjacent metal or timber into the seat covering.
   const asset=OBO_R3.maps.lite.normal;
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(asset.webp):Uint8Array.from(atob(asset.webp),c=>c.charCodeAt(0));
   const texture=fabric=new T.Texture();
   Object.assign(texture,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,flipY:false});
   texture.repeat.set(3,3);
   createImageBitmap(new Blob([bytes],{type:'image/webp'}),768,0,256,256,
     {imageOrientation:'flipY',colorSpaceConversion:'none'}).then(image=>{
       texture.image=image;texture.needsUpdate=true;dirty=true
     }).catch(e=>console.warn('Moquette',e.message));
   return texture
 }
 function make(kind,lite,variant=""){
   const start=performance.now();
   const unit=TransitModels[kind](!!lite,variant),root=unit.root;
   const geoKey=kind+':'+variant+':'+!!lite;
   if(!pool.has(geoKey))pool.set(geoKey,new Map());
   const library=pool.get(geoKey);
   let count=0,triangles=0,reused=0;
   root.traverse(o=>{
     if(!o.isMesh)return;
     const g=o.geometry;
     triangles+=(g.index?.count??g.attributes.position.count)/3;
     const key=(count++)+':'+o.name;
     // Identical Studio factories generate deterministic rigid geometry.
     // Maintain separate doors/paint, sign canvases and wheels for each unit.
     if(library.has(key)&&library.get(key).attributes.position.count===g.attributes.position.count){
       if(library.get(key)!==g){o.geometry=library.get(key);g.dispose()}
       reused++
     }else library.set(key,g);
     for(const m of Array.isArray(o.material)?o.material:[o.material]){
       if(!lite&&g.attributes.uv&&m.isMeshStandardMaterial&&/Moquette|Seat_Fabric/i.test(m.name)&&!m.normalMap){
         m.normalMap=cloth();m.normalScale.set(.25,.25)
       }
       if(m.transparent)m.forceSinglePass=true
     }
     // Keep dynamic meshes out of the slow-to-refresh city shadow cache.
     o.castShadow=false;o.receiveShadow=true
   });
   root.visible=false;world.add(root);
   allocations.push({kind,lite:!!lite,count,triangles,reused,ms:performance.now()-start});
   return unit
 }
 let ctx,master,muted=true,noise;
 const voices={},heard={},played={};
 const pitch={bus:48,rail:89,air:116,road:61};
 function vol(){
   if(ctx)master.gain.setTargetAtTime(muted||document.hidden?0:.37,ctx.currentTime,.02)
 }
 function toggle(){
   if(!ctx){
     if(!window.AudioContext)return false;
     ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);
     noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
     const data=noise.getChannelData(0);
     for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   muted=!muted;vol();if(!muted)ctx.resume();return !muted
 }
 document.addEventListener('visibilitychange',vol);
 function shot(name,hz,len,level,delay=0){
   if(!ctx||muted)return;
   const t=ctx.currentTime+delay, gain=ctx.createGain();
   const src=name==='bell'?ctx.createOscillator():ctx.createBufferSource();
   if(name==='bell'){src.frequency.value=hz;src.connect(gain)}
   else{
     src.buffer=noise;
     const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.72;
     src.connect(filter).connect(gain)
   }
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.001,level),t+.03);
   gain.gain.exponentialRampToValueAtTime(.0001,t+len);
   gain.connect(master);src.start(t);src.stop(t+len+.02);played[name]=(played[name]||0)+1
 }
 function bell(){shot('bell',988,.46,.24);shot('bell',784,.6,.19,.16)}
 function sound(kind,x,z,speed,doors=0){
   if(!ctx||muted)return;
   const d=Math.hypot(S.x-x,S.z-z,S.air?S.h:0);
   if(!Number.isFinite(d+doors+speed)||d>(kind==='air'?460:116))return;
   if(!heard[kind]||d<heard[kind].d)heard[kind]={d,speed:Math.abs(speed),doors}
 }
 function mixAudio(){
   if(!ctx||muted)return;
   for(const kind in pitch){
     const row=heard[kind];heard[kind]=null;
     let v=voices[kind];
     if(!v&&!row)continue;
     if(!v){
       const tone=ctx.createOscillator(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();
       tone.type=kind==='air'?'sine':kind==='rail'?'triangle':'sawtooth';
       filter.frequency.value=kind==='rail'?430:172;filter.type='lowpass';
       amp.gain.value=0;tone.connect(filter).connect(amp).connect(master);tone.start();
       const hiss=ctx.createBufferSource(),band=ctx.createBiquadFilter();
       hiss.buffer=noise;hiss.loop=true;band.type='bandpass';band.Q.value=.8;
       hiss.connect(band).connect(amp);hiss.start();
       v=voices[kind]={tone,amp,band,door:false}
     }
     const t=ctx.currentTime;
     const gain=row?1/(1+(row.d/(kind==='air'?68:9))**2):0;
     v.amp.gain.setTargetAtTime(gain*(row?.speed>.25?.102:.045),t,.102);
     if(!row)continue;
     const f=pitch[kind]+Math.min(60,row.speed)*(kind==='air'?4:2.4);
     v.tone.frequency.setTargetAtTime(f,t,.15);v.band.frequency.setTargetAtTime(f*(kind==='rail'?11:5),t,.1);
     const open=row.doors>.15;
     if(v.door!==open&&gain>.025)shot(kind+'Door',open?1650:980,.37,.24*gain);
     v.door=open
   }
 }
 return {enabled,params,make,allocations,sound,bell,toggle,mixAudio,get muted(){return muted},played}
})();
