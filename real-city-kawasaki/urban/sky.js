// Light / sky adapted from nambu-simulator app/light.js, surface.js @f55cace.
// No sky panorama is required. Directional falloff and clouds share a local sun.
'use strict';
window.UrbanSky=(T,scene,renderer,sun,hemi)=>{
 const presets={
 // horizon, zenith, sun, upper/lower ambient, intensities, direction (east/up/south)
 morning:[0xffecdc,0x477eb1,0xffd59b,0xdeeeff,0xe0cdbc,1.49,3.12,[.86,.46,.39]],
 day:[0xe0edfa,0x2b649f,0xfff3dc,0xd7e5fa,0xe1ccba,1.69,3.05,[-.74,.56,.44]],
 evening:[0xffb583,0x344879,0xffad66,0x98a7e2,0xb3939a,1.46,3.32,[-.91,.31,-.19]],
 night:[0x253149,0x0a1124,0x91adff,0x6e8dd3,0x867a8b,.73,.37,[-.64,.74,.28]]
 };
 const U={zenith:{value:new T.Color},horizon:{value:new T.Color},solar:{value:new T.Vector3},beam:{value:new T.Color},clock:{value:0},power:{value:1}};
 const dome=new T.Mesh(new T.SphereGeometry(4700,32,16),new T.ShaderMaterial({
  uniforms:U,side:T.BackSide,depthWrite:false,depthTest:false,fog:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   uniform vec3 zenith,horizon,solar,beam;
   uniform float clock,power;varying vec3 ray;
   float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float n(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
   }
   float fbm(vec2 p){
    float v=0.,a=.5;
    for(int i=0;i<6;i++){v+=a*n(p);p=mat2(1.62,1.18,-1.18,1.62)*p+17.;a*=.5;}
    return v;
   }
   void main(){
    vec3 d=normalize(ray);
    float dotSun=max(dot(d,solar),0.);
    float height=clamp(d.y,0.,1.);
    vec3 color=mix(horizon,zenith,1.-exp(-4.35*height));
    color+=power*beam*(.22*pow(dotSun,8.)+1.4*pow(dotSun,230.)+2.9*smoothstep(.99989,.999971,dotSun));
    vec2 p=(d.xz/max(height+.085,.02))*vec2(2.7,1.84)+vec2(4.72+clock,1.14);
    float g=fbm(p),t=fbm(p*2.87+g*1.4);
    float clouds=smoothstep(.493,.711,g*.69+t*.31)*smoothstep(.018,.19,height);
    vec3 shadow=mix(zenith,horizon,.69);
    color=mix(color,mix(shadow*.71,beam*power*1.4,smoothstep(.46,.65,g+.17*(t-.5))),clouds*.88);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }));
 dome.renderOrder=-101;scene.add(dome);scene.add(sun.target);
 let key,anchorX,anchorZ,span=0;
 function select(k){
  if(!presets[k])return;
  key=k;const [hz,zn,s,sky,soil,hi,si,dir]=presets[k];
  U.horizon.value.set(hz);U.zenith.value.set(zn);U.solar.value.set(...dir).normalize();
  U.beam.value.set(s);U.power.value=k==='night'?.029:1;
  scene.background.set(hz);scene.fog.color.set(hz);
  scene.fog.density=k==='night'?.00115:k==='day'?.00064:.00082;
  hemi.color.set(sky);hemi.groundColor.set(soil);hemi.intensity=hi;
  sun.color.set(s);sun.intensity=si;span=0
 }
 function update(cam,x,y,detail,dt){
  dome.position.copy(cam.position);U.clock.value+=dt*.004;
  const half=!detail||cam.position.y>240?1640:cam.position.y>112?470:189;
  if(span===half&&Math.hypot(x-anchorX,y-anchorZ)<half*.237)return;
  span=half;anchorX=x;anchorZ=y;
  sun.target.position.set(x,22,-y);
  sun.position.copy(sun.target.position).addScaledVector(U.solar.value,2350);
  const lens=sun.shadow.camera;
  Object.assign(lens,{left:-half,right:half,top:half,bottom:-half,near:10,far:4410});
  lens.updateProjectionMatrix();
  sun.shadow.normalBias=half<=189?.076:half<=470?.163:.48;
  sun.shadow.bias=half<=189?-.000019:-.00009;renderer.shadowMap.needsUpdate=true
 }
 select('day');
 return {select,update,current:()=>key}
};
