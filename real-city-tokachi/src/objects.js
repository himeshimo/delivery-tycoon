// Garden trees are assembled in 3D. Each twig spray has its own transparent
// silhouette. The pierced shadows and tree crowns share the same atlas.
function leafSprays12(){
 const c=canvas(1024,1024),p=c.getContext('2d'),saved=seed;seed=801;
 for(let t=0;t<4;t++){
  p.save();p.translate(t%2*512+256,floor(t/2)*512+256);
  let clumps=[];
  for(let i=0;i<128;i++){
   let a=i*2.399,r=(183+21*sin(a*5+t))*sqrt(rnd()),x=r*cos(a),y=r*sin(a);
   clumps.push({x,y,light:clamp(.26+.5*rnd()-.0018*y-.0005*x,.09,1),width:15+rnd()*30})
  }
  clumps.sort((a,b)=>a.light-b.light);
  for(let {x,y,width:w,light:k} of clumps){
   p.strokeStyle='rgba(47,41,27,.91)';p.lineWidth=1.6;
   p.beginPath();p.moveTo(0,53);p.quadraticCurveTo(x*.65,y*.54+40,x,y);p.stroke();
   for(let j=0;j<105;j++){
    let a=2.399*j,r=w*sqrt(rnd()),v=r*sin(a);
    const b=clamp(k-.005*v+.4*(rnd()-.52),.04,1);
    p.fillStyle='rgb('+round(15+b*107)+','+round(36+b*120)+','+round(26+b*56)+')';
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
 g.pole(x,z,0,h*.54,h*.016,0x514637,7);
 for(let j=0;j<9;j++){
  let b=j*2.399+angle,dx=w*(.42+rnd()*.34)*cos(b),dz=w*(.42+rnd()*.34)*sin(b),y=h*(.5+j*.045+rnd()*.046);
  if(j%2===0){
   let r=h*.009,X=x+dx,Z=z+dz;
   for(let i=0;i<2;i++){
    let u=cos(i*pi*.5+b)*r,v=sin(i*pi*.5+b)*r;
    g.face([[x-u,h*.28,z-v],[x+u,h*.28,z+v],[X+u*.38,y,Z+v*.38],[X-u*.38,y,Z-v*.38]],0x584635)
   }
  }
  treeSpray12(g,x+dx,y,z+dz,w*1.58,h*.39,b+1.55,-.43+rnd()*.84,c,j%4)
 }
 for(let j=0;j<3;j++)treeSpray12(g,x,h*.674,z,w*1.63,h*.658,j*pi/3+angle,0,c,(t+j)%4);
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
