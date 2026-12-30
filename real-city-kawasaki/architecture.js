'use strict';
// One shared material across all 16 sectors. Parameters are constant per face.
const Architecture=(()=>{
 const T=THREE,{max,min,hypot,abs,floor,round}=Math;
 const plaster=[0xe3dcd0,0xd1b89e,0xc6bbb1,0xeee8df,0x93989c,0xdfddcd,0xc1beb5,0xbbb5ab,0xa38e7e,0xddd5c4,0x9eacb7,0xebe0d4];
 const brick=[0xb89682,0xcbc1b2,0xd9cec4,0x917569,0xbeb4a4,0xb7b6b0,0xe7e4d8,0x9d9390];
 const tiles=[0x354452,0x4f5355,0x655d57,0x324d60,0x826056,0x475456,0x40434c,0x5f747c,0x433f3f,0x7f5141];
 function profile(use,h,area){
  // detached, low-rise apartments, tower, shop, office, large commercial, civic, industrial, generic
  switch(+use){
   case 411:return 0;case 412:return h<14?1:2;
   case 413:case 414:return 3;case 401:return 4;case 402:case 403:case 404:return area>880?5:3;
   case 421:case 422:return 6;case 415:case 431:case 441:case 451:case 452:return 7;default:return 8
  }
 }
 // A coarse index limits frontage searches to nearby roads. A road can affect the front
 // or the available decorative clearance, never the building footprint or its roof height.
 const frontageMaps=new WeakMap();
 function indexFor({osm,w}={}){
  if(!osm||!w)return;
  if(frontageMaps.has(osm))return frontageMaps.get(osm);
  const size=32,grid=new Map,code=(x,y)=>floor(x/size)*137+floor(y/size);
  for(let road of [...osm.roads,...osm.rails]){
   if(road.tunnel)continue;
   const p=road.p,track=road.kind==='rail',path=/footway|steps|path|cycleway/.test(road.kind);
   const edge=track?3.1:w(road)*.5;
   for(let i=2;i<p.length;i+=2){
    const x=p[i-2],y=p[i-1],a=p[i],b=p[i+1],u=a-x,v=b-y,l=hypot(u,v);
    if(l<.1)continue;
    const obj={x,y,u,v,l,inv:1/(l*l),edge,penalty:track||road.bridge?1e3:path?7:road.kind==='service'?2:0};
    for(let j=floor((min(x,a)-25)/size);j<=floor((max(x,a)+25)/size);j++)
    for(let k=floor((min(y,b)-25)/size);k<=floor((max(y,b)+25)/size);k++){
     let cell=j*137+k;if(!grid.has(cell))grid.set(cell,[]);grid.get(cell).push(obj)
    }
   }
  }
  const get=(x,y)=>grid.get(code(x,y))||[];frontageMaps.set(osm,get);return get
 }
 function findFront(points,sign,fallback,get){
  let selected=fallback,best=Infinity;
  if(!get)return selected;
  for(let i=0;i<points.length;i++){
   let a=points[i],b=points[(i+1)%points.length],x=(a.x+b.x)/2,y=(a.y+b.y)/2;
   const u=b.x-a.x,v=b.y-a.y,len=hypot(u,v);if(len<2.9)continue;
   for(const r of get(x,y)){
    const dx=x-r.x,dy=y-r.y,t=min(1,max(0,(dx*r.u+dy*r.v)*r.inv));
    const X=t*r.u-dx,Y=t*r.v-dy,d=Math.sqrt(X*X+Y*Y);if(d<.1||d>25)continue;
    const outward=sign*(v*X-u*Y)/(len*d);if(outward<.55||r.penalty>500)continue;
    const score=d-r.edge+9*(1-outward)+r.penalty+.9*(1-abs((u*r.u+v*r.v)/(len*r.l)))-min(11,len)*.31;
    if(score<best){best=score;selected=i}
   }
  }
  return selected
 }
 function openTrim(a,b,len,get){
  if(!get)return true;
  let n=Math.ceil(len/1.3);
  for(let j=0;j<=n;j++){
   const x=a.x+(b.x-a.x)*j/n,y=a.y+(b.y-a.y)*j/n;
   for(const r of get(x,y)){
    let dx=x-r.x,dy=y-r.y,t=min(1,max(0,(dx*r.u+dy*r.v)*r.inv));
    if((dx-r.u*t)**2+(dy-r.v*t)**2 < (r.edge+.64)**2)return false
   }
  }
  return true
 }
 const spacings=[3.07,3.28,3.16,2.87,2.51,3.63,2.72,4.52,3.5];
 // Share the exact same geometry path with the synchronous offline tools.
 function* compose(chunk,land,custom,extras,context){
  const clock=()=>globalThis.performance?.now()??Date.now();
  let tick=clock(),cpuMs=0,rows=0;
  const fronts=[];
  const nearby=indexFor(context);
  const metric=[],items=[],v=[],c=[],tex=[],inds=[],attrs=[],color=new T.Color;
  for(let row of chunk){
   if(rows++===32){
    cpuMs+=clock()-tick;yield;tick=clock();rows=1
   }
   if(custom.has(row))continue;
   let [h,p,use]=row,ring=[];
   for(let i=0;i<p.length;i+=2)ring.push(new T.Vector2(p[i],p[i+1]));
   const cap=T.ShapeUtils.triangulateShape(ring,[]);if(!cap.length)continue;
   const area=T.ShapeUtils.area(ring),type=profile(use,h,abs(area)),{lo,hi,datum}=land.foundation(p),roof=max(hi+.6,datum+(h||6));
   let seed=abs(floor(p[0]*12494.31+p[1]*27151.37))%1289;
   let flat=type>1||h>11||h<4||seed%6===0;
   const wall=type===1||type===2||type===3?brick[seed%brick.length]:type===4?0x97a7b3:type===6?0xe0d3b8:type===7?0xa6b2b9:plaster[seed%plaster.length];
   const top=flat?[0x9a9f9d,0xadb0ad,0xb1afa9,0xbab8b1,0x929c9b][seed%5]:tiles[seed%tiles.length];
   let long=0,axis,front=0;
   for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length],len=a.distanceTo(b);
    if(len>long){long=len;axis={x:(b.y-a.y)/len,y:(a.x-b.x)/len};front=i}
   }
   if(!long)continue;
   front=findFront(ring,area<0?-1:1,front,nearby);
   const reserved=globalThis.Storefronts?.skip?.has(p);
   const proj=a=>a.x*axis.x+a.y*axis.y,coords=ring.map(proj),low=min(...coords),high=max(...coords),mid=(low+high)/2;
   const peak=flat?0:min(1.62,(high-low)*.19,(roof-datum)*.21);
   const eaves=roof-peak,floors=max(1,round((eaves-datum)/(type===7?5:type===4||type===5?3.8:3.06))),storey=(eaves-datum)/floors;
   // Pass each bay's true physical dimensions to the near material. Zero protects custom facades and their roofs.
   let pitch=1;
   const put=(a,z,u,t,k=1,side=0)=>{metric.push(reserved?0:pitch,storey);v.push(a.x,z,-a.y);c.push(color.r*k,color.g*k,color.b*k);tex.push(u,t);attrs.push(type,seed,side,floors)};
   const peakZ=a=>peak?roof-peak*abs(proj(a)-mid)/max(.01,high-mid):roof;
   // Clip cap triangles on both sides of the ridge, leaving every XY boundary unchanged.
   color.set(top);
   for(let f of cap)for(let side of peak?[-1,1]:[0]){
    let poly=[];
    for(let j=0;j<3;j++){
     let a=ring[f[j]],b=ring[f[(j+1)%3]],fa=(proj(a)-mid)*side,fb=(proj(b)-mid)*side;
     if(fa>=0)poly.push(a);if(fa*fb<0)poly.push(a.clone().lerp(b,fa/(fa-fb)))
    }
    const base=v.length/3;for(let a of poly)put(a,peakZ(a),axis.x*a.y-axis.y*a.x,proj(a),.92,peak?-2:-1);
    for(let j=2;j<poly.length;j++)inds.push(base,base+j-1,base+j)
   }
   color.set(wall);
   for(let i=0;i<ring.length;i++){
    let a=ring[i],b=ring[(i+1)%ring.length];if(area<0)[a,b]=[b,a];
    let len=a.distanceTo(b);if(len<.01)continue;
    const cols=len<1.58?0:max(1,round(len/(spacings[type]*(.92+.04*(seed%5)))));
    pitch=len/max(1,cols);
    const side=cols===0?-3:reserved?4:i===front?2:len>long*.64?1:0;
    let base=v.length/3,foundation=lo-.22;
    put(a,foundation,0,(foundation-datum)/storey,.68,side);put(b,foundation,cols,(foundation-datum)/storey,.68,side);
    put(a,eaves,0,floors,1,side);put(b,eaves,cols,floors,1,side);
    inds.push(base,base+1,base+2,base+2,base+1,base+3);
    if(peak){
     let ridge=[];const A=proj(a)-mid,B=proj(b)-mid;if(A*B<0)ridge.push(a.clone().lerp(b,A/(A-B)));
     let line=[a,...ridge,b];for(let j=1;j<line.length;j++){
      let k=v.length/3;
      for(let q of [line[j-1],line[j]]){put(q,eaves,0,floors,.91,-3);put(q,peakZ(q),0,floors,.94,-3)}
      inds.push(k,k+2,k+1,k+1,k+2,k+3)
     }
    }
    if(reserved||len<2.9||i!==front||!openTrim(a,b,len,nearby))continue;
    let u=(b.x-a.x)/len,t=(b.y-a.y)/len,rot=Math.atan2(t,u);
    if(cols&&context?.blocks)fronts.push({p,x:a.x,y:a.y,u,t,len,datum,eaves,storey,floors,cols,type,seed});
    const add=(r,z,l,d,h,col,along=.5)=>extras.box(a.x+u*len*along+t*r,a.y+t*len*along-u*r,z,l,d,h,rot,col);
    // Use only shallow relief on the selected street side. Most fittings are in the atlas.
    const tint=seed%3===0?0x454748:seed%3===1?0x7d7064:0xd2cfc1;
    const apartment=(type===1||type===2||type===3&&floors>3);
    if(peak||h<12||apartment){
     add(.082,eaves-.105,len-.02,.18,.168,peak?top:tint);
     const along=seed%2===0?.122/len:1-.122/len;
     const baseZ=land.H(a.x+u*len*along,a.y+t*len*along);
     if(eaves>baseZ+.36)add(.081,(baseZ+eaves-.16)/2,.087,.096,eaves-baseZ-.055,tint,along)
    }
    if(apartment){
     const screen=[0x6e8185,0x9fa6a2,0x657681,0xada498,0xb9b5aa][seed%5];
     const wide=len*.93;
     for(let f=1;f<floors;f++){
      let z=datum+f*storey;
      add(.156,z,wide,.344,.18,0xb7b3a9);add(.268,z+.53,wide,.086,.91,screen);add(.27,z+1.023,wide,.085,.077,0x3b4449)
     }
     if(floors>=2){
      const count=min(cols,6);
      for(let j=0;j<=count;j++)add(.148,(eaves+datum+storey)*.5,j===0||j===count?.18:.076,.326,(floors-1)*storey,wall,.035+.93*j/count)
     }
    }
    if((type===3||type===5)&&storey>2.55){
     const color=[0x24746f,0x903a2b,0x2d5981,0x966437,0x3c624a][seed%5];
     add(.18,datum+storey*.895,len*.97,.41,.158,color);
     add(.375,datum+storey*.856,len*.974,.033,.115,0xe1decb);
     if(len>7.4&&floors>1&&seed%3===0)add(.13,datum+storey*1.175,.24,.32,1.35,color,.078)
    }else if(type===0||type===1||type===2){
     const door=.5/max(1,cols);
     add(.147,datum+storey*.793,min(2.08,.824*len/cols),.36,.115,0x545554,door);
     const ground=land.H(a.x+u*len*door,a.y+t*len*door);
     if(ground<=datum+.19&&ground>=datum-.47)add(.149,(ground+datum+.145)*.5,1.39,.32,.23+datum-ground,0xaaa79e,door)
    }
   }
   items.push({h,use,p,end:inds.length,roof,lo,hi,type})
  }
  cpuMs+=clock()-tick;yield;tick=clock();
  let g=new T.BufferGeometry;
  for(let [name,array,size] of [['position',v,3],['color',c,3],['uv',tex,2],['form',attrs,4],['baySize',metric,2]])g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  g.setIndex(inds);
  cpuMs+=clock()-tick;yield;tick=clock();
  g.computeVertexNormals();
  cpuMs+=clock()-tick;yield;tick=clock();
  // A cancelled task must not leave isolated trim in an unloaded district.
  for(const r of fronts)context.blocks.register(r);
  return {items,g,cpuMs:cpuMs+clock()-tick}
 }
 function construct(...args){
  const it=compose(...args);
  let step;
  do{step=it.next()}while(!step.done);
  return step.value
 }
 return {construct,compose,profile}
})();
