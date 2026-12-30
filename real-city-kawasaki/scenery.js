'use strict';
// Rendering aids, in metres. No decorative geometry is added to the source data.
const Scenery=(()=>{
 const T=THREE, {sin,cos,hypot,min,max,ceil,floor,PI}=Math;
 function sky(scene){
  const shade={value:0};
  const dome=new T.Mesh(new T.SphereGeometry(4800,32,16),new T.ShaderMaterial({
   uniforms:{shade},depthWrite:false,side:T.BackSide,
   vertexShader:`varying vec3 direction;
    void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float shade;
    float hash2(vec2 a){return fract(sin(dot(a,vec2(27.62,321.42)))*4171.05);}
    float haze(vec2 a){
     vec2 i=floor(a),t=fract(a);t=t*t*(3.-2.*t);
     return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),t.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),t.x),t.y);
    }
    varying vec3 direction;
    void main(){
     vec3 ray=normalize(direction);
     float t=smoothstep(-0.09,0.65,ray.y);
     vec3 day=mix(vec3(.8,.87,.96),vec3(.153,.434,.85),sqrt(t));
     vec3 night=mix(vec3(.025,.059,.14),vec3(.003,.005,.025),sqrt(t));
     float glow=max(dot(ray,normalize(vec3(-.8,.56,-.45))),0.);
     day+=vec3(.36,.28,.22)*pow(glow,9.);
     vec2 h=ray.xz/max(ray.y+.035,.03)*2.1;
     float n=haze(h)*.56+haze(h*2.1)*.24+haze(h*4.9)*.14+haze(h*12.7)*.06;
     day=mix(day,vec3(.96,.965,1.),.63*smoothstep(.52,.81,n)*smoothstep(.0,.26,ray.y));
     vec3 color=mix(day,night,shade);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
    }`
  }));
  dome.renderOrder=-100;scene.add(dome);
  return (cam,night)=>{shade.value=night?1:0;dome.position.copy(cam.position)}
 }
 // One locally drawn, transparent atlas. Rows are uses, columns are variants;
 // the margins protect neighbouring bays when mip levels are selected at oblique views.
 function facadeMap(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d');
  const box=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
  const disk=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()};
  function gradient(x,y,w,h,colors,horiz=false){
   const g=c.createLinearGradient(x,y,horiz?x+w:x,horiz?y:y+h);
   colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
   box(x,y,w,h,g)
  }
  const dark='#34383a',light='#cecac1',ink='#24292b';
  const shadow=(x,y,w,h,d=15)=>gradient(x,y,w,h+d,['#15171980','#11131235','#11131200']);
  for(let kind=0;kind<8;kind++)for(let v=0;v<8;v++){
   c.save();c.translate(v*256,kind*256);c.beginPath();c.rect(3,3,250,250);c.clip();
   const trim=['#685f56','#393e41','#6d7375','#bcbcb5','#555153','#514e4c','#565558','#c3c3bf'][v];
   const accent=['#36576b','#367474','#9c4529','#685340','#676862','#a59470','#2d523a','#b4613a'][v];
   function glass(x,y,w,h,count=2,blind=false){
    shadow(x-3,y,w+6,h);
    // A little rain streaking below each corner of the sill.
    for(let j of [x-1,x+w-3])gradient(j,y+h,5,10+(v*7)%24,['#44382d36','#44382d00']);
    box(x-3,y-2,w+6,h+5,ink);box(x-1,y,w+2,h,trim);
    const step=(w-4)/count;
    for(let i=0;i<count;i++){
     let a=x+2+i*step,b=step-3;
     gradient(a,y+3,b,h-6,[v%2?'#7999af':'#7496a8','#425d70','#34444e','#22333e']);
     gradient(a,y+3,b,h*.27,['#1d252c9f','#1c242700']);
     if(blind){
      if(v%3===0)for(let j=0;j<h*.65;j+=4)box(a,y+5+j,b,2,'#ccc9bf92');
      else{
       let l=v%2===0?b*.81:b*.39;
       const offset=a+(i===0?0:b-l);
       gradient(offset,y+4,l,h-9,['#9babb6','#b0bbbe','#889aa4','#97a8af'],true);
       for(let j=0;j<l;j+=7)box(offset+j,y+4,2,h-9,'#ffffff29')
      }
     }else if(i%2===1)box(a,y+3,b,h-6,'#19202234');
     box(a,y+3,1,h-6,'#b0c0c475');
     if(i)box(a-3,y+2,1,h-4,'#f0f1e888')
    }
    box(x,y+h-4,w,2,'#121a1c');box(x-4,y+h+1,w+8,3,trim);box(x-4,y+h,w+8,1,light)
   }
   function hood(y,w){
    shadow(128-w/2,y,w,4,18);box(128-w/2,y-1,w,4,dark);box(128-w/2,y-3,w,2,light)
   }
   function vent(x,y){
    shadow(x-11,y-2,23,7,9);box(x-10,y-9,19,12,dark);
    gradient(x-10,y-10,19,10,['#e9e4db','#747474']);box(x-10,y+1,19,2,ink)
   }
   function shutter(x,y,w,h){
    box(x-5,y-2,w+10,h+3,dark);
    gradient(x,y,w,h,[v%2?'#848585':'#77726c','#cecac1','#aaa8a3']);
    for(let j=2;j<h-2;j+=6){box(x,y+j,w,1,'#26231f72');box(x,y+j+1,w,1,'#ffffff89')}
    box(x,y+h-6,w,5,'#56514d');box(x+w*.46,y+h-11,w*.08,4,'#545550')
   }
   if(kind===0||kind===1){
    const w=kind===1?187:147-(v%3)*9,h=kind===1?158:101+(v%2)*14,y=58;
    glass(128-w/2,y,w,h,2,v>=3);
    if(v%3===2)shutter(128-w/2,y,w,h*.33);
    if(kind===0||v%2)hood(45,w+22);
    if(kind===0&&v<3){
     for(let x=48;x<211;x+=11)box(x,y+74,2,44,trim);
     box(45,y+73,167,3,dark);box(45,y+116,167,3,dark);box(45,y+72,167,1,light)
    }
    if(kind===1){box(36,y+h-29,w,3,trim);vent(228,38)}
   }else if(kind===2){
    const w=80+(v%2)*17,x=128-w/2;
    shadow(x-5,56,w+12,187);
    box(x-7,54,w+14,194,dark);box(x,61,w,182,ink);
    gradient(x+2,63,w-4,178,[v<3?'#674938':'#303437',v<3?'#986e4a':'#645f58']);
    for(let j=5;j<w-2;j+=v%2?14:8)box(x+j,63,1,178,'#100d0b6a');
    if(v%3)glass(x+w-21,72,12,153,1);
    box(x+6,125,5,48,'#302a28');box(x+6,125,3,45,light);
    box(x-34,112,17,25,dark);box(x-32,114,13,9,ink);disk(x-25,130,2,'#e0cf9d');
    box(x-45,143,30,19,trim);box(x-43,146,26,4,ink);
    box(x-19,244,w+38,5,'#86827f');hood(50,w+45)
   }else if(kind===3){
    glass(14,50,228,182,3);
    box(14,77,229,5,dark);box(14,141,229,7,'#d0d2ce95');box(14,212,229,20,trim);
    for(let j=0;j<3;j++){box(25+j*75,66,49,3,'#f5eccebd');box(21+j*75,199,53,5,'#25343d')}
    if(v%3===0)box(82,120,4,53,light);
    else for(let j=0;j<2;j++)box(22+j*157,103,48,32,j?accent:'#d3c794');
    gradient(4,22,248,31,[accent,accent,dark]);box(4,47,248,2,light);shadow(5,50,246,5);
    box(12,234,232,13,'#6b6a63')
   }else if(kind===4){
    glass(11,39,234,170,3,v>4);
    box(11,72,234,4,trim);box(11,182,234,3,trim);box(9,210,238,7,dark);
    if(v%2===0)box(7,19,242,4,trim)
   }else if(kind===5){
    shutter(22,57,212,187);hood(48,234);
    if(v%4===2)box(33,68,21,10,'#c16d41')
   }else if(kind===6){
    // Service side with a small bathroom window and strapped refrigerant line.
    if(v!==0)glass(39,57,96,61,2,v%2===1);
    vent(203,55);box(193,114,6,101,dark);box(193,114,4,101,light);
    box(157,210,39,6,trim);box(157,210,39,4,light);
    for(let y=129;y<205;y+=45)box(191,y,9,3,trim);
    shadow(87,178,84,49);box(87,180,78,51,'#565750');box(86,177,77,50,'#d4d1be');
    box(84,229,84,3,'#514f49');box(89,232,6,12,trim);box(149,232,6,12,trim);
    disk(112,202,23,'#9d9c91');disk(112,202,21,dark);disk(112,202,8,'#84857a');
    for(let j=-20;j<=20;j+=3){let h=Math.sqrt(420-j*j);box(112+j,202-h,1,2*h,'#bfbfb5')}
    box(138,178,1,48,'#988');box(143,183,14,4,accent);
    box(91,228,17,7,trim);box(140,228,17,7,trim)
   }else{
    if(v%4!==0){
     const w=v<4?59:115;
     glass(128-w/2,59,w,v===5?97:52+(v%2)*19,v<4?1:2,true);
     if(v<4)for(let j=106;j<158;j+=11)box(j,55,2,79,dark)
    }
    if(v<5)vent(203,38)
   }
   c.restore()
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  return map
 }
 function buildings(){
  const uniforms={nightLight:{value:0},detailLevel:{value:1},cutDistance:{value:0},wallSampler:{value:facadeMap()}};
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='attribute vec4 form;varying vec4 faceForm;varying vec2 facade;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacade=uv;faceForm=form;');
   shader.fragmentShader=`uniform float nightLight, detailLevel, cutDistance;
    uniform sampler2D wallSampler;
    varying vec2 facade;varying vec4 faceForm;
    float crease(float u,float w,float footprint){
     return (1.-smoothstep(w,w+footprint,abs(fract(u)-.5)))*(1.-smoothstep(.16,.62,footprint));
    }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(cutDistance>0.0 && vViewPosition.z<cutDistance && length(vViewPosition.xy)<vViewPosition.z*.134+1.1)discard;
     vec2 f=fract(facade),bay=floor(facade),dx=dFdx(facade),dy=dFdy(facade),fw=abs(dx)+abs(dy);
     float level=floor(faceForm.x+.5),id=floor(faceForm.y+.5),side=floor(faceForm.z+.5);
     float clarity=(1.-smoothstep(90.,290.,vViewPosition.z))*detailLevel;
     if(side<-.5&&side>-2.5){
       vec2 density=side>-1.5?vec2(.39,.48):vec2(3.7,3.13);
       float thickness=side> -1.5?.006:.031;
       float row=crease(facade.y*density.y,thickness,fw.y*density.y);
       // Interlocking slate courses are keyed to the actual ridge direction in metres.
       float relief=fract(facade.y*density.y);
       if(side< -1.5){
        float ridge=smoothstep(.31,.43,relief)-smoothstep(.44,.51,relief);
        diffuseColor.rgb*=1.+clarity*(ridge*.23-.12*relief)*(1.-smoothstep(.075,.29,fw.y*density.y));
       }
       float offset=side< -1.5?floor(facade.y*density.y)*.5:0.;
       float seam=crease(facade.x*density.x+offset,.75*thickness,fw.x*density.x);
       diffuseColor.rgb*=1.-clarity*(side> -1.5?.086:.231)*(row+.72*seam);
     }else if(side>-.5&&detailLevel>.5){
       bool reserved=side==4.;
       bool shop=(level==3.||level==5.)&&bay.y==0.&&side>=1.;
       bool apt=level==1.||level==2.||level==3.;
       bool door=side==2.&&bay.x==0.&&bay.y==0.&&!shop;
       bool office=level==4.;
       bool house=level==0.||level==8.;
       // Stable per-bay choices, with aligned columns through apartment storeys.
       float stack=mod(id*7.+bay.x*13.+side*5.,23.);
       float noise=mod(stack*3.+bay.y*11.+id*3.,19.)/19.;
       float kind=0.;
       if(shop)kind=stack==1.?5.:3.;
       else if(level==7.)kind=side>=1.&&bay.y==0.?5.:7.;
       else if(door)kind=2.;
       else if(office||level==5.||level==6.)kind=4.;
       else if(side<1.||house&&side<2.&&stack<12.)kind=bay.y==0.&&stack<6.?6.:7.;
       else if(apt&&bay.y>=1.)kind=1.;
       else if((house||apt)&&bay.y==0.&&stack<4.)kind=side==2.&&house&&bay.x==1.?5.:6.;
       float variant=mod(id+floor(noise*8.),8.);
       if(kind==3.||kind==5.)variant=mod(id,8.);
       vec2 uv=(vec2(variant,7.-kind)+.016+f*.968)*.125;
       #if __VERSION__ >= 300
        vec4 bayColor=textureGrad(wallSampler,uv,dx*.121,dy*.121);
       #else
        vec4 bayColor=texture2D(wallSampler,uv);
       #endif
       vec3 base=diffuseColor.rgb;
       float jointY=apt?26.:14.,jointX=apt?13.:3.;
       float horizontal=crease(f.y*jointY,.015,fw.y*jointY);
       float vertical=crease(f.x*jointX+floor(f.y*jointY)*.5,.017,fw.x*jointX);
       float rim=1.-smoothstep(.014,.026+fw.y,1.-f.y);
       base*=1.-clarity*(rim*(office?.39:.18)+horizontal*.16+vertical*(apt?.095:.06));
       if(apt&&bay.y>=1.)base*=.65+.35*smoothstep(.02,.31,1.-f.y);
       if(house&&bay.y==0.&&mod(id,4.)<1.)base*=vec3(.59,.57,.53);
       if(house&&mod(id,5.)==3.&&bay.x==0.&&side==2.)base*=vec3(.55,.48,.44);
       if(apt&&mod(id,6.)==1.&&side==2.&&bay.x==0.)base*=.76;
       base*=.73+.27*smoothstep(.01,.44,facade.y);
       if(shop&&f.y>.78)base*=.72;
       if(facade.y<.074){
        base=mix(base,vec3(.241,.237,.224),.72);
        base*=.5+.5*smoothstep(-.32,.082,facade.y);
       }
       if(facade.y>faceForm.w-.057)base*=.52;
       float mask=1.-smoothstep(.074,.26,max(fw.x,fw.y));
       if(facade.y<0.||reserved&&bay.y==0.)mask=0.;
       float glass=smoothstep(.012,.056,bayColor.b-bayColor.r);
       vec3 surfaceTint=bayColor.rgb*(.78+.28*noise);
       vec3 eyeRay=normalize(vViewPosition);
       float edgeGlint=1.-abs(dot(normalize(vNormal),eyeRay));
       float reflectedSky=smoothstep(-.18,.44,-eyeRay.y);
       surfaceTint+=mix(vec3(.016,.019,.021),vec3(.088,.146,.195),.55*reflectedSky+.45*edgeGlint)*glass*(1.-nightLight);
       diffuseColor.rgb=mix(base,surfaceTint,mask*bayColor.a);
       float lit=step(shop?.15:.64,noise)*nightLight*mask*glass*bayColor.a;
       totalEmissiveRadiance+=lit*mix(vec3(.89,.52,.21),vec3(.57,.66,.62),step(.86,noise));
     }
    `);
  };
  return {material,uniforms}
 }
 // Stylised forest cover sampled exclusively on mapped green ground.
 function forest(ctx,dim,H,scene,edge=()=>1024){
  const wide=ctx.canvas.width;
  let seed=76049;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const raster=ctx.getImageData(0,0,wide,dim).data, items=[];
  for(let x0=-1022;x0<(wide/dim*2048-1027);x0+=9)for(let y0=-1022;y0<1021;y0+=9){
   const x=x0+(rand()-.5)*6,y=y0+(rand()-.5)*6;
   if(x>edge(y))continue;
    let k=4*(floor((1024-y)*dim/2048)*wide+floor((1024+x)*dim/2048));
   if(raster[k]!==138||raster[k+1]!==185||raster[k+2]!==122||rand()<.16)continue;
   let r=1.5+rand()*2.8;items.push([x,H(x,y),-y,r,rand()])
  }
  if(!items.length)return null;
  if(window.UrbanGrove)return UrbanGrove.make(T,scene,items);
  const group=new T.Group(),dummy=new T.Object3D(),color=new T.Color();
  const parts=[[new T.DodecahedronGeometry(1),false],[new T.CylinderGeometry(.21,.36,1,5),true]];
  for(const [geometry,trunk] of parts){
   let m=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({flatShading:true}),items.length);
   items.forEach(([x,h,z,r,t],i)=>{
    dummy.position.set(x,h+(trunk ? .45 : 1.45)*r,z);dummy.rotation.y=2*PI*t;
    if(trunk)dummy.scale.set(1,r*1.7,1);
    else dummy.scale.set(r,r*(.92+t*.56),r*.98);
    dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
    if(trunk)color.set(0x765948);
    else color.setHSL(.229+.165*t,.33+.11*t,.30+rand()*.20);
    m.setColorAt(i,color);
   });
   m.castShadow=m.receiveShadow=true;group.add(m)
  }
  scene.add(group);return group
 }
 function van(){
  const group=new T.Group(),body=new T.Group();group.add(body);
  const box=(x,y,z,w,h,l,c,lit=false)=>{
   const m=new T.Mesh(new T.BoxGeometry(w,h,l),lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.12}));
   m.position.set(x,y,z);m.castShadow=!lit;body.add(m);return m
  };
  const blue=0x14384e,glass=0x355b70,orange=0xff601d;
  box(0,.57,0,1.75,.46,4.28,blue);box(0,.88,-1.39,1.87,.73,1.58,orange);
  box(0,1.55,-1.29,1.77,.73,1.26,glass);box(0,1.98,-1.29,1.91,.15,1.43,orange);
  box(0,1.5,.80,2,1.97,2.82,0xfff5de);
  box(0,2.49,.80,2.03,.12,2.86,orange);box(0,1,.81,2.03,.24,2.84,orange);
  box(0,1.51,2.215,.036,1.9,.04,blue);box(0,.47,2.19,1.94,.18,.19,blue);
  for(let i of [-1,1]){
   box(i*.65,.85,-2.2,.42,.22,.05,0xfff8bc,true);box(i*.82,.70,2.24,.23,.13,.06,0xff3015,true);
   box(i*.88,1.57,-1.92,.08,.79,.08,orange);
   box(i*1.04,1.51,-1.63,.18,.30,.16,blue);
   for(let z of [-1.41,1.47]){
    let wheel=new T.Mesh(new T.CylinderGeometry(.38,.38,.29,14),new T.MeshLambertMaterial({color:0x263245}));
    wheel.rotation.z=PI/2;wheel.position.set(i*.88,.4,z);body.add(wheel);
    let hub=new T.Mesh(new T.CylinderGeometry(.19,.19,.31,12),new T.MeshLambertMaterial({color:0xc3d1db}));
    hub.rotation.z=PI/2;hub.position.copy(wheel.position);body.add(hub)
   }
   for(let k=0;k<3;k++)box(i*1.01,1.69,.51+k*.4,.035,.57,.22,orange).rotation.x=.37
  }
  for(let k=0;k<3;k++)box(0,2.565,.33+.41*k,1.06,.035,.20,0xffffff).rotation.y=-.30;
  const circle=new T.Mesh(new T.RingGeometry(2.74,2.97,48),new T.MeshBasicMaterial({color:0xff691d,side:T.DoubleSide}));
  circle.rotation.x=-PI/2;circle.position.y=.16;body.add(circle);
  return group
 }
 // A clipped lane follows the measured DEM at the same resolution as the ground.
 function routeMesh(road,H){
  const v=[],idx=[],dist=[];
  let d=0;
  for(let i=2;i<road.length;i+=2){
   let X=road[i-2],Y=road[i-1],dx=road[i]-X,dy=road[i+1]-Y,len=hypot(dx,dy);
   if(!len)continue;
   let n=ceil(len/1.25);
   for(let j=0;j<=n;j++){
    let x=X+dx*j/n,y=Y+dy*j/n,k=v.length/3;
    for(let side of [-.43,.43]){
     let a=x+side*dy/len,b=y-side*dx/len;
     v.push(a,H(a,b)+.12,-b);dist.push(d+len*j/n)
    }
    if(k)idx.push(k-2,k-1,k,k,k-1,k+1)
   }
   d+=len
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('travel',new T.Float32BufferAttribute(dist,1));g.setIndex(idx);
  const m=new T.ShaderMaterial({uniforms:{passed:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:'attribute float travel;varying float along;void main(){along=travel;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float passed;varying float along;void main(){gl_FragColor=vec4(along<passed?vec3(.1,.76,.73):vec3(1.,.48,.08),.82);}'});
  return new T.Mesh(g,m)
 }
 return {sky,buildings,forest,van,routeMesh}
})();
