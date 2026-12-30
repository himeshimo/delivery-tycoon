// Himeyama / nambu-simulator f55cace, app/surface.js (NOISE, SOIL,
// TERRAIN) and blocks.js: port for the continuous REAL CITY road raster.
// Micro-height and aggregate are generated here, no photographic skins.
'use strict';
window.UrbanSurface=(()=>{
 function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
 function aggregate(T){
  const side=512,N=side*side,rand=seed(9081);
  const plane=new Float32Array(N),pack=new Uint8Array(N*4);
  for(let n=8;n<=side;n*=2){
   const grain=Float32Array.from({length:n*n},rand);
   for(let i=0;i<N;i++){
    const x=(i%side)*n/side,y=(i>>9)*n/side,a=x|0,b=y|0,u=x-a,v=y-b;
    const j=(a+1)%n,k=((b+1)%n)*n;
    plane[i]+=((grain[b*n+a]*(1-u)+grain[b*n+j]*u)*(1-v)+(grain[k+a]*(1-u)+grain[k+j]*u)*v-.5)*(n<128?.12:.48)
   }
  }
  // Centred differences wrap at the texture edges. B stores aggregate, A stores pores.
  for(let i=0;i<N;i++){
   const dx=plane[(i&~511)+((i+1)&511)]-plane[(i&~511)+((i+511)&511)],dz=plane[(i+512)%N]-plane[(i+N-512)%N];
   const len=127/Math.hypot(dx,dz,1);
   pack[i*4]=128-dx*len;pack[i*4+1]=128-dz*len;
   pack[i*4+2]=Math.max(0,Math.min(255,128+plane[i]*202));
   pack[i*4+3]=rand()<.064?8:rand()<.065?247:128;
  }
  const t=new T.DataTexture(pack,side,side);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;
  return t
 }
 const common=`
 varying vec3 rcWorld;
 uniform sampler2D grainMap;
 uniform float detailed;
 float rcHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float rcNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rcHash(i),rcHash(i+vec2(1,0)),f.x),mix(rcHash(i+vec2(0,1)),rcHash(i+1.),f.x),f.y);
 }
 float stains(vec2 p){return rcNoise(p*.11)*.5+rcNoise(p*.6)*.3+rcNoise(p*.023)*.2;}
 float grout(vec2 p,vec2 scale,float w){
  vec2 grad=max(fwidth(p),vec2(.00001));
  vec2 d=abs(fract(p/scale+.5)-.5)*scale;
  vec2 v=(1.-smoothstep(vec2(w)-grad*.6,vec2(w)+grad*.6,d))*min(vec2(1.),w*2.4/grad);
  return max(v.x,v.y);
 }
 vec3 groundFinish(vec3 rgb,out vec2 tilt,out float rough){
  vec2 p=rcWorld.xz;
  float depth=length(rcWorld-cameraPosition), nearFade=1.-smoothstep(9.,82.,depth);
  vec4 a=texture2D(grainMap,p*.401), b=texture2D(grainMap,mat2(.8,.6,-.6,.8)*p*.289);
  vec2 uv=p*.73;
  float joint=grout(p,vec2(.42,.42),.003);
  float large=grout(p,vec2(2.4,3.2),.006);
  float brick=grout(p+vec2(.105*mod(floor(p.y/.105),2.),0.),vec2(.21,.105),.003);
  float chroma=max(max(rgb.r,rgb.g),rgb.b)-min(min(rgb.r,rgb.g),rgb.b);
  float bright=max(rgb.g,rgb.r);
  float green=smoothstep(.068,.18,rgb.g-max(rgb.r,rgb.b));
  float water=smoothstep(.046,.12,rgb.b-rgb.g)*smoothstep(.11,.24,rgb.g-rgb.r);
  float road=(1.-smoothstep(.166,.29,bright))*(1.-smoothstep(.07,.2,chroma));
  float white=smoothstep(.662,.824,bright);
  float plaza=step(.15,rgb.r-rgb.g);
  float foot=(1.-green)*(1.-road)*(1.-white)*(1.-water);
  float stain=stains(p);
  vec4 rock=mix(a,b,smoothstep(.30,.64,rcNoise(p*.31)));
  tilt=(rock.rg-.502)*(.225+road*.33+green*.72)*nearFade;
  rough=clamp(.86-.21*road-.55*water+.23*(a.b-.5)+.085*(stain-.5),.22,1.);
  float spot=(rock.b-.502)*1.18+(rock.a-.502)*.78+(b.b-.502)*.29;
  float grit=1.+nearFade*spot*(.56+.42*road+.32*green);
  float weather=1.+(.73+.42*road)*(stain-.5);
  vec3 color=rgb*weather;
  color*=mix(vec3(1.),vec3(.73,.72,.68),road);
  color*=1.-white*.16;
  color*=1.-foot*(.26*mix(joint,brick,plaza)+.13*large);
  if(road>.02 && depth<80.){
    vec2 jag=vec2(rcNoise(p*7.),rcNoise(p*7.+19.))-.5;
    vec2 bend=p*.55+(vec2(rcNoise(p*2.3),rcNoise(p*2.3+19.))-.5)*.5+jag*.16;
    float crack=min(abs(rcNoise(bend)-.5),abs(rcNoise(bend*1.9+31.)-.5)*1.6);
    color*=1.-road*.58*(1.-smoothstep(.0,.003+.00058*depth,crack))*smoothstep(.52,.82,rcNoise(p*.09+5.))*nearFade;
    float pavePatch=rcNoise(floor(p*vec2(.33,.21))*.884);
    color*=1.-.147*road*smoothstep(.70,.84,pavePatch);
  }
  color=mix(color,mix(vec3(.052,.087,.029),vec3(.254,.292,.087),clamp(stain*.77+rcNoise(p*3.1)*.33,0.,1.)),green);
  color=mix(color,vec3(.065,.156,.161)*(.68+stain*.52+sin(p.y*5.+rcNoise(p*2.)*8.)*.08),water);
  return max(vec3(.006),color*grit);
 }`;
 function install(T,ground,scene){
  const grainMap={value:aggregate(T)},detailed={value:1};
  function apply(mesh,atlas){
   const prev=mesh.material;
   const m=new T.MeshStandardMaterial({map:prev.map,side:prev.side,roughness:.87,metalness:0});
   m.customProgramCacheKey=()=>atlas?'street24':'plaza24';
   m.onBeforeCompile=(s,r)=>{
    if(atlas)prev.onBeforeCompile(s,r);
    Object.assign(s.uniforms,{grainMap,detailed});
    s.vertexShader='varying vec3 rcWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     rcWorld=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=common+'\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 tilt=vec2(0.);float rf=.88;
     if(detailed>.5)diffuseColor.rgb=groundFinish(diffuseColor.rgb,tilt,rf);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=rf;')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(tilt.x,0.,tilt.y));`);
   };
   mesh.material=m
  }
  apply(ground,true);
  const square=scene.getObjectByName('交通広場・連続舗装と区画線');
  if(square)apply(square,false);
  // Additional regional ground meshes share the core aggregate and LOD uniform.
  detailed.region=mesh=>apply(mesh,true);
  return detailed
 }
 return {install,aggregate,seed}
})();
