// Garden trees are assembled in 3D. Each twig spray has its own transparent
// silhouette. The pierced shadows and tree crowns share the same atlas.
function leafSprays12(){
 const c=canvas(1024,1024),p=c.getContext('2d'),saved=seed;seed=801;
 for(let t=0;t<4;t++){
  p.save();p.translate(t%2*512+256,floor(t/2)*512+256);
  let clumps=[];
  for(let i=0;i<135;i++){
   let a=i*2.399,r=189*sqrt(rnd()),x=r*cos(a),y=r*sin(a);
   clumps.push({x,y,light:clamp(.26+.5*rnd()-.0018*y-.0005*x,.09,1),width:22+rnd()*28})
  }
  clumps.sort((a,b)=>a.light-b.light);
  for(let {x,y,width:w,light:k} of clumps){
   p.strokeStyle='rgba(47,41,27,.91)';p.lineWidth=1.6;
   p.beginPath();p.moveTo(0,53);p.quadraticCurveTo(x*.65,y*.54+40,x,y);p.stroke();
   for(let j=0;j<155;j++){
    let a=2.399*j,r=w*sqrt(rnd()),v=r*sin(a);
    const b=clamp(k-.005*v+.4*(rnd()-.52),.04,1);
    p.fillStyle='rgb('+round(15+b*117)+','+round(35+b*123)+','+round(22+b*49)+')';
    p.beginPath();p.ellipse(x+cos(a)*r,y+v*.88,2.4+rnd()*3,1.3+rnd()*2.4,rnd()*pi,0,tau);p.fill()
   }
  }
  p.restore()
 }
 seed=saved;let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 let m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.46,shadowSide:T.DoubleSide,alphaToCoverage:true});
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal*=faceDirection;')
  .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    vec3 flatN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    if(abs(dot(flatN,normalize(vViewPosition)))<.16)discard;`)
 };
 return m
}
let leafMat12;
function treeSpray12(g,x,y,z,w,h,angle,tilt,col,t){
 const base=ground(x,z),l=g.leaves||(g.leaves={p:[],c:[],uv:[],n:[],idx:[]}),i=l.p.length/3;
 let a=cos(angle),b=sin(angle),shade=paint(col);
 for(let k=0;k<4;k++){
  let j=k===1||k===2?1:0,u=w*(j-.5),v=h*((k>1?1:0)-.5);
  l.p.push(x+u*a-v*b*sin(tilt),base+y+v*cos(tilt),z+u*b+v*a*sin(tilt));
  l.uv.push((t%2+j)*.5,(floor(t/2)+(k>1?1:0))*.5);
  l.n.push(-b*.35,.93,a*.35);l.c.push(shade.r,shade.g,shade.b)
 }
 l.idx.push(i,i+1,i+2,i+2,i+3,i)
}
function canopy12(g,x,z,h,green){
 let s=seed;seed=(x*3367+z*19741)>>>0;
 let c=pick([0xf2f8d1,0xf1fffb,0xe7eeac,0xb7dbbb,0xfff6c1]),w=h*(.235+rnd()*.112),angle=rnd()*pi,t=floor(rnd()*4);
 contact12(g,x,z,w*1.26,w*1.26,angle,.086,.27);
 g.pole(x,z,0,h*.57,h*.019,0x514637,7);
 for(let j=0;j<8;j++){
  let b=j*2.399+angle,dx=w*(.43+rnd()*.18)*cos(b),dz=w*(.43+rnd()*.18)*sin(b),y=h*(.5+j*.045+rnd()*.046);
  if(j%2===0){
   let r=h*.012,X=x+dx,Z=z+dz;
   for(let i=0;i<2;i++){
    let u=cos(i*pi*.5+b)*r,v=sin(i*pi*.5+b)*r;
    g.face([[x-u,h*.28,z-v],[x+u,h*.28,z+v],[X+u*.38,y,Z+v*.38],[X-u*.38,y,Z-v*.38]],0x584635)
   }
  }
  treeSpray12(g,x+dx,y,z+dz,w*1.49,h*.41,b+1.55,-.43+rnd()*.84,c,j%4)
 }
 for(let j=0;j<3;j++)treeSpray12(g,x,h*.674,z,w*1.7,h*.729,j*pi/3+angle,0,c,(t+j)%4);
 treeSpray12(g,x,h*.68,z,w*1.63,w*1.61,angle,pi/2,c,t);
 seed=s
}
function hedge12(g,F,at,v,w,h){
 let p=F.point(at,v),e=F.point(at+1,v),a=atan2(e[1]-p[1],e[0]-p[0]);
 F.box(at,h*.44,v,w,h*.58,.33,0x455d32);
 let n=Math.ceil(w/.72);
 for(let i=0;i<n;i++){
  let pp=F.point(at+w*((i+.5)/n-.5),v);
  for(let j of [-1,1])treeSpray12(g,pp[0]-.155*sin(a)*j,h*.65,pp[1]+.155*cos(a)*j,1.49,h*1.1,a+j*.085,-j*.16,0xe9ffcc,i%4);
  treeSpray12(g,pp[0],h*.87,pp[1],1.18,.94,a,pi*.5,0xe9ffcc,i%4)
 }
}
// Original generic stationary road vehicles. +v is the bonnet.
function parked12(g,x,z,a,c){
 const type=abs(round(x*1071-z*311))%6,van=type===0||type===3,short=type===5;
 const size=short?.84:van?1.035:1,hw=short?.746:.874,H=van?1.84:short?1.61:1.49;
 contact12(g,x,z,hw*3.37,5.93*size,a,.132,.65);
 const F=local(g,x,z,a),P=(u,y,v)=>{let [X,Z]=F.point(u,v*size);return [X,y,Z]};
 function ring(h,w,tail,head,b){
   return [[-w+b,tail],[w-b,tail],[w,tail+b],[w,head-b],[w-b,head],[-w+b,head],[-w,head-b],[-w,tail+b]].map(([i,j])=>P(i,h,j))
 }
 let prev;
 function tier(q,col,tex=-1){
  if(prev)for(let j=0;j<8;j++){let k=(j+1)%8;g.face([prev[k],prev[j],q[j],q[k]],col,tex)}
  prev=q
 }
 tier(ring(.266,hw-.09,-1.95,1.955,.18),coal);
 tier(ring(.39,hw-.02,-2.04,2.04,.17),0x343b40);
 tier(ring(.704,hw,-2.07,2.07,.21),c);
 tier(ring(.875,hw-.035,-2.012,1.94,.13),c);
 tier(ring(.974,hw-.047,van?-1.91:-1.645,van?1.41:1.15,.085),c);
 let end=van?-1.785:short?-1.5:-1.164,tip=van?.96:.57;
 tier(ring(H-.085,hw-.145,end,tip,.092),0x1b303d,15);
 tier(ring(H,hw-.202,end+.09,tip-.09,.13),c);
 for(let j=1;j<7;j++)g.face([prev[0],prev[j],prev[j+1]],c);
 let dark=0x192026;
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   const q=1.319*t;
   for(let k=0;k<10;k++){
    let x0=tau*k/10,x1=tau*(k+1)/10;
    const wheel=(u,b,r)=>P(s*(hw+u),.391+sin(b)*r,q+cos(b)*r/size);
    let A=wheel(.006,x0,.31),B=wheel(.006,x1,.31);
    g.face([A,B,wheel(-.175,x1,.31),wheel(-.175,x0,.31)],0x171c21);
    let C=wheel(.011,x1,.187),D=wheel(.011,x0,.187);
    g.face([A,B,C,D],0x222428);
    g.face([C,D,wheel(.03,x0,0)],k%2?0x869196:0xd6d9dc)
   }
  }
  for(let v of [-.22,van?-1.17:-1.25])g.face([P(s*(hw-.038),.962,v),P(s*(hw-.038),.968,v+.097),P(s*(hw-.139),H-.067,v+.138),P(s*(hw-.139),H-.067,v)],dark);
  for(let v of [-1,-.03])F.box(s*hw,.855,v*size,.025,.037,.146,metal);
  F.box(s*(hw+.046),1.053,.891*size,.2,.13,.14,c);
  F.box(s*.535,.763,2.011*size,.356,.143,.086,0xedeee4);
  F.box(s*.563,.796,-2.021*size,.283,.147,.094,0x9c1917);
 }
 F.box(0,.56,2.039*size,.844,.245,.058,dark);
 for(let s of [-1,1])F.box(0,.564,2.076*size*s,.345,.165,.03,short?0xf3bd33:ivory)
}
