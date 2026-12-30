// Project REAL CITY • station landmarks. Positions [east,north,altitude] in metres.
// The building indices below are for the bundled PLATEAU snapshot only. See docs/stations.md.
'use strict';
window.Stations=(()=>{
 const ids=[7653,7710,5967,6453,6963,5918,6191,6595,5517,5524,6538,7160,3406,3801,3867,4146,8437,8773];
 function create({T,scene,osm,H,w,buildings,rail}){
  const B=buildings?.buildings||buildings;
  if(!B?.[7653]||B[7653][1][0]!==113.3||B[6538][1][0]!==-323.2) return {update(){}};
  const {max,min,sin,cos,hypot,PI}=Math;
  const colorCache=new Map(),groups=[],lit=new T.MeshBasicMaterial({vertexColors:true});
  const plain=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  lit.side=T.DoubleSide;
  let batches,site;
  const luminous=[];
  const halls=[],displays=[],live=!!window.StationSystems03;
  function hall(id,f,floor){
   halls.push({id,f:(u,v,h=0)=>f(u,v,h+floor)})
  }
  function board(id,a,b,clear,reverse){
   displays.push({id,f:frame(...a,b[1]-a[1],a[0]-b[0]),clear,reverse})
  }
  const art=window.StationArt.mount(T,worldPoint,sideFace);
  function worldPoint(a){return [a[0],a[2],-a[1]]}
  function sideFace(c,pts,k){face(c,pts,k)}
  const plate=(...args)=>art.panel(site.near,...args);
  const ivory=0xf1eee5, brown=0x392f30, wood=0x624839, steel=0x71808a, silver=0xc5cad0,
    charcoal=0x323d46, nightglass=0x33495a, gray=0x8d8d88, glass=0x73909e, pale=0xdce1de,
    yellow=0xe2b945, light=0xfff2c8, blue=0x2783b4, green=0x26765a;
  const world=p=>[p[0],p[2],-p[1]];
  
  // Local +u is right, +v away from an observer standing in front of the façade.
  function frame(x,y,z,dx=1,dy=0){
   let l=hypot(dx,dy);dx/=l;dy/=l;
   return (u,v,h=0)=>[x+dx*u-dy*v,y+dy*u+dx*v,z+h]
  }
  function start(x,y){
   site={x,y,group:new T.Group,near:new T.Group};groups.push(site);scene.add(site.group);site.group.add(site.near);
   batches=Array.from({length:4},()=>({p:[],c:[],i:[]}));
  }
  function finish(local){
   batches.forEach(({p,c,i},k)=>{
    if(!p.length)return;
    const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();
    let mesh=new T.Mesh(g,k===2?lit:local||plain);
    mesh.castShadow=k===0||k===3;mesh.receiveShadow=k!==2&&k!==3;
    (k===0||k===3?site.group:site.near).add(mesh);
   })
  }
  function face(c,pts,k=0){
   const b=batches[k], i=b.p.length/3;
   if(!colorCache.has(c))colorCache.set(c,new T.Color(c));
   const color=colorCache.get(c);
   for(const v of pts){b.p.push(...world(v));b.c.push(color.r,color.g,color.b)}
   b.i.push(i,i+1,i+2);
   if(pts.length===4)b.i.push(i,i+2,i+3)
  }
  // Soft sky reflection, using only vertex colours (no image or cube map).
  function glassFront(f,x,y,z,w,h,base,sky){
   const b=batches[1];
   face(base,[f(x-w/2,y,z),f(x+w/2,y,z),f(x+w/2,y,z+h),f(x-w/2,y,z+h)],1);
   if(!colorCache.has(sky))colorCache.set(sky,new T.Color(sky));
   const t=colorCache.get(sky),j=b.c.length-6;
   b.c.splice(j,6,t.r,t.g,t.b,t.r,t.g,t.b)
  }
  function skin(c,a,b,k=0){
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;face(c,[a[i],a[j],b[j],b[i]],k)
   }
  }
  function prism(c,a,b,k=0){skin(c,a,b,k);face(c,a.slice().reverse(),k);face(c,b,k)}
  function box(f,x,y,z,w,d,h,c,k=0){
   const rect=t=>[f(x-w/2,y-d/2,t),f(x+w/2,y-d/2,t),f(x+w/2,y+d/2,t),f(x-w/2,y+d/2,t)];
   prism(c,rect(z),rect(z+h),k)
  }
  function beam(a,b,w,c,k=1,h=w){
   const [x,y,z]=a,l=hypot(b[0]-x,b[1]-y);
   if(l<.001)return box(frame(x,y,min(z,b[2])),0,0,0,w,w,Math.abs(b[2]-z),c,k);
   const f=frame(x,y,z,b[0]-x,b[1]-y), dz=b[2]-z,r=hypot(l,dz),u=dz*h/(2*r),v=l*h/(2*r);
   const section=(m,t)=>[f(m+u,-w/2,t-v),f(m+u,w/2,t-v),f(m-u,w/2,t+v),f(m-u,-w/2,t+v)];
   prism(c,section(0,0),section(l,dz),k)
  }
  function roundColumn(f,u,v,z,h,r,c,k=1){
   const ring=t=>Array.from({length:10},(_,i)=>f(u+r*cos(i*PI/5),v+r*sin(i*PI/5),t));
   skin(c,ring(z),ring(z+h),k)
  }
  function footprint(i){
   const p=B[i][1],out=[];
   for(let j=0;j<p.length;j+=2)out.push([p[j],p[j+1]]);
   return out
  }
  function slab(points,top,h,c,k=0){
   const rings=[top-h,top].map(t=>points.map(([x,y])=>[x,y,t]));
   skin(c,...rings,k);
   const tris=T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]);
   for(const indices of tris)for(const ring of rings)face(c,indices.map(i=>ring[i]),k)
  }
  // Secondary platform panels. Station entrances use independently traced plates.
  function panel(f,u,v,h,w,d,paint){
   const canvas=document.createElement('canvas');canvas.width=Math.min(1536,Math.round(256*w/d));canvas.height=256;
   const g=canvas.getContext('2d'),W=canvas.width;g.textBaseline='middle';g.textAlign='center';
   paint(g,W);
   const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const m=new T.MeshBasicMaterial({map:tex,alphaTest:.31,side:T.DoubleSide});
   const geo=new T.BufferGeometry, p=[[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([a,b])=>world(f(u+a*w/2,v,h+b*d/2)));
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geo.setIndex([0,1,2,0,2,3]);
   site.near.add(new T.Mesh(geo,m));luminous.push(m)
  }
  function sign(f,x,y,z,w,h,name,en,color='#262634',bg='',prefix='',tint='#196b47'){
   panel(f,x,y,z,w,h,(g,W)=>{
    if(window.Signage?.paint(g,window.Signage.stationKey(name,prefix,bg),W,256))return;
    if(bg){g.fillStyle=bg;g.fillRect(0,0,W,256)}
    const txt=(label,pt,u,v,clr,maxWidth)=>{
     g.fillStyle=clr;g.font='bold '+pt+'px "Yu Gothic", Meiryo, sans-serif';g.fillText(label,u*W,v,maxWidth*W)
    };
    if(prefix)txt(prefix,prefix==='JR'?142:91,.18,106,tint,.29);
    txt(name,142,prefix?.65:.5,91,color,prefix?.64:.93);
    txt(en,59,prefix?.64:.5,206,color,prefix?.64:.91)
   })
  }
  function walkwayRail(f,low,high,y,z1,z2=z1){
   for(const h of [.13,.74,1.08])beam(f(low,y,z1+h),f(high,y,z2+h),.065,h===1.08?charcoal:silver);
   const count=Math.ceil(Math.abs(high-low)/2.5);
   for(let i=0;i<=count;i++)box(f,low+(high-low)*i/count,y,z1+(z2-z1)*i/count,.075,.075,1.08,steel,1)
  }
  function doors(f,x,y,z,w,h,accent){
   box(f,x,y+.21,z,w,.36,h,0x23262a);
   for(let i=0;i<6;i++){
    const a=x+(i-2.5)*w/6;
    box(f,a,y,z+.16,w/6-.06,.10,h-.56,i%3===1?0x3c5057:0x303d42,1);
    glassFront(f,a,y-.065,z+.17,w/6-.071,h-.6,0x494847,0x1b2930);
    box(f,a,y-.14,z+.9,w/6,.22,.10,accent,1);
    box(f,a,y-.1,z+h-.55,w/6-.12,.12,.09,light,2)
   }
  }
  function queueShelter(f,x,y,w,base){
   box(f,x,y,base+3.05,w,2.15,.16,brown);
   box(f,x,y,base+3,w-.08,2.03,.06,0xc6a67b,1);
   for(let i=-w/2+1;i<w/2;i+=5.5){
    box(f,x+i,y+.38,base-1,.21,.21,4.04,brown,1);
    box(f,x+i,y+.26,base,.11,.04,2.89,0xad8959,1);
    beam(f(x+i,y+.38,base+2.53),f(x+i,y-.56,base+3),.09,brown)
   }
   box(f,x,y,base+2.95,w-.65,.09,.048,light,2)
  }
  function entryStairs(a,b,width,canopy=false,walkWidth=width){ // a at the upper landing
   const len=hypot(b[0]-a[0],b[1]-a[1]),dz=b[2]-a[2],f=frame(...a,b[0]-a[0],b[1]-a[1]),n=Math.ceil(-dz/.176);
   beam(f(0,0,-.42),f(len,0,dz-.42),walkWidth,steel,0,.6);
   for(let i=0;i<n;i++){
    box(f,(i+.5)*len/n,0,dz*(i+1)/n-.25,len/n+.003,walkWidth,.25,i%9===0?gray:silver,1);
    if(i%9===0)box(f,i*len/n+.04,0,dz*(i+1)/n,.06,walkWidth,.01,yellow,1)
   }
   for(let y of [-width/2,width/2]){
    beam(f(0,y,-.43),f(len,y,dz-.43),.25,pale,0,1.15);
    walkwayRail(f,0,len,y,0,dz)
   }
   if(canopy){
    if(walkWidth===width)walkwayRail(f,0,len,.19,0,dz);
    for(let y of [-width/2,width/2]){
     beam(f(0,y,3.5),f(len,y,dz+3.5),.22,silver,0,.35);
     for(let i=0;i<4;i++)box(f,i*len/3,y,dz*i/3,.16,.16,3.47,pale,1)
    }
    for(let i=-1;i<=1;i++)beam(f(0,i*width/3,3.5),f(len,i*width/3,dz+3.5),width/3-.03,i===0?0xb3ced2:ivory,0,.14);
    for(let i=0;i<=12;i++)box(f,len*i/12,0,3.56+dz*i/12,.10,width,.08,silver,1);
    box(f,len+1,0,dz+3.30,2.4,width+.3,.25,pale);
   }
  }
  // Positions adjacent to the track centrelines, clipped to leave space for a 2.85 m wide car.
  function trace(indices,axis) {
   const pts=[];
   for(const i of indices){
    const p=osm.rails[i].p;
    for(let j=0;j<p.length;j+=2)pts.push([p[j+axis],p[j+1-axis]])
   }
   pts.sort((a,b)=>a[0]-b[0]);
   return x=>{
    let j=1;while(j<pts.length-1&&pts[j][0]<x)j++;
    let a=pts[j-1],b=pts[j];
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]||1)
   }
  }
  function platform(left,right,axis,start,end,mode){
   if(window.NambuRail)return;
   const A=trace(left,axis),R=right&&trace(right,axis);
   const section=t=>{
    const nearest=(tr,side)=>tr(t)+side*1.99*hypot(1,(tr(t+.15)-tr(t-.15))/.30);
    const a=nearest(A,R?1:-1),b=R?nearest(R,-1):a-5.4;
    const x=axis?(a+b)/2:t,y=axis?t:(a+b)/2,z=mode==='od'?34.5:H(x,y)+.2;
    return {x,y,z,a,b,t}
   };
   const endOf=t=>mode==='jr'&&t>108&&t<171;
   const len=end-start,n=Math.ceil(len/6.2);
   for(let i=0;i<n;i++){
    const A=section(start+len*i/n),B=section(start+len*(i+1)/n);
    if((A.b-A.a)*(B.b-B.a)<=0||Math.abs(A.b-A.a)<.45||Math.abs(B.b-B.a)<.45)continue;
    const pos=(s,f,h)=>axis?[s.a+(s.b-s.a)*f,s.t,s.z+h]:[s.t,s.a+(s.b-s.a)*f,s.z+h];
    const rib=(s,h)=>[pos(s,0,h),pos(s,1,h),pos(s,1,h+.36),pos(s,0,h+.36)];
    prism(silver,rib(A,.77),rib(B,.77));
    beam(pos(A,.5,.38),pos(B,.5,.38),Math.min(1.3,Math.abs(A.b-A.a)/2),charcoal,0,.80);
    for(let j of [0,1]){
     let edge=s=>pos(s,j+(1-j*2)*min(.3,.53/Math.abs(s.b-s.a)),1.15);
     beam(edge(A),edge(B),.21,yellow,1,.035)
    }
    if(endOf(A.t))continue;
    const clear=mode==='od'?5.41:4.91;
    if(live&&i===Math.floor(n*.20)-(Math.floor(n*.20)%2)+1&&Math.abs(A.b-A.a)>2.1){
     const ways=left.concat(right||[]).map(i=>Number(String(osm.rails[i].id).replace(/^w/,'')));
     const active=rail?.trains?.some(tr=>tr.spec.route.some(w=>ways.includes(Math.abs(w))));
     board(mode,pos(A,.5,1.13),pos(B,.5,1.13),clear-1.13,!active)
    }
    prism(0x767b80,rib(A,clear),rib(B,clear));
    if(i%2===0){
     beam(pos(A,.5,1.13),pos(A,.5,clear),.19,steel,0);
     beam(pos(A,0,clear-.12),pos(A,1,clear-.12),.14,silver,1,.20);
     for(const j of [.11,.89])beam(pos(A,.5,clear-.93),pos(A,j,clear-.2),.11,steel)
    }
    for(const j of [.2,.8])beam(pos(A,j,clear-.24),pos(B,j,clear-.24),.08,light,2,.06);
    if(i%6===3){
     const f=frame(A.x,A.y,A.z,B.x-A.x,B.y-A.y);
     box(f,0,0,3.46,2.86,.12,.72,ivory,1);box(f,0,0,3.56,2.87,.15,.12,mode==='jr'?green:blue,1);
     for(let j of [-1,1])box(f,j,0,4.18,.04,.04,clear-4.18,steel,1);
     box(f,0,0,1.32,2.7,.56,.25,wood,1);
     box(f,0,.24,1.53,2.7,.08,.53,wood,1);
    }
   }
  }

  // Original overhangs and heights on the open platform roofs. Two footprints include
  // a high end adjoining the enclosed building, and a lower portion over the tracks.
  function roofProfile(i){
   const outline=footprint(i),z0=Math.min(...outline.map(p=>H(...p)))+5.17;
   const top=outline.map(([x,y])=>{
    let h=B[i][0];
    if(i===5967)h=6.1+(h-6.1)*min(1,max(0,(185-x)/9));
    if(i===6191)h=6.6+(h-6.6)*min(1,max(0,(x+383)/8));
    return [x,y,H(x,y)+h]
   });
   const back=outline.map(([x,y])=>[x,y,z0]);
   skin(0x747d80,back,top);
   for(const faceIds of T.ShapeUtils.triangulateShape(outline.map(([x,y])=>new T.Vector2(x,y)),[])){
    face(0x8d9395,faceIds.map(j=>top[j]));
    face(0x697175,faceIds.map(j=>back[j]))
   }
   for(let j=0;j<top.length;j++)beam(top[j],top[(j+1)%top.length],.11,silver,1,.16)
  }
  // Mukogaoka-yuen north. Coordinates were fitted to the sign/window ratios of
  // the supplied front view, keeping the existing survey footprint and ridge.
  const washLights=[];
  function northEntry(f,w,e,cz,offset,cover){
   const chalk=0xfffbef,rim=0xe4dfd4,lintel=0xd7d0c0, iron=0x302c33;
   // Recessed central sash, three muntins and a cast-plaster roundel.
   for(const s of [-1,1]){
    box(f,s*.556,-.109,5.352,.173,.172,1.568,0xf7f2e5,1);
    box(f,s*.497,-.212,5.367,.031,.058,1.537,lintel,1);
    box(f,s*.642,-.135,6.726,.272,.205,.216,rim,1);
    box(f,s*.642,-.186,6.81,.308,.155,.043,chalk,1);
    box(f,s*3.66,-.102,4.294,.13,.092,.9,rim,1);
    box(f,s*3.66,-.09,4.239,.26,.134,.12,0xe5dfd5,1);
   }
   const ring=(x,z,r,thickness,y,col,steps=32,arc=2*PI)=>{
    const point=n=>f(x+r*cos(arc*n/steps),y,z+r*sin(arc*n/steps));
    for(let i=0;i<steps;i++)beam(point(i),point(i+1),thickness,col,1,thickness)
   };
   for(let j=0;j<24;j++){
    const a=n=>f(.711*cos(n*PI/24),-.121,6.941+.68*sin(n*PI/24));
    face(0xf7f2e5,[f(0,-.121,6.941),a(j),a(j+1)],1)
   }
   ring(0,6.947,.689,.115,-.166,chalk,24,PI);
   ring(0,7.242,.225,.041,-.182,0xddd6c5);
   ring(0,7.242,.194,.022,-.193,chalk);
   for(let s of [-1,1]){
    beam(f(0,-.194,7.109),f(s*.145,-.194,7.31),.012,lintel);
    beam(f(0,-.194,7.109),f(s*.055,-.194,7.37),.015,lintel)
   }
   box(f,0,-.151,6.932,1.533,.208,.139,chalk,1);
   box(f,0,-.21,6.929,1.571,.117,.029,lintel,1);
   box(f,0,-.169,5.21,1.431,.259,.194,chalk,1);
   box(f,0,-.212,5.393,1.462,.193,.04,0xa6a093,1);
   face(0xede9df,[f(-.642,-.104,5.21),f(.642,-.104,5.21),f(0,-.104,4.708)],1);
   for(let j=0;j<3;j++)box(f,0,-.146,5.16-.128*j,1.146-.303*j,.136,.041,rim,1);
   // Vented plaster reveal at the left of the sign.
   box(f,-3.045,-.084,3.643,.357,.048,.364,0x5c5654,1);
   for(let j=0;j<3;j++)box(f,-3.045,-.12,3.655+j*.107,.333,.07,.083,rim,1);
   // Individual navy letters. The English line is fixed to a thin white rail.
   const width=4.186,height=width/7.42,center=4.277;
   box(f,.788,-.03,center-height*.504,1.949,.055,.139,0xfefdf4,1);
   box(f,.788,-.033,center-height*.504-.026,1.954,.051,.026,0xaba99e,1);
   plate(f,'odNorth',0,-.061,center,width,height,.042,0x353943,-.057);
   // Dark metal fascia with the white front edge and standing seam canopy.
   box(f,offset,-2.651,cz-.084,cover,.148,.34,iron,1);
   box(f,offset,-2.739,cz+.005,cover,.048,.139,ivory,1);
   box(f,offset,-2.744,cz+.164,cover,.05,.051,0x726765,1);
   face(0x372f34,[f(-1.984,-2.62,cz+.216),f(9.802,-2.62,cz+.216),f(9.802,-.085,cz+.362),f(-1.984,-.085,cz+.362)],1);
   for(let x=-1.905;x<9.77;x+=.35)beam(f(x,-2.609,cz+.23),f(x,-.085,cz+.394),.048,0x534d4a,1,.041);
   box(f,offset,-.142,cz+.335,cover,.124,.066,0x403937,1);
   box(f,offset,-2.654,cz+.201,cover,.103,.051,0x312e33,1);
   for(const x of [-1.727,-.82,.882,1.747,5.61,7.62,9.23]){
    box(f,x,-.59,cz+.251,.235,.232,.048,iron,1);
    for(let s of [-1,1])box(f,x+s*.103,-.61,cz+.29,.023,.117,.121,0x565258,1);
    beam(f(x,-.689,cz+.431),f(x,-.528,cz+.369),.222,0x555357,1,.125);
    box(f,x,-.719,cz+.39,.202,.03,.092,0xb0aeaa,1);
    beam(f(x,-.665,cz+.494),f(x,-.525,cz+.441),.206,light,2,.019)
   }
   // A soft wall wash between the four floodlights and window, batched.
   const verts=[],rgb=[],idx=[],nx=72,ny=32;
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=i/nx*7.14-3.57,a=j/ny;
    const h=3.457+a*2.329;
    verts.push(...world(f(x,-.006,h)));
    let v=0;
    for(const u of [-1.727,-.82,.882,1.747])
     v+=Math.exp(-(((x-u)/(.26+a*.89))**2+(a-.29)**2/.27));
    v=min(1,v)*Math.sin(PI*a)**1.46*min(1,((3.57-Math.abs(x))/.77)**2);
    rgb.push(v*.55,v*.436,v*.298);
    const q=verts.length/3-1;
    if(j&&i)idx.push(q-nx-2,q-nx-1,q,q-nx-2,q,q-1)
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);
   const wash=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
   wash.name='向ヶ丘遊園駅 北口 / 壁面照明';wash.visible=false;
   washLights.push(wash);site.near.add(wash);
   // Ticket-area fare chart, wall lanterns and dark casing of the entrance.
   box(f,-.09,.162,1.823,2.213,.156,1.078,0x463d3b,1);
   box(f,-.09,.075,1.895,2.063,.041,.881,0xd6d1be,1);
   for(let j=0;j<4;j++){
    const yy=2.046+j*.137;
    box(f,-.09,.05,yy,1.844,.023,.023,[0xb5895c,0x497b9d,0x77976e,0x995e57][j],1);
    for(let i=0;i<10;i++)box(f,-.911+i*.179,.028,yy-.022,.022,.019,.049,0x50483e,1)
   }
   for(let x of [-1.46,1.79,4.37,9.085]){
    box(f,x,-.594,-.006,.421,.433,3.081,0x352933,1);
    if(x<0||x>9)beam(f(x,-.595,1.781),f(x,-2.29,3.022),.107,0x342f32);
    box(f,x,-1.394,2.992,.142,2.211,.094,0x3e3538,1);
    box(f,x,-.595,.018,.492,.493,.204,0xd3cdc4,1);
    box(f,x,-.593,2.84,.468,.443,.129,0x29272a,1)
   }
   for(let x of [-2.987,.178,7.903]){
    box(f,x,-.324,2.529,.135,.087,.224,iron,1);
    beam(f(x,-.342,2.717),f(x,-.528,2.766),.036,iron);
    box(f,x,-.528,2.491,.125,.122,.209,0xffe7bd,2);
    for(let s of [-1,1])box(f,x+s*.066,-.598,2.48,.014,.024,.224,iron,1);
    box(f,x,-.528,2.473,.162,.171,.027,iron,1);
    box(f,x,-.528,2.69,.204,.19,.068,iron,1)
   }
   // Lockers to the right of the entrance; tactile route and a low sill.
   for(let j=0;j<5;j++)for(let k=0;k<4;k++){
    const x=7.22+.396*k,z=.161+j*.398;
    box(f,x,.54,z,.379,.55,.382,0xc3beb0,1);
    box(f,x+.129,.251,z+.145,.064,.037,.101,0x4a4342,1)
   }
   box(f,3.65,-1.84,.069,5.4,.267,.026,yellow,1);
   box(f,5.62,.82,.08,3.11,.24,2.956,0x282931,1);
   box(f,6.081,.61,.26,1.485,.126,2.213,iron,1);
   for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    box(f,5.629+k*.457,.515,.404+j*.651,.413,.118,.591,[0x837263,0x525e67,0x7a827c][(j+k*2)%3],1)
   }
   box(f,4.001,-.93,-.166,11.682,3.063,.229,0x876e5c,1);
   box(f,7.381,1.381,.016,4.625,.236,2.98,0x403938,1);
   box(f,8.974,.879,-.078,.419,.984,3.201,0x807871,1);
   for(let u of [1.304,3.962,6.439])box(f,u,-1.597,2.969,1.109,.131,.044,light,2);
   art.view(5,f,2.73,-10.61,3.842,2.73,0,4.051)
  }

  function retroGate(i,north){
   const z=north?H(-335.23,178.24)+.105:H(-359.24,101.17)+.114, old=footprint(i),h=B[i][0];
   const f=north?frame(-335.23,178.24,z,-13.8,-7.4):frame(-359.24,101.17,z,13.6,7.5);
   const w=north?4.77:4.15,depth=north?10.1:8.1,e=north?4.31:5.14;
   slab(old,z+3.08,.33,ivory);
   // Side walls, return wall, and the lower, flat-roofed side wing. Keep the entrance recessed.
   for(let s of [-1,1])box(f,s*(w-.16),depth/2,-.67,.27,depth,e+.67,ivory);
   box(f,0,depth-.2,-.65,w*2,.34,e+.65,0xc2b7a6);
   box(f,0,depth/2,2.97,2*w,depth,e-2.97,north?0xfffffa:ivory,north?3:0);
   const wing=north?7.5:-7.84;
   box(f,wing,depth*.57,-.74,north?5.63:7.52,depth*.71,5.86,0xded7c9);
   box(f,wing,depth*.57,5.12,north?5.84:7.77,depth*.74,.2,brown);
   box(f,wing,.21*depth,3.34,north?4.76:6.76,.14,1.28,glass);
   for(let s=-2;s<=2;s++)box(f,wing+s,.21*depth-.08,3.32,.065,.085,1.32,ivory,1);
   const shape=[[-w,e],[-w*.6,e+(h-e)*.646],[0,h],[w*.6,e+(h-e)*.646],[w,e]];
   for(const y of [0,depth]){
    for(let i=0;i<3;i++)face(north?0xfffffa:ivory,[f(shape[i][0],y,shape[i][1]),f(shape[i+1][0],y,shape[i+1][1]),f(w,y,e)],north?3:0);
   }
   for(let i=1;i<shape.length;i++){
    const [x1,h1]=shape[i-1],[x2,h2]=shape[i];
    beam(f(x1,depth/2,h1),f(x2,depth/2,h2),depth+.56,0x564e4e,0,.19);
    for(let y of [-.32,-.27,depth+.29])beam(f(x1,y,h1),f(x2,y,h2),.125,brown,0,.31);
    for(let j=1;j<=8;j++)beam(f(x1,j*depth/9,h1+.115),f(x2,j*depth/9,h2+.115),.055,0x786c63)
   }
   for(let [a,b] of shape.slice(1,4))box(f,a,-.315,b-.125,.215,.14,.26,brown,1);
   const gw=w*.45, gh=h-(h-e)*.27;
   box(f,0,-.092,gh,2*gw,.125,.12,brown,1);
   for(let a of [-1,0,1])box(f,a*gw*.5,-.092,gh,.082,.12,(h-gh)*(1-Math.abs(a)*.495),brown,1);
   if(north){
    for(let s of [-1,1]){
     const x=3.95*s;
     box(f,x,-.051,e-.046,1.32,.094,.12,0xedddc8,1);
     for(let a of [.01,.158]){
      const p=t=>f(s*(3.774+a+.41*t*t),-.06,e+.142+.436*t-.79*a);
      for(let j=0;j<8;j++)beam(p(j/8),p((j+1)/8),.043,0xe6d8c5)
     }
    }
    box(f,0,-.013,5.12,8.51,.02,.006,0xede0d0,1)
   }
   const windows=north?[0]:[-1.77,1.77];
   for(const x of windows){
    const bot=north?5.37:5.8,wh=north?1.6:1.81;
    box(f,x,-.127,bot-.13,1.32,.26,.15,0xd8cebc,1);
    box(f,x,-.09,bot,.94,.19,wh,brown,1);
    box(f,x,-.196,bot+.05,.82,.08,wh-.1,north?nightglass:0x826648,1);
    glassFront(f,x,-.238,bot+.054,.821,wh-.109,north?0x2b343e:0x664e3c,north?0x64717b:0xa58358);
    for(let j of [-1,0,1])box(f,x+j*.2,-.244,bot,.025,.026,wh,brown,1);
    for(let j=1;j<=4;j++)box(f,x,-.244,bot+wh*j/5,.86,.026,.029,brown,1);
    for(let j=0;j<12;j++){
     const a=t=>f(x+.65*cos(PI*t/12),-.075,bot+wh+.66*sin(PI*t/12));
     beam(a(j),a(j+1),.10,0xd3cabc)
    }
    for(let s of [-1,1])beam(f(x+s*.62,-.094,bot-.13),f(x,-.094,bot-.65),.10,0xd6cdbf)
   }
   if(!north){
    panel(f,0,-.194,7.54,1.46,1.46,(g,W)=>{
     g.translate(W/2,128);g.fillStyle='#332c26';g.beginPath();g.arc(0,0,127,0,PI*2);g.fill();
     g.fillStyle='#fff6d3';g.beginPath();g.arc(0,0,115,0,PI*2);g.fill();g.fillStyle='#2c201c';
     for(let j=0;j<12;j++){g.rotate(PI/6);g.fillRect(-4,87,8,24)}
     g.rotate(-PI*.38);g.fillRect(-7,-63,14,69);g.rotate(PI*.73);g.fillRect(-5,-95,10,106)
    })
   }
   const offset=north?3.91:-5.65,cover=north?11.79:20.6,cz=north?3.12:3.84;
   box(f,offset,-.72,cz,cover,3.8,.21,brown);
   box(f,offset,-2.62,cz+.04,cover,.11,.14,ivory,1);
   for(let j=0;j<cover-.5;j+=.75)box(f,offset-cover/2+j+.32,-.68,cz+.20,.062,3.64,.084,0x6d6666,1);
   box(f,offset,-.6,cz-.09,cover-.26,3.63,.12,0xad9980,1);
   for(let s of [-1,-.37,.37,1]){
    const x=offset+s*(cover/2-.53);
    if(north)continue;
    box(f,x,-.59,-.74,.31,.31,cz+.74,brown);
    box(f,x,-.59,-.67,.45,.45,.96,0xadaba8,1);
    beam(f(x,-.59,cz-1.22),f(x,-2.05,cz),.14,brown);
    box(f,x,-1.92,cz-.149,.59,.14,.059,light,2)
   }
   box(f,north?-3.185:0,0,-.76,north?3.168:.2,.36,3.75,north?0xfcf8ef:ivory,north?3:0);
   if(!live)box(f,0,3.94,-.6,9.2,.23,3.65,brown);
   box(f,0,1.3,-.54,9.13,6.47,.592,0xafa28e);
   const entryX=north?2.27:0;
   if(live)hall(north?'north':'south',f,.056);
   else{
   doors(f,entryX,3.28,.03,north?4.42:6.51,2.68,blue);
   for(let a=0;a<4;a++){
    const x=entryX+(a-1.5)*.94;
    box(f,x,2.31,.04,.28,1.5,.91,steel,1);
    box(f,x,2.31,.96,.28,1.5,.06,blue,1);
    box(f,x,1.55,.63,.14,.04,.17,0x52e6a2,2)
   }
   // Recessed ticket machines under the low eaves and floor guidance strips.
   for(let j=0;j<3;j++){
    const x=(north?-.846:-3.42)+.74*j;
    box(f,x,.16,.05,.72,.44,1.68,0xb2b5ac,1);
    box(f,x,-.078,.94,.55,.04,.46,nightglass,1);
    box(f,x,-.114,1.5,.62,.04,.09,j?blue:green,1);
    box(f,x,-.129,1.076,.35,.044,.18,0x96bfce,1);
    box(f,x,-.109,.67,.37,.069,.078,charcoal,1);
    box(f,x,-.138,.81,.72,.151,.052,0x757a7c,1)
   }
   }
   box(f,entryX,.4,.054,.23,4.9,.023,yellow,1);
   if(north){
    northEntry(f,w,e,cz,offset,cover)
   }else{
    // Canopy-top metal lettering. Open space between each character, exposed fixing rail.
    const u=-6.91,y=-2.36;
    box(f,offset,-2.627,cz+.079,cover,.14,.218,0xe0ded4,1);
    box(f,offset,-2.705,cz+.269,cover,.056,.062,0x565458,1);
    box(f,offset,-2.708,cz+.065,cover,.065,.047,0x423e41,1);
    for(const z of [4.337,4.605])box(f,u,-2.256,z,7.8,.064,.041,0x626268,1);
    for(let j=0;j<6;j++){
     let a=u+(j-2.5)*1.351;
     box(f,a,-2.249,4.24,.028,.06,.743,steel,1);
     beam(f(a,-2.23,4.55),f(a,-1.83,4.047),.039,steel)
    }
    plate(f,'odYuen',u,y,4.873,7.73,1.074,.079,0x414857);
    for(let j of [-1,1]){
     const a=-5.65+j*3.21;
     box(f,a,-.777,-.2,.891,.71,4.045,0x5b514d,1);
     box(f,a,-.777,-.07,.933,.748,.305,0xb5afa3,1);
     for(let z=.245;z<3.73;z+=.155)box(f,a,-1.137,z,.886,.021,.012,0x3d3835,1);
     box(f,a,-1.157,1.029,.934,.105,.12,0x786d5c,1);
     box(f,a,-1.232,2.765,.19,.205,.34,0x353330,1);
     box(f,a,-1.343,2.807,.11,.031,.216,light,2)
    }
    for(let j=-1;j<5;j++){
     box(f,j*.83-1.247,-.492,4.069,.151,.29,.16,charcoal,1);
     box(f,j*.83-1.247,-.592,4.138,.102,.08,.06,ivory,1)
    }
    // Route map, lamps and the enclosure behind the south canopy.
    box(f,-8.277,-.212,.08,3.64,.255,3.21,0xdad5c9,1);
    box(f,-8.277,-.367,1.586,3.21,.102,1.324,0x968b7d,1);
    box(f,-8.277,-.428,1.613,3.151,.028,1.257,0xdadbd2,1);
    for(let i=0;i<6;i++){
     const v=1.82+i*.148;
     box(f,-8.303,-.454,v,2.857,.02,.019,[0xb9504c,0x996f90,0x517267,0x4578a6,0x71889b,0x53766c][i],1);
     for(let j=0;j<10;j++)box(f,-9.64+.293*j,-.468,v-.022,.035,.014,.047,0x45464b,1)
    }
    box(f,-8.27,-.49,1.446,3.161,.031,.121,0x416a8e,1);
    for(let j=0;j<3;j++){
     const a=-9.28+j*1.019;
     box(f,a,-.539,.047,.983,.58,1.381,0xadb7ba,1);
     box(f,a,-.848,.72,.84,.05,.497,nightglass,1);
     box(f,a,-.883,.81,.603,.028,.329,0x608588,1);
     box(f,a,-.905,.54,.566,.067,.11,0x35373a,1)
    }
    art.view(0,f,-9.48,-7.64,1.76,-7.25,-2.19,3.83);
   }
   if(north){
    // Strip along the forecourt. Follow the local DEM outside the entrance threshold.
    for(let j=-8;j<=7;j++){
     const x=j*2;
     for(let i=0;i<4;i++){
      const y=-1.83*i,quad=[[x,y],[x+2,y],[x+2,y-1.83],[x,y-1.83]].map(([u,v])=>{
       const p=f(u,v);p[2]=Math.max(H(p[0],p[1])+.081,z-.02+.081*v);return p
      });
      face((j+i)%2?0xbcb4a6:0xc0b9ac,quad)
     }
    }
    // Bronze downpipes, receptacles and slim service panels under the extended eaves.
    for(const u of [-4.626,4.595]){
     roundColumn(f,u,-.21,-.23,4.42,.063,wood);
     for(let zz of [.31,1.45,2.89])roundColumn(f,u,-.21,zz,.047,.083,steel)
    }
    for(const u of [-8.25,9.48]){
     let h=H(...f(u,-4.41))-z;
     box(f,u,-4.41,h-.04,1.36,.14,2.02,brown,1);
     box(f,u,-4.50,h+.69,1.21,.042,1.11,0xd1d4cd,1);
     for(let k=0;k<6;k++)box(f,u,-4.53,h+.76+.155*k,1.07,.026,.047,k===5?blue:0x919da2,1);
     box(f,u,-4.54,h+1.88,1.47,.44,.068,silver,1)
    }
    queueShelter(f,-11,-4.7,17.1,-.26);
    queueShelter(f,11.9,-4.7,8.3,-.23);
    for(let i of [-1,1]){
     const u=i*5.6;
     for(let j of [-1.48,1.48])box(f,u+j,-5.7,-.74,.068,.068,1.38,brown,1);
     for(let h of [.12,.51])box(f,u,-5.7,h,3,.069,.052,brown,1)
    }
    for(let j=0;j<5;j++){
     const p=f(2.27,-.81-j*1.2);
     box(f,2.27,-.81-j*1.2,Math.max(H(p[0],p[1])+.112-z,-.012+.081*(-.81-j*1.2)),.27,1.21,.028,yellow,1)
    }
   }
  }
  start(-358,134);
  retroGate(6538,true);retroGate(5524,false);
  {
   // Small left-hand annex, clip the track-facing edge only.
   const northTrace=trace([18],0), wing=footprint(7160).map(([x,y])=>[x,max(y,northTrace(x)+2.72)]);
   const z=H(-322,174),f=frame(-325,178.42,z,-4.7,-2.5);
   slab(wing,z+B[7160][0]-.34,7.34,0xdad3ce);slab(wing,z+B[7160][0],.34,brown);
   for(let i of [-1,1])box(f,i*1.16,-.09,4.14,.83,.21,1.85,nightglass,1);
   // Enclosed over-track connection. The Yuen footway polygons include stairs and upper floors.
   const zTop=z+B[5517][0],f2=frame(-371.2,149.2,z,.468,-.884);
   const gate=frame(-371.2,149.2,z,16.4,8.69);
   slab(footprint(5517),zTop,.3,0x807a78);
   // Clerestory and enclosure below the original PLATEAU outline.
   box(gate,10,1.48,6.55,22.1,1.59,4.79,0xc8c3bc);
   box(gate,10,2.33,7.62,21.8,.11,2.08,nightglass,1);
   for(let i=0;i<=12;i++)box(gate,i*1.72,2.46,7.57,.08,.1,2.23,silver,1);
   box(gate,20.11,1.48,-.8,2,1.61,7.4,0xb9b5ac);
   for(let v of [-1.39,1.39]){
    beam(gate(0,v,8.37),gate(18.55,v,1.58),.145,0xd8d0c6,0,3.15);
    beam(gate(0,v,8.5),gate(18.55,v,1.7),.16,glass,1,.85)
   }
   beam(gate(0,0,10),gate(18.55,0,3.22),2.92,silver,0,.23);
   box(f2,23.92,0,6.44,48.1,4,.53,0x808186);
   box(f2,23.92,0,10.2,48.3,4.32,.23,0x747778);
   for(let v of [-1.9,1.9]){
    box(f2,23.92,v,6.97,48.1,.2,3.23,0xc8c7bf);
    box(f2,23.92,v*1.08,8.17,47.95,.12,1.48,nightglass,1);
    for(let j=0;j<=30;j++)box(f2,.07+1.58*j,v*1.13,8.17,.083,.1,1.5,silver,1)
   }
   for(let l of [0,47.2])box(f2,l,0,-.71,2.9,3.9,11.05,0xbfbcb4);
   entryStairs([-371.2,149.2,z+6.95],[-354.8,157.89,z+.16],2.7);
   // Lower flight feeds the paid side of the south gate behind the wall.
   if(live){
    const south=frame(-359.24,101.17,z,13.6,7.5);
    const knee=south(4.53,7.76,3.11);
    entryStairs([-349.18,107.52,z+6.95],knee,2.34);
    entryStairs(knee,south(-2.74,7.76,.16),2.34)
   }else entryStairs([-349.18,107.52,z+6.95],[-364.93,105.83,z+.16],2.7);
  }
  platform([49,54],[18],0,-446,-258,'yuen');
  platform([19],[55],0,-440,-253,'yuen');
  for(const id of [5918,6191,6595,6963])roofProfile(id);
  finish();

  start(120,530);
  const deck=27.3,level=20.59;
  // Restrict supports and elevator shafts to sites clear of surface streets and ground-level tracks.
  const obstacles=[];
  for(const way of [...osm.roads,...osm.rails]){
   const railway=way.kind==='rail';
   if(way.tunnel || way.bridge || !railway&&/^(footway|steps|pedestrian|cycleway|path|platform)$/.test(way.kind))continue;
   const p=way.p,margin=railway?2.39:Math.max(1.8,(typeof w==='function'?w(way):6)*.5)+.42;
   for(let j=2;j<p.length;j+=2){
    const x=p[j-2],y=p[j-1],X=p[j],Y=p[j+1];
    if(max(x,X)<15||max(y,Y)<420||min(x,X)>245||min(y,Y)>688)continue;
    obstacles.push({x,y,dx:X-x,dy:Y-y,margin})
   }
  }
  function safe([x,y],r=.76){
   return !obstacles.some(q=>{
    let u=x-q.x,v=y-q.y,t=min(1,max(0,(u*q.dx+v*q.dy)/(q.dx*q.dx+q.dy*q.dy||1)));
    return hypot(u-q.dx*t,v-q.dy*t)<q.margin+r
   })
  }
  function pier(f,x,y,z,h,s){
   if(!safe(f(x,y),s*.75))return;
   box(f,x,y,z,s,s,h,0xbab7ad);
   box(f,x,y,z+h-.44,s+.39,s+.39,.44,0xb2b0a6);
   box(f,x,y,z+.65,s+.06,s+.06,.87,0x979289,1)
  }
  function stationHall(){
   // Main JR concourse. The frontage is the original PLATEAU 117.1,526.6 → 152,509 edge.
   const f=frame(117.1,526.6,level,34.9,-17.6),outline=footprint(7710),d=deck-level;
   slab(outline,deck,.73,silver);
   // Preserve the whole perimeter at concourse level with the highest roof on the centre block.
   const roof=level+B[7710][0],north=outline.slice(18).concat(outline.slice(0,8),[f(51.7,10),f(-18.4,10)]);
   slab(north,roof,roof-deck,0xb6b9b6);
   const centre=live?[[0,14,15.25,0],[14,36.5,15.25,0]]:[[0,36.5,15.25,0]];
   for(const [from,to,h,y] of [[-18.4,0,14.6,-6.93],...centre,[36.5,51.1,12.66,0],[51.1,64.75,12.66,.95]]){
    const base=d+(live&&from===0?3.52:0);
    let span=to-from,u=(from+to)/2,dh=h-base;
    box(f,u,(10+y)/2,base,span,10-y,dh,0xdcddda);
    box(f,u,(10+y)/2,h,span+.21,10-y+.69,.33,ivory);
    box(f,u,y-.125,base+.27,span,.25,dh-.38,glass);
    for(let a=0;a<3;a++)box(f,u,y-.267,base+.26+a*(dh-.34)/3,span,.045,.08,silver,1);
    const n=Math.ceil(span/1.56);
    for(let i=0;i<n;i++){
     const x=from+span*i/n;
     box(f,x,y-.46,base+.22,.25,.69,dh-.23,ivory);
     box(f,x+.21,y-.28,base+.24,.12,.10,dh-.28,0x536a73,1);
     glassFront(f,x+.123+span/(2*n),y-.258,base+.27,span/n-.07,dh-.38,i%4===2?0x999e9b:0x8895a0,i%2===1?0x4e6983:0x5e7180)
    }
   }
   // Plinth, equipment room and stair cut-out facing the rotary.
   box(f,35,4.01,-.82,32,7.99,d+.85,0xc8c3b9);
   box(f,57.9,5.28,-.8,13.6,8.56,d+.81,0xaba69d);
   for(let x=19.5;x<=51;x+=2.1)box(f,x,-.019,.05,.019,.028,d-.08,0x8d887f,1);
   for(let a of [1.5,3.1,4.67,6.23])box(f,35,-.017,a,32,.035,.029,0x8f8c87,1);
   box(f,35,-.03,d-.13,32.2,.32,.43,0xc4bfb6);
   box(f,36,-.08,1.1,5.9,.13,3.53,0x756e65);
   for(let i=0;i<6;i++)box(f,33.6+i*.95,-.156,1.23,.92,.08,3.24,nightglass,1);
   glassFront(f,36,-.21,1.25,5.57,3.21,0x6d665c,0x354453);
   for(let i=0;i<6;i++)box(f,33.5+i,-.231,1.25,.041,.052,3.21,steel,1);
   box(f,36,-.34,4.54,6.1,.72,.17,silver,1);
   // One precast aggregate panel, recessed seams and individually raised JR lettering.
   box(f,44.62,-.073,2.78,8.55,.097,2.615,0x766357,1);
   plate(f,'stone',44.62,-.13,4.09,8.495,2.56);
   for(let a of [2.791,5.376])box(f,44.62,-.14,a,8.53,.033,.025,0xc6b7a6,1);
   plate(f,'jrWall',44.57,-.141,4.281,7.548,1.659,.088,0x3c3531,.143);
   art.view(2,f,44.53,-7.27,3.56,44.525,0,4.22);
   // Short timber planter at the station wall / kerb. Keep the pedestrian stair landing free.
   box(f,36.93,-.91,-.39,4.2,.97,.91,0x9c7250);
   for(let j=0;j<4;j++)box(f,36.93,-1.42,.049+.11*j,4.18,.052,.031,wood,1);
   for(let j=0;j<13;j++){
    box(f,35.1+j*.3,-.91,.53,.33,.82,.23+.107*cos(j*3.1),j%2?0x668443:0x617547,1);
    box(f,35.1+j*.3,-1.2,.59+.014*j,.092,.091,.105,j%3?0xc25944:0xd6a94e,1)
   }
   // Station forecourt. Short stainless bollards and tactile route by the
   // landing. Place the furniture on the sampled grade, keep every door clear.
   for(let j=0;j<8;j++){
    const u=38.1+1.39*j,v=-5.28,point=f(u,v),base=H(...point)-level;
    if(!safe(point,.42))continue;
    roundColumn(f,u,v,base-.11,.98,.078,steel);
    roundColumn(f,u,v,base+.69,.07,.081,ivory);
    roundColumn(f,u,v,base+.86,.026,.086,charcoal)
   }
   for(let j=0;j<16;j++){
    let x=146.48+.38*j,y=504.92-.196*j,h=H(x,y);
    let ground=frame(x,y,h,1,-.515);
    box(ground,0,0,.027,.44,.34,.038,yellow,1);
    for(let n of [-.1,0,.1])box(ground,0,n,.065,.356,.023,.012,0xffcf5c,1)
   }
   for(let u of [40.5,44.63,48.76]){
    box(f,u,-.29,5.72,1.03,.56,.083,steel,1);
    box(f,u,-.45,5.699,.78,.18,.035,light,2)
   }
   // The concourse spans the three JR tracks.
   for(let y of [1.1,9.7,18.5,27.4])for(let x of [-15,1,27,49])pier(f,x,y,-1.25,d+.52,1.14);
   for(let a=0;a<=13;a++){
    box(f,5+a*2,39,.23,.2,.8,16.84,ivory,1);
    for(let b of [7.61,11.54])box(f,5.98+a*2,39.16,b,1.74,.75,3.04,glass,1)
   }
   if(live){
    hall('jr',f,d+.045);
    box(f,6.95,-.38,d+3.46,13.91,1.14,.67,0x495c66)
   }else{
   box(f,6.95,-.38,d,13.91,1.14,4.13,0x495c66);
   doors(f,6.96,-1.001,d,13.32,3.67,yellow);
   }
   sign(f,6.96,-1.047,d+3.73,8.36,1.03,'JR  登戸駅','Noborito Station','#ffffff','#237552');
   for(let i=0;i<5;i++){
    box(f,2+i*3.03,-1.17,d,.23,.25,3.46,pale,1);
    box(f,1.8+i*2.7,-1.29,d+3.08,2.63,.16,.06,light,2)
   }
   // Escalator and stairs on OSM ways 199094644 / 153685879.
   // The moving pair flanks the middle stairs. Keep the original roof and outside rails.
   entryStairs([131.07,515.78,deck],[147.77,507.21,level+.03],5.87,true,window.Escalator03?2.16:5.87);
   if(!window.Escalator03){
    const stair=frame(131.07,515.78,deck,16.70,-8.57);
    beam(stair(0,1.64,.024),stair(18.76,1.64,level-deck+.04),2.62,0x59636b,1,.106);
    for(let s of [.32,2.93])beam(stair(0,s,1.04),stair(18.76,s,level-deck+1.07),.155,charcoal);
   }
   // Elevator with posts, shaft glazing, horizontal metal joints, and a pedestrian landing at deck level.
   const elevator=frame(127.6,513.1,level,34.9,-17.6);
   box(elevator,0,0,-.66,3.2,3.21,d+4.46,nightglass);
   for(let i of [-1.6,0,1.6])box(elevator,i,-1.61,0,.11,.1,d+3.8,pale,1);
   for(let h=0;h<d+3.8;h+=1.28)box(elevator,0,0,h,3.37,3.37,.094,silver,1);
   box(elevator,0,0,d+3.8,3.79,3.8,.24,ivory);
   box(elevator,0,-1.78,0,1.7,.25,2.4,steel);
   box(elevator,0,-1.91,0,.026,.02,2.4,charcoal,1);
   // Merge the original station footprint with the raised pedestrian deck, except for the stair opening.
   const c=footprint(7653);
   slab(c.slice(0,3).concat([[133.24,518.46],[130.26,512.17]],c.slice(5,14),[[77.67,500.34],[75.61,496.89]],c.slice(14,16),[[72.25,515.13],[83.6,518.6],[93.5,512.5]]),deck,1.04,0xbac0c1);
   const edge=frame(90.3,492.9,deck,37,15.7);
   walkwayRail(edge,0,39.88,.09,0);
   const end=frame(90.3,492.9,deck,-3,1.7);
   walkwayRail(end,0,14.31,0,0);
   walkwayRail(end,3.49,14.41,4.16,0);
   entryStairs([76.65,498.63,deck],[86.45,492.92,level+.03],3.45,true);
   for(const [x,y] of [[89,495],[90,508],[84,514],[103,510],[118,511],[126,510],[113,518]]){
    const support=frame(x,y,level,37,15.7);pier(support,0,0,-.96,d+.1,1.14)
   }
   // Covered passage to the elevated line, central glazed light well and guide strips.
   const path=frame(87.2,499.68,deck,37,15.7);
   const canopy=(u,v,h)=>path(u,v-Math.max(0,v-2)*.52*Math.min(1,Math.max(0,1-u/9)),h);
   for(const s of [-1,1]){
    box(canopy,18.4,4.64*s,4.21,37.7,6.06,.41,0xc8c9c6);
    box(canopy,18.4,8.03*s,4.44,37.9,1.05,.21,0xa4bec5);
    box(canopy,18.4,1.65*s,4.17,37.87,.29,.45,0x8f9391);
    box(canopy,18.4,3.4*s,4.13,36.67,.1,.085,light,2);
    for(let i=0;i<39;i++)box(canopy,i-.5,7.81*s,4.36,.08,1.54,.09,ivory,1)
   }
   for(let i=0;i<=7;i++){
    let x=i*5.12;
    box(canopy,x,0,4.07,.23,15.52,.36,ivory);
    for(let s of [-1,1]){
     if(s<0||i>1)roundColumn(path,x,s*7.26,0,4.21,.196,ivory,0);
     beam(canopy(x,s*1.65,4.5),canopy(x,0,5.29),.13,ivory);
     if(i<7){
      const a=canopy(x,s*1.64,4.48),b=canopy(x,0,5.24);
      face(0xbdd6dc,[a,b,canopy(x+5.12,0,5.24),canopy(x+5.12,s*1.64,4.48)]);
      for(let j=1;j<=3;j++)beam(canopy(x+j*1.28,s*1.65,4.51),canopy(x+j*1.28,0,5.29),.076,silver)
     }
    }
   }
   for(let i=0;i<=32;i++)box(path,i*1.09,0,.002,.019,13.2,.008,0xa9aaa7,1);
   for(let j=-6;j<=6;j++)box(path,17.5,j*1.1,.002,35,.019,.008,0xa9aaa7,1);
   box(path,17,0,.017,34,.29,.024,yellow,1);
   beam(path(0,0,.031),[83.01,505.08,deck+.031],.29,yellow,1,.027);
   beam([83.01,505.08,deck+.031],[81.3,501.69,deck+.031],.29,yellow,1,.027);
   for(let i=0;i<6;i++){
    const y=1.54*i-4.61;
    box(path,9.45,y,.016,.36,.63,.021,ivory,1)
   }
   beam(path(34,0,.036),f(6.7,-1.3,d+.036),.29,yellow,1,.026);
   box(path,19.44,0,3.19,.21,3.15,.66,pale,1);
   for(let y of [-1.3,1.3])box(path,19.44,y,3.85,.041,.041,.72,steel,1);
   const direction=frame(...path(19.44,0),15.7,-37);
   sign(direction,0,-.115,3.51,3.11,.6,' ↑  JR 登戸駅','Noborito Station','#356040','#eef0dc');
  }
  stationHall();
  platform([3,2,7],null,0,64,224,'jr');
  platform([38,35,15],[61,60,36,62],0,72,205,'jr');
  for(const id of [5967,6453])roofProfile(id);
  {
   // Odakyu. Retain existing way curvature. Deck width follows the outer rails.
   const west=trace([51,17],1),east=trace([50,23],1),ceiling=32.5;
   const edge=(y,s,z)=>[(s<0?west(y):east(y))+s*2.79,y,z];
   const end=y=>[edge(y,-1,ceiling),edge(y,1,ceiling),edge(y,1,34.15),edge(y,-1,34.15)];
   const shell=y=>[edge(y,-1,39.97),edge(y,1,39.97),edge(y,1,40.26),edge(y,-1,40.26)];
   for(let i=0;i<32;i++){
    const a=453+i*6,b=a+6;
    prism(0xa2a5a3,end(a),end(b));
    prism(0x878f94,shell(a),shell(b));
    for(let s of [-1,1]){
     const mid=h=>[edge(a,s,h),edge(b,s,h)];
     beam(...mid(34.57),.22,0xbfbfc1,0,2.9);
     if(a>493&&a<550)beam(...mid(37.96),.16,0x98b3bc,0,3.86);
     else beam(...mid(39.57),.17,0x98b3bc,0,.75);
     for(let h of [33.17,34.02,35.94,37.22,38.71,39.91])beam(...mid(h),.31,pale,1,.08);
     beam(edge(a,s,33.13),edge(a,s,39.98),.27,pale,1);
    }
    if(i%3===1){
     const width=east(a)-west(a),f=frame((east(a)+west(a))/2,a,ceiling,1,-.49);
     for(const x of [-1,1]){
      const p=f(x*width*.35,0),pa=window.NoboritoPassage;
      // The west row intersects the stair shaft. Offset only that support to
      // the outer edge of the shaft, keeping tracks and viaduct in place.
      if(pa){
       const [u,v]=pa.to(...p);
       if(u> -9.6&&u< -4.78&&v>1.91&&v<19.99){
        const [e,n]=pa.from(-9.89,v),h=H(e,n)-.74;
        pier(frame(e,n,h,1,-.49),0,0,0,ceiling-h,1.24);
        beam([e,n,ceiling-.39],[...p.slice(0,2),ceiling-.39],1.58,0xb2b0a6,0,.74);
        continue
       }
      }
      const h=H(...p)-.74;
      pier(f,x*width*.35,0,h-ceiling,ceiling-h,1.24)
     }
    }
   }
   // Metal fascia, longitudinal service pipes and joints below the Odakyu viaduct.
   for(let i=0;i<31;i++){
    let a=453+6*i,b=a+6;
    for(let s of [-1,1]){
     const p=(t,h,d)=>{let v=edge(t,s,h);v[0]-=s*d;return v};
     beam(p(a,32.24,.46),p(b,32.24,.46),.35,0x878b86,1,.52);
     beam(p(a,32.31,1.13),p(b,32.31,1.13),.15,0x787c7b,1,.19);
     beam(p(a,32.21,.86),p(a,32.21,1.38),.077,0x494d52);
     beam(p(a,32.41,1.8),p(b,32.41,1.8),.16,light,2,.058)
    }
   }
   // Station entrance faces the pedestrian deck to JR.
   const f=frame(81.37,508.43,deck,10,16.3);
   if(live){
    hall('od',f,.05);
    for(const s of [-1,1])box(f,s*9.245,4.74,-.69,7.61,8.99,5.86,0x9aafb3);
    box(f,0,4.74,3.01,10.9,8.99,2.16,0x9aafb3)
   }else box(f,0,4.74,-.69,26.1,8.99,5.86,0x9aafb3);
   for(let i=-6;i<=6;i++){
    const x=i*2;
    if(!live||Math.abs(x)>5.45)box(f,x,.12,0,.08,.32,5.13,silver,1);
    if(!live||Math.abs(x+.95)>5.45)box(f,x+.95,.1,.15,1.82,.27,4.98,i%2?0x99aeb5:0xb2c7c8)
   }
   for(let j=0;j<5;j++){
    if(j<3&&live)for(const s of [-1,1])box(f,s*9.245,-.086,1.17*j,7.61,.19,.084,steel,1);
    else box(f,0,-.086,1.17*j,26.02,.19,.084,steel,1)
   }
   if(!live){
   // Gates seen through the lower entrance. Leave the dark openings readable.
   box(f,0,-.211,.026,10.95,.101,3.16,0x24292a,1);
   box(f,0,-.351,2.523,10.95,.235,.147,0xb7b3a8,1);
   for(let a of [-4.35,-2.09,2.09,4.35]){
    box(f,a,-.45,.02,.214,.54,2.96,0x676e6a,1);
    box(f,a,-.72,1.17,.217,.046,.086,0xa5a99e,1)
   }
   for(let a of [-2.59,.07,3.109])box(f,a,-.57,2.373,1.891,.11,.047,light,2);
   for(let a of [-3.86,-1.93,0,1.93,3.86])box(f,a,-.478,1.86,.76,.192,.397,0x172429,1);
   for(let j=0;j<8;j++)box(f,-3.85+1.101*j,-1.04,2.547,.59,.069,.042,light,2);
   }
   for(let a of [-3.64,3.64])box(f,a,-2.585,.034,.234,4.278,.033,0xb99538,1);
   box(f,0,-.55,3.03,11.1,.83,1.64,ivory);
   if(!live)for(let i=0;i<6;i++){
    let x=(i-2.5)*1.49;
    box(f,x,-1.38,0,.28,1.23,.87,steel,1);
    box(f,x,-1.38,.87,.31,1.27,.09,blue,1);
    box(f,x,-1.78,.97,.25,.32,.09,0x2c4149,1);
    box(f,x,-2.01,.61,.13,.035,.13,0x7ad464,2);
    box(f,x,-.72,2.67,.98,.25,.27,0x182d36,1)
   }
   // The white Odakyu logo wall is mounted on the upper concourse.
   box(f,0,-.99,2.953,11.15,.086,2.261,0xb6bdbd,1);
   box(f,0,-1.056,2.998,10.99,.109,2.158,0xf6f5ef,1);
   // Diffusing glass behind the relief. Its luminance is independent of the roof shadow.
   const opal=new T.MeshBasicMaterial({color:0xfffefa,side:T.DoubleSide});
   const plane=new T.BufferGeometry();
   plane.setAttribute('position',new T.Float32BufferAttribute([[-5.486,3.145],[5.486,3.145],[5.486,5.138],[-5.486,5.138]].flatMap(([u,h])=>world(f(u,-1.118,h))),3));
   plane.setIndex([0,1,2,0,2,3]);site.near.add(new T.Mesh(plane,opal));
   for(let i=0;i<6;i++){
    const x=-5.5+2.2*i;
    box(f,x,-1.125,2.944,.026,.034,2.253,0x838682,1);
    if(i<5)box(f,x+1.1,-1.112,3.021,2.166,.016,.171,i%2?0xbbc4be:0xc4cfce,1)
   }
   for(let z of [2.942,3.674,5.165])box(f,0,-1.13,z,11.1,.058,.045,0x949a9a,1);
   for(let x of [-5.57,5.57]){
    roundColumn(f,x,-.58,0,5.12,.26,ivory,0);
    box(f,x,-1.025,0,.25,.35,5.244,0xbac2bf,1)
   }
   // Glazed band and upright mullions just above the fascia.
   for(let i=-56;i<=56;i++)box(f,i*.098,-1.031,5.226,.022,.08,.49,0x828a83,1);
   box(f,0,-1.035,5.216,11.21,.204,.066,steel,1);
   plate(f,'odGlass',-.498,-1.166,4.119,8.58,1.953,.035,0x4c5052,.009);
   art.view(1,f,-2.07,-9.335,1.735,-.667,-1,3.23);
   // The second sign is a separate blue light box facing the street.
   const street=frame(77.1,496.3,level,8,-4.6);
   {
    const x=-2,y=.72,w=4.55,h=w/5.35;
    box(street,x,1.935,3.04,5.28,2.48,2.89,0xc1c0b9);
    for(let a of [3.1,3.88,4.66,5.44])box(street,x,.681,a,5.29,.019,.017,0x79766d,1);
    for(let u of [-1,1]){
     box(street,x+u*1.72,.666,3.13,.015,.03,2.78,0x66696c,1);
     if(safe(street(x+u*2.35,1.7),.5))box(street,x+u*2.35,1.72,-.32,.56,2.08,3.42,0xb8b6ab);
     box(street,x+u*1.833,2.74,-.01,.09,3.81,3.12,0x62686e,1)
    }
    box(street,x,2.906,2.909,4.534,4.36,.145,0x575456,1);
    for(let j=0;j<4;j++)box(street,x,1.455+j*.939,2.893,1.386,.112,.032,light,2);
    // Direction panel at the plaza link. The station light box is at the west mouth.
    panel(street,x,.503,3.56,4.31,.58,(g,W)=>{g.fillStyle='#174864';g.fillRect(0,0,W,256);g.fillStyle='#fff';g.textAlign='center';g.font='bold 132px Meiryo';g.fillText('↑  小田急線  中央口',W/2,176,W*.92)});
    // Isolate the underpass for local, metre-scale shading without touching the other stations.
    const outer=batches;
    batches=Array.from({length:4},()=>({p:[],c:[],i:[]}));
    window.NoboritoPassage?.mount({T,site,H,frame,box,face,beam,roundColumn,plate,panel,world,glassFront,slab,streetFrame:street});
    const passage=window.NoboritoPassage;
    if(window.UnderpassLight){
     const lighting=window.UnderpassLight(T,plain,batches,passage);
     finish(lighting.surface);
     const original=passage.update;
     passage.update=night=>{original(night);lighting.night.value=+night};
    }else finish();
    batches=outer;
    art.view(3,window.NoboritoPassage.gate,0,-7.8,1.68,0,0,2.98);
   }
   platform([51,17],[53,4],1,455,645,'od');
   platform([52,24],[50,23],1,476,637,'od')
  }
  finish();
  // Main entrance and two platforms in the original map datum. The origin and
  // orientation come from the south-west corner of the PLATEAU station office.
  function shuku(){
   if(!B[8773]||Math.abs(B[8773][1][0]-1021.5)>.1)return;
   start(1018,-74);
   const base=H(988,-82)+.08;
   const axis=frame(983.4,-79.2,base,.90196,-.4319);
   const g=axis;
   const verge=(u,v)=>H(...g(u,v))-base;
   const offset=(u,v,h)=>g(u,v,verge(u,v)+h);
   const trim=0x593e34,post=0xe6ddc9,slate=0x647179,joint=0x9aa1a3;
   // Red and ochre pedestrian apron, draped on grade. Stop before the street.
   const edge=u=>-15.75+u*.364;
   // Adjacent tapered bands share all vertices, preserving each curved boundary.
   for(let j=0;j<24;j++)for(let i=0;i<20;i++){
    const at=(k,l)=>{
     const t=k/24,segments=[0,1.3+5.07*t,12.7+5.92*t,23.5];
     const side=l<6?0:l<14?1:2,den=[0,6,14,20];
     const u=segments[side]+(segments[side+1]-segments[side])*(l-den[side])/(den[side+1]-den[side]);
     return offset(u,edge(u)*t,.081)
    };
    const red=i>=6&&i<14;
    const tone=red?(i%2?0x9c594b:0x9f5e50):(i%2?0xb29b69:0xb39c6b);
    face(tone,[at(j,i),at(j,i+1),at(j+1,i+1),at(j+1,i)],1)
   }
   for(let u=1.4;u<23;u+=2.4){
    const v=edge(u)+.6;
    for(let t of [0,1.58])beam(offset(u+t,v+.364*t,.02),offset(u+t,v+.364*t,.69),.072,steel,1);
    beam(offset(u,v,.69),offset(u+1.58,v+.575,.69),.072,silver,1)
   }
   for(let u of [2.9,16.3]){
    let v=edge(u)+1.54,z=verge(u,v);
    box(g,u,v,z-.04,1.34,.89,.55,0x6d615b,1);
    for(let i=-1;i<=1;i++)box(g,u+i*.405,v,z+.51,.46,.74,.25+.07*i,0x577348,1);
    for(let j=-2;j<=2;j++)box(g,u+j*.19,v-.21,z+.73,.115,.165,.13,j%2?0xd59caa:0xffd4c4,1)
   }
   // A single-storey, recessed gate with a dark fascia and a small gable.
   slab(footprint(3867),base+4.32,.38,trim);
   box(g,8.01,9.34,4.27,11.6,6.73,B[3867][0]-4.27,0x75685e);
   box(g,7.94,6.44,3.75,15.81,13.03,.31,trim);
   box(g,7.94,6.44,3.62,15.75,12.98,.132,0xa29f8f,1);
   box(g,7.94,-.20,3.69,15.92,.35,.68,trim);
   for(let i=0;i<3;i++)box(g,8.46+i*3.38,-.33,3.54,3.16,.12,.054,light,2);
   box(g,7.96,5.4,-.66,15.86,10.97,.89,0xd5cfc2,1);
   for(let t=1;t<27;t++)box(g,t*.58,3.62,.231,.021,7.2,.009,joint,1);
   for(let t=1;t<11;t++)box(g,7.86,t*.58,.233,15.72,.021,.01,joint,1);
   for(let i=0;i<4;i++){
    const u=[.45,8.6,12.48,15.62][i];
    box(g,u,.18,.18,.192,.285,3.55,post,1);
    box(g,u,.18,.12,.52,.53,1.31,post,1);
    box(g,u,.18,.115,.55,.565,.28,0x88969f,1)
   }
   for(let i=0;i<32;i++){
    beam(g(i*.48,.03,i%2?3.57:3.11),g((i+1)*.48,.03,i%2?3.11:3.57),.042,post,1)
   }
   for(let j=0;j<4;j++){
    box(g,7.97,1.3+j*1.9,3.5,15.53,.16,.12,steel,1);
    for(let u of [2.12,6.22,10.38,14.1])box(g,u,1.3+j*1.9,3.441,2.94,.09,.064,light,2);
   }
   // Five-sided gable. The lettering is proud of the flower and river artwork.
   const gw=8.47,gh=gw*448/2560,zc=3.01+gh*.5;
   box(g,4.49,-.229,3.922,8.971,.346,.813,0x543c3f,0);
   for(let j=0;j<=5;j++)box(g,.106+j*1.753,-.413,3.86,.018,.024,.869,0x2e2124,1);
   box(g,4.49,-.178,4.733,8.996,.504,.05,0x302529,1);
   const gable=v=>[g(.255,v,3.01),g(8.725,v,3.01),g(8.725,v,3.01+gh*.25),g(4.49,v,3.01+gh),g(.255,v,3.01+gh*.25)];
   skin(0xb8aea0,gable(-.59),gable(-.37));
   const vertices=gable(-.589);
   for(let j=1;j<4;j++)face(0xefeae3,[vertices[0],vertices[j],vertices[j+1]],1);
   plate(g,'jrGableBase',4.49,-.603,zc,gw,gh);
   plate(g,'jrGableType',4.49,-.61,zc,gw,gh,.026,0x393d44,-.018);
   for(const s of [-1,1]){
    beam(g(4.49,-.56,3.01+gh+.014),g(4.49+s*4.275,-.56,3.01+gh*.25+.014),.227,0x392327,0,.052);
    let u=4.49+1.814*s;
    box(g,u,-.295,4.273,.068,.087,.523,0x55515b,1);
    beam(g(u,-.29,4.71),g(u,-1.087,4.597),.068,0x5d5d62);
    beam(g(u,-1.087,4.597),g(u,-.968,4.448),.165,0x5d5953,1,.176);
    box(g,u,-.982,4.412,.118,.121,.025,light,2);
    box(g,4.49+s*1.707,-.482,2.913,2.126,.211,.082,0xbab0a5,1);
    box(g,4.49+s*1.707,-.534,2.891,2.016,.118,.042,light,2)
   }
   box(g,4.49,-.49,2.955,8.487,.255,.115,0xd4c6b5,1);
   for(const u of [.401,8.568]){
    box(g,u,-.053,.17,.275,.347,2.798,0xddd8c6,1);
    box(g,u,-.083,.117,.31,.367,.401,0x817e83,1)
   }
   art.view(4,g,3.166,-8.135,1.742,4.51,-.56,2.916);
   // Ticket gates, stair flight from the concourse to platform 1, ticket office.
   box(g,11.32,7.12,.18,8.15,6.91,3.63,trim);
   box(g,9.58,3.563,.85,3.62,.12,1.83,glass,1);
   for(let j=0;j<3;j++)box(g,7.71+j*1.82,3.48,.82,.082,.13,1.91,post,1);
   box(g,9.49,3.39,.93,3.78,.53,.096,silver,1);
   if(live)hall('shuku',g,.246);
   else for(let j=0;j<3;j++){
    const u=12.17+j*1.08;
    box(g,u,3.54,.66,.92,.36,1.54,silver,1);box(g,u,3.33,1.31,.71,.073,.52,0x325661,1);
    box(g,u,3.331,.96,.62,.068,.11,0x253734,1);box(g,u,3.34,2.051,.82,.063,.084,green,1)
   }
   box(g,13.04,3.48,2.28,3.36,.08,.73,ivory,1);
   for(let j=0;j<6;j++)box(g,13.09,3.42,2.41+.083*j,2.97,.03,.034,j===4?green:0x888b86,1);
   if(!live){
   for(let j=0;j<5;j++){
    let u=1.3+j*1.28;
    box(g,u,5.5,.20,.37,1.52,.94,0x393c39,1);
    box(g,u,5.5,1.12,.405,1.56,.107,silver,1);
    box(g,u,4.92,1.218,.35,.33,.048,green,1);
    box(g,u,4.72,.84,.18,.046,.11,0x88e4aa,2)
   }
   for(let j=0;j<4;j++){
    const u=1.94+j*1.28;
    box(g,u,5.57,.376,.835,.071,.443,0x36423d,1);
    box(g,u,5.519,.71,.072,.053,.075,green,2);
   }
   }
   box(g,.21,6.86,.15,.21,12.02,3.54,0xc6beb0,1);
   box(g,.33,4.46,1.01,.054,4.37,1.76,0x8b9594,1);
   for(let j=0;j<3;j++)box(g,.355,3.09+1.32*j,1.24,.036,1.06,1.24,0xe5d6ba,1);
   box(g,6.83,2.35,.252,.31,4.45,.025,yellow,1);
   box(g,10,2.31,.254,6.6,.29,.026,yellow,1);
   entryStairs(g(3.95,12.76,1.65),g(3.95,9.34,.245),5.98);
   for(let i of [1.12,3.96,6.76])beam(g(i,9.32,1.24),g(i,12.76,2.65),.069,steel);
   // Utility and elevator volumes. Preserve the PLATEAU contours.
   for(let i of [3406,3801,4146,8437]){
    const orig=footprint(i),h=B[i][0],elevator=i===8437||i===4146;
    const z=H(...orig[0]);
    slab(orig,z+h,h+.45,elevator?0x879197:0xcfc7b1);
    slab(orig,z+h,.145,slate);
    if(!elevator)continue;
    const A=orig[0],B1=orig[1],A1=orig[3],B2=orig[2];
    for(const [a,b] of [[A,A1],[B1,B2]]){
     const W=hypot(a[0]-b[0],a[1]-b[1]),r=frame(...a,z,b[0]-a[0],b[1]-a[1]);
     box(r,W*.5,0,.97,W-.21,.1,h-1.48,glass,1);
     for(let j=1;j<h;j+=1.35)box(r,W*.5,0,j,W+.04,.15,.091,pale,1);
     for(let j=1;j<=2;j++)box(r,j*W/3,0,.9,.069,.15,h-1.26,silver,1)
    }
   }
   // Offset, opposing six-car platforms. Project the long edge of each
   // mapped platform onto the common u axis, bounded by running clearance.
   const lineV=(ids)=>{
    let pts=[];
    for(let id of ids){
     let p=osm.rails.find(a=>a.id==='w'+id).p;
     for(let j=0;j<p.length;j+=2){
      let x=p[j]-983.4,y=p[j+1]+79.2;
      pts.push([x*.90196-y*.4319,x*.4319+y*.90196])
     }
    }
    pts.sort((a,b)=>a[0]-b[0]);
    return x=>{let j=1;while(j<pts.length-1&&pts[j][0]<x)j++;
     const a=pts[j-1],b=pts[j];return a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]||1)}
   };
   const spur=lineV([396041332]);
   if(!window.NambuRail){
   for(const side of [-1,1]){
    const up=side>0,line=lineV(up?[256442612]:[24398924,46152140]),start=up?-70.7:-5.9,end=up?69.9:128.3;
    const width=(u,v)=>up?min(3.62,spur(u)-v-1.74):3.12;
    const locate=(u,h=0)=>{
     const t=line(u),v=t+side*1.81,z=verge(u,t)+.2+1.13+h;
     return (s,b=0)=>g(u,v+side*s*width(u,v),z+b)
    };
    const n=Math.ceil((end-start)/3.5);
    for(let j=0;j<n;j++){
     const a=start+(end-start)*j/n,b=start+(end-start)*(j+1)/n,A=locate(a),D=locate(b);
     const profile=q=>[q(0,-.43),q(1,-.43),q(1),q(0)];
     prism(0x98999a,profile(A),profile(D));
     beam(A(.47,-.88),D(.47,-.88),1.42,charcoal,0,1.04);
     for(let [p,m,c] of [[.052,.205,pale],[.178,.246,yellow],[.115,.039,0xc75b46]])beam(A(p,.017),D(p,.017),m,c,1,.027);
     if(up||a>37){
      for(let h of [.13,.71,1.06])beam(A(.979,h),D(.979,h),.083,pale);
      beam(A(.979),A(.979,1.11),.077,silver)
     }
     if(a<(up?-58.6:-.97)||b>(up?59:118.8)||a<37&&b>16.4)continue;
     if(live&&a<=(up?-13:48)&&b>(up?-13:48))board('shuku',A(.42),D(.42),3.42,up);
     const underside=q=>[q(-.104,3.32),q(1.03,3.58),q(1.03,3.76),q(-.104,3.52)];
     prism(0x919394,underside(A),underside(D));
     beam(A(.01,3.31),D(.01,3.31),.135,ivory,1,.217);
     beam(A(.36,3.30),D(.36,3.30),.132,light,2,.059);
     if(j%2===0&&!(a>10&&a<31)){
      beam(A(.71),A(.71,3.69),.164,post,0);
      beam(A(.71,2.28),A(-.087,3.34),.107,steel);
      beam(A(.01,3.22),A(1,3.53),.135,post);
     }
     if(j%9===2){
      beam(A(.73,.47),D(.73,.47),.48,wood,1,.203);
      beam(A(.83,.79),D(.83,.79),.085,wood,1,.51)
     }
    }
    const v=up?26.79:15.29;
    const signFrame=up?g:(a,b,h)=>g(-a,-b,h);
    for(let u of (up?[-34,8,46]:[8,55,97])){
     box(g,u,v,3.66,2.64,.064,.61,ivory,1);
     for(let k of [-1,1])box(g,u+k*.85,v,4.27,.05,.05,.77,steel,1);
     sign(signFrame,up?u:-u,up?v-.051:-v-.051,3.96,2.55,.581,'宿河原駅','Shukugawara Station','#15212b','#f2f3ef','JR','#40833e')
    }
   }
   // Enclosed green riveted footbridge between the platforms.
   const bridgeZ=7.28;
   box(g,31.16,21.29,bridgeZ-.44,4.21,14.19,.44,0x518683);
   box(g,31.16,21.29,bridgeZ+2.65,4.48,14.44,.26,0x799f9b);
   for(let x of [29.13,33.18]){
    box(g,x,21.29,bridgeZ,.18,14.06,2.65,pale);
    for(let j=0;j<11;j++)box(g,x,15.01+j*1.249,bridgeZ+1, .21,1.16,1.36,glass,1);
    for(let j=0;j<=4;j++)box(g,x,14.37+j*3.41,bridgeZ-.39,.23,.145,3.06,0x42817f,1);
    for(let j=0;j<4;j++){
     const y=14.37+j*3.41;
     beam(g(x-.13,y,bridgeZ),g(x-.13,y+3.41,bridgeZ+2.55),.107,0x427673);
     beam(g(x-.13,y+3.41,bridgeZ),g(x-.13,y,bridgeZ+2.55),.107,0x427673)
    }
   }
   for(let y of [15.1,27.08]){
    entryStairs(g(29.22,y,bridgeZ),g(16.4,y,1.73),1.95);
    beam(g(29.15,y,bridgeZ+2.69),g(16.3,y,4.99),2.28,0x8b918b,0,.21);
    for(let j of [29.5,32.9])box(g,j,y,-.16,.26,.31,bridgeZ,0x577674);
   }
   }
   // OSM w46149574 carries the public path independently of the paid bridge.
   const A=[1020.41,-85.48,base+7.21],C=[1035.62,-57.06,base+7.21];
   entryStairs(A,[1014.96,-96.18,H(1014.96,-96.18)+.05],2.23);
   entryStairs(C,[1020.3,-49.64,H(1020.3,-49.64)+.04],2.23);
   for(const [i,j] of [[A,C],[A,[1010.7,-93.64,A[2]]],[C,[1028.21,-50.05,A[2]]]]){
    const W=hypot(i[0]-j[0],i[1]-j[1]),r=frame(...i,j[0]-i[0],j[1]-i[1]);
    box(r,W/2,0,-.49,W+.63,2.31,.51,0xa79e93);
    box(r,W/2,0,.026,W+.27,2.14,.038,0x9e6861,1);
    for(let s of [-1,1])walkwayRail(r,-.2,W+.2,s*1.12,.03)
   }
   for(let i of [A,C])box(frame(i[0],i[1],H(...i)),0,0,-.21,.48,.69,i[2]-H(...i),slate);
   finish()
  }
  shuku();
  function update(camera,{enabled=true,full=true,night=false}={}){
   const a=camera.position||camera;
   art.update(night);window.NoboritoPassage?.update(night);for(const wash of washLights)wash.visible=night;
   lit.color.setScalar(night?1.45:1);
   for(const m of luminous)m.color.setScalar(night?1.21:.93);
   for(const s of groups){
    s.group.visible=!!enabled;
    s.near.visible=hypot(a.x-s.x,-a.z-s.y,a.y-25)<(full?610:290)
   }
  }
  return {update,views:art.views,halls,displays,groups}
 }
 return {ids,create}
})();
