// Noborito • local daylight, indirect light and contact shadows. All units are metres.
// The corridor frame is taken from the model, never from a camera or the photos.
'use strict';
window.UnderpassLight=function(T,plain,batches,pa){
 const surface=plain.clone(),night={value:0};
 const origin=pa.from(0,0,20.27),[u,v]=pa.from(1,0,0);
 const axis=new T.Vector2(u-origin[0],v-origin[1]);
 // Build a distance field from actual opaque triangles. Data remains local to this
 // group. Thin walls are sampled on a subcell grid, including the staircase.
 function contacts(){
  const W=288,H=208,D=56,M=W*H,size=M*D;
  const raw=new Uint8Array(size).fill(255);
  const pt=(p,i)=>{
   const [x,y]=pa.to(p[i],-p[i+2]);return [(x+14.4)*10,(y-3.2)*10,(p[i+1]-20.27+.4)*10]
  };
  const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  batches.forEach(({p,i},k)=>{
   if(k===2)return;
   for(let t=0;t<i.length;t+=3){
    const a=pt(p,3*i[t]),b=pt(p,3*i[t+1]),c=pt(p,3*i[t+2]);
    if(Math.min(a[2],b[2],c[2])>D||Math.max(a[2],b[2],c[2])<0||Math.min(a[0],b[0],c[0])>W)continue;
    const n=Math.ceil(Math.max(len(a,b),len(a,c))*1.55)+1,bc=len(b,c);
    for(let j=0;j<=n;j++){
     const r=j/n,l=1-r,m=Math.ceil(bc*r*1.55)+1;
     const X=l*a[0]+r*b[0],Y=l*a[1]+r*b[1],Z=l*a[2]+r*b[2],
       dx=r*(c[0]-b[0])/m,dy=r*(c[1]-b[1])/m,dz=r*(c[2]-b[2])/m;
     for(let h=0;h<=m;h++){
      const x=Math.floor(X+dx*h),y=Math.floor(Y+dy*h),z=Math.floor(Z+dz*h);
      if(x>=0&&y>=0&&z>=0&&x<W&&y<H&&z<D)raw[x+W*y+M*z]=0;
     }
    }
   }
  });
  // Truncated distance in 1/160 m. The border is outside the shaded volume.
  for(let n=M;n<size;n++){
   const d=16+Math.min(raw[n-1],raw[n-W],raw[n-M]);
   if(d<raw[n])raw[n]=d
  }
  for(let n=size-1-M;n>=0;n--){
   const d=16+Math.min(raw[n+1],raw[n+W],raw[n+M]);
   if(d<raw[n])raw[n]=d
  }
  const tex=new T.Data3DTexture(raw,W,H,D);
  tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex
 }
 // Seamless four-channel aggregate, cement mottling, pores and brushed grain.
 function minerals(){
  let seed=19341;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const data=new Uint8Array(512*512*4),acc=new Float32Array(512*512);
  for(let s=4;s<=256;s*=2){
   const points=Float32Array.from({length:s*s},rand),a=(x,y)=>points[(x%s)+s*(y%s)];
   for(let i=0;i<512*512;i++){
    let u=(i%512)*s/512,v=(i>>9)*s/512,x=u|0,y=v|0;
    u-=x;v-=y;
    acc[i]+=((a(x,y)*(1-u)+a(x+1,y)*u)*(1-v)+(a(x,y+1)*(1-u)+a(x+1,y+1)*u)*v-.5)*.32
   }
  }
  for(let j=0;j<acc.length;j++){
   data[4*j]=Math.min(255,Math.max(0,128+255*acc[j]));
   const p=rand();
   data[4*j+1]=Math.floor(255*(rand()+p)*.5);
   data[4*j+2]=p<.043?0:p>.954?255:128;
   data[4*j+3]=rand()*255
  }
  const tex=new T.DataTexture(data,512,512);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.anisotropy=4;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex
 }
 const grains=minerals();
 let field;
 surface.customProgramCacheKey=()=>'noborito-detail-1';
 surface.onBeforeCompile=(shader,renderer)=>{
  Object.assign(shader.uniforms,{passNight:night,grains:{value:grains},baseEN:{value:new T.Vector3(...origin)},az:{value:axis}});
  const volume=renderer.capabilities.isWebGL2;
  if(volume)shader.uniforms.passField={value:field||(field=contacts())};
  shader.vertexShader='uniform vec3 baseEN;uniform vec2 az;varying vec3 inHall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 en=vec3(position.x,-position.z,position.y)-baseEN;
   inHall=vec3(dot(en.xy,az),dot(en.xy,vec2(-az.y,az.x)),en.z);
  `);
  shader.fragmentShader=(volume?'#define USE_HALL_VOLUME\n':'')+header+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=concourse(outgoingLight,diffuseColor.rgb);
    #include <opaque_fragment>
   `);
 };
 const header=`
varying vec3 inHall;
uniform float passNight;
uniform sampler2D grains;
#ifdef USE_HALL_VOLUME
uniform highp sampler3D passField;
float cavity(vec3 p,vec3 n,float r){
 vec3 uv=(p+n*r+vec3(14.4,-3.2,.4))/vec3(28.8,20.8,5.6);
 return 1.-smoothstep(0.,.92*r,texture(passField,uv).r*1.594+.016);
}
#endif
float wash(vec2 delta,vec2 radius){
 vec2 u=delta/radius;
 return exp(-dot(u,u));
}
float band(float p,float a,float b,float r){
 return smoothstep(a-r,a+r,p)*(1.-smoothstep(b-r,b+r,p));
}
float seam(vec2 uv,vec2 spacing,float width){
 vec2 grad=max(fwidth(uv),vec2(.0001));
 vec2 d=abs(fract(uv/spacing+.5)-.5)*spacing;
 vec2 edge=(1.-smoothstep(vec2(width)-grad*.6,vec2(width)+grad*.6,d))*clamp(vec2(width*3.)/grad,0.,1.);
 return max(edge.x,edge.y);
}
vec3 concourse(vec3 sunlit,vec3 paint){
 vec3 p=inHall;
 float x=p.x,y=p.y,z=p.z;
 vec3 deriv=cross(dFdx(p),dFdy(p));
 vec3 n=deriv/max(length(deriv),.00000001);
 float zone=band(x,-14.1,13.7,1.15)*band(y,4.9,23.25,1.05)*band(z,-.3,5.1,.55);
 // World-space dominant-plane projection avoids stretched textures on the soffits.
 vec2 uv=abs(n.z)>.68?p.xy:abs(n.x)>.70?p.yz:p.xz;
 vec4 agg=texture2D(grains,uv*.96)-.5;
 vec4 pat=texture2D(grains,uv*.347)-.5;
 vec4 wear=texture2D(grains,uv*.155)-.5;
 float tiles=seam(uv+vec2(5.112,-10.181),vec2(.51,.467),.0031);
 float panel=seam(uv,vec2(.896,.605),.0027);
 float joins=seam(uv+vec2(.35,.08),vec2(1.84,.92),.0036);
 float ribs=seam(uv,vec2(.204,.984),.0018);
 float grain=texture2D(grains,uv*vec2(.43,8.)).r-.5;
 if(zone<.001)return sunlit;
 float cover=band(x,-12.65,11.85,1.3)*band(y,5.,22.9,.44)*band(z,-1.,4.32,.4);
 float ao=1.;
 #ifdef USE_HALL_VOLUME
 ao=1.-.38*cavity(p,n,.15)-.27*cavity(p,n,.37)-.22*cavity(p,n,.83);
 ao=clamp(ao,.19,1.);
 #endif
 float ambient=1.-passNight;
 float outside=1.-cover;
 float pavement=step(.79,n.z)*step(z,1.27);
 float stone=step(.202,paint.r)*step(.152,paint.g)*step(.084,paint.b);
 float tunnel=1.-smoothstep(11.58,12.08,y);
 float inner=band(x,-5.35,-1.62,.2)*smoothstep(10.74,11.45,y);
 float aisle=band(x,-5.45,-1.5,.34)*smoothstep(10.4,12.5,y);
 float shop=band(x,-1.66,11.65,.32)*band(y,11.76,22.96,.24);
 float threshold=band(x,-5.18,-1.94,.04)*band(y,10.08,11.32,.04);
 float nearCafe=band(x,-1.74,11.69,.31)*band(y,10.0,11.9,.12);
 float retail=wash(vec2(x-7.84,y-11.99),vec2(2.36,1.54))
             +wash(vec2(x-1.52,y-11.86),vec2(1.92,1.33));
 float entrada=wash(vec2(x+3.49,y-11.72),vec2(1.73,1.81));
 float sunL=wash(vec2(x+13.87,y-10.2),vec2(1.83,2.5));
 float sunR=wash(vec2(x-12.98,y-8.09),vec2(3.1,3.4));
 float ceiling=step(3.565,z)*tunnel*step(z,4.15)*smoothstep(-13.,-11.,x);
 float grey=1.-smoothstep(.055,.145,max(abs(paint.r-paint.b),abs(paint.g-paint.b)));
 float road=step(.133,paint.r)*step(paint.r,.222)*grey*pavement*tunnel;
 float join=clamp(max(nearCafe,threshold),0.,1.);
 // Dry aggregate, sediment in recesses, moisture under the beams and form joints.
 float textureValue=.09*agg.g+.053*agg.b+.07*pat.r+.053*wear.r;
 textureValue+=ceiling*(.24*agg.g+.22*pat.b+.24*pat.r+.21*wear.r-.23*joins-.4*smoothstep(.29,.51,-pat.r));
 textureValue+=road*(.65*agg.g+.56*agg.b+.21*pat.g+.26*pat.b+.23*wear.r+.12*pat.r);
 textureValue+=stone*pavement*(.22*pat.r+.14*pat.g+.09*agg.b-.32*join*tiles);
 textureValue+=aisle*stone*(1.-pavement)*(.13*pat.r-.27*panel);
 if(paint.r>1.53*paint.b && paint.r<.56 && shop>.6)textureValue+=grain*.36-.18*ribs;
 paint*=clamp(1.+textureValue,.29,1.78);
 // Warm white spill from the stair opening, fluorescent pools on the corridor
 // and grazing daylight from both ends. No point lights added to the city.
 float cycle=2.*abs(fract((x+3.51)*.249)-.5);
 float strip=exp(-cycle*cycle*4.);
 float bulb=exp(-pow(2.*abs(fract((y-11.34)*.5)-.5),2.)*4.);
 float soffit=wash(vec2(y-9.65,z-3.975),vec2(1.66,.59));
 float floorWash=wash(vec2(y-9.95,z-.75),vec2(2.28,1.56));
 float height=clamp((z-.83)*.83,0.,1.);
 float shelter=mix(.62,1.,smoothstep(6.38,8.24,y));
 vec3 light=vec3(.069,.079,.089)+ambient*vec3(.092,.089,.082);
 light*=shelter;
 light+=vec3(.47,.438,.396)*wash(vec2(x+4.29,y-6.45),vec2(2.36,1.51))*(.67+.33*height);
 light+=vec3(.162,.229,.221)*wash(vec2(x+.41,y-6.06),vec2(2.36,1.7));
 light+=vec3(.36,.33,.29)*wash(vec2(x+3.49,y-9.94),vec2(2.51,.58));
 light+=vec3(1.,.98,.89)*(.056+strip*.36)*floorWash;
 light+=vec3(1.,.967,.89)*soffit*(.075+strip*1.08);
 light+=vec3(1.,.83,.61)*retail*(.67+.2*height);
 light+=vec3(1.,.9,.735)*(.95*entrada+.55*aisle+.16*bulb*aisle);
 light+=vec3(1.,.93,.81)*inner*(.18+.18*bulb);
 light+=vec3(1.,.61,.285)*shop*(.77+.28*bulb+.22*strip);
 light+=vec3(.84,.925,1.)*(sunL+sunR)*(.058+.92*ambient);
 light+=vec3(.92,.79,.56)*wash(vec2(x+1.33,y-10.56),vec2(.75,.74))*.47;
 light+=vec3(.77,.81,.98)*wash(vec2(x+3.46,y-10.95),vec2(1.44,.45))*smoothstep(2.7,3.42,z)*.42;
 light+=vec3(1.,.95,.8)*wash(vec2(x+7.,y-20.3),vec2(2.91,2.78))*.57;
 light*=.92+.08*n.x+.065*n.y+.082*n.z;
 // Deeper shade beneath the opaque portal, with reflective edge trims.
 float throat=wash(vec2(x+10.21,y-9.4),vec2(2.67,3.63));
 light*=1.-.56*throat;
 light+=vec3(.53,.495,.44)*soffit*wash(vec2(x-7.1,y-10.1),vec2(3.,1.32));
 float dusk=1.-.34*passNight;
 vec3 inside=paint*light*dusk;
 inside+=vec3(.021,.015,.009)*retail*pavement;
 inside+=vec3(.025,.021,.016)*soffit*strip;
 inside+=vec3(.09,.09,.08)*smoothstep(.6,1.1,entrada)*step(3.05,z)*step(z,3.31);
 // Lighter flecks visible at grazing angles on asphalt.
 inside+=road*vec3(.015,.014,.013)*max(0.,agg.b+agg.g)*(.54+ambient);
 // Keep fine gravel and low relief on the dry pavement at normal eye height.
 inside+=road*(.022*agg.g+.009*pat.b+.009*agg.b);
 inside=max(inside,vec3(.001));
 vec3 result=mix(inside,sunlit*(1.+textureValue),outside);
 return mix(sunlit,result*ao,zone);
}

`;
 return {surface,night}
};
