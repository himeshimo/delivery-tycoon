// Nambu af340cc3 app/bake.js hall_ edge attenuation, reduced to a single
// local room. Height and ramp coordinates remain those of the OBO interior.
const RadianceR3=`
 uniform sampler2D b3_base, b3_normal, b3_orm, b3_cavity, b3_light;
 uniform float b3Ready,b3Day,b3Lamp;
 vec3 roomLight3(vec3 p){
   bool bridge=p.z< -34.&&p.y>2.7;
   vec2 uv=bridge?vec2((p.x-22.)/24.,.75+(p.z+78.)/44.*.25):
     vec2((p.x+36.)/96.,(p.z+36.)/40.*.375+(p.y>=4.52?0.:.375));
   if(bridge)uv=clamp(uv,vec2(.002,.752),vec2(.998));
   else uv=clamp(uv,vec2(.002,(p.y>=4.52?.002:.377)),vec2(.998,p.y>=4.52?.373:.748));
   vec3 field=texture2D(b3_light,vec2(uv.x,1.-uv.y)).rgb;
   if(bridge&&p.z> -34.35){
     vec2 joinUV=vec2((p.x+36.)/96.,1.-(p.z+36.)/40.*.375);
     field=mix(texture2D(b3_light,joinUV).rgb,field,smoothstep(0.,.35,-34.-p.z));
   }
   if(p.y>10.4||p.z>3.7||p.x< -35.9||p.x>59.9||p.z< -77.9)return vec3(.65,1.,.65);
   return field;
 }
 float rim3(vec3 at,vec3 face){
   vec3 in_=at+face*.22;
   float floorY=at.y<4.52?.2:at.y<10.4?4.68:11.55;
   vec4 box=vec4(44.7,17.4,floorY,floorY+(at.y<4.52?4.14:at.y<10.4?5.29:3.67));
   if(at.z< -34.)return 1.;
   vec2 rest=box.xy-abs(in_.xz-vec2(10.65,-16.4));
   float up = in_.y - box.z, down = box.w - in_.y, level = abs(face.y);
   float side = mix(0.66, 1.0, smoothstep(0.0, 1.5, min(rest.x, rest.y)));
   float foot = mix(0.68, 1.0, smoothstep(0.0, 1.3, up)) * mix(0.82, 1.0, smoothstep(0.0, 0.7, down));
   float turn = mix(0.78, 1.0, smoothstep(0.2, 1.2, max(rest.x, rest.y)));
   return mix(foot * turn, side, smoothstep(0.4, 0.8, level));
 }
 // One consistent material repeat per tile, in metres. Explicit gradients keep
 // the repeat edge out of mip estimation. Inset the lookup from boundaries
 // and fade detail before the last levels are shared between cells.
 void finish3(float id,vec2 st,vec3 p,inout vec3 n,inout vec3 tint,inout float rough,inout float metal,out float occ){
   float scale=id<.5?.32:id<1.5?.35:id<2.5?1.2:id<3.5?.18:id<4.5?.50:id<5.5?1.2:id<6.5?.50:.60;
   vec2 cell=vec2(mod(id,4.),1.-floor(id*.25)),w=vec2(.25,.5);
   vec2 s=st/scale;
   vec2 du=dFdx(s),dv=dFdy(s);
   float spread=max(length(du),length(dv));
   vec2 uv=(cell+mix(fract(s),vec2(.5),min(.72,.003+spread*1.9)))*w;
   float atten=1.-smoothstep(.18,.67,spread);
   vec2 a=du*w,b=dv*w;
   vec3 al=textureGrad(b3_base,uv,a,b).rgb;
   vec3 orm=textureGrad(b3_orm,uv,a,b).rgb;
   vec2 norm=textureGrad(b3_normal,uv,a,b).xy*2.-1.;
   vec3 ref=id<.5?vec3(.784,.776,.745):id<1.5?vec3(.462,.474,.491):id<2.5?vec3(.289,.107,.038):
      id<3.5?vec3(.352,.235,.162):id<4.5?vec3(.371,.342,.292):id<5.5?vec3(.694,.687,.644):
      id<6.5?vec3(.559,.527,.456):vec3(.694,.694,.638);
   vec3 rel=clamp(al/ref,vec3(.31),vec3(1.82));
   float amt=id<.5?1.1:id<1.5?.88:id<2.5?.71:id<3.5?.70:.78;
   tint*=max(vec3(.1),1.+amt*(rel-1.)*atten);
   rough=mix(rough,orm.g,.56*atten);
   metal=mix(metal,orm.b,.38*atten);
   occ=mix(1.,orm.r,atten);
   vec3 x=dFdx(p),y=dFdy(p);
   vec3 tx=cross(y,n)*du.x+cross(n,x)*dv.x;
   vec3 ty=cross(y,n)*du.y+cross(n,x)*dv.y;
   float k=inversesqrt(max(1.e-14,max(dot(tx,tx),dot(ty,ty))));
   float power=id<.5?1.35:id<1.5?2.:id<2.5?2.45:id<3.5?.68:id<4.5?.94:id<5.5?1.22:.95;
   n=normalize(n+power*atten*k*(tx*norm.r+ty*norm.g));
 }
 // The stationary lamps and daylight have independent gains. Neither emits
 // from the doors; a passing gate's LED colour comes from its live instance.
 vec3 bounce3(vec3 field,float up,float side,float occlusion){
   float floorLight=clamp(.28+field.r*1.10,.40,1.38);
   float ceilingLight=clamp(.32+field.b*1.06,.54,1.38);
   float diff=mix(floorLight,ceilingLight,smoothstep(.4,3.4,up));
   float sunlight=.14+.29*side;
   vec3 exterior=vec3(.85,.96,1.12)*(sunlight*b3Day);
   vec3 interior=vec3(1.04,.996,.92)*((1.-sunlight)*b3Lamp)*diff;
   float shadow=mix(1.,field.g,occlusion*(1.-smoothstep(.025,.38,up)));
   return (.065+.935*(exterior+interior))*mix(.155,1.,shadow*shadow);
 }
`;
