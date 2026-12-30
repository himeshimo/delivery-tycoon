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
const mat=materials(),labels=canvas(4096,4096),ink=labels.getContext('2d'),signs=new Map(),labelMap=new T.CanvasTexture(labels);
labelMap.colorSpace=T.SRGBColorSpace;labelMap.anisotropy=8;
const signmat=new T.MeshBasicMaterial({map:labelMap,side:T.DoubleSide,alphaTest:.32});
function label(txt,bg,fg,ratio){
 const key=[txt,bg,fg,round(ratio*4)].join('|');
 if(signs.has(key))return signs.get(key);
 let i=signs.size;if(i>=480)throw Error("Sign atlas capacity");
 signs.set(key,i);let x=408*(i%10),y=85*floor(i/10);
 ink.save();ink.translate(x,y);ink.scale(408/512,85/128);ink.fillStyle=css(bg);ink.fillRect(0,0,512,128);
 ink.fillStyle=css(fg);ink.textAlign='center';ink.textBaseline='middle';
 let lines=String(txt).split('\n');
 lines.forEach((line,j)=>{
  ink.save();ink.translate(256,(j+.53)*128/lines.length);
  ink.scale(4/ratio,1);ink.font='900 '+(97/lines.length)+'px "Yu Gothic","Meiryo",sans-serif';
  ink.fillText(line,0,0,ratio*116);ink.restore()
 });
 if(['@walk13','@stop13','@lens13'].includes(txt)){
  junction13.draw(ink,txt,fg);ink.restore();labelMap.needsUpdate=true;return i
 }
 const icon=mappedSign(txt,ratio);if(icon)ink.drawImage(icon,0,0,512,128);else if(typeof brandArt==="function")brandArt(ink,txt,ratio,bg,fg);
 ink.restore();labelMap.needsUpdate=true;return i
}
const coal=0x3c464e,metal=0x9babb0,ivory=0xf6f3e8,asphalt=0x6c7179,glass=0x36596b;
class Batch{
 constructor(){this.level12=[];this.p=[];this.c=[];this.n=[];this.uv=[];this.idx=[];this.sp=[];this.suv=[]}
 face(a,c,tex=-1,u=1,v=1){
  let [A,B,C]=a,k=this.p.length/3,X=B[0]-A[0],Y=B[1]-A[1],Z=B[2]-A[2],x=C[0]-A[0],y=C[1]-A[1],z=C[2]-A[2],nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,r=sqrt(nx*nx+ny*ny+nz*nz)||1;
  const t=paint(c);for(let j=0;j<a.length;j++){
   let p=a[j];this.level12.push(p[1]);this.p.push(p[0],p[1]+(this.offset||ground)(p[0],p[2]),p[2]);this.c.push(t.r,t.g,t.b);this.n.push(nx/r,ny/r,nz/r);
   this.uv.push(tex<0?-1:512*tex+(j===1||j===2?u:0),j>1?v:0)
  }
  this.idx.push(k,k+1,k+2);if(a.length===4)this.idx.push(k,k+2,k+3)
 }
 box(x,y,z,w,h,d,a,c,tex=-1){
  if(!this.offset&&w>12&&d<.55&&y<1.8){
   let n=Math.ceil(w/10);for(let k=0;k<n;k++){let s=w*((k+.5)/n-.5);this.box(x+s*cos(a),y,z+s*sin(a),w/n,h,d,a,c,tex)}return
  }
  let i=cos(a)*w*.5,j=sin(a)*w*.5,l=-sin(a)*d*.5,m=cos(a)*d*.5;
  let p=[[x-i-l,y-h/2,z-j-m],[x+i-l,y-h/2,z+j-m],[x+i+l,y-h/2,z+j+m],[x-i+l,y-h/2,z-j+m]],q=p.map(([x,b,z])=>[x,b+h,z]);
  for(let k=0;k<4;k++){let r=(k+1)%4;this.face([p[r],p[k],q[k],q[r]],c,tex,max(1,round((k%2?d:w)/3.3)),max(1,round(h/3.45)))}
  this.face(q.reverse(),c,tex>=10||tex===0?tex:-1,w/.38,d/.38);if(y>h*.5+.15)this.face(p,c)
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
  this.face([[x+i,y,z+j],[X+i,y,Z+j],[X-i,y,Z-j],[x-i,y,z-j]],c,tex,min(500,d/6),tex>=17?1:w/6)
 }
 disc(x,z,y,r,c,N=14){for(let i=0;i<N;i++){let a=i*tau/N,b=(i+1)*tau/N;this.face([[x,y,z],[x+cos(b)*r,y,z+sin(b)*r],[x+cos(a)*r,y,z+sin(a)*r]],c)}}
 pole(x,z,y,h,r,c,N=7){for(let i=0;i<N;i++){let a=i*tau/N,b=(i+1)*tau/N,X=x+r*cos(a),Z=z+r*sin(a),U=x+r*cos(b),V=z+r*sin(b);this.face([[X,y,Z],[U,y,V],[U,y+h,V],[X,y+h,Z]],c)}}
 sign(x,y,z,w,h,a,t,bg,fg){
  let i=label(t,bg,fg,w/h),u=(i%10)*408/4096,v=1-floor(i/10)*85/4096,X=cos(a)*w/2,Z=sin(a)*w/2;
  for(let j of [0,1,2,0,2,3]){
   let right=j===1||j===2,top=j>1;
   let px=x+(right?X:-X),pz=z+(right?Z:-Z);this.sp.push(px,(this.offset||ground)(px,pz)+y+(top?.5:-.5)*h,z+(right?Z:-Z));
   this.suv.push(u+(right?.994:.006)*408/4096,v-(top?.023:.977)*85/4096)
  }
 }
 car(x,z,a,body=pick([0xf8f9f4,0xe3e8eb,0x404853,0xecece5,0xbdc5c9,0x668699,0x972f31,0x2f445d,0xf8f7f2])){
  registerCar13(this,x,z,a,body)
 }
  finish(cast=true){
  let group=new T.Group();
  const mesh=(p,n,c,uv,idx,m)=>{
   if(!p.length)return;
   const g=new T.BufferGeometry(),put=(k,v,s=3)=>g.setAttribute(k,new T.Float32BufferAttribute(v,s));
   put('position',p);if(m===mat)put('level12',this.level12,1);put('uv',uv,2);if(n){put('normal',n);put('color',c);g.setIndex(idx)}
   let a=new T.Mesh(g,m);a.castShadow=cast&&!!n;a.receiveShadow=!!n;group.add(a)
  }
  mesh(this.p,this.n,this.c,this.uv,this.idx,mat);mesh(this.sp,null,null,this.suv,null,signmat);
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
