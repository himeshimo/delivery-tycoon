// Local preview vehicles. Original generic bodies, no imported images or vehicle branding.
'use strict';
window.PlazaVehicles=(()=>{

function rcLettering(T, name, ink, ratio=5, italic=false){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=Math.round(512/ratio)
  const g=canvas.getContext('2d')
  g.textAlign='center'
  g.textBaseline='middle'
  g.font=(italic?'italic ':'')+'bold '+Math.floor(canvas.height*.84)+'px Arial, sans-serif'
  g.fillStyle=ink
  g.fillText(name,256,canvas.height*.52,492)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshStandardMaterial({map,alphaTest:.34,roughness:.46,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  mat.name='rc-lettering-'+name
  return mat
}

function rcBusName(T,root){
  const mat=rcLettering(T,'川崎市バス','#174a75',6)
  for(const side of [-1,1]){
    const placard=new T.Mesh(new T.PlaneGeometry(1.15,.18),mat)
    placard.position.set(side*1.148,.70,-1.25)
    placard.rotation.y=side*Math.PI/2
    root.add(placard)
  }
}

 function model(T,bus){
  const b=[{v:[],c:[],i:[]},{v:[],c:[],i:[]}],root=new T.Group;
  const glass=0x273d4d,white=0xf1efea,black=0x162535,tyre=0x202225,trim=0x697a80,steel=0xb4c1c3;
  function face(points,c,lit=false){
   const g=b[+lit],j=g.v.length/3,color=new T.Color(c);
   for(const p of points){g.v.push(...p);g.c.push(color.r,color.g,color.b)}
   for(let i=2;i<points.length;i++)g.i.push(j,j+i-1,j+i)
  }
  function shell(x,y,z,w,h,d,c,lit=false,topW=w,topD=d,dz=0){
   const ring=(r,s,a,o)=>[[x-r,a,z-s+o],[x+r,a,z-s+o],[x+r,a,z+s+o],[x-r,a,z+s+o]];
   const low=ring(w/2,d/2,y,0),hi=ring(topW/2,topD/2,y+h,dz);
   face(low,c,lit);face(hi.slice().reverse(),c,lit);
   for(let j=0;j<4;j++){const n=(j+1)%4;face([low[j],hi[j],hi[n],low[n]],c,lit)}
  }
  function wheels(x,z,r){
   for(let j=0;j<16;j++){
    const f=(a,s,u)=>[x+Math.sign(x)*s,r+r*Math.cos(a*Math.PI/8)*u,z+r*Math.sin(a*Math.PI/8)*u];
    face([f(j,.12,1),f(j+1,.12,1),f(j+1,-.13,1),f(j,-.13,1)],tyre);
    face([f(j,.12,1),f(j+1,.12,1),f(j+1,.12,.58),f(j,.12,.58)],tyre);
    face([f(j,.12,.58),f(j+1,.12,.58),[x+Math.sign(x)*.15,r,z]],j%2?trim:steel)
   }
  }
  const w=bus?2.29:1.795,d=bus?9.35:4.43;
  if(bus){
   shell(0,.32,0,w,2.44,d,white);
   shell(0,2.76,0,w,.169,d,0xe0e8ea,false,w-.09,d-.12);
   shell(0,2.916,.66,1.63,.221,3.59,0xafbdc2);
   for(let x of [-.57,0,.57])shell(x,3.133,.79,.39,.03,1.59,trim);
   shell(0,.285,0,w+.014,.311,d+.04,0x1466a2);
   shell(0,.81,0,w+.024,.195,d+.055,0x1280ba);
   shell(0,1.048,0,w+.039,.071,d+.068,0x50c5cc);
   shell(0,1.138,0,w+.015,1.319,d+.023,glass);
   shell(0,.994,-4.705,2.124,1.674,.04,glass);
   shell(0,2.219,-4.747,1.918,.363,.045,tyre);
   for(let j=-4;j<=4;j++)shell(j*.147,2.325,-4.779,.107,.142,.03,0xffbc53,true);
   for(let i of [-1,1]){
    for(let j=-4;j<5;j++)shell(i*1.166,1.116,j*1.021,.037,1.353,.058,0x293038);
    shell(i*1.166,1.93,0,.042,.038,9.25,trim);
    shell(i*1.23,2.14,-4.354,.27,.08,.067,black);
    shell(i*1.338,1.873,-4.328,.117,.336,.152,black)
   }
   for(let t of [-3.948,.472]){
    shell(-1.176,.356,t,.048,2.103,1.157,tyre);
    for(let i of [-1,1])shell(-1.21,.548,t+i*.27,.024,1.763,.463,0x365969);
    shell(-1.231,1.098,t,.017,.091,1.04,0xe8ae3a)
   }
  }else{
   shell(0,.273,0,w,.626,d,black,false,w-.061,d-.106);
   shell(0,.818,.222,w-.057,.754,3.375,glass,false,1.44,2.59,.134);
   shell(0,1.573,.35,1.455,.084,2.602,black,false,1.346,2.352);
   shell(0,1.658,-.071,.681,.148,.227,0xffebaa,true,.569,.205);
   shell(0,.467,-2.208,1.001,.256,.04,trim);
   for(let t=0;t<4;t++)shell(0,.481+t*.064,-2.237,.964,.024,.036,steel);
   for(let i of [-1,1]){
    shell(i*.894,.705,.127,.026,.047,3.95,0xd9ac58);
    for(let a of [-.937,.153,1.527])shell(i*.807,.861,a,.117,.725,.093,black,false,.035,.126,a<-.7?.216:0);
    shell(i*.978,1.006,-.99,.234,.103,.136,black);
    for(let a of [.042,1.251])shell(i*.897,.795,a,.032,.037,.18,steel)
   }
  }
  for(let i of [-1,1]){
   for(let s of [-1,1])wheels(i*(w*.5-.087),s*(bus?2.73:1.412),bus?.428:.318);
   shell(i*w*.375,.608,-d*.5-.028,w*.166,.112,.058,0xfff1cf,true);
   shell(i*w*.399,.654,d*.5+.022,.255,.155,.079,0xff3f1c,true)
  }
  for(let side of [-1,1])shell(0,.348,side*(d/2+.048),.39,.159,.04,0x196343);
  for(let [i,batch] of b.entries()){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(batch.v,3));g.setAttribute('color',new T.Float32BufferAttribute(batch.c,3));g.setIndex(batch.i);g.computeVertexNormals();
   const opts={side:T.DoubleSide,vertexColors:true};
   const m=new T.Mesh(g,i?new T.MeshBasicMaterial(opts):new T.MeshStandardMaterial({...opts,roughness:.59,metalness:.13}));root.add(m)
  }
  if(bus)rcBusName(T,root)
  return root
 }
 return {model};
})();
