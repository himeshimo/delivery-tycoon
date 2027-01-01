'use strict';
const T=THREE,pi=Math.PI,{cos,sin,hypot,atan2,floor,abs,max,min,sqrt,round}=Math;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(a,b,c)=>max(b,min(a,c)),dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),tau=2*pi;
let seed=38;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function pick(a){return a[floor(rnd()*a.length)]}
const paintcache=new Map(),paint=c=>{if(!paintcache.has(c))paintcache.set(c,new T.Color(c));return paintcache.get(c)};
const css=c=>typeof c==='number'?'#'+c.toString(16).padStart(6,'0'):c;
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function materials(){
 const c=canvas(1024,1024),p=c.getContext('2d');
 for(let i=0;i<16;i++){
  p.save();p.translate(i%4*256,floor(i/4)*256);
  function rect(c,x=0,y=0,w=256,h=256){p.fillStyle=c;p.fillRect(x,y,w,h)}
  rect('#fff');
  if(i<=2){
   let d=p.createImageData(256,256);
   for(let j=0;j<65536;j++){let k=j*4,v=clamp((i===0?217:229)+(rnd()-.5)*(i===0?74:48),0,255);d.data.set([v,v,v,255],k)}
   p.putImageData(d,i%4*256,floor(i/4)*256);
   for(let j=0;j<1500;j++)rect('rgba(25,30,40,.08)',rnd()*256,rnd()*256,2+rnd()*3,1+rnd()*2);
  }else{
   let glass=i===6||i===7,shop=i===8,apt=i===5;
   for(let j=0;j<256;j+=i===3?11:32){rect('#00000010',0,j,256,1);rect('#0000000c',j*2,0,1,256)}
   let x=glass?1:shop?7:i===9?62:i===3?45:28,y=glass?10:shop?32:i===9?66:48,w=256-x*2,h=glass?229:shop?223:i===9?100:apt?169:128;
   rect('#0000001a',x-6,y-5,w+12,h+16);rect('#383d41',x-2,y-2,w+4,h+4);
   let gr=p.createLinearGradient(0,y,0,y+h);
   gr.addColorStop(0,i===7?'#283a50':'#324959');gr.addColorStop(.55,i===7?'#62869b':'#81a1b4');gr.addColorStop(.585,i===7?'#3d586a':'#617889');gr.addColorStop(1,shop?'#263c47':'#374a58');rect(gr,x+3,y+4,w-6,h-8);
   if(i===3||i===9||apt){rect('#e7dfca77',x+4,y+6,w*.25,h-10);rect('#ece2d999',x+w*.68,y+6,w*.28,h-10)}
   rect('#404c54',126,y,5,h);rect('#c6d0d0',125,y,2,h);rect('#c3c6c8',x-6,y+h+2,w+12,5);
   if(glass||shop)rect('#364047',x,y+h*.22,w,5);
   if(apt){rect('#47515a',0,167,256,7);for(let j=0;j<256;j+=21)rect('#49525a',j,170,3,61);rect('#e0e1dc',0,228,256,19);rect('#a2a4a0',0,247,256,9)}
  }
  p.restore()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,roughness:.87});
 m.shadowSide=T.DoubleSide;installSurface12(m);occlude12(m);return m
}
const weather12=surfaceField12();
const mat=materials(),signs=new Map(),signPages14=[];
// Append-only pages keep previously built chunks valid. Only dirty pages upload.
// Portrait projecting signs use the full 512 px axis for their vertical text.
const labelPatch16=new T.CanvasTexture(canvas(512,128)),labelOrigin16=new T.Vector2();
labelPatch16.colorSpace=T.SRGBColorSpace;
function signPage14(page){
 if(signPages14[page])return signPages14[page];
 const sheet=canvas(2048,2048),ink=sheet.getContext('2d'),labelMap=new T.CanvasTexture(sheet);
 labelMap.colorSpace=T.SRGBColorSpace;labelMap.anisotropy=8;
 // Semi-gloss printed face under the same sunlight and shadows as the casing.
 // Retain a diffuse floor for light boxes and dark red/blue wayfinding ink.
 const material=new T.MeshStandardMaterial({map:labelMap,side:T.DoubleSide,alphaTest:.32,roughness:.54});
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight*.59+diffuseColor.rgb*.39;
    #include <opaque_fragment>
  `)
 };
 const luminous=new T.MeshBasicMaterial({map:labelMap,alphaTest:.32});
 // Keep the complete sheet as the source for initial upload and context restore.
 // Thereafter the next visible draw of either material flushes one dirty rectangle.
 let last=0,uploaded=0;
 labelMap.onUpdate=()=>{uploaded=last};
 material.onBeforeRender=luminous.onBeforeRender=renderer=>{
  if(!uploaded||uploaded===last)return;
  const firstRow=uploaded>>2,endRow=(last-1)>>2,single=firstRow===endRow;
  const x=single?(uploaded%4)*512:0,y=firstRow*128;
  const w=single?(last-uploaded)*512:2048,h=(1+endRow-firstRow)*128;
  if(h>=1024){labelMap.needsUpdate=true;return}
  const patch=labelPatch16.image;
  if(patch.width!==w)patch.width=w;
  if(patch.height!==h)patch.height=h;
  const pen=patch.getContext('2d');
  pen.globalCompositeOperation='copy';
  pen.drawImage(sheet,x,y,w,h,0,0,w,h);
  // r160 copies the flipped source, then rebuilds the destination mip chain.
  renderer.copyTextureToTexture(labelOrigin16.set(x,labelMap.flipY?sheet.height-y-h:y),labelPatch16,labelMap);
  uploaded=last
 };
 return signPages14[page]={ink,labelMap,material,luminous,append:i=>{last=(i&63)+1}}
}
const signmat=signPage14(0).material;
const interiorInk15=new Set(['窓辺A','窓辺B','窓辺C','食品売場','電器売場','野外売場','喫茶席','店内席']);
function label(txt,bg,fg,ratio){
 // These painted scenes cover the whole page slot and have no typesetting.
 // Share them across window widths, but keep the orientation in the key.
 const bucket=interiorInk15.has(txt)?0:round(ratio*16);
 const key=[txt,bg,fg,bucket,ratio<.75].join('|');
 if(signs.has(key))return signs.get(key);
 const i=signs.size,{ink,append}=signPage14(i>>6);
 append(i);
 signs.set(key,i);
 ink.save();ink.translate((i%4)*512,(i>>2&15)*128);
 ink.beginPath();ink.rect(0,0,512,128);ink.clip();
 if(ratio<.75){ink.translate(512,0);ink.rotate(Math.PI/2);ink.scale(.25,4)}
 ink.fillStyle=css(bg);ink.fillRect(0,0,512,128);
 if(typeof txt==='string'&&txt.startsWith('@street14')){
  streetArt14(ink,txt.endsWith('A'));ink.restore();return i
 }
 if(typeof bridgeInk16==='function'&&bridgeInk16(ink,txt)){ink.restore();return i}
 if(typeof avenueInk15==='function'&&avenueInk15(ink,txt)){ink.restore();return i}
 if(typeof stationInk15==='function'&&stationInk15(ink,txt)){ink.restore();return i}
 if(typeof trafficInk14==='function'&&trafficInk14(ink,txt)){ink.restore();return i}
 if(typeof drinkInk14==='function'&&drinkInk14(ink,txt)){ink.restore();return i}
 ink.fillStyle=css(fg);ink.textAlign='center';ink.textBaseline='middle';
 let lines=String(txt).split('\n');
 lines.forEach((line,j)=>{
  ink.save();ink.translate(256,(j+.53)*128/lines.length);
  ink.scale(4/ratio,1);ink.font='900 '+(97/lines.length)+'px "Yu Gothic","Meiryo",sans-serif';
  ink.fillText(line,0,0,ratio*116);ink.restore()
 });
 if(['@walk13','@stop13','@lens13'].includes(txt)){
  junction13.draw(ink,txt,fg);ink.restore();return i
 }
 const icon=mappedSign(txt,ratio);if(icon)ink.drawImage(icon,0,0,512,128);else if(typeof brandArt==="function")brandArt(ink,txt,ratio,bg,fg);
 ink.restore();return i
}
const coal=0x3c464e,metal=0x9babb0,ivory=0xf6f3e8,asphalt=0x6c7179,glass=0x36596b;
// One capacity check per face. The position, normal, colour, local height,
// UV and index streams grow together. Up to 1.5 indices/vertex for quads.
const scratch15=[];
class Stream15{
 constructor(stride,Type=Float32Array){
  this.stride=stride;this.buf=new Type(1024*stride);this.length=0
 }
 grow(capacity){
  const next=new this.buf.constructor(capacity*this.stride);
  next.set(this.buf);this.buf=next
 }
 take(){return this.buf.slice(0,this.length)}
}
// Kawasaki 0.3.2, engine/track03.js geometry(): retain the typed bounds
// sweep, then tighten the radius to match Three r160 frustum tests exactly.
function bounds17(g,p){
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let a=0;a<p.length;a+=3){
  x0=min(x0,p[a]);y0=min(y0,p[a+1]);z0=min(z0,p[a+2]);
  x1=max(x1,p[a]);y1=max(y1,p[a+1]);z1=max(z1,p[a+2])
 }
 g.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
 const center=g.boundingBox.getCenter(new T.Vector3());
 let radius2=0;
 for(let a=0;a<p.length;a+=3){
  const x=p[a]-center.x,y=p[a+1]-center.y,z=p[a+2]-center.z;
  radius2=max(radius2,x*x+y*y+z*z)
 }
 g.boundingSphere=new T.Sphere(center,sqrt(radius2))
}
class Batch{
 constructor(stream=false,compactTile=false){
  this.compactTile=compactTile;
  this.boards14=[];this.work15=null;
  this.level12=this.p=this.c=this.n=this.uv=this.idx=null;
  // A static bridge can take over an existing generator before its first face.
  if(stream)this.begin17()
 }
 begin17(){
  const work=this.work15=scratch15.pop()||[new Stream15(1),new Stream15(3),new Stream15(3),
    new Stream15(3),new Stream15(2),new Stream15(1.5,Uint32Array)];
  for(const item of work)item.length=0;
  [this.level12,this.p,this.c,this.n,this.uv,this.idx]=work
 }
 release17(){
  if(!this.work15)return;
  // Completed meshes own exact-length copies. Incomplete or oversized jobs
  // can also be dropped safely. Never hand the same work set out twice.
  if(scratch15.length<2&&this.level12.buf.length<=262144)scratch15.push(this.work15);
  this.work15=this.level12=this.p=this.c=this.n=this.uv=this.idx=null
 }
 face(a,c,tex=-1,u=1,v=1,preSampled=false,projected=false){
  if(!this.work15)this.begin17();
  const k=this.level12.length,end=k+a.length;
  if(end>this.level12.buf.length){
   const capacity=max(this.level12.buf.length*2,2*Math.ceil(end/2));
   for(const item of this.work15)item.grow(capacity)
  }
  const A=a[0],B=a[1],C=a[2],X=B[0]-A[0],Y=B[1]-A[1],Z=B[2]-A[2],x=C[0]-A[0],y=C[1]-A[1],z=C[2]-A[2],
    nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,r=sqrt(nx*nx+ny*ny+nz*nz)||1;
  const t=paint(c),base=this.offset||ground,level=this.level12.buf,pos=this.p.buf,
    rgb=this.c.buf,normal=this.n.buf,uv=this.uv.buf,ix=this.idx.buf;
  this.level12.length=end;this.p.length=this.n.length=this.c.length=end*3;this.uv.length=end*2;
  for(let j=0,b=k*3,l=k*2;j<a.length;j++,b+=3,l+=2){
   const p=a[j];
   level[k+j]=p[1];pos[b]=p[0];pos[b+1]=p[1]+(preSampled?p[3]:base(p[0],p[2]));pos[b+2]=p[2];
   rgb[b]=t.r;rgb[b+1]=t.g;rgb[b+2]=t.b;
   normal[b]=nx/r;normal[b+1]=ny/r;normal[b+2]=nz/r;
   uv[l]=tex<0?-1:512*tex+(projected?max(0,p[4]):j===1||j===2?u:0);uv[l+1]=projected?p[5]:j>1?v:0
  }
  // From the same Kawasaki geometry() index writer. Preserve triangle winding.
  let j=this.idx.length;
  if(a.length===4){
   ix[j++]=k;ix[j++]=k+1;ix[j++]=k+2;ix[j++]=k;ix[j++]=k+2;ix[j++]=k+3;
  }else{
   ix[j++]=k;ix[j++]=k+1;ix[j++]=k+2
  }
  this.idx.length=j
 }
 box(x,y,z,w,h,d,a,c,tex=-1){
  if(!this.offset&&w>12&&d<.55&&y<1.8){
   let n=Math.ceil(w/10);for(let k=0;k<n;k++){let s=w*((k+.5)/n-.5);this.box(x+s*cos(a),y,z+s*sin(a),w/n,h,d,a,c,tex)}return
  }
  let i=cos(a)*w*.5,j=sin(a)*w*.5,l=-sin(a)*d*.5,m=cos(a)*d*.5;
  {
   // The six faces of a box share four verticals. Sample DEM/structure
   // height once per vertical and reuse the same corner arrays each time.
   const corners=this.corners15??=Array.from({length:8},()=>[0,0,0,0]);
   const quad=this.quad15??=new Array(4),base=this.offset||ground;
   for(let k=0;k<4;k++){
    const a=corners[k],b=corners[k+4],side=k===1||k===2;
    const X=(side?x+i:x-i)+(k<2?-l:l),Z=(side?z+j:z-j)+(k<2?-m:m);
    a[0]=b[0]=X;a[2]=b[2]=Z;a[1]=y-h/2;b[1]=a[1]+h;
    a[3]=b[3]=base(X,Z)
   }
   const vh=max(1,round(h/3.45));
   for(let k=0;k<4;k++){
    let r=(k+1)%4;
    quad[0]=corners[r];quad[1]=corners[k];quad[2]=corners[4+k];quad[3]=corners[4+r];
    this.face(quad,c,tex,max(1,round((k%2?d:w)/3.3)),vh,true)
   }
   for(let k=0;k<4;k++)quad[k]=corners[7-k];
   this.face(quad,c,tex>=10||tex===0?tex:-1,w/.38,d/.38,true);
   if(y>h*.5+.15){
    for(let k=0;k<4;k++)quad[k]=corners[k];
    this.face(quad,c,-1,1,1,true)
   }
  }
 }
 poly(q,y,c,tex=-1){
  if(q.length<3)return;
  const v=q.map(([x,z])=>new T.Vector2(x,z));
  const tri=(a,b,d)=>{
   if(!this.offset&&y<.3){
    let A=dst(a,b),B=dst(b,d),C=dst(d,a);
    if(max(A,B,C)>14){
     if(B>A&&B>=C)[a,b,d]=[b,d,a];else if(C>A&&C>B)[a,b,d]=[d,a,b];
     let p=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];tri(a,p,d);tri(p,b,d);return
    }
   }
   this.face([[a[0],y,a[1]],[b[0],y,b[1]],[d[0],y,d[1]]],c,tex)
  };
  for(let t of T.ShapeUtils.triangulateShape(v,[]))tri(...t.reverse().map(k=>q[k]))
 }
 line(x,z,X,Z,w,y,c,tex=-1){
  const d=hypot(X-x,Z-z);if(d<.005)return;
  if(!this.offset&&d>6.1){
   let N=Math.ceil(d/6);
   for(let j=0;j<N;j++)this.line(mix(x,X,j/N),mix(z,Z,j/N),mix(x,X,(j+1)/N),mix(z,Z,(j+1)/N),w,y,c,tex);
   return
  }
  const i=(z-Z)*.5*w/d,j=(X-x)*.5*w/d;
  if(!this.offset&&w>7.1){
   let n=Math.ceil(w/7);
   for(let k=0;k<n;k++){let o=(2*k+1)/n-1;this.line(x+i*o,z+j*o,X+i*o,Z+j*o,w/n,y,c,tex)}
   return
  }
  const q=this.strip17??=Array.from({length:4},()=>[0,0,0]);
  q[0][0]=x+i;q[1][0]=X+i;q[2][0]=X-i;q[3][0]=x-i;
  q[0][1]=q[1][1]=q[2][1]=q[3][1]=y;
  q[0][2]=z+j;q[1][2]=Z+j;q[2][2]=Z-j;q[3][2]=z-j;
  this.face(q,c,tex,min(500,d/6),tex>=17?1:w/6)
 }
 disc(x,z,y,r,c,N=14){
  const q=this.fan17??=Array.from({length:3},()=>[0,0,0,0]),base=this.offset||ground;
  const center=q[0],next=q[1],last=q[2];
  center[0]=x;center[2]=z;center[3]=base(x,z);
  center[1]=last[1]=next[1]=y;last[0]=x+cos(0)*r;last[2]=z+sin(0)*r;last[3]=base(last[0],last[2]);
  for(let i=0;i<N;i++){
   const b=(i+1)*tau/N;
   next[0]=x+cos(b)*r;next[2]=z+sin(b)*r;next[3]=base(next[0],next[2]);
   this.face(q,c,-1,1,1,true);
   last[0]=next[0];last[2]=next[2];last[3]=next[3]
  }
 }
 pole(x,z,y,h,r,c,N=7){
  const q=this.post17??=Array.from({length:4},()=>[0,0,0,0]),base=this.offset||ground;
  const A=q[0],B=q[1],C=q[2],D=q[3];
  A[1]=B[1]=y;C[1]=D[1]=y+h;
  A[0]=D[0]=x+r*cos(0);A[2]=D[2]=z+r*sin(0);A[3]=D[3]=base(A[0],A[2]);
  for(let i=0;i<N;i++){
   const b=(i+1)*tau/N;
   B[0]=C[0]=x+r*cos(b);B[2]=C[2]=z+r*sin(b);B[3]=C[3]=base(B[0],B[2]);
   this.face(q,c,-1,1,1,true);
   A[0]=D[0]=B[0];A[2]=D[2]=B[2];A[3]=D[3]=B[3]
  }
 }
 sign(x,y,z,w,h,a,t,bg,fg){
  const i=label(t,bg,fg,w/h),page=i>>6,u=(i%4)/4,v=1-(i>>2&15)/16,X=cos(a)*w/2,Z=sin(a)*w/2;
  // The signal face emits light even under its visor. Only the front is lit.
  const lamp=t==='@lens13'||t==='@stop13'||t==='@walk13';
  const panel=this.boards14[2*page+Number(lamp)]??={p:[],uv:[],page,lamp};
  for(let j of [0,1,2,0,2,3]){
   let right=j===1||j===2,top=j>1;
   let px=x+(right?X:-X),pz=z+(right?Z:-Z);panel.p.push(px,(this.offset||ground)(px,pz)+y+(top?.5:-.5)*h,z+(right?Z:-Z));
   const col=w/h<.75?top:right,row=w/h<.75?right:!top;
   panel.uv.push(u+(col?.994:.006)/4,v-(row?.977:.023)/16)
  }
 }
 car(x,z,a,body=pick([0xf8f9f4,0xe3e8eb,0x404853,0xecece5,0xbdc5c9,0x668699,0x972f31,0x2f445d,0xf8f7f2])){
  registerCar13(this,x,z,a,body)
 }
  finish(cast=true){
  let group=new T.Group();
  const mesh=(p,n,c,uv,idx,m)=>{
   if(!p.length)return;
   const g=new T.BufferGeometry(),put=(k,v,s=3)=>g.setAttribute(k,v instanceof Stream15?new T.BufferAttribute(v.take(),s):new T.Float32BufferAttribute(v,s));
   put('position',p);if(m===mat)put('level12',this.level12,1);put('uv',uv,2);
   if(n){
    put('normal',n);
    // Kawasaki engine/rail03.js normalized colour stream, widened to
    // 16 bits for linear material colours. Leave HDR and custom batches alone.
    if(this.compactTile&&c instanceof Stream15){
     const data=c.buf,packed=new Uint16Array(c.length);
     let i=0;
     for(;i<c.length;i++){
      const value=data[i];
      if(!(value>=0&&value<=1))break;
      packed[i]=value*65535+.5;
     }
     if(i===c.length)g.setAttribute('color',new T.BufferAttribute(packed,3,true));
     else put('color',c);
    }else put('color',c);
    g.setIndex(idx instanceof Stream15?new T.BufferAttribute(this.p.length<196608?new Uint16Array(idx.buf.subarray(0,idx.length)):idx.take(),1):idx)
   }
   if(!n&&m.isMeshStandardMaterial)g.computeVertexNormals();
   let a=new T.Mesh(g,m);a.castShadow=cast&&!!n;a.receiveShadow=!!n||m.isMeshStandardMaterial;group.add(a)
  }
  if(this.work15){
   mesh(this.p,this.n,this.c,this.uv,this.idx,mat);
   if(this.p.length){
    const g=group.children[0].geometry;
    bounds17(g,g.attributes.position.array)
   }
   this.release17()
  }
  this.boards14.forEach(({p,uv,page,lamp})=>mesh(p,null,null,uv,null,signPages14[page][lamp?'luminous':'material']));
  if(this.grove16)nature16.attach(group,this.grove16,cast);
  if(this.leaves){
   let {p,c,n,uv,idx}=this.leaves;mesh(p,n,c,uv,idx,leafMat12||(leafMat12=leafSprays12()))
  }
  if(this.cars13){group.userData.cars13=this.cars13;parkingDirty13=true}
  if(this.signals13)junction13.attach(group,this.signals13);
  if(this.pad12)contactMesh12(group,this.pad12);
  return group
 }
}
function local(g,x,z,a){
 let i=cos(a),j=sin(a),point=(u,v)=>[x+i*u-j*v,z+j*u+i*v];
 return {point,box(u,y,v,w,h,d,c,t=-1){let [X,Z]=point(u,v);g.box(X,y,Z,w,h,d,a,c,t)},sign(u,y,v,w,h,t,bg,fg=ivory,flip=false){let [X,Z]=point(u,v);g.sign(X,y,Z,w,h,a+(flip?pi:0),t,bg,fg)},line(u,v,U,V,w,y,c){g.line(...point(u,v),...point(U,V),w,y,c)}}
}
