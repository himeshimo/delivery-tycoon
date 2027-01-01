// Terminal fitting kit. Static Blender/glTF meshes and swept profiles share
// one shader and two short index lists. Local +Y up, +Z to curb, metres.
const TerminalKit=(()=>{
 const library=new Map(), batches=[];
 let opaque,glazing,texture,preview;
 const typed=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 // R,G tangent normals, B roughness variation, A cavity occlusion. Tile at
 // 24 cm on mouldings. Base colour, roughness and metallic come from glTF.
 function grain(){
   const edge=128,buf=new Uint8Array(edge*edge*4);
   let seed=449;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
   for(let y=0,i=0;y<edge;y++)for(let x=0;x<edge;x++){
     const knot=rand(),weave=((x+y)%4<2?1:-1);
     buf[i++]=127+weave*13+(rand()-.5)*51;
     buf[i++]=128-weave*12+(rand()-.5)*59;
     buf[i++]=127+86*(knot-.5);
     buf[i++]=244-26*knot-12*weave
   }
   const tex=new T.DataTexture(buf,edge,edge,T.RGBAFormat);
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
   tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=tex.needsUpdate=true;
   return tex
 }
 function shader(glass){

   const m=new T.ShaderMaterial({name:glass?'OBO · low iron':'OBO · fittings',side:T.DoubleSide,
     transparent:glass,depthWrite:!glass,defines:glass?{PANE:1}:{},
     uniforms:{grain:{value:null},oak:{value:null},brush:{value:null}},
     vertexShader:`
     uniform float b3Floor;
     attribute vec2 oboUv1;
     varying vec2 bakedCoord;
     varying vec3 space3;
     attribute vec4 paint;
     attribute vec4 finish;
     varying vec4 coat;
     varying vec3 rgb, p, n, eye;
     varying vec2 st;
     void main(){
       vec4 point=instanceMatrix*vec4(position,1.);
       p=point.xyz;st=uv;bakedCoord=oboUv1;
       vec3 w=(modelMatrix*point).xyz-vec3(1024.,b3Floor,20860.);
       vec2 r=normalize(vec2(922.5,2448.));
       space3=vec3(dot(w.xz,r),w.y,dot(w.xz,vec2(-r.y,r.x)));
       mat3 b=mat3(instanceMatrix);
       n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
       eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p;
       rgb=mix(paint.rgb,instanceColor,paint.a);
       coat=finish;gl_Position=projectionMatrix*modelViewMatrix*point;
     }`,
     fragmentShader:`
     varying vec2 bakedCoord;
     varying vec3 space3;
     uniform sampler2D grain,oak,brush;
     varying vec4 coat;
     varying vec3 rgb,p,n,eye;
     varying vec2 st;
     void main(){
       vec3 v=normalize(eye);
       vec3 N=normalize(n);if(dot(v,N)<0.)N=-N;
       vec4 fine=texture2D(grain,st*4.1);
       float cloth=1.-step(.45,abs(coat.w-3.));
       float wood=1.-step(.45,abs(coat.w-2.));
       float metal=coat.g;
       vec3 T=normalize(abs(N.y)>.9?cross(N,vec3(0,0,1)):cross(vec3(0,1,0),N));
       N=normalize(N+(fine.x-.5)*T*(.09+.39*cloth)+(fine.y-.5)*cross(N,T)*(.14+.38*cloth));
       float rough=clamp(coat.r+(fine.z-.5)*.28,.135,.97);
       vec3 base=rgb*(1.+cloth*(fine.a-.9)*.86);
       base*=mix(1.,.54+1.19*texture2D(oak,st.yx*vec2(.4,1.08)).r,wood);
       base*=mix(1.,.77+.41*texture2D(brush,st*vec2(.5,1.8)).r,metal);
       float ao=(.62+.38*smoothstep(-.025,.39,p.y))*(.83+.17*fine.a);
       vec3 radiance=vec3(1.);
       if(b3Ready>.5){
         float id=cloth>.5?3.:wood>.5?2.:metal>.35?1.:0.;
         float microAO;
         vec2 repeatCoord=st;
         // The original Blender Metres layer is v-down in GLB. Custom casing
         // profiles store +v along the sweep and need no inversion.
         if(coat.w<3.5)repeatCoord.y=-repeatCoord.y;
         finish3(id,repeatCoord,p,N,base,rough,metal,microAO);
         float staticAO=texture2D(b3_cavity,bakedCoord).r;
         float hasMap=step(.00001,bakedCoord.x+bakedCoord.y);
         float blend=hasMap*(1.-smoothstep(10.,22.,length(eye)));
         ao=mix(ao,.29+.71*staticAO,blend)*microAO;
         float side=exp(-.14*abs(space3.z+33.))+exp(-.17*abs(space3.z-1.));
         float height=space3.y-(space3.y<4.52?.2:space3.y<10.4?4.68:11.55);
         radiance=bounce3(roomLight3(space3),height,side,.32);
         radiance*=mix(.72,1.,smoothstep(.0,.21,height));
         radiance*=mix(.53,1.,rim3(space3,N));
       }
       vec3 L=normalize(vec3(.21,1.,.38)),R=reflect(-v,N),H=normalize(v+L);
       float nv=max(.001,dot(N,v)),nl=max(.0,dot(N,L)),nh=max(0.,dot(N,H));
       vec3 f0=mix(vec3(.04),base,metal);
       float a=rough*rough,a2=a*a,sq=nh*nh*(a2-1.)+1.;
       float k=(rough+1.)*(rough+1.)*.125;
       float ggx=a2/max(.00001,3.14159*sq*sq)*.25/(mix(nv,1.,k)*mix(nl,1.,k));
       vec3 F=f0+(1.-f0)*pow(1.-nv,5.);
       float wash=exp(-.112*abs(space3.z+33.))+exp(-.12*abs(space3.z-.8));
       float daylight=wash*b3Day*max(0.,N.z*(space3.z< -18.?-1.:1.));
       float light=.57+.27*N.y+.12*N.x+.25*nl+.3*daylight;
       vec3 irradiance=vec3(1.,.98,.94)*light+vec3(.09,.12,.16)*wash;
       irradiance*=radiance;
       // Analytic area-light reflection in the ceiling. No cubemap per fixture.
       vec2 proj=p.xz+R.xz*(4.08-p.y)/max(.06,R.y);
       float lines=abs(mod(proj.y+2.,4.)-2.);
       float soft=.06+rough*rough*.93;
       float strip=smoothstep(.1,.4,R.y)*(1.-smoothstep(.062,.062+soft,lines));
       vec3 env=mix(vec3(.16,.13,.11),vec3(.89,.92,.95),smoothstep(-.25,.33,R.y))
                  +vec3(.96,.96,1.)*strip*(1.95-rough)
                  +vec3(.31,.4,.54)*pow(abs(R.z),5.);
       env*=.18+.65*b3Lamp+.17*b3Day;
       // Glass catches the luminous strips. Brushed trim also reflects the
       // dark apron edge and narrow window jambs at oblique view angles.
       float pane=abs(fract((space3.x+R.x*5.)/1.53)-.5);
       env+=b3Day*vec3(.17,.22,.27)*wash*smoothstep(.55,.9,abs(R.z))*smoothstep(.01,.10,pane);
       vec3 result=(1.-metal)*base*irradiance*ao+F*env*ao*(1.-rough*.56)
                    +f0*min(3.,ggx)*nl*.32+coat.b*base;
       #ifdef PANE
         gl_FragColor=vec4(mix(base,env*.62,.29+F.x*.4),.155+.47*pow(1.-nv,2.)+.11*strip);
       #else
         gl_FragColor=vec4(result,1.);
       #endif
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
   });
   if(typeof RadianceR3!=='undefined'){
     m.defaultAttributeValues.oboUv1=[0,0];
     Object.assign(m.uniforms,BakeR3.uniforms);
     m.fragmentShader=RadianceR3+m.fragmentShader;
   }
   m.forceSinglePass=true;return m
 }
 function material(pane){
   return pane?(glazing??=shader(true)):(opaque??=shader(false))
 }
 // Use just one empty instance per shader. No GLB data or surface maps
 // are expanded at program link time. Both real batches keep these materials.
 function variants(group,geometry){
   for(const pane of [false,true]){
     const inst=new T.InstancedMesh(geometry,material(pane),1);
     inst.setColorAt(0,new T.Color(1,1,1));group.add(inst)
   }
 }
 function define(name,data,indices,proxy){
   const g=new T.BufferGeometry(),v=new T.InterleavedBuffer(data,16);
   for(const [key,n,i] of [['position',3,0],['normal',3,3],['uv',2,6],['paint',4,8],['finish',4,12]])g.setAttribute(key,new T.InterleavedBufferAttribute(v,n,i));
   g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingSphere();
   const levels=[g];
   if(proxy&&proxy.length<indices.length*.92){
     const far=new T.BufferGeometry();
     for(const [key,a] of Object.entries(g.attributes))far.setAttribute(key,a);
     far.setIndex(new T.BufferAttribute(proxy,1));far.boundingSphere=g.boundingSphere;levels.push(far)
   }
   if(typeof BakeR3!=='undefined')BakeR3.mesh(name,g);
   library.set(name,levels);return levels
 }
 function decode(name){
   if(library.has(name))return library.get(name);
   const [verts,idx,proxy]=INTERIOR19R.models[name];
   const raw=typed(verts),view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
   const data=new Float32Array(raw.length/24*16);
   for(let j=0,i=0;j<raw.length;j+=24){
     for(let k=0;k<6;k+=2)data[i++]=view.getInt16(j+k,true)/6250;
     for(let k=6;k<9;k++)data[i++]=view.getInt8(j+k)/127;
     for(let k=10;k<14;k+=2)data[i++]=view.getInt16(j+k,true)/2048;
     for(let k=14;k<=16;k++)data[i++]=(raw[j+k]/255)**2;
     data[i++]=raw[j+17];data[i++]=raw[j+18]/255;data[i++]=raw[j+19]/255;
     data[i++]=raw[j+20]/255*4;data[i++]=raw[j+21]
   }
   return define(name,data,new Uint16Array(typed(idx).buffer),new Uint16Array(typed(proxy).buffer))
 }
 // Runtime assets can also supply the same vertex contract as the GLB.
 function add(key,geo,rough=.39,metal=.5,style=4,emission=0){
   if(library.has(key))return;
   const g=geo(),{position:p,normal:n,uv:t}=g.attributes;
   const seq=new Float32Array(p.count*16);
   for(let i=0;i<p.count;i++)seq.set([p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),t?.getX(i)||0,t?.getY(i)||0,1,1,1,1,rough,metal,emission,style],16*i);
   define(key,seq,g.index?.array??Uint16Array.from({length:p.count},(_,i)=>i))
 }
 function profiles(){
   if(library.has('pane'))return;
   add('pane',()=>new T.PlaneGeometry(1,1),.11,.1,1);
   add('tube',()=>new T.CylinderGeometry(.5,.5,1,16),.255,.78);
   add('trim',()=>new T.CylinderGeometry(.5,.5,1,16),.4,.02,2);
   add('spot',()=>new T.CylinderGeometry(.5,.5,1,20),.3,.03,1,1.7);
   const round=(w,h,r)=>{
     const s=new T.Shape(),l=-w*.5,b=-h*.5;
     s.moveTo(l+r,b);s.lineTo(-l-r,b);s.quadraticCurveTo(-l,b,-l,b+r);
     s.lineTo(-l,-b-r);s.quadraticCurveTo(-l,-b,-l-r,-b);
     s.lineTo(l+r,-b);s.quadraticCurveTo(l,-b,l,-b-r);
     s.lineTo(l,b+r);s.quadraticCurveTo(l,b,l+r,b);return s
   };
   function shell(name,rim,r,met,wood=false){
     add(name,()=>{
       const s=round(1,1,r);
       if(rim)s.holes.push(round(1-2*rim,1-2*rim,r*.67));
       const g=new T.ExtrudeGeometry(s,{depth:.92,steps:1,curveSegments:4,bevelThickness:.04,bevelSize:.005,bevelSegments:2});
       return g.translate(0,0,-.46)
     },wood?.44:.28,met,wood?2:met>.3?4:1)
   }
   shell('bezel',.046,.07,.59);shell('lip',.1,.24,.73);
   shell('glassBack',0,.14,.34);shell('oak',0,.09,.045,true);
   shell('powder',0,.055,.09);
   add('cove',()=>new T.TorusGeometry(.43,.057,7,24),.26,.68);
 }
 function begin(parent,base,a,k){
   profiles();
   const group=new T.Group(),objects=new Map(),m=new T.Matrix4();
   group.position.set(1024,base,20860);group.rotation.y=-a;group.name='OBO · fittings '+(k+1);parent.add(group);
   function put(key,x,y,z,tint=0xffffff,w=1,h=1,d=1,angle=0,tilt=0,bank=0){
     const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,-angle,bank,'YXZ'));
     m.compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));
     if(!objects.has(key))objects.set(key,[]);
     objects.get(key).push([m.clone(),new T.Color(tint)])
   }
   function rod(start,end,width,tint=0xb5bbbf,oak=false){
     const p=new T.Vector3(...start),u=new T.Vector3(...end).sub(p),h=u.length();
     if(h<.001)return;
     m.compose(p.addScaledVector(u,.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),u.normalize()),new T.Vector3(width,h,width));
     const key=oak?'trim':'tube';
     if(!objects.has(key))objects.set(key,[]);
     objects.get(key).push([m.clone(),new T.Color(tint)])
   }
   function finish(){
     for(const [key,items] of objects){
       const models=decode(key);
       const mat=material(key==='pane');
       if(!mat.uniforms.grain.value){
         const maps=Finish18R.textures();
         mat.uniforms.grain.value=texture??=grain();
         mat.uniforms.oak.value=maps.planks;
         mat.uniforms.brush.value=maps.steel
       }
       const pair=models.map((g,i)=>{
         const inst=new T.InstancedMesh(g,mat,items.length);
         inst.name='OBO/'+key+(i?' L1':' L0');
         items.forEach(([m,col],j)=>{inst.setMatrixAt(j,m);inst.setColorAt(j,col)});
         inst.visible=i===0;
         inst.computeBoundingSphere();
         group.add(inst);return inst
       });
       if(pair.length>1)batches.push({pair,items,parent,lastX:Infinity,lastZ:Infinity})
     }
   }
   return {put,rod,finish}
 }
 function update(x,z){
   for(const b of batches){
     if(!b.parent.visible||(x-b.lastX)**2+(z-b.lastZ)**2<.36)continue;
     b.lastX=x;b.lastZ=z;
     const counts=[0,0];
     for(const [mat,col] of b.items){
       const m=mat.elements,idx=(m[12]-x)**2+(m[14]-z)**2>(low?14:BakeR3.mode==='lite'?16:25)**2?1:0,inst=b.pair[idx],n=counts[idx]++;
       inst.setMatrixAt(n,mat);inst.setColorAt(n,col)
     }
     b.pair.forEach((inst,i)=>{
       inst.visible=!!counts[i];inst.count=counts[i];inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;
     })
   }
 }
 function warm(){
    for(const name of Object.keys(INTERIOR19R.models))if(!library.has(name)){decode(name);return true}
    return false
 }
 return {variants,begin,update,warm,add,library,batches,decode,material}
})();
