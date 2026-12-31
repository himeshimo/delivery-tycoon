'use strict';
// REAL CITY Kawasaki 0.2.4. Authored textures only. See docs/blocks24.md.
// Sash / aux depth packing and separable AO adapted from Himeyama/nambu-simulator
// app/facades.js, tile priority/lifetime from app/city.js, under development permission.
window.UrbanBlocks=(()=>{
 const {min,max,hypot,floor,abs}=Math;
 const size=64,cellKey=(i,j)=>i*65536+j;
 function texture(T,buf,n){
  const t=new T.DataTexture(buf,n,n); t.wrapS=t.wrapT=T.RepeatWrapping;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t
 }
 // Depth in millimetres. One cell uses 128px, matching the 256px colour atlas
 // prepared by Scenery. Sash sizes include the colour atlas gutters.
 function relief(T){
  const n=1024,w=128,data=new Uint8Array(n*n*4);
  for(let kind=0;kind<8;kind++)for(let v=0;v<8;v++){
   const put=(depth,x,y,dx,dy,glass=0,metal=0)=>{
    for(let t=max(0,Math.round(y));t<min(w,Math.round(y+dy));t++){
     let a=4*((n-1-t-kind*w)*n+v*w+max(0,Math.round(x)));
     for(let b=a+4*max(0,min(w,Math.round(x+dx))-max(0,Math.round(x)));a<b;a+=4){
      data[a]=depth;data[a+1]=glass;data[a+2]=metal
     }
    }
   };
   // Each half slides on its own track behind the frame.
   function sash(x,y,l,h,panes=2){
    put(14,x-1.5,y-1,l+3,h+3,0,190);
    const width=(l-2)/panes;
    for(let j=0;j<panes;j++){
     const back=91+(j%2)*26,at=x+1+j*width;
     put(back-20,at-.5,y+.6,width,h-1,0,145);
     put(back,at+.3,y+1.5,width-1.9,h-3.4,255)
    }
    put(1,x-2,y+h,l+4,2,0,211)
   }
   put(46,0,0,128,128);
   if(kind===0){
    const l=(147-v%3*9)*.5,h=(101+v%2*14)*.5;
    sash(64-l*.5,29,l,h);
    if(v%3===2)put(27,64-l*.5,29,l,h*.33,0,150)
   }else if(kind===1)sash(17.25,29,93.5,79);
   else if(kind===2){
    const l=40+8.5*(v%2);put(29,61-l/2,27,l+7,97,0,156);put(102,64-l/2,30,l,92);
    if(v%3)sash(64+l/2-10.5,36,6,76.5,1)
   }else if(kind===3){sash(7,25,114,91,3);put(12,2,11,124,16,0,126)}
   else if(kind===4)sash(5.5,19.5,117,85,3);
   else if(kind===5){put(19,9,27,110,96,0,99);put(68,11,28.5,106,93.5,0,191)}
   else if(kind===6){if(v!==0)sash(19.5,28.5,48,30.5);put(2,42,88,40,27,0,99)}
   else if(v%4){const l=v<4?29.5:57.5;sash(64-l/2,29.5,l,v===5?48.5:26+v%2*9.5,v<4?1:2)}
  }
  // Blur only recess depth. Mean minus local depth yields a narrow contact shadow.
  const tmp=new Float32Array(n*n);
  for(let axis=0;axis<2;axis++){
   const step=axis?n:1,stride=axis?1:n;
   for(let j=0;j<n;j++){
    let sum=0;
    const get=k=>axis?tmp[k]:data[4*k];
    for(let i=-10;i<=10;i++)sum+=get(j*stride+((i+n)%n)*step);
    for(let i=0;i<n;i++){
     const idx=j*stride+i*step;
     if(!axis)tmp[idx]=sum/21;
     else data[4*idx+3]=Math.round(255*max(.4,1.-max(0,data[4*idx]-sum/21)*.012));
     sum+=get(j*stride+((i+11)%n)*step)-get(j*stride+((i+n-10)%n)*step)
    }
   }
  }
  return texture(T,data,n)
 }
 // Deterministic wrap-around surface: tangent-space slopes, mineral pigment, oxidation.
 function surface(T){
  const n=256,pix=new Uint8Array(n*n*4),h=new Float32Array(n*n);let seed=7065;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let m=4;m<=n;m*=2){
   let a=Float32Array.from({length:m*m},rng);
   const at=(i,j)=>a[(i%m)+(j%m)*m];
   for(let i=0;i<n*n;i++){
    let u=(i%n)*m/n,v=floor(i/n)*m/n,x=floor(u),y=floor(v);u-=x;v-=y;
    h[i]+=(at(x,y)*(1-u)+at(x+1,y)*u)*(1-v)+(at(x,y+1)*(1-u)+at(x+1,y+1)*u)*v-.5
   }
  }
  const byte=x=>max(0,min(255,round(x))),round=Math.round;
  for(let i=0;i<n*n;i++){
   const x=i%n,j=i-x;
   pix[4*i]=byte(128+84*(h[j+(x+n-1)%n]-h[j+(x+1)%n]));
   pix[4*i+1]=byte(128+84*(h[(i+n*n-n)%(n*n)]-h[(i+n)%(n*n)]));
   pix[4*i+2]=byte(128+51*h[i]);pix[4*i+3]=rng()*255
  }
  return texture(T,pix,n)
 }

 const header=`
  varying vec2 metresPerBay;
  varying vec3 blockPoint;
  uniform sampler2D coat;
  uniform sampler2D offsetAtlas;
  float patternNoise(vec2 a){
   vec3 v=fract(vec3(a.xyx)*vec3(.1031,.0934,.1219));
   v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
  }
  // Half-width is a world fraction, fade the joints out at grazing incidence.
  float mortar(float t,float halfWidth,float footprint){
   float w=max(.0001,footprint);
   float gap=min(fract(t),1.-fract(t));
   return (1.-smoothstep(halfWidth-.43*w,halfWidth+.56*w,gap))*min(1.,2.5*halfWidth/w);
  }
  vec4 auxAt(vec2 uv,vec2 dx,vec2 dy){
   #if __VERSION__ >= 300
    return textureGrad(offsetAtlas,uv,dx*.121,dy*.121);
   #else
    return texture2D(offsetAtlas,uv);
   #endif
  }
  // Reduced four-step adaptation of CARVE for shallow sashes. Clip to one room.
  vec4 carveBay(inout vec2 uv,vec2 centre,vec2 rate,vec2 dx,vec2 dy){
   vec2 orig=uv;
   vec4 d=auxAt(uv,dx,dy);
   if(d.r<.205)return d;
   float travel=0.;
   for(int j=0;j<4;j++){
    vec2 q=orig+rate*travel;
    vec4 mark=auxAt(clamp(q,centre-.059,centre+.059),dx,dy);
    if(.255*mark.r-.046<=travel)break;
    travel+=.018;
   }
   uv=clamp(orig+rate*travel,centre-.059,centre+.059);
   return auxAt(uv,dx,dy);
  }
  // An inexpensive directional sky and notional opposite street for glass.
  // Not a second rendering pass or a mirror of surveyed buildings.
  vec3 glassScene(vec3 ray,vec3 normal,vec3 right,float room,float light){
   vec3 r=reflect(-ray,normal);
   float x=dot(r,right)/max(.17,dot(r,normal));
   float y=r.y/max(.17,dot(r,normal));
   float u=x*3.6+dot(blockPoint,right)*.084;
   float t=y*4.1+.18*blockPoint.y;
   float fl=floor(u);
   float high=patternNoise(vec2(fl,3.73))*3.1+.38;
   float silhouettes=1.-smoothstep(high-.018,high+.018,t);
   vec3 sky=mix(vec3(.81,.87,.94),vec3(.24,.46,.68),smoothstep(.13,1.,r.y));
   vec3 opposite=mix(vec3(.074,.086,.088),vec3(.39,.37,.336),patternNoise(vec2(fl,2.72)));
   vec2 cell=abs(fract(vec2(u*5.,t*1.84))-.5);
   opposite*=1.-.65*(1.-smoothstep(.26,.3,max(cell.x,cell.y)));
   opposite*=.22+.78*smoothstep(-.77,.68,t);
   vec3 outSky=mix(sky,opposite,silhouettes);
   float f=1.-clamp(dot(normal,ray),0.,1.);
   float fresnel=.095+.57*f*f*f;
   return outSky*(fresnel+.04*room)*light;
  }
 `;
 const surf=`
   float nearWeight=metresPerBay.x>0.?clarity:0.;
   vec2 physical=side<-.5?facade:facade*metresPerBay;
   vec2 pixel=fwidth(physical);
   vec2 dxM=dFdx(physical),dyM=dFdy(physical);
   vec3 normalBlock=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);
   vec3 bayView=normalize(cameraPosition-blockPoint);
   if(dot(normalBlock,bayView)<0.)normalBlock=-normalBlock;
   vec3 rightBlock=vec3(normalBlock.z,0.,-normalBlock.x)/max(.001,length(normalBlock.xz));
   vec2 frontRay=vec2(dot(bayView,rightBlock),bayView.y);
   vec2 stepBay=-frontRay/max(.25,dot(normalBlock,bayView))*.121/max(vec2(.6),metresPerBay);
   vec4 mineral=vec4(.5),stain=vec4(.5);
   if(nearWeight>.0){
    #if __VERSION__ >= 300
     mineral=textureGrad(coat,physical*.83,dxM*.83,dyM*.83);
     stain=textureGrad(coat,physical*vec2(.31,.057),dxM*vec2(.31,.057),dyM*vec2(.31,.057));
    #else
     mineral=texture2D(coat,physical*.83);stain=texture2D(coat,physical*vec2(.31,.057));
    #endif
   }
 `;
 const roof=`
   if(nearWeight>0.){
    float slope=step(side,-1.5);
    vec2 tiles=physical*mix(vec2(.48,.62),vec2(3.7,3.13),slope);
    float line=fract(tiles.y);
    float old=patternNoise(floor(tiles))-.5;
    float ridges=sin(tiles.x*6.2832)*.132*slope;
    float fade=1.-smoothstep(.051,.34,max(pixel.x,pixel.y));
    float age=(mineral.b-.5)*.265+(stain.b-.5)*.28+(mineral.a-.5)*.15;
    float lips=fade*slope*(smoothstep(.79,.978,line)*.19-.42*(1.-smoothstep(.04,.23,line)));
    diffuseColor.rgb*=1.+nearWeight*(age+lips+fade*(old*.158+ridges));
    float gleam=pow(max(0.,dot(normalBlock,normalize(vec3(-.48,.82,-.33)+bayView))),21.);
    totalEmissiveRadiance+=vec3(.045,.056,.071)*(1.-nightLight)*nearWeight*slope*gleam;
   }
 `;
 const facade=`
   if(nearWeight>0.){
    vec2 spacing=vec2(.455,.152); // fibre-cement siding
    bool fired=apt||(house&&mod(id,7.)<1.);
    bool castWall=office||level==6.||level==5.||house&&mod(id,8.)==3.;
    if(fired)spacing=mod(id,2.)<1.?vec2(.227,.072):vec2(.196,.1);
    if(castWall)spacing=vec2(1.8,.91);
    if(level==7.)spacing=vec2(.223,.62);
    vec2 grid=physical/spacing;
    if(fired)grid.x+=mod(floor(grid.y),2.)*.5;
    float jy=mortar(grid.y,.0023/spacing.y,pixel.y/spacing.y);
    float jx=mortar(grid.x,.0022/spacing.x,pixel.x/spacing.x);
    float lip=mortar(grid.y+.005/spacing.y,.0022/spacing.y,pixel.y/spacing.y);
    float age=patternNoise(floor(grid)+id)-.5;
    float decay=1.-smoothstep(.022,.255,max(pixel.x,pixel.y));
    float grain=(mineral.b-.5)*.136+(mineral.a-.5)*.12+(stain.b-.5)*.093;
    float joints=jy+(fired||castWall||level==7.?1.:.19)*jx;
    float shade=(fired?.28:.085)*age*decay;
    if(level==7.)shade+=.18*sin(6.283*grid.x)*(1.-smoothstep(.023,.126,pixel.x));
    float wet=1.-smoothstep(.08,.54+.41*stain.b,physical.y);
    float streak=(1.-smoothstep(.07,.26,stain.b))*(.36+.64*wet);
    float leak=.27*(1.-smoothstep(.015,.22,abs(mix(.24,.153,step(.5,kind))-abs(f.x-.5))));
    leak*=1.-smoothstep(.0,.26,f.y);
    vec3 weathered=base*(1.+grain+shade-joints*.367+lip*.16-wet*.26-streak*.16-leak*stain.b);
    weathered*=mix(vec3(1.),vec3(1.,.987,.965),wet);
    // Ambient occlusion under eaves, canopies and balcony slabs.
    float cap=1.-smoothstep(.0,.67,(faceForm.w-facade.y)*metresPerBay.y);
    weathered*=1.-.41*cap;
    if(apt&&bay.y>0.)weathered*=.72+.28*smoothstep(.0,.42,1.-f.y);
    base=mix(base,max(weathered,vec3(.003)),nearWeight);
   }
 `;
 const finish=`
    if(nearWeight>0.){
     float pane=mark.g*smoothstep(.01,.047,bayColor.b-bayColor.r);
     float metal=mark.b;
     vec3 reflected=glassScene(bayView,normalBlock,rightBlock,noise,1.-.94*nightLight);
     float morning=1.-nightLight;
     float shadow=1.-.34*smoothstep(.65,.97,f.y);
     float curtain=sin(physical.x*75.)*(1.-smoothstep(.012,.04,pixel.x));
     float blind=sin(physical.y*131.)*(1.-smoothstep(.009,.024,pixel.y));
     vec3 room=bayColor.rgb*(.24+.52*noise+.06*curtain+.021*blind)*shadow;
     vec3 frameColor=bayColor.rgb*(1.+.18*(mineral.b-.5));
     frameColor+=vec3(.024,.028,.032)*metal*(edgeGlint*edgeGlint);
     vec3 painted=mix(frameColor,room,pane);
     surfaceTint=mix(surfaceTint,painted*mark.a,nearWeight);
     totalEmissiveRadiance+=reflected*mask*bayColor.a*pane*nearWeight*mark.a;
     float glint=clamp(dot(normalBlock,normalize(bayView+vec3(-.48,.82,-.33))),0.,1.);
     totalEmissiveRadiance+=vec3(.13,.127,.11)*metal*pow(glint,48.)*mask*morning*nearWeight*bayColor.a;
    }
 `;
 function enhance(T,wall){
  const before=wall.onBeforeCompile;
  const offsets=relief(T),coating=surface(T);
  wall.customProgramCacheKey=()=>'kawasaki24-cut-bay';
  wall.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   shader.uniforms.offsetAtlas={value:offsets};shader.uniforms.coat={value:coating};
   shader.vertexShader='attribute vec2 baySize; varying vec2 metresPerBay;varying vec3 blockPoint;\n'+shader.vertexShader.replace('faceForm=form;','faceForm=form;metresPerBay=baySize;blockPoint=position;');
   shader.fragmentShader=header+shader.fragmentShader
    .replace('if(side<-.5&&side>-2.5)',surf+'if(side<-.5&&side>-2.5)')
    .replace('}else if(side>-.5',roof+'}else if(side>-.5')
    .replace('vec2 uv=(vec2(variant,7.-kind)+.016+f*.968)*.125;',`vec2 uv=(vec2(variant,7.-kind)+.016+f*.968)*.125;
     vec4 mark=vec4(1.);
     if(nearWeight>0.){
      float weight=1.-smoothstep(24.,54.,vViewPosition.z);
      if(weight>0.)mark=carveBay(uv,(vec2(variant,7.-kind)+.5)*.125,stepBay*weight,dx,dy);
      else mark=auxAt(uv,dx,dy);
     }`)
    .replace('float mask=1.-smoothstep(.074',facade+'float mask=1.-smoothstep(.074')
    .replace('diffuseColor.rgb=mix(base,surfaceTint',finish+'diffuseColor.rgb=mix(base,surfaceTint')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(nearWeight>0.){
       vec3 along=abs(normalBlock.y)>.8?vec3(1.,0.,0.):rightBlock;
       vec3 across=normalize(cross(normalBlock,along));
       vec3 perturb=(mineral.r-.5)*along+(mineral.g-.5)*across;
       normal=normalize(normal+nearWeight*.16*(mat3(viewMatrix)*perturb));
      }`);
  };
  return ()=>{offsets.dispose();coating.dispose();wall.onBeforeCompile=before}
 }

 // Details stay within the 0.64m clearance gate in Architecture.openTrim.
 // The first bay is reserved for the entrance where the base atlas has a door.
 function fittings(r,H,add){
  const {x,y,u,t,len,datum,storey,cols,floors,type,seed,eaves}=r,pitch=len/cols;
  if(storey<2.11||pitch<1.55)return;
  const trim=[0x454747,0xb7b7b0,0x55483e,0x6e716e,0xc6bfb5][seed%5];
  const steel=0xa5a7a4,white=0xd6d2c7,ink=0x292d30;
  const box=(a,z,w,h,d,c,offset=d*.46,mark=0)=>{
   if(z+h*.5>eaves+.002||a-w*.5<0||a+w*.5>len)return;
   add(x+u*a+t*offset,z,-y-t*a+u*offset,u,t,w,h,d,c,mark)
  };
  const home=type<=2||type===8,apt=type===1||type===2||type===3&&floors>3;
  if(home){
   const l=min(2.08,pitch*.824),z=datum+storey*.793;
   box(pitch/2,z-.07,l-.02,.027,.345,ink,.179);
   box(pitch/2,z+.065,l,.018,.352,steel,.179);
   box(pitch/2,z+.042,l,.085,.028,trim,.364);
   const jamb=pitch*.5-pitch*(40+8.5*((seed+floor(((seed*7+10)%23*3+seed*3)%19/19*8))%2))*.5/124;
   if(jamb>.32){
    box(jamb-.211,datum+1.283,.18,.31,.067,trim);
    box(jamb-.211,datum+1.342,.151,.086,.014,ink,.072);
    box(jamb-.211,datum+1.24,.033,.038,.013,steel,.073)
   }
   box(.104*len,eaves-.265,.15,.15,.118,trim,.056,2);
   for(let z=datum+.43;z<eaves-.184;z+=1.79)box(seed%2?len-.122:.122,z,.123,.051,.115,steel,.088);
  }
  if(apt){
   for(let i=1;i<min(floors,9);i++){
    let z=datum+storey*i;
    box(len*.5,z+.126,len*.927,.064,.073,0x706b66,.305);
    box(len*.5,z+1.033,len*.932,.026,.093,0xb1b6b6,.282);
    box(len*.5,z-.072,len*.925,.023,.382,ink,.173);
    for(let k=0;k<cols&&k<8;k++){
     let at=(k+.5)*pitch;
     if((k+seed)%3===0)box(at,z+.51,.047,.861,.043,trim,.325);
     if((k+i+seed)%4===0)box(at+.84,z+storey-.421,.171,.151,.116,white,.065,2)
    }
   }
  }
  for(let j=0;j<min(cols,12);j++){
   const at=(j+.5)*pitch;
   for(let i=0;i<min(floors,8);i++){
    const z=datum+storey*i;
    const stack=(seed*7+j*13+10)%23,variant=(seed+floor(((stack*3+i*11+seed*3)%19)*8/19))%8;
    if(type===4||type===6||type===5&&i>0){
     box(at,z+storey*.842,pitch-.01,.063,.096,trim);
     box(at,z+storey*.162,pitch*.97,.055,.118,steel);
     box(at+pitch*.466,z+storey*.502,.064,storey*.71,.113,steel);
     continue
    }
    if((type===3||type===5)&&i===0){
     box(at+pitch*.466,datum+storey*.43,.072,storey*.795,.085,steel);
     box(at,datum+storey*.084,pitch*.954,.064,.115,0x686463);
     continue
    }
    if((i===0&&j===0)||(type===7))continue;
    if(home&&i===0&&stack<4)continue;
    const large=(type===1||type===2||type===3)&&i>0;
    const wide=(large?187:147-variant%3*9)/248*pitch;
    const top=z+.786*storey,start=top-storey*(large?158:101+(variant%2)*14)/248;
    box(at,top+.015,wide+.104,.061,.086,trim);
    box(at,start-.031,wide+.108,.052,.117,steel);
    if(!large&&home){
     box(at-wide*.5,top-(top-start)*.5,.032,top-start,.063,trim);
     box(at+wide*.5,top-(top-start)*.5,.032,top-start,.063,trim);
     box(at,top+.15,wide+.231,.037,.211,trim)
    }
   }
  }
  // Condenser and insulated trunking. Keep all edges above terrain and inside the facade.
  if(cols<2||type===3||type===4||type===5||seed%5===1)return;
  const a=len-.728,corner=len-.254;
  const ground=max(...[-.47,0,.47].map(offset=>H(x+u*(a+offset)+t*.268,y+t*(a+offset)-u*.268)));
  const z=ground+.428;
  if(!Number.isFinite(z)||z+.35>=datum+.267*storey||ground<datum-1.3)return;
  for(const d of [-.281,.281])box(a+d,ground+.063,.09,.151,.336,0x868686,.219);
  box(a,z,.806,.568,.328,white,.237,1);
  box(a,z+.294,.836,.034,.348,0xe8e5dd,.237);
  box(a+.244,z+.148,.086,.024,.01,0x386579,.405);
  box(a+.402,z-.115,.158,.048,.055,steel,.172);
  box(corner,z+.419,.065,1.12,.064,white,.052);
  box(corner,z+.986,.099,.12,.084,0xbfbfb4,.055)
 }
 function componentMaterial(T){
  const m=new T.MeshStandardMaterial({roughness:.59,metalness:.16});
  m.customProgramCacheKey=()=>'rc24-vent-grille';
  m.onBeforeCompile=s=>{
   s.vertexShader='attribute float blockPiece; varying vec3 ventFace;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    ventFace=vec3(uv,normal.z>.8?blockPiece:0.);
   `);
   s.fragmentShader='varying vec3 ventFace;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=(ventFace.xy-.5);
    p.x*=1.418;
    p.x+=.184;
    float d=length(p);
    float ring=1.-smoothstep(.02,.145,fwidth(d));
    if(ventFace.z>1.5){
     diffuseColor.rgb*=mix(.52,.91,step(.5,fract(ventFace.y*7.)));
    }else if(ventFace.z>.5){
     if(d<.445){
      float grill=max(step(.70,fract(d*36.)),step(.77,fract(p.x*23.)));
      float propeller=.13*cos(atan(p.y,p.x)*5.+d*5.);
      float tint=d>.389?.74:d<.095?.34:.16+.44*grill+propeller;
      diffuseColor.rgb*=mix(.38,tint,ring);
     }else if(abs(p.x-.63)<.013) diffuseColor.rgb*=.61;
    }
   `)
  };
  return m
 }
 function create({T,scene,land,wallMat,custom,buildings}){
  const undo=wallMat?enhance(T,wallMat):null;
  const registry=new Map,seen=new WeakSet,live=new Map;
  const forbidden=new Set([...(custom||[])].filter(Boolean).map(b=>b[1]));
  const material=componentMaterial(T);
  const metrics={fronts:0,active:0,visible:0,parts:0,built:0,evictions:0,peakMs:0,queued:0};
  const register=r=>{
   if(seen.has(r.p)||forbidden.has(r.p)||globalThis.Storefronts?.skip?.has(r.p))return;
   seen.add(r.p);
   const x=floor((r.x+r.u*r.len*.5)/size),y=floor((r.y+r.t*r.len*.5)/size),k=cellKey(x,y);
   if(!registry.has(k))registry.set(k,{rows:[],x:(x+.5)*size,y:(y+.5)*size});
   registry.get(k).rows.push(r);metrics.fronts++;registry.grew=true;
   if(live.has(k))drop(k)
  };
  const matrix=new T.Matrix4,tint=new T.Color;
  function build(k,tile){
   const parts=[];
   for(const r of tile.rows)fittings(r,land.H,(...args)=>parts.push(args));
   const count=parts.length;
   const geometry=new T.BoxGeometry(),pieces=new T.InstancedBufferAttribute(new Float32Array(count),1);
   geometry.setAttribute('blockPiece',pieces);
   const mesh=new T.InstancedMesh(geometry,material,count);
   for(let i=0;i<count;i++){
    const [x,z,y,u,t,w,h,d,c,mark]=parts[i];
    matrix.set(u*w,0,t*d,x,0,h,0,z,-t*w,0,u*d,y,0,0,0,1);
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.set(c));
    pieces.setX(i,mark)
   }
   mesh.name='Facade relief '+k;
   mesh.receiveShadow=true;
   scene.add(mesh);live.set(k,mesh);
   metrics.built++;metrics.parts+=count
  }
  function drop(k){
   const o=live.get(k);
   metrics.parts-=o.count;metrics.evictions++;
   o.removeFromParent();o.dispose();o.geometry.dispose();live.delete(k)
  }
  let lastX=1e6,lastY=1e6,queue=[];
  function update(cam,{full,enabled}){
   const x=cam.position.x,y=-cam.position.z;
   if(!full||!enabled||cam.position.y-land.H(x,y)>168){
    for(const k of live.keys())drop(k);
    lastX=1e6;queue.length=0;metrics.queued=0;metrics.active=metrics.visible=0;return
   }
   // Adapted from city.js: nearest first, weaker drop criterion, time-limited work.
   // Descriptors stay indexed when a 512m base tile is re-created. No models retained.
   if(hypot(lastX-x,lastY-y)>3||registry.grew){
    registry.grew=false;lastX=x;lastY=y;
    const wanted=[],distance=p=>hypot(p.x-x,p.y-y);
    for(const [k,o] of live){
     const d=distance(registry.get(k));
     if(d>190)drop(k);else o.visible=d<142
    }
    const cx=floor(x/size),cy=floor(y/size);
    for(let i=cx-3;i<=cx+3;i++)for(let j=cy-3;j<=cy+3;j++){
     const k=cellKey(i,j),tile=registry.get(k);
     if(!tile||live.has(k))continue;
     const d=distance(tile);
     if(d<142)wanted.push({k,tile,d})
    }
    queue=wanted.sort((a,b)=>b.d-a.d)
   }
   const start=performance.now();
   let batch=0;
   while(queue.length&&batch<2){
    const {k,tile}=queue.pop();
    build(k,tile);batch++;
    const cost=performance.now()-start;
    metrics.peakMs=max(metrics.peakMs,cost);
    if(cost>1.4)break
   }
   metrics.active=live.size;metrics.visible=0;
   for(const o of live.values())if(o.visible)metrics.visible++;
   metrics.queued=queue.length
  }
  function dispose(){
   for(const k of live.keys())drop(k);
   material.dispose();undo?.();registry.clear();queue.length=0
  }
  return {register,update,dispose,stats:()=>({...metrics,indexed:registry.size})}
 }
 return {create,fittings}
})();
