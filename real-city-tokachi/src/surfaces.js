// One repeating, multi-scale noise field.  R / G are aggregate normals,
// B a broad weathering mask, A fine luminance.  No map imagery is used.
function surfaceField12(){
 const N=512,M=N*N,r=new Uint8Array(4*M);
 let s=542;const random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const weights=[44,30,23,17,12,8],v=new Float32Array(M);
 for(let f=0;f<weights.length;f++){
  let n=4<<f,step=N/n,samples=Float32Array.from({length:n*n},()=>random()-.5);
  for(let z=0;z<N;z++){
   let j=floor(z/step),a=j*n,b=(j+1)%n*n,t=z/step-j;t=t*t*(3-2*t);
   for(let x=0;x<N;x++){
    let h=floor(x/step),k=(h+1)%n,l=x/step-h;l=l*l*(3-2*l);
    v[x+z*N]+=weights[f]*mix(mix(samples[a+h],samples[a+k],l),mix(samples[b+h],samples[b+k],l),t)
   }
  }
 }
 for(let i=0;i<M;i++){
  r[i*4]=random()*255;r[i*4+1]=random()*255;r[i*4+2]=clamp(128+v[i]*2.6,0,255);r[i*4+3]=(random()+random())*127
 }
 let m=new T.DataTexture(r,N,N);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true;
 m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m
}
function installSurface12(m){
 m.onBeforeCompile=s=>{
  s.uniforms.grainTex={value:weather12};
  s.vertexShader='varying vec3 geo12; varying vec3 geoN12;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n geo12=position;geoN12=normal;');
  s.fragmentShader=`varying vec3 geo12; varying vec3 geoN12;
   uniform sampler2D grainTex;
   float joint12(float u,float w){float f=fwidth(u);return (1.-smoothstep(w,w+max(.0002,f),abs(fract(u+.5)-.5)))*(1.-smoothstep(.075,.47,f));}
   float hash12(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
   vec3 ambient12(vec3 dir){
     float e=dir.y;
     float t=atan(dir.x,dir.z)*27.;
     float b=hash12(vec2(floor(t),1.));
     float roof=.025+b*b*.24;
     vec3 bg=mix(vec3(.69,.8,.89),vec3(.075,.31,.59),sqrt(clamp(e+.02,0.,1.)));
     vec3 city=mix(vec3(.078,.093,.085),vec3(.28,.31,.35),b);
     city*=1.-.42*step(.68,fract(e*52.))*step(.4,fract(t*3.5));
     city=mix(vec3(.13,.14,.145),city,smoothstep(-.045,0.,e));
     return mix(city,bg,smoothstep(roof-.009,roof+.009,e));
   }
  `+s.fragmentShader.replace('#include <map_fragment>',`
    float cell=floor((vMapUv.x+.001)/512.);
    vec2 uvRep=vec2(vMapUv.x-512.*cell,vMapUv.y);
    vec3 geomNormal=normalize(geoN12);
    bool vertical=abs(geomNormal.y)<.45;
    float dist12=length(geo12-cameraPosition);
    vec2 uv12=vertical?vec2(dot(geo12.xz,normalize(vec2(geomNormal.z,-geomNormal.x))),geo12.y):geo12.xz;
    vec4 rough12=texture2D(grainTex,uv12*.31);
    float mask=texture2D(grainTex,uv12*.069).b-.5;
    float bump12=.026, refl12=0.,polish=.92,alloy=0.;
    float patina=1.+(rough12.a-.5)*.13+mask*.14;
    bool paintRoad=cell==0.||(!vertical&&cell<0.&&max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b)<.079&&diffuseColor.r>.083&&diffuseColor.r<.39);
    if(paintRoad){
      float coarse=texture2D(grainTex,uv12*.018).b-.5;
      float repairs=smoothstep(.23,.253,coarse+mask*.27);
      patina=1.+(rough12.a-.5)*.83+(rough12.b-.5)*.27+mask*.29+coarse*.18-repairs*.14;
      diffuseColor.rgb*=vec3(.84,.827,.812)*(cell==0.?.88:1.);
      polish=.84;bump12=.21;
    }else if(cell>=3.&&cell<10.){
      vec2 st=(vec2(mod(cell,4.),3.-floor(cell/4.))+fract(uvRep)*.986+.007)*.25;
      vec3 tex=textureGrad(map,st,dFdx(vMapUv)*.247,dFdy(vMapUv)*.247).rgb;
      if(tex.b>tex.r*1.15){
       refl12=.255;polish=.23;
       tex*=mix(.73,1.09,hash12(floor(geo12.xz*.3)+floor(geo12.y/3.3)));
      }
      diffuseColor.rgb*=tex;
    }else if(cell==10.){
      float joints=max(joint12(uv12.x/1.04,.002),joint12(uv12.y/2.54,.002));
      patina=1.02+mask*.1+(rough12.b-.5)*.073-.38*joints;
      alloy=.27;refl12=.14;polish=.43;
    }else if(cell==11.){
      vec2 w=uv12/vec2(1.82,.91);
      vec2 dist=abs(fract(w*2.)-.5);
      float holes=(1.-smoothstep(.014,.022+min(.04,fwidth(w.x)),length(dist*vec2(1.,.5))))*(1.-smoothstep(35.,87.,dist12));
      float stain=texture2D(grainTex,uv12*vec2(.36,.019)).b;
      patina=.963+(rough12.a-.5)*.21+mask*.24-.23*max(joint12(w.x,.002),joint12(w.y,.002))-.51*holes-.39*smoothstep(.58,.92,stain);
      bump12=.113;
    }else if(cell==12.){
      vec2 w=uv12/vec2(.45,.3);
      if(distance(geo12.xz,vec2(188.,224.))<155.){
       vec2 t=mat2(.8505,-.526,.526,.8505)*(uv12-vec2(149.01,188.42));
       w=t/vec2(.5,.5);
       diffuseColor.rgb*=.94-.28*max(joint12(t.x/5.,.021),joint12(t.y/4.,.014));
      }
      patina=.96+.085*hash12(floor(w))-.45*max(joint12(w.x,.004),joint12(w.y,.006))+.21*mask+.31*(rough12.a-.5);
      bump12=.08;
    }else if(cell==13.){
      vec2 w=uv12/vec2(.232,.077);w.x+=.5*mod(floor(w.y),2.);
      patina=.91+.19*hash12(floor(w))+.26*max(joint12(w.x,.009),joint12(w.y,.03))+.21*mask;
      bump12=.11;
    }else if(cell==14.){
      patina-=joint12(uvRep.x,.012)*.48;refl12=.065;polish=.55;alloy=.26;
    }else if(cell==15.){
      polish=.17;refl12=.337;alloy=.15;bump12=.002;
    }else if(cell==1.||cell==2.){
      patina=1.+mask*.19+(rough12.a-.5)*.39;bump12=.09;
      if(vertical)patina-=joint12(uv12.y/.178,.012)*.31+joint12(uv12.x/3.46,.002)*.15;
    }
    diffuseColor.rgb*=patina;
  `).replace('#include <roughnessmap_fragment>','float roughnessFactor=polish;').replace('#include <metalnessmap_fragment>','float metalnessFactor=alloy;')
   .replace('#include <normal_fragment_maps>',`
      vec2 nd=(rough12.rg-.5)*bump12;
      normal=normalize(normal+mat3(viewMatrix)*(vertical?vec3(nd.x,nd.y,nd.x):vec3(nd.x,0.,nd.y)));
   `).replace('#include <opaque_fragment>',`
      if(refl12>0.){
        vec3 sight=normalize(geo12-cameraPosition);
        float f=1.-abs(dot(geomNormal,sight));
        outgoingLight=mix(outgoingLight,ambient12(reflect(sight,geomNormal))*.84,refl12*(.84+f*f*.49));
      }
      #include <opaque_fragment>
   `)
 };
 return m
}
