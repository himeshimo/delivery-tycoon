'use strict';
window.makeStage=function(T,renderer,scene){
 const {PI,sin,cos,max,min,abs,pow}=Math;
 const room=new T.Group;scene.add(room);
 const white=new T.Color,pm=new T.PMREMGenerator(renderer),a=new T.Vector3(),b=new T.Vector3();
 // High-range virtual softboxes. The reflection rig is independent of camera yaw.
 function environment(){
  const w=768,h=384,data=new Float32Array(w*h*4);
  const rect=(z,edge)=>max(0,min(1,(edge-z)*80+.5));
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
   let lat=(j/h-.5)*PI,lon=(i/w-.5)*2*PI,x=cos(lat)*cos(lon),y=sin(lat),z=cos(lat)*sin(lon);
   let e=y>0?.23+.19*y:.13+.18*(-y);
   if(y>0){
    e+=rect(abs(x/y+.3),.98)*rect(abs(z/y),.48)*3.1;
    e+=rect(abs(x/y-1.54),.11)*rect(abs(z/y),2.45)*5;
    e+=rect(abs(x/y+1.85),.27)*rect(abs(z/y),2.22)*4
   }
   if(abs(x)>.2){
    e+=rect(abs(y/abs(x)-.36),.159)*rect(abs(z/x-.15),1.58)*1.88;
    if(x<0)e+=rect(abs(y/x+.75),.033)*rect(abs(z/x),1.6)*4.5
   }
   if(abs(z)>.22)e+=rect(abs(y/abs(z)-.32),.29)*rect(abs(x/z+.54),.18)*3.8;
   e+=pow(max(0,(x*.56+y*.56+z*.61)),46)*3;
   data[k]=e*(1.01-.041*x);data[k+1]=e*1.012;data[k+2]=e*(1.014+.083*x);data[k+3]=1
  }
  let src=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  src.mapping=T.EquirectangularReflectionMapping;src.needsUpdate=true;
  let dst=pm.fromEquirectangular(src);src.dispose();pm.dispose();return dst.texture
 }
 const env=environment();scene.environment=env;
 const hemi=new T.HemisphereLight(0xf3f7ff,0xdbc9af,.85),sun=new T.DirectionalLight(0xfff7ea,2.2),rim=new T.DirectionalLight(0xc8e1ff,1.36);
 scene.add(hemi,sun,sun.target,rim);rim.position.set(-3,2,4);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.004;sun.shadow.bias=-.00022;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 const u={night:{value:0},day:{value:0},unit:{value:1}};
 const floor=new T.Mesh(new T.PlaneGeometry(500,500),new T.ShaderMaterial({
 uniforms:u,vertexShader:'varying vec3 world;void main(){vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`varying vec3 world;uniform float night,day,unit;
 void main(){
 vec2 p=world.xz/unit;float r=length(p);
 vec3 edge=mix(vec3(.856,.867,.878),vec3(.83,.886,.94),day);
 edge=mix(edge,vec3(.053,.074,.105),night);
 vec3 mid=mix(vec3(.987,.987,.981),vec3(.94,.959,.979),day);
 mid=mix(mid,vec3(.204,.243,.292),night);
 vec3 col=mix(mid,edge,smoothstep(.15,6.8,r));
 float line=abs(r-1.52);float aa=max(fwidth(r),.0003);
 float arc=(1.-smoothstep(.001,.001+aa,line))*smoothstep(.02,.12,abs(sin(atan(p.x,p.y)*2.)));
 float ticks=(1.-smoothstep(.030,.032+aa,abs(r-1.49)))*(1.-smoothstep(.02,.032+aa*50.,abs(sin(atan(p.x,p.y)*36.))));
 col+=mix(-.144,.205,night)*(arc+.58*ticks)*(1.-smoothstep(.006,.05,aa));
 gl_FragColor=vec4(col,1.);
 }`
 }));floor.rotation.x=-PI/2;floor.position.y=-.003;room.add(floor);
 const projected=new T.Mesh(new T.PlaneGeometry(130,130),new T.ShadowMaterial({opacity:.17,transparent:true,depthWrite:false}));
 projected.rotation.x=-PI/2;projected.position.y=-.0015;projected.receiveShadow=true;room.add(projected);
 // Near-field occlusion: broad underbody, tapered contact at each tyre.
 const contact=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));
 contact.rotation.x=-PI/2;contact.position.y=.001;contact.renderOrder=1;scene.add(contact);
 const head=new T.SpotLight(0xfff3da,0,52,.54,.55,1.63);scene.add(head,head.target);
 function car(v){
  let gyro=v.def.code==='gyro',bike=v.def.code!=='van',L=bike?3.8:6.55,W=bike?2.1:4.7,base=v.def.base;
  u.unit.value=bike?1:1.73;contact.scale.set(W,L,1);
  let c=document.createElement('canvas');c.width=512;c.height=768;let g=c.getContext('2d');
  g.setTransform(512/W,0,0,768/L,256,384);
  function shadow(x,z,w,l,a){
   g.save();g.translate(x,z);g.scale(w,l);let q=g.createRadialGradient(0,0,0,0,0,1);
   q.addColorStop(0,'rgba(14,21,30,'+a+')');q.addColorStop(.48,'rgba(16,22,30,'+a*.60+')');q.addColorStop(1,'rgba(16,22,30,0)');
   g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
  }
  shadow(.03,.06,W*.49,L*.435,bike?.26:.38);
  for(let d of [-1,1]){
   shadow(0,d*base*.27,W*.32,base*.737,bike?.28:.72);
   for(let x of gyro&&d===1?[-.26,.26]:bike?[0]:[-.64,.64]){
    shadow(x,d*base/2,.31,.42,.38);shadow(x,d*base/2,bike?.088:.167,.165,.93)
   }
  }
  if(contact.material.map)contact.material.map.dispose();contact.material.map=new T.CanvasTexture(c);contact.material.needsUpdate=true
 }
 const lightDome=new T.Mesh(new T.SphereGeometry(340,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform float night;
  void main(){
   vec3 p=normalize(dir);float h=smoothstep(-.12,.64,p.y);
   float sun=pow(max(dot(p,normalize(vec3(4.,3.,-6.))),0.),28.);
   vec3 a=mix(vec3(.927,.948,.954),vec3(.285,.598,.842),pow(h,.64));
   a+=sun*vec3(.36,.22,.103);
   vec3 b=mix(vec3(.145,.207,.324),vec3(.013,.028,.079),pow(h,.5));
   gl_FragColor=vec4(mix(a,b,night),1.0);
  }`}));
 lightDome.frustumCulled=false;lightDome.renderOrder=-100;scene.add(lightDome);
 const fog=new T.FogExp2(0xdce5ef,.0034);
 let previous=null;
 function lights(mode,onTrack,v,full){
  let night=mode==='night',day=mode==='day';
  scene.fog=onTrack?fog:null;fog.color.setHex(night?0x14243e:0xe5eef6);fog.density=night?.006:.0034;
  u.day.value=+day;u.night.value=+night;
  room.visible=!onTrack;lightDome.visible=onTrack;
  scene.background=new T.Color(night?0x0e131b:day?0xd4e2ef:0xe1e4e5);
  hemi.color.setHex(night?0x749dff:day?0xe1f3ff:0xf2f6ff);hemi.groundColor.setHex(night?0x745877:0xfff6e9);
  hemi.intensity=night?.48:day?1.32:.91;
  sun.intensity=night?.56:day?2.6:1.98;sun.color.setHex(night?0xb5d4ff:0xfff7eb);
  rim.intensity=night?1.07:day?.43:1.19;
  renderer.toneMappingExposure=night?1.06:day?1.01:.98;
  projected.material.opacity=night?.28:day?.38:.088;
  sun.castShadow=full;
  let sc=sun.shadow.camera,r=onTrack?13:v.def.code==='gyro'?2.12:v.def.code==='pcx'?1.63:2.82;
  Object.assign(sc,{left:-r,right:r,top:r,bottom:-r,near:.15,far:56});sc.updateProjectionMatrix();
  sun.shadow.normalBias=onTrack?.021:.003;sun.shadow.bias=onTrack?-.00035:-.00008;
  v.root.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)o.material.envMapIntensity=(night?.33:day?.68:.83)*(o.material.name==='RoofPaint'?.33:o.material.name==='BodyPaint'&&v.def.code==='van'?.80:1)});
  previous=mode
 }
 function follow(v,track,on,high=false){
  const cent=v.root.position;
  sun.target.position.copy(cent);
  sun.position.set(previous==='studio'?4.8:9.7,previous==='studio'?11:13,-7.1).add(cent);
  lightDome.position.copy(cent);
  contact.position.copy(cent);contact.position.y+=track?.014:.001;
  contact.quaternion.copy(v.root.quaternion).multiply(turn);
  head.intensity=track&&on?(previous==='night'?(high?305:157):20):0;head.angle=high?.42:.54;
  if(head.intensity){
   head.position.set(0,.84,-v.def.dimensions[0]*.47).applyQuaternion(v.root.quaternion).add(cent);
   head.target.position.set(0,-.21,high?-24:-12).applyQuaternion(v.root.quaternion).add(cent)
  }
 }
 const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2);
 return {car,lights,follow,room,contact}
};
