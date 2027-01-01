// Obihiro K31. The existing station polygons remain the datum for the edge strips.
// Himeyama/nambu-simulator f55cace: app/blocks.js and app/stations.js.
// Use the original dot, bar and pigment functions on a shared 4-module atlas patch.
function platformEdge16(){
 const artwork='@K31edge16',before=signs.size,id=label(artwork,0xe8d096,0xe8d096,4);
 if(id<before)return id;
 const {ink}=signPage14(id>>6),patch=ink.createImageData(512,128),data=patch.data;
 const YELLOW=[.995,.885,.539];
const ramp = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));
const speck = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
const yellow = (w, h) => (high, steep, x, y) => {
  const seam = Math.min(x, w - x, y, h - y), broad = Math.sin(x * 0.021 + 1) * Math.sin(y * 0.027 + 2);
  if (seam < 1.6) return [0.42, 0.39, 0.33];
  const shade = (steep > 0.3 ? 0.8 : high > 4 ? 1.07 : 0.94) + broad * 0.03 + (speck(Math.floor(x), Math.floor(y)) - 0.5) * 0.07;
  return YELLOW.map((v) => Math.min(1, v * shade));
};
/** 円すい台の突起。 */
const dot = (x, y, cx, cy) => 5 * (1 - ramp(Math.hypot(x - cx, y - cy), 6, 11));
/** 線状の突起。(x0, y0)〜(x1, y1) を芯とする、縦か横の棒。端は丸い。 */
const bar = (x, y, x0, y0, x1, y1) => 5 * (1 - ramp(Math.hypot(x - Math.min(x1, Math.max(x0, x)), y - Math.min(y1, Math.max(y0, y))), 8.5, 13.5));
const near = (v, first, pitch, count) => first + pitch * Math.min(count - 1, Math.max(0, Math.round((v - first) / pitch)));

 const tone=yellow(364,300);
 const bump=(x,y)=>Math.max(dot(x, y, near(x, 17.5, 57.5, 5), near(y, 35, 57.5, 5)), bar(x, y, 337.5, 23.5, 337.5, 276.5));
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const x=(j+.5)*364/128,y=(i+.5)*300/128,h=bump(x,y),dx=(bump(x+1,y)-bump(x-1,y))/2,dy=(bump(x,y+1)-bump(x,y-1))/2;
  const ao=K31AO.charCodeAt(j*128+i)/255;
  const rgb=tone(h,Math.hypot(dx,dy),x,y).map(c=>255*c*(1-.42*dx-.29*dy)*(.26+.74*ao**3));
  for(let t=0;t<4;t++)data.set([...rgb,255],(j*512+i+t*128)*4)
 }
 ink.putImageData(patch,(id%4)*512,(id>>2&15)*128);
 return id
}
function platformOpen16(g,S,platforms){
 const TOP=9.4,id=platformEdge16(),page=id>>6;
 const panel=g.boards14[page*2]??={p:[],uv:[],page,lamp:false};
 const tile=(q)=>{
  for(const i of [0,1,2,0,2,3]){
   const [x,y,z]=q[i];
   panel.p.push(x,(g.offset||ground)(x,z)+y,z);
   panel.uv.push((id%4+(i===1||i===2?.999:.001))/4,1-((id>>2&15)+(i>=2?.999:.001))/16)
  }
 };
 for(const ring of platforms){
  const normals=ring.map(([x,z],i)=>{
   const [X,Z]=ring[(i+1)%ring.length],d=hypot(X-x,Z-z);
   return [(Z-z)/d,(x-X)/d]
  });
  // Offset each vertex along the angle bisector, so adjoining faces meet at bends.
  const inset=ring.map(([x,z],i)=>{
   const [a,b]=normals[i],[c,d]=normals[(i+ring.length-1)%ring.length],scale=1/(1+a*c+b*d);
   return (w,y)=>[x+scale*w*(a+c),y,z+scale*w*(b+d)]
  });
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length;
   const A=ring[i],B=ring[j],p={from:0,to:hypot(B[0]-A[0],B[1]-A[1])};
   const edge=()=>0,inward=1;
   const b={ribbon(base,h,from,to,far,near,tint,options){
    const point=(u,w)=>{
     const [x,y,z]=inset[i](w,base+h),[X,,Z]=inset[j](w,base+h);
     return [mix(x,X,u),y,mix(z,Z,u)]
    };
    const n=Math.max(1,Math.round((to-from)/(options?1.2:4)));
    for(let k=0;k<n;k++){
     const a=k/n,c=(k+1)/n;
     const quad=[point(a,near(a)),point(c,near(c)),point(c,far(c)),point(a,far(a))];
     if(options)tile(quad);
     else g.face(quad,tint,1)
    }
   }};
      const strip = (from, to, h, tint, options) => {
        const [near, far] = [(z) => edge(z) + inward * from, (z) => edge(z) + inward * to];
        b.ribbon(TOP, h, p.from, p.to, inward < 0 ? near : far, inward < 0 ? far : near, tint, options);
      };
   strip(0,.294,.018,0xa36351);
   strip(.294,.526,.017,0x605f5a);
   strip(.526,.89,.019,0xffffff,{tactile:true})
  }
 }
 const box=S.box;
 for(const v of [10.1,24.3]){
  const west=v<17?-62:-65,east=v<17?139:131,length=east-west,mid=(west+east)/2;
  // Keep the original exterior barrel roof. A separate soffit conceals the steel above.
  box(mid,13.599,v,length,.19,7.92,0xccd2d9);
  for(let u=west+.4;u<east;u+=1.8)box(u,13.5,v,.024,.025,7.9,0x939693);
  for(const side of [-1,1]){
   box(mid,13.531,v+side*4.385,length,.125,.91,0xe6dbbf);
   box(mid,13.472,v+side*3.926,length,.065,.059,0x929086);
   box(mid,13.49,v+side*4.82,length,.081,.089,0x7a7e7d);
   // Closed lens strips tucked into the trim along the edge.
   for(let u=west+2.25;u<east-2;u+=4.5){
    box(u,13.437,v+side*3.856,4.38,.119,.154,0x787e81);
    box(u,13.372,v+side*3.856,4.29,.029,.122,0xfffdf6)
   }
   for(let u=west+1.8;u<east;u+=3.6){
    const pt=S.point(u,v+side*4.3);
    g.pole(...pt,13.418,.059,.168,0x777772,10);
    g.disc(...pt,13.416,.165,0xa09f97,10);
    g.disc(...pt,13.409,.128,0xfffbe9,10)
   }
  }
  for(let u=-49;u<135;u+=9){
   if(u>=13&&u<=61)continue;
   const pt=S.point(u,v);
   g.pole(...pt,9.403,4.041,.19,0xd4d4ce,16);
   g.pole(...pt,9.404,.505,.359,0xaaa9a2,16);
   g.disc(...pt,9.912,.359,0xc8c7c2,16);
   g.pole(...pt,9.91,.099,.206,0x8d9090,16);
   g.pole(...pt,13.206,.222,.244,0xbbbbb6,16);
   g.disc(...pt,13.204,.244,0xbabab5,16);
   box(u,13.364,v,.39,.042,7.891,0xb9b8b2);
   // Keep the pillar nameplate away from the central hanging station signs.
   if(u>=-38&&u<=95&&u!==68)for(const side of [-1,1]){
    box(u,11.076,v+side*.188,.188,.942,.039,0x1e272d);
    S.sign(u,11.076,v+side*.213,.173,.92,'お\nび\nひ\nろ',0x182028,0xf9f9f4,side<0)
   }
  }
  // Slatted timber on the existing five-seat modules.
  for(const centre of [4.55,71.55]){
   for(let i=-2;i<=2;i++){
    const u=centre+i*.596;
    box(u,9.863,v,.57,.144,1.09,0x80543f);
    box(u,10.15,v,.557,.61,.143,0x79503c);
    for(let j=-2;j<=2;j++){
     box(u+.11*j,9.952,v,.1,.041,1.09,j%2?0xba845c:0xb17c52);
     box(u+.11*j,10.184,v,.1,.565,.176,j%2?0xb7835a:0xc69264)
    }
   }
  }
  for(let u of [-26.5,9.5,36.95,73.55,117.5])for(let t of [-1,1])
   box(u+t*1.12,13.42,v,.061,.181,.058,0xabb2b2)
 }
}
