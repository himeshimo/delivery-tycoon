/* Offline analytical sky. PMREM convolves the same lighting field at different roughnesses.
   The near-horizon bands approximate buildings and platform canopies in the reflection probe. */
'use strict';
window.TransitLighting=function(renderer,scene){
 const T=THREE,probe=new T.PMREMGenerator(renderer),targets=new Map();
 const geometry=new T.SphereGeometry(1,40,20);
 const skyMaterial=new T.ShaderMaterial({
  uniforms:{night:{value:0},reflection:{value:0}},
  depthWrite:false,depthTest:false,side:T.BackSide,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }`,
  fragmentShader:`
   uniform float night,reflection;
   varying vec3 ray;
   float band(float a,float b,float x,float softness){
    return smoothstep(a-softness,a,x)*(1.-smoothstep(b,b+softness,x));
   }
   void main(){
    vec3 d=normalize(ray);
    float az=atan(d.z,d.x), y=d.y;
    vec3 horizon=mix(vec3(.80,.89,.99),vec3(.056,.083,.13),night);
    vec3 zenith=mix(vec3(.16,.36,.64),vec3(.005,.014,.037),night);
    vec3 light=horizon*mix(1.25,.65,night);
    vec3 col=mix(light,zenith,pow(clamp(y,0.,1.),.48));
    float clouds=sin(az*3.+y*10.)*.10+sin(az*7.-y*15.)*.07;
    col+=vec3(.23,.20,.17)*band(.14,.33,y+clouds,.10)*(1.-night);
    float facing=max(dot(d,normalize(vec3(-.65,.55,-.49))),0.);
    col+=vec3(1.,.83,.60)*(pow(facing,21.)*.47+pow(facing,560.)*2.2)*(1.-night);
    if(reflection>.5){
     float skyline=.014+.055*pow(.5+.5*sin(az*9.),3.)+.019*sin(az*17.);
     vec3 ground=mix(vec3(.095,.108,.085),vec3(.008,.012,.018),night);
     col=mix(ground,col,smoothstep(skyline-.012,skyline+.012,y));
     float wall=band(-.11,.04,y,.013)*band(-2.5,-.65,az,.04);
     col=mix(col,mix(vec3(.64,.70,.71),vec3(.11,.12,.14),night),wall*.9);
     float canopy=band(.085,.185,y,.012)*band(.25,2.40,az,.06);
     col=mix(col,vec3(.10,.13,.15)*(1.-.8*night),canopy);
     float strip=band(.06,.085,y,.008)*band(.20,2.4,az,.04);
     col+=vec3(1.5,1.40,1.23)*strip*(.8+night);
     float windows=band(.008,.04,y,.008)*smoothstep(.20,.32,sin(az*38.))*band(-2.6,-.58,az,.03);
     col+=windows*mix(vec3(.18),vec3(1.6,1.1,.62),night);
    }
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const sky=new T.Mesh(geometry,skyMaterial);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
 const probeScene=new T.Scene(),probeMaterial=skyMaterial.clone(),probeSky=new T.Mesh(geometry,probeMaterial);
 probeSky.frustumCulled=false;probeScene.add(probeSky);probeMaterial.uniforms.reflection.value=1;
 function apply(night){
  const index=Number(night);
  skyMaterial.uniforms.night.value=index;
  if(!targets.has(index)){probeMaterial.uniforms.night.value=index;targets.set(index,probe.fromScene(probeScene,0,.1,500))}
  scene.environment=targets.get(index).texture
 }
 apply(false);return {apply}
};
