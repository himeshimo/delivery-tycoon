// REAL CITY 0.2.3 · Ikuta Ryokuchi exit traffic plaza.
// Full credit and survey limitations in docs/plaza-road.md. Coordinates in the
// drawing are proportional to Kawasaki's 2026-06-25 circulation diagram; no
// source image, downloaded texture or third-party 3D asset is embedded here.
'use strict';
window.PlazaRoad=(()=>{
 const {hypot,min,max,cos,sin,PI}=Math, clip=x=>min(1,max(0,x));
 const xy=(u,v)=>[91.55+.0806*(u-640)-.0648*(v-928),485.22-.0648*(u-640)-.0825*(v-928)];
 const uv=(x,y)=>{const a=x-91.55,b=y-485.22,d=.0806*.0825+.0648**2;return [640+(.0825*a-.0648*b)/d,928-(.0648*a+.0806*b)/d]};
 function contains(x,y){const [u,v]=uv(x,y);return u>=476&&u<=1262&&v>=388&&v<=964}
 const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 // Drawing-space arc-length and lateral offset: adapted from Himeyama,
 // nambu-simulator/app/plaza.js along(). Zero-length segments are skipped.
 function along(line,s,side=0){
  for(let i=1;i<line.length;i++){
   const p=line[i-1],q=line[i],l=gap(p,q);if(l<1e-6)continue;
   if(s>l&&i+1<line.length){s-=l;continue}
   const u=(q[0]-p[0])/l,v=(q[1]-p[1])/l;
   return [p[0]+u*s+v*side,p[1]+v*s-u*side,Math.atan2(v,u)]
  }
  return [...line[0],0]
 }
 const len=p=>p.slice(1).reduce((s,q,i)=>s+gap(p[i],q),0);
 const close=p=>p.concat([p[0]]);
 function path(start,...commands){
  const out=[start];
  for(const c of commands){
   if(c.length===2){out.push(c);continue}
   const a=out.at(-1),b=c.slice(0,2),d=c.slice(2,4),f=c.slice(4),n=Math.ceil((gap(a,b)+gap(b,d)+gap(d,f))/6);
   for(let j=1;j<=n;j++){
    const t=j/n,s=1-t;out.push([0,1].map(k=>a[k]*s**3+3*b[k]*s*s*t+3*d[k]*s*t*t+f[k]*t**3))
   }
  }return out
 }
 // Left-hand entry and the shared kerb, then the transit-only bays.
 const rim=path([526,988],[572,978,579,935,587,902],[599,840],[601,779],[606,676],[608,626,634,602,681,592],[906,537],[1123,475],[1186,453,1215,483,1225,519],[1239,576,1211,617,1211,671],[1206,963],[960,947],[914,903,903,880,876,867],[788,818],[758,800]);
 const inner=path([758,800],[730,817,717,853,710,893],[703,937,729,961,783,967]);
 const border=[...rim,...inner.slice(1)];
 const sideA=[...rim,[1258,961],[1251,871],[1259,686],[1262,606],[1271,432],[1249,362],[1191,357],[1124,368],[1064,391],[960,411],[820,430],[667,479],[543,547],[455,589],[455,855],[505,912],[509,967]];
 const sideB=[...inner,[896,970],[1053,975],[1207,983]];
 // Avoid doubled kerbs along the bus stand. The two outer walks meet at
 // the southern point and are triangulated separately.
 const bayIndex=rim.findIndex(([x,y])=>x===1206&&y===963);
 const pathA=[...rim.slice(0,bayIndex+1),...sideA.slice(rim.length)];
 const pathB=[...rim.slice(bayIndex),...inner.slice(1),...sideB.slice(inner.length,inner.length+3)];
 const drive=[...border,...[[708,966],[630,972],[566,982]]];
 const island=path([687,720],[680,693,705,670,748,659],[878,620],[913,609,929,621,921,650],[916,667,898,675,873,680],[757,708],[724,716],[694,727,689,727,687,720]).slice(0,-1);
 const little=path([899,734],[934,726,958,707,966,700],[980,695,965,765,948,772],[934,780,921,758,899,734]).slice(0,-1);
 const rawPaths={
  main:path([393,1039],[523,1012],[583,1001,601,961,615,917],[645,811],[654,713],[660,670,670,639,719,626],[828,593],[877,581,919,565,946,610],[974,658,948,702,881,717],[798,737],[719,758,682,793,673,877],[665,948,698,985,766,988],[884,988],[1050,994]),
  bus:path([393,1039],[523,1012],[583,1001,601,961,615,917],[645,811],[656,704],[660,661,682,639,730,627],[899,579],[1071,531],[1125,516,1178,551,1172,613],[1162,708],[1150,800],[1142,877,1110,893,1053,889],[994,884,971,872,907,830],[832,783,802,748,754,770],[697,793,682,814,673,877],[665,948,698,985,766,988],[884,988],[1050,994])
 };
 // Uniform distance sampling and binomial smoothing remove changes in curvature
 // at joins while preserving the separated passenger bays and stopping line.
 function smoothPath(p){
  const L=len(p),n=Math.ceil(L/3.1);
  let result=Array.from({length:n+1},(_,i)=>along(p,L*i/n).slice(0,2));
  for(let j=0;j<3;j++)result=result.map((v,i,A)=>{
   const d=min(i,A.length-1-i,7);if(d===0)return v;
   let x=0,y=0;for(let k=-d;k<=d;k++){x+=A[i+k][0];y+=A[i+k][1]}return [x/(2*d+1),y/(2*d+1)]
  });
  return result
 }
 const paths={main:smoothPath(rawPaths.main),bus:smoothPath(rawPaths.bus)};
 let full=()=>0;
 function grade(x,y){return full(x,y)+.036}
 
 const minU=420,minV=310,spanU=900,spanV=708;
 function paint(T,lightOnly=false){
  const canvas=document.createElement('canvas'),scale=3;
  canvas.width=spanU*scale;canvas.height=spanV*scale;
  const c=canvas.getContext('2d');
  c.setTransform(scale,0,0,scale,-minU*scale,-minV*scale);
  let seed=23062026;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const white='#f6f3e9',pale='#dad7c8';
  const begin=p=>{c.beginPath();for(let i=0;i<p.length;i++)c[i?'lineTo':'moveTo'](p[i][0],p[i][1])};
  const fill=(p,t)=>{begin(p);c.fillStyle=t;c.fill()};
  const line=(p,t,w,dash=[])=>{begin(p);c.strokeStyle=t;c.lineWidth=w;c.lineJoin='round';c.setLineDash(dash);c.stroke()};
  const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
  const clip=(p,fn)=>{c.save();begin(p);c.clip();fn();c.restore()};
  const local=(p,fn)=>{c.save();c.translate(p[0],p[1]);c.rotate(p[2]||0);fn();c.restore()};
  const grit=(x,y,w,h,count,t,sz=1)=>{
   c.fillStyle=t;
   for(let i=0;i<count;i++)c.fillRect(x+rnd()*w,y+rnd()*h,.16+rnd()*sz,.16+rnd()*sz)
  };
  // Grey stone with narrow staggered mortar lines, contrasting border pavers.
  rect(420,310,900,708,'#989189');
  c.save(); c.rotate(-.22);
  const tile=['#bcb5a8','#bfb8aa','#c2bbad','#c7bfb1','#bdb7ad','#c6bfb2','#c1beb6'];
  for(let j=60;j<217;j++)for(let i=16;i<161;i++){
   rect(i*9+(j%2?4.5:0),j*6,8.866,5.855,tile[Math.floor(rnd()*tile.length)])
  }
  c.restore();
  grit(420,310,900,708,24000,'rgba(85,69,59,.073)',.67);
  fill(drive,'#b6b3ab');
  clip(drive,()=>{
   const entrance=c.createLinearGradient(0,842,0,968);
   entrance.addColorStop(0,'#b6b3ab');entrance.addColorStop(.9,'#6c6e70');entrance.addColorStop(1,'#63666a');
   rect(488,820,282,202,entrance);
   // The texture follows the full joined polygon. Fine joints do not cross a marking.
   for(let x=535;x<1250;x+=41.3)line([[x,461],[x+16,965]],'#73695737',.23);
   for(let y=463;y<971;y+=47.5)line([[517,y],[1271,y-24]],'#786f643c',.26);
   grit(500,436,752,540,41000,'rgba(76,62,47,.087)',.56);
   grit(500,436,752,540,31000,'rgba(241,235,225,.12)',.62);
   for(const route of Object.values(paths))for(let i=-1;i<=1;i+=2){
    const trace=[];for(let s=0;s<len(route);s+=6)trace.push(along(route,s,7.3*i));
    line(trace,'rgba(70,66,58,.045)',3.5);line(trace,'rgba(70,66,58,.025)',6.2)
   }
   // Combined gutter on either side of the main drive and inset rectangular gratings.
   line(border,'#938f86',8.1);
   line(border,'#c3c0b7',6.6);line(border,'#a3a199',6.4,[.16,6.64]);
   for(let s=64;s<len(border)-51;s+=129)local(along(border,s,-2.14),()=>{
    rect(-3.3,-1.34,6.6,2.66,'#5b5956');for(let j=0;j<10;j++)rect(-3.09+j*.68,-1.11,.27,2.2,'#262a2a')
   });
   line(border,white,11.6);
   line(border,'#bdbbb3',8.1);
   line(border,'#8d8a85',7.4,[.18,5.9]);
   line(border,'#9c978e',1.2);
   // Common head of the loop, hatching, split and merge taper.
   const hatch=path([645,891],[654,822,665,764,690,714],[851,675],[859,693],[740,733,675,776,645,891]);
   clip(hatch,()=>{for(let i=520;i<971;i+=27.6)line([[i,906],[i+208,620]],white,6.25)});
   line(hatch,white,1.58);
   line([[642,921],[645,891]],white,1.6);
   line([[647,872],[705,879]],white,4.28);
   // White perimeters on the two islands. The transit branch remains clear of the general car path.
   for(const p of [island,little]){
    line(close(p),white,10.2);line(close(p),'#b8b4aa',7.34);line(close(p),'#d8d4c9',3.7)
   }
   line(path([910,545],[958,569,984,612,960,688],[947,720,922,727,899,734],[821,752],[770,763,735,779,724,805]),white,1.63);
   line(path([987,582],[1060,575,1158,631,1134,753],[1125,809,1055,844,986,824],[939,804,914,777,890,746]),white,1.4);
   line(path([1148,507],[1163,598,1148,684,1143,812],[1139,880,1094,883,1004,870],[880,852,874,793,801,768]),white,1.54);
   line(path([942,548],[1004,601,994,656,973,706]),white,1.46,[16,8]);
   // Taxi holding pen, individual vehicle spots and the short turning line.
   local([1049,707,.113],()=>{
    line([[-51,83],[-51,-60],[51,-60],[51,83],[-51,83]],white,1.42);
    for(let x of [-17,17])line([[x,-60],[x,83]],white,1.32);
    line([[-50,12],[50,12]],white,1.17,[4,3]);
    line([[17,-59],[50,-59]],white,3.75)
   });
   // Parallel loading bays with tiled edge ticks, closed head and vehicle class.
   function berth(x,y,angle,L,W,kind){
    local([x,y,angle],()=>{
     let h=L/2,k=W/2;
     line([[-h,-k],[h,-k],[h,k],[-h,k],[-h,-k]],white,1.32);
     line([[-h+2,-k+2],[-h+2,k-2]],white,2.13);
     if(kind==='car'){
      for(let dx of [-12,12])line([[dx,k+1],[dx,k-3]],white,1.32);
      return
     }
     if(kind==='access'){
      c.save();c.rotate(PI*.5);c.lineWidth=2;c.strokeStyle=white;c.beginPath();c.arc(0,5,7,.47,4.48);c.stroke();
      c.fillStyle=white;c.beginPath();c.arc(-2.5,-9,2.45,0,PI*2);c.fill();
      line([[-2,-6],[0,2],[6,2],[10,8],[13,7]],white,1.75);line([[-1,-3],[5,-3]],white,1.66);c.restore()
     }else{
      const taxi=kind==='taxi';
      c.fillStyle=white;c.font='bold 12.5px "Yu Gothic", Meiryo, sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(taxi?'タクシー':'バ ス',0,0);
      if(!taxi)for(const side of [-1,1])for(let tick=-1;tick<2;tick++)rect(side*40-6,-5.9+tick*3.31,12,1.52,white)
     }
    })
   }
   berth(623,753,-1.546,75,28,'access');
   berth(745,597,-.24,65,26,'car');berth(853,570,-.24,65,26,'car');
   berth(997,532,-.278,114,30,'bus');berth(1119,500,-.257,68,28,'taxi');
   berth(1185,700,1.59,105,30,'bus');berth(1182,859,1.59,107,30,'bus');
   berth(850,833,-2.624,109,30,'bus');
   // One-way arrows painted into the geometry-following surface.
   for(const a of [[619,849,-1.43],[794,615,-.30],[842,723,2.86],[1085,555,-.24],[1106,855,2.93],[681,843,1.86]]){
    local(a,()=>fill([[-10,-1.42],[2,-1.42],[1,-4.41],[11,0],[1,4.41],[2,1.42],[-10,1.42]],white))
   }
   for(let j=0;j<13;j++)line([[580+10.6*j,907],[575+10.6*j,943]],white,5.2)
  });
  for(const poly of [island,little]){
   fill(poly,'#768852');
   clip(poly,()=>{
    grit(672,600,316,194,16500,'rgba(60,79,39,.30)',1.33);
    grit(672,600,316,194,12400,'rgba(156,168,84,.36)',1.23);
    if(poly===island){
     const path1=path([688,710],[740,660,753,671,807,671],[851,674,890,642,922,645]);
     line(path1,'#78654b',14.1);line(path1,'#af9573',12.4);line(path1,'#bca686',11.6,[.15,2.3])
    }
    line(close(poly),'#938e7e',5.9);line(close(poly),'#d3ccbc',4.5);line(close(poly),'#857c6d',4.45,[.21,6.8])
   })
  }
  for(const p of [pathA,pathB])clip(p,()=>{
   line(border,'#a39c93',7);line(border,'#d9d4c8',4.83);line(border,'#a49f92',4.7,[.2,5.62]);
   // Guiding strips serving the stairs, taxi, bus bays and pedestrian crossing.
   const tactile=l=>{
    line(l,'#b78837',3.9);line(l,'#e3ba4a',3.42);line(l,'#b788373d',3.41,[.16,3.19]);
    for(let i=0;i<l.length;i++)rect(l[i][0]-3.17,l[i][1]-3.17,6.34,6.34,'#e3b643')
   };
   tactile([[564,916],[584,678],[613,616],[645,592],[718,571],[826,545],[925,519],[1076,472],[1149,451],[1203,459],[1230,501],[1243,569],[1233,643],[1225,820],[1224,940]]);
   tactile([[524,837],[571,840]]);tactile([[826,545],[816,501]]);tactile([[925,519],[914,467]]);
   tactile([[990,429],[1008,494]]);tactile([[561,889],[446,879]]);
   for(let p of [[[718,571],[722,584]],[[826,545],[829,556]],[[952,511],[955,521]],[[1098,466],[1103,477]],[[1235,652],[1217,650]],[[1226,819],[1215,819]],[[736,918],[780,845],[806,858],[863,893]]])tactile(p);
   if(p===pathB)tactile([[731,927],[782,939],[913,950]])
  });
  const t=new T.CanvasTexture(canvas);t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t
 }
 
 // Drape the plaza at the exact height of each triangle of the existing 4 m
 // landscape. Splitting x, y and x+y at terrain boundaries keeps the kerbs
 // continuous with the surrounding network without modifying the DEM.
 function split(vertices,axis,d){
  const A=[],B=[];
  let q=vertices.at(-1),a=axis(q)-d;
  for(let p of vertices){
   const b=axis(p)-d;
   if((b<0&&a>0)||(b>0&&a<0)){const m=mix(q,p,a/(a-b));A.push(m);B.push(m)}
   if(b<=0)A.push(p);if(b>=0)B.push(p);q=p;a=b
  }return [A,B]
 }
 function cut(v,emit){
  let polys=[v];
  for(const axis of [p=>p[0],p=>p[1],p=>p[0]+p[1]]){
   const dst=[];
   for(let p of polys){
    const c=p.map(axis),lo=min(...c)+1e-6,hi=max(...c)-1e-6;
    for(let d=4*Math.ceil(lo/4);d<hi;d+=4){
     const [A,B]=split(p,axis,d);if(A.length>=3)dst.push(A);p=B
    }
    if(p.length>=3)dst.push(p)
   }
   polys=dst
  }
  for(let p of polys)emit(p)
 }
 function create({T,scene,H}){
  full=H;
  const group=new T.Group;scene.add(group);group.name='登戸駅前広場・生田緑地口 / 2026.07';
  const pos=[],tex=[],ix=[],edge=[],ei=[];
  function plate(p,dz){
   // General-car driveway lies directly over the baseline, but below both islands.
   const contour=p.map(([u,v])=>new T.Vector2(u,v));
   const xyz=p.map(p=>xy(...p));
   for(const t of T.ShapeUtils.triangulateShape(contour,[]))cut(t.map(i=>xyz[i]),part=>{
    let i=pos.length/3;
    for(const [x,y] of part){
     const [u,v]=uv(x,y);
     pos.push(x,grade(x,y)+dz,-y);tex.push((u-minU)/spanU,1-(v-minV)/spanV)
    }
    for(let j=2;j<part.length;j++)ix.push(i,i+j,i+j-1)
   });
   const perimeter=close(xyz);
   for(let j=1;j<perimeter.length;j++){
    const a=perimeter[j-1],b=perimeter[j],m=Math.ceil(gap(a,b)/.53);
    for(let k=1;k<=m;k++){
     const l=edge.length/3;
     for(const p of [mix(a,b,(k-1)/m),mix(a,b,k/m)]){
      const [x,y]=p,h=grade(x,y);
      edge.push(x,h-.053,-y,x,h+dz,-y)
     }
     ei.push(l,l+1,l+3,l,l+3,l+2)
    }
   }
  }
  plate(drive,0);plate(pathA,.14);plate(pathB,.14);plate(island,.20);plate(little,.20);
  function add(p,i,uvs,material,name){
   const g=new T.BufferGeometry;
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(uvs)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
   g.setIndex(i);g.computeVertexNormals();
   const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;mesh.name=name;group.add(mesh)
  }
  const mat=new T.MeshLambertMaterial({map:paint(T),side:T.DoubleSide});
  add(pos,ix,tex,mat,'交通広場・連続舗装と区画線');add(edge,ei,null,new T.MeshLambertMaterial({color:0x96918b,side:T.DoubleSide}),'側溝・縁石');
  function route(p){
   const points=[],L=len(p),n=Math.ceil(L/4);
   for(let i=0;i<=n;i++){
    const [x,y]=xy(...along(p,L*i/n));
    points.push([x,y,grade(x,y)])
   }
   return points
  }
  const general=route(paths.main),busRoute=route(paths.bus);
  return {group,route:general,busRoute,grade,xy,uv,contains,update(show=true){group.visible=show!==false}}
 }
 return {create,grade,xy,uv,contains,paths,draw:paint,plan:{drive,pathA,pathB,island,little}}
})();

