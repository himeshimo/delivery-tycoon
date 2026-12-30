function riverDetail(g,x,z,a,lod){
 if(lod===2)return;
 let U=local(g,x,z,a-pi*.5);
 for(let i=-1;i<2;i++){
  let j=i*3.9,t=rnd()*1.5;
  U.line(j-2.3,t,j+2.3,t+.15,1.55+rnd()*2.45,-.031,pick([0xb3ac96,0xb4ac8c,0x999c78,0xa7a995]))
 }
 if(!lod){
  for(let j=-4;j<6;j++){
   let v=rnd()*1.7+1.34;
   U.box(j,.05,v,rnd()*.67+.21,rnd()*.33+.05,rnd()*.5+.3,pick([0x98988e,0x8a8a84,0x94967f]))
  }
 }
 if(rnd()<.48){
  let [X,Z]=U.point(rnd()*11,4.8+rnd()*9);
  if(!overRoad(X,Z,2))tree(g,X,Z,3+rnd()*6,lod)
 }
}
function groundMaterial(map){
 let m=new T.MeshLambertMaterial({map});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 metres;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n metres=position.xz;');
  s.uniforms.grainTex={value:weather12};s.fragmentShader='uniform sampler2D grainTex; varying vec2 metres;\n'+s.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  if(metres.y>137.8 && metres.y<175.8 && abs(metres.x - (200.0+0.044*(metres.y-138.4)-0.54*max(0.0,metres.y-160.2))) < 5.14) discard;
  vec2 cell = floor(metres*6.0);
  float g=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
  if(diffuseColor.b>diffuseColor.r*1.95){
   float r=sin(metres.x*1.54+sin(metres.y*7.1))+sin(metres.y*3.3+cos(metres.x*1.86));
   float s=smoothstep(1.57,2.,r);
   diffuseColor.rgb=diffuseColor.rgb*vec3(.85,.93,.99)*(1.+r*.036)+vec3(.25,.35,.35)*s*(.08+g*.23);
  }else{
   vec4 grain=texture2D(grainTex,metres*.28);
   diffuseColor.rgb*=.97+.41*(grain.a-.5)+.36*(grain.b-.5)+.22*(texture2D(grainTex,metres*.032).b-.5);
  }
  `)
 };
 occlude12(m,true);
 if(typeof railShade12==="function")railShade12(m,true);
 return m
}
function streets(g,area){
 if(area===1){
 let L=local(g,3024,351.7,-.097);
 for(let u of [-43,-29,-11,12,33,45]){
  let x=u+1.5;
  for(let j=0;j<6;j++)L.box(x+.3*j,.92,-8.1,.25,.26,.5,pick([0xf8cf57,0xd36646,0xf4e7a4]));
  L.box(u,1.01,-4.6,.079,2.02,.08,metal);
  for(let j=0;j<3;j++)L.box(u,1.33+j*.22,-4.6,.09,.11,.105,j%2?ivory:0xe1813e)
 }
 for(let i of [-49,-19,16,31]){
  L.line(i,-3.45,i+11,-3.45,.34,.097,0xbcbcba);
  L.box(i+.45,.152,-3.46,.79,.055,.32,0x504d47);
  for(let k=0;k<7;k++)L.box(i+.11+k*.11,.185,-3.46,.046,.01,.3,metal)
 }
 for(let [x,z] of [[2981,366],[3048,360],[3063,361.5],[2968,340]]){
  if(!overRoad(x,z,2.4))g.car(x,z,-.097)
 }
 }
}
function additionalLots(g){
 for(let [x,z,a,n,occ] of [[3511,133,-.09,7,.34],[3537,132,-.09,8,.32],[3463,215,-.09,8,.44]]){
  let F=local(g,x,z,a);F.line(-1,2,n*2.61+1,2,6.8,.034,0x929392);parkingRow(g,x,z,a,n,occ)
 }
}
function streetNode(g,x,z,a,i){
 let U=local(g,x,z,a);
 U.box(0,2.84,0,.123,5.72,.13,metal);
 U.box(0,5.59,-1.09,.13,.12,2.33,metal);
 U.box(0,5.06,-2.23,.17,1.02,.13,0x99261e);
 for(let k=0;k<3;k++)U.box(0,5.2-k*.29,-2.23,.175,.14,.149,k===1?0xd34737:ivory);
 U.box(0,4.51,-2.23,.18,.28,.29,0xc63626)
}
