// Local metres: x east, y north. Three coordinates are (x, elevation, -y).
// The ID sequences below select continuous OSM ways in the supplied extract.
(function(root){
'use strict';
const {sin,cos,hypot,atan2,min,max,abs,PI}=Math;
const clamp=(a,lo=0,hi=1)=>max(lo,min(hi,a)),mix=(a,b,t)=>a+(b-a)*t;
const lines=[
 {name:'JR南武線',cars:6,speed:16,dwell:12,interval:14,body:0xb5bfbe,band:0xffc617,
  route:[47361126,46172336,46172308,46152139,46152140,24398924,24398914,46252356,46252392,24398944,24398952,969280395,969280396,399663604],
  other:[-1086143478,-1086143477,-256442612,-256442603,-738518344,-1455051588,-738518343,-1337309338,-1337309339,-256442601,-1455051589,-969280397,-969280398,-259139596],
  stations:[['宿河原',1045.47,-91.27,137],['JR登戸',136.44,534.7,90]]},
 {name:'小田急小田原線',cars:10,speed:19,dwell:12,interval:18,body:0xbec7ce,band:0x168ace,
  route:[738514659,822590023,822590022,259147332,821881187,863229578,259147331],
  other:[-822590026,-822590027,-822590028,-45108359,-259147334,-402539085,-800571839,-863229577,-309875408],
  stations:[['向ヶ丘遊園',-358,134,121],['小田急登戸',80.2,544.53,110]]}
];
// Do not infer crossings from line intersections. Match the named OSM crossing
// nodes to their actual road. Group nearby companion nodes (e.g. opposite track).
const sites=[[385026898,676757209,0],[442981087,105871748,0],[528610050,42346656,1],
 [588382143,46149284,0],[588384811,259141528,0],[1219056754,105871771,0],
 [588411766,149720611,0],[588418778,1084365267,0],[1389199546,1562478298,0],[588653618,46152654,0]];
const mainSite='n588382143';
function odakyu(r){return r.name?.includes('小田急')||(!r.name&&r.p[0]<0)}
// Interpolate across DEM lows beneath the two JR waterways, Gotanda
// river and the covered Nikaryo reach at the Fuchu-kaido crossing.
// These vertical control points are estimates from the adjoining banks.
const cuts=[
 [[617,20.14],[655,20.04]],
 [[-352,22.05],[-308,21.94],[-269,21.81]],
 [[-811,26.5],[-788,26.63],[-755,26.17],[-715,25.13],[-691,24.91],
  [-673,24.65],[-638,24.55],[-594,24.22],[-545,23.99],[-513,23.66],
  [-475,23.3],[-454,22.95],[-436,22.82]]
];
function gradeOver(x,h,p){
 if(x<p[0][0]||x>p[p.length-1][0])return h;
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i];
  if(x<=b[0]){
   const blend=clamp(min(x-p[0][0],p[p.length-1][0]-x)/9);
   return mix(h,mix(a[1],b[1],(x-a[0])/(b[0]-a[0])),blend)
  }
 }
 return h
}
function railHeight(r,x,y,H){
 const g=H(x,y)+.2;
 if(!odakyu(r))return gradeOver(x,g,x<0?cuts[1]:cuts[0]);
 // Above the railway junction and river the DEM is terrain, not the deck.
 // Blend the ground alignment into one shared grade for all approach tracks.
 const a=.765*(x+251)+.644*(y-191);
 if(a<=0)return mix(gradeOver(x,g,cuts[2]),21.9,clamp((a+15)/15));
 return 21.9+12.6*clamp(a/320)
}
// Arc length on piecewise linear OSM ways. Never spline or displace survey x/y.
function pathOf(p,h=()=>0,spacing=Infinity){
 const v=[];
 let distance=0;
 for(let i=2;i<p.length;i+=2){
  const x=p[i-2],y=p[i-1],X=p[i],Y=p[i+1],d=hypot(X-x,Y-y);
  if(!d)continue;
  const n=max(1,Math.ceil(d/spacing));
  for(let j=v.length?1:0;j<=n;j++){
   const a=mix(x,X,j/n),b=mix(y,Y,j/n);
   v.push({x:a,y:b,h:h(a,b),d:distance+d*j/n})
  }
  distance+=d
 }
 function at(d){
  let a=0,b=v.length-1;
  while(a+1<b){const m=(a+b)>>1;if(d<v[m].d)b=m;else a=m}
  const u=v[a],w=v[b],t=(d-u.d)/(w.d-u.d);
  return {x:mix(u.x,w.x,t),y:mix(u.y,w.y,t),h:mix(u.h,w.h,t),d,yaw:atan2(w.x-u.x,w.y-u.y)}
 }
 function project(x,y){
  let best=Infinity,d=0;
  for(let i=1;i<v.length;i++){
   const a=v[i-1],b=v[i],u=b.x-a.x,w=b.y-a.y;
   const t=clamp(((x-a.x)*u+(y-a.y)*w)/(u*u+w*w)),q=(a.x+t*u-x)**2+(a.y+t*w-y)**2;
   if(q<best){best=q;d=mix(a.d,b.d,t)}
  }
  return {...at(d),offset:Math.sqrt(best)}
 }
 return {p,v,distance,at,project}
}
function join(ids,ways,H){
 const p=[];
 for(const id of ids){
  const points=ways.get('w'+abs(id)).p;
  for(let i=0;i<points.length;i+=2){
   const k=id<0?points.length-2-i:i;
   if(i===0&&p.length){
    if(hypot(p[p.length-2]-points[k],p[p.length-1]-points[k+1])>.02)
     throw Error('線路の接続が変わっています。OSM way '+id);
    continue
   }
   p.push(points[k],points[k+1])
  }
 }
 const r=ways.get('w'+abs(ids[0]));
 return pathOf(p,(x,y)=>railHeight(r,x,y,H),6)
}
function makeTrain(spec,ways,H){
 const path=join(spec.route,ways,H),other=join(spec.other,ways,H),len=spec.cars*20;
 const stops=spec.stations.map(([name,x,y,r])=>{
  const center=path.project(x,y).d;
  return {name,center,d:center+len/2,r}
 });
 return {spec,path,other,len,carCount:spec.cars,stops,d:0,v:spec.speed,next:0,wait:0,
    station:null,cycles:0}
}
function resetTrain(t,d,v=t.spec.speed){
 if(t.journey)return t.journey.seek(d);
 t.d=d;t.v=v;t.wait=0;t.station=null;t.next=t.stops.filter(s=>s.d<=d).length
}
const braking=1.12,accel=.94;
function runTrain(t,dt){
 if(t.journey)return t.journey.advance(dt);
 if(t.wait>0){
  t.wait=max(0,t.wait-dt);if(!t.wait)t.station=null;
  return
 }
 const stop=t.stops[t.next],left=stop?stop.d-t.d:Infinity;
 // Ensure the speed at the END of this time step fits the remaining braking
 // distance. Solve v1²/(2*b) = left - (v1+v0)*dt/2 for v1.
 const a=braking*dt*.5;
 const target=min(t.spec.speed,Math.sqrt(max(0,a*a+2*braking*left-2*a*t.v))-a);
 const next=clamp(target,max(0,t.v-braking*dt),t.v+accel*dt);
 t.d+=(next+t.v)*.5*dt;t.v=next;
 if(stop&&t.d>=stop.d-.003){
  t.d=stop.d;t.v=0;t.wait=t.spec.dwell;t.station=stop.name;t.next++
 }
 if(t.d>t.path.distance+t.len+12){
  resetTrain(t,-12-t.spec.interval*t.spec.speed);t.cycles++
 }
}
function locateSites(osm,trains,w){
 const points=osm.points.filter(p=>p.kind==='crossing');
 return sites.map(([id,way,line])=>{
  const n=points.find(q=>q.id==='n'+id),road=osm.roads.find(r=>r.id==='w'+way);
  const route=pathOf(road.p),group=points.filter(p=>hypot(p.x-n.x,p.y-n.y)<11);
  const distances=group.map(p=>route.project(p.x,p.y).d),middle=(min(...distances)+max(...distances))/2;
  const a=route.at(middle),t=trains[line],r=t.path.project(a.x,a.y),width=n.id===mainSite?6:w(road);
  const half=(max(...distances)-min(...distances))/2+3.1;
  return {...a,route,group,road,width,half,name:n.name||"踏切",id:n.id,t,railD:r.d,span:width*.5+1.1,
    gate:0,signal:false,closed:false,train:false,state:'開放',remaining:0,arms:[],lamps:[],elapsed:0}
 })
}
function crossingStep(c,dt,reset=false){
 const t=c.t,gap=c.railD-t.d,tail=t.len+gap;
 const beforeStop=t.stops[t.next]?.d<c.railD-c.span;
 const reach=s=>t.v*s+min(accel*s,t.spec.speed-t.v)*.5*s;
 const warn=!beforeStop&&!t.wait&&gap<=reach(9.25)&&tail>=-c.span-.8;
 const near=!beforeStop&&!t.wait&&gap<=reach(10.25)&&tail>=-c.span-.8;
 c.train=gap<=c.span&&tail>=-c.span;
 if(reset){c.gate=warn?1:0;c.elapsed=warn?6:0}
 c.elapsed=warn?c.elapsed+dt:0;
 c.gate=clamp(c.gate+(warn?(c.elapsed>2.3?dt/3.1:0):-dt/2.7));
 // A direct scenario jump may place a train over a crossing immediately.
 if(c.train)c.gate=1;
 c.signal=warn||c.gate>0;c.closed=c.signal;
 c.state=c.train?'通過':!warn&&c.gate>0?'上昇':c.gate>=1?'遮断':c.gate>0?'下降':warn?'警報':near?'接近':'開放';
 c.remaining=gap
}
// Unit boxes are batched in a small number of static buffers, by detail and area.
// The half-turn convention makes -Z the front of vehicles and of road equipment.
function boxes(T){
 const matrices=[],colors=[],obj=new T.Object3D(),color=new T.Color();
 function box(x,y,h,width,height,length,hex,yaw=0,pitch=0,roll=0){
  obj.position.set(x,h,-y);obj.rotation.set(pitch,-yaw,roll,'YXZ');
  obj.scale.set(width,height,length);obj.updateMatrix();
  matrices.push(...obj.matrix.elements);color.setHex(hex);colors.push(color.r,color.g,color.b)
 }
 function beam(a,b,width,height,z,hex,offset=0,extra=.02){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.h-a.h,len=hypot(dx,dy),yaw=atan2(dx,dy);
  box((a.x+b.x)*.5+cos(yaw)*offset,(a.y+b.y)*.5-sin(yaw)*offset,(a.h+b.h)*.5+z,
   width,height,hypot(len,dz)+extra,hex,yaw,atan2(dz,len))
 }
 function build(group,geometry,material,shadow=false){
  if(!colors.length)return;
  const m=new T.InstancedMesh(geometry,material,colors.length/3);
  m.instanceMatrix.array.set(matrices);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
  m.castShadow=shadow;m.receiveShadow=true;group.add(m);
  return m
 }
 // For a rigid moving object merge once, so every car has one transform.
 function merge(g){
  const pos=[],nrm=[],col=[],idx=[],v=new T.Vector3(),m=new T.Matrix4(),n=new T.Matrix3();
  for(let k=0;k<colors.length/3;k++){
   const base=pos.length/3;
   m.fromArray(matrices,k*16);n.getNormalMatrix(m);
   for(let j=0;j<g.attributes.position.count;j++){
    v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n);nrm.push(v.x,v.y,v.z);
    col.push(colors[k*3],colors[k*3+1],colors[k*3+2])
   }
   for(const i of g.index.array)idx.push(base+i)
  }
  const out=new T.BufferGeometry();
  for(const [name,a] of [['position',pos],['normal',nrm],['color',col]])
   out.setAttribute(name,new T.Float32BufferAttribute(a,3));
  out.setIndex(idx);return out
 }
 return {box,beam,build,merge}
}
function infrastructure(ctx){
 const {T,H,osm,trains,crossings,group,cube,lambert,nearby,w,buildings}=ctx;
 const track=ctx.directTrack;
 const base=boxes(T),steel=boxes(T),deck=boxes(T),detail=new Map();
 function cell(p){
  const i=Math.floor(p.x/512),j=Math.floor(p.y/512),key=i+':'+j;
  if(!detail.has(key))detail.set(key,{x:(i+.5)*512,y:(j+.5)*512,b:boxes(T)});
  return detail.get(key).b
 }
 function overRoad(x,y,extra){
  for(const road of osm.roads){
   if(road.tunnel)continue;
   const p=road.p,margin=w(road)/2+extra;
   for(let i=2;i<p.length;i+=2){
    const a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b;
    if(x<min(a,p[i])-margin||x>max(a,p[i])+margin||y<min(b,p[i+1])-margin||y>max(b,p[i+1])+margin)continue;
    const t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1));
    if((x-a-u*t)**2+(y-b-v*t)**2<margin*margin)return true
   }
  }
  return false
 }
 function inCrossing(q,extra=0){
  return crossings.some(c=>{
   const x=q.x-c.x,y=q.y-c.y;
   return abs(x*cos(c.yaw)-y*sin(c.yaw))<c.width*.5+extra&&
     abs(x*sin(c.yaw)+y*cos(c.yaw))<c.half+extra
  })
 }
 for(const r of osm.rails){
  const path=pathOf(r.p,(x,y)=>railHeight(r,x,y,H),6);
  const lowBridge=r.bridge&&r.layer!==3&&r.p[1]<720;
  const high=odakyu(r)&&r.p[1]>300&&r.bridge;
  track?.addPath(path,odakyu(r),r.id);
  for(let i=1;i<path.v.length;i++){
   const a=path.v[i-1],b=path.v[i],mid=path.at((a.d+b.d)*.5),atGate=inCrossing(mid,1.9);
   if(!track&&!atGate)base.beam(a,b,3.46,.27,-.277,high?0x777775:0x71665b,0,.12);
   if(!track)for(const side of [-1,1]){
    // 1,067 mm inside gauge, with the metal railhead at h.
    steel.beam(a,b,.078,.129,-.0645,0xa8a8a2,side*.5725,.03);
    if(atGate)steel.beam(a,b,.072,.111,-.063,0x524a48,side*.377,.01)
   }
   if(!track&&!r.tunnel)cell(mid).beam(a,b,.022,.025,5.03,0x484b4c);
   if(lowBridge)deck.beam(a,b,3.7,.75,-.69,0x647675);
   if(!high&&!lowBridge){
    const rise=mid.h-H(mid.x,mid.y);
    if(rise>.34)deck.beam(a,b,3.84,rise+.25,-(rise+.25)/2-.26,0x908c84,0,.28)
   }
  }
  if(!track)for(let d=.35;d<path.distance;d+=.69){
   const a=path.at(d);
   if(!inCrossing(a,.25))cell(a).box(a.x,a.y,a.h-.147,2.21,.076,.222,0xa69c8c,a.yaw)
  }
 }
 const columns=[];
 // Draw each viaduct once between the two OUTER tracks. This keeps bridge
 // railings and catenary posts off the middle tracks at turnouts.
 for(const [line,t] of trains.entries()){
  const {path,other}=t;
  const elevated=line?path.project(-76.63,311.75).d:Infinity;
  const station=d=>t.stops.some(s=>abs(d-s.center)<s.r);
  function span(d){
   const left=path.at(d),right=other.project(left.x,left.y);
   const yaw=left.yaw,width=right.offset+4.7;
   const x=(left.x+right.x)/2,y=(left.y+right.y)/2,h=(left.h+right.h)/2;
   const edge=side=>({x:x+side*cos(yaw)*(width-.3)/2,y:y-side*sin(yaw)*(width-.3)/2,h});
   return {x,y,h,d,yaw,width,edge,left,right}
  }
  let prev=span(0);
  for(let d=5;d<path.distance+5;d+=5){
   const s=span(min(d,path.distance)),high=d>=elevated,river=s.y>683;
   const {h,x,y,width,yaw}=s;
   if(high){
    deck.beam(prev,s,width+.2,.55,-.55,0xc7c5ba,0,.46);
    deck.beam(prev,s,width-1.05,river?2.6:1.35,river?-1.94:-1.32,river?0x688a88:0xa6a39e,0,.72);
    for(const side of [-1,1]){
     const u=prev.edge(side),v=s.edge(side);
     deck.beam(u,v,.38,.68,-.23,0x9e9b91,0,.28);
     if(!station(d))deck.beam(u,v,.175,1.05,.48,0xd2d1c7,0,.21)
    }
   }
   if(!station(d)&&!inCrossing(s,4)&&!inCrossing(prev,4)){
    for(const side of [-1,1]){
     const u=prev.edge(side),v=s.edge(side),m=cell(v);
     const clearance=high?1.01:-.16;
     m.box(v.x,v.y,v.h+clearance+.48,.087,1.12,.087,0x595d59,yaw);
     for(const z of [.08,.55,.98])m.beam(u,v,.049,.046,clearance+z,0x747d79)
    }
   }
   prev=s
  }
  for(let d=17;d<path.distance-2;d+=34){
   const s=span(d),{x,y,h,yaw,width}=s;
   if(station(d)||inCrossing(s,4)||(!line&&x>853&&x<1112))continue;
   const feet=[s.edge(-1),s.edge(1)];
   if(d<elevated&&feet.some(f=>overRoad(f.x,f.y,.12)))continue;
   if(track){track.addMasts(feet);continue}
   for(const v of feet){
    base.box(v.x,v.y,v.h+3.02,.235,6.66,.235,0x787d78,yaw);
    cell(s).box(v.x,v.y,v.h+.35,.34,1.12,.34,0x93928c,yaw)
   }
   base.box(x,y,h+5.93,width+.33,.157,.156,0x646b68,yaw);
   const m=cell(s);
   m.box(x,y,h+6.26,width+.33,.08,.09,0x767d76,yaw);
   for(let i=-width*.5+.6;i<width*.5;i+=1.2){
    m.box(x+cos(yaw)*i,y-sin(yaw)*i,h+6.108,.047,.63,.05,0x747974,yaw,0,.99*(Math.round(i/1.2)%2?1:-1))
   }
   for(const v of [s.left,s.right]){
    m.box(v.x,v.y,v.h+5.49,.077,.82,.077,0x474e4c,yaw);
    m.box(v.x,v.y,v.h+5.65,.166,.244,.166,0xb7b6b0,yaw)
   }
  }
  for(let d=elevated+4;d<path.distance;){
   const s=span(d),{x,y,h,yaw,width}=s,river=y>683;
   d+=river?52:24;
   // Station has its own foundations. Do not place a pier in a road.
   if(station(s.d))continue;
   const positions=[];
   for(const side of [-1,1]){
    let f;
    for(const k of [.285,.19,.37,.11]){
     const u=x+side*cos(yaw)*width*k,v=y-side*sin(yaw)*width*k;
     if(overRoad(u,v,river?2.55:1.5))continue;
     f={x:u,y:v};break
    }
    if(f)positions.push(f)
   }
   if(!positions.length)continue;
   const cap=h-(river?3.26:2.03);
   deck.box(x,y,cap-.52,width-1.28,1.22,river?3.8:2.06,0xb4b4aa,yaw);
   for(const f of positions){
    const z=H(f.x,f.y)-.52,top=cap-.96;
    if(top<=z)continue;
    const size=river?3.18:1.34;
    deck.box(f.x,f.y,(z+top)/2,size,top-z,size,0xadaea6,yaw);
    deck.box(f.x,f.y,top-.14,size+.55,.56,size+.55,0x9e9f9b,yaw);
    columns.push({...f,z,top,size})
   }
  }
 }
 track?.build();
 // The two Shukugawara platforms and bridges are now built in Stations.
 base.build(group,cube,lambert);steel.build(group,cube,lambert);deck.build(group,cube,lambert,true);
 for(const {x,y,b} of detail.values())nearby.push({x,y,m:b.build(group,cube,lambert)});
 return columns
}
function printed(T,text,bg,fg,w,h){
 if(!root.document)return null;
 const el=document.createElement('canvas');el.width=512;el.height=128;
 const ctx=el.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;
 ctx.font='bold 85px "Yu Gothic", sans-serif';ctx.fillText(text,256,69,484);
 const tx=new T.CanvasTexture(el);tx.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}))
}
function rollingStock(ctx,t,privateLine){
 const {T,cube,group,paint,glass,headlight,taillight}=ctx;
 const {body,band}=t.spec;
 const cabDark=0x202c37,alloy=0xa2aeb0,frame=0x626b71,gear=0x383638;
 const windows=boxes(T),car=boxes(T),low=boxes(T),roof=boxes(T),front=boxes(T),lights=boxes(T);
 // x across, y along the car toward the operator's cab, h above rail.
 for(const b of [car,low]){
  b.box(0,0,2.25,2.81,2.41,19.39,body);
  b.box(0,0,3.53,2.57,.25,19.28,alloy);
  b.box(0,0,.74,2.28,.53,17.71,gear);
  b.box(0,-9.76,2.19,2.02,2.3,.48,frame);
  for(const s of [-1,1]){
   b.box(1.411*s,0,1.59,.031,.29,19.33,band);
   if(!privateLine){
    b.box(1.412*s,0,1.39,.033,.11,19.34,0xe36824);
    b.box(1.412*s,0,1.301,.033,.067,19.34,0x784529)
   }
   b.box(1.411*s,0,3.32,.031,.102,19.34,privateLine?0x238ac0:band);
   if(b===low)b.box(1.414*s,0,2.5,.03,.88,18.82,0x263c47)
  }
 }
 car.box(0,0,.978,2.65,.25,19.28,frame);
 car.box(0,0,3.808,1.88,.324,4.03,0xa8abaa);
 for(const s of [-1,1]){
  car.box(0,s*1.2,3.984,1.28,.04,1.41,0x677176);
  for(const a of [-7.11,-2.37,2.37,7.11]){
   car.box(1.418*s,a,2.17,.04,2.13,1.52,frame);
   car.box(1.439*s,a,2.17,.016,2.028,1.423,0xc4ccce);
   car.box(1.454*s,a,2.17,.012,2.02,.038,frame);
   for(const u of [-1,1]){
    car.box(1.45*s,a+u*.354,2.49,.015,.929,.49,cabDark);
    windows.box(1.462*s,a+u*.354,2.49,.017,.819,.394,0xffffff)
   }
  }
  for(const u of [-8.97,-4.74,0,4.74,8.97]){
   const a=abs(u)>8?1.012:2.79;
   car.box(1.417*s,u,2.522,.032,1.071,a,cabDark);
   windows.box(1.44*s,u,2.522,.024,.956,a-.112,0xffffff);
   if(a>2)car.box(1.469*s,u,2.522,.017,.984,.043,frame)
  }
 }
 roof.box(0,5.8,3.75,1.15,.2,1.58,frame);
 roof.box(0,5.23,4.14,.11,.084,1.68,cabDark,0,-.4);
 roof.box(0,5.24,4.71,.091,.085,1.62,cabDark,0,.344);
 roof.box(0,5.97,5.004,1.59,.067,.165,gear);
 // A separate end profile, swept skirt, driver glazing, wipers and lamps.
 front.box(0,9.686,2.211,2.65,2.39,.432,privateLine?body:0xe3e5df);
 front.box(0,9.901,2.651,2.52,1.629,.053,cabDark);
 front.box(0,9.935,2.57,2.33,1.098,.024,0x25414b);
 front.box(0,9.948,2.91,2.26,.106,.024,0x546770);
 front.box(0,9.927,3.477,2.306,.131,.046,band);
 front.box(0,9.926,1.63,2.617,.37,.055,band);
 if(!privateLine){
  front.box(0,9.929,1.399,2.6,.112,.047,0xe36925);
  front.box(0,9.927,1.301,2.589,.081,.05,0x764227)
 }else{
  front.box(-.753,9.951,2.682,.078,1.522,.024,0x0e1929);
  front.box(-.753,9.951,1.497,.058,.896,.024,alloy)
 }
 front.box(0,9.47,.644,2.431,.642,.437,alloy);
 front.box(0,9.75,.822,.825,.519,.433,gear);
 for(const s of [-1,1]){
  front.box(.62*s,9.952,2.257,.031,.563,.045,0x171922,0,0,s*.46);
  const z=privateLine?1.565:3.195;
  front.box(s*1.041,9.951,z,.439,.256,.04,0x22242a);
  lights.box(s*1.054,9.983,z,.241,.125,.033,0xffffff)
 }
 const shell=car.merge(cube),distant=low.merge(cube),glazing=windows.merge(cube);
 const collector=roof.merge(cube),cab=front.merge(cube),bulb=lights.merge(cube);
 // Bogies pivot independently. Wheelsets use the rail position at each axle,
 // including when the car straddles a bend in an OSM polyline.
 const frameParts=boxes(T);
 frameParts.box(0,0,.63,2.32,.51,2.653,gear);
 for(const s of [-1,1]){
  frameParts.box(s*1.18,0,.478,.12,.228,2.119,frame);
  for(const k of [-1,1])frameParts.box(s*1.236,k*.86,.433,.094,.304,.346,gear)
 }
 const trucks=new T.InstancedMesh(frameParts.merge(cube),paint,t.carCount*2);
 const wheelShape=new T.CylinderGeometry(.387,.387,.14,12);wheelShape.rotateZ(PI/2);
 const wheels=new T.InstancedMesh(wheelShape,new T.MeshLambertMaterial({color:0x474448}),t.carCount*8);
 trucks.frustumCulled=wheels.frustumCulled=false;group.add(trucks,wheels);
 t.trucks=trucks;t.wheels=wheels;
 const ax=new T.Object3D();
 t.cars=[];
 for(let i=0;i<t.carCount;i++){
  const m=new T.Mesh(shell,paint),wnd=new T.Mesh(glazing,glass);
  m.add(wnd);group.add(m);
  if(i%4===1)m.add(new T.Mesh(collector,paint));
  if(i===0||i===t.carCount-1){
   const end=new T.Mesh(cab,paint),lamp=new T.Mesh(bulb,i?taillight:headlight);
   const sign=printed(T,privateLine?'各停　新宿':'各停　立川','#10171e','#ffe6b6',1.21,.241);
   if(sign){sign.position.set(.094,3.253,-9.968);sign.rotation.y=PI;end.add(sign)}
   end.add(lamp);if(i)end.rotation.y=PI;m.add(end)
  }
  t.cars.push({m,wnd})
 }
 t.place=(cam,full)=>{
  let n=0,k=0;
  for(let i=0;i<t.cars.length;i++){
   const {m,wnd}=t.cars[i],d=t.d-i*20-10;
   const p=t.path.at(d),a=t.path.at(d-6.88),b=t.path.at(d+6.88);
   const yaw=atan2(b.x-a.x,b.y-a.y),pitch=atan2(b.h-a.h,13.76);
   m.position.set(p.x,p.h,-p.y);m.rotation.set(pitch,-yaw,0,'YXZ');
   m.visible=d>=-10&&d<=t.path.distance+10;
   const far=cam&&m.position.distanceToSquared(cam.position)>(full?610:230)**2;
   m.geometry=far?distant:shell;wnd.visible=!far;
   if(i===0)t.front={...p,yaw}
   if(!m.visible||far)continue;
   for(const q of [a,b]){
    const first=t.path.at(q.d-.86),last=t.path.at(q.d+.86);
    ax.rotation.set(atan2(last.h-first.h,1.72),-atan2(last.x-first.x,last.y-first.y),0,'YXZ');
    ax.position.set(q.x,q.h,-q.y);ax.updateMatrix();trucks.setMatrixAt(n++,ax.matrix);
    for(const r of [first,last]){
     ax.rotation.set(0,-r.yaw,0);
     for(const offset of [-.5725,.5725]){
      ax.position.set(r.x+offset*cos(r.yaw),r.h+.387,-r.y+offset*sin(r.yaw));
      ax.updateMatrix();wheels.setMatrixAt(k++,ax.matrix)
     }
    }
   }
  }
  trucks.count=n;wheels.count=k;
  if(n)trucks.instanceMatrix.needsUpdate=wheels.instanceMatrix.needsUpdate=true
 }
}
function crossingModels(ctx,direct){
 const {T,H,cube,group,crossings,lambert,paint,osm,w}=ctx;
 const black=0x302f2e,yellow=0xffcb29,amber=0xf1a620;
 const stat=boxes(T);
 let red,dim,lens,mount,hat;
 if(!direct){
  red=new T.MeshBasicMaterial({color:0xff2411});dim=new T.MeshLambertMaterial({color:0x561e19});
  lens=new T.CylinderGeometry(.133,.133,.08,14);lens.rotateX(PI/2);
  mount=new T.CylinderGeometry(.184,.195,.27,14);mount.rotateX(PI/2);
  hat=new T.MeshLambertMaterial({color:black})
 }
 const labels=[];
 for(const c of crossings){
  const {width,half}=c;
  // Roads parallel to the tracks sometimes meet the crossing immediately at
  // the gate. Fit the plinths into the remaining verge, checking both lines.
  const segments=[],occupied=[];
  for(const r of [...osm.roads,...osm.rails]){
   const track=r.kind==='rail';
   if(!track&&(r.tunnel||r.bridge||r!==c.road&&!/^(trunk|primary|secondary|tertiary|residential|living_street|road|unclassified)$/.test(r.kind)))continue;
   const p=r.p,offset=track?1.63:(direct&&r===c.road?Math.max(width,w(r)):w(r))*.5;
   for(let i=2;i<p.length;i+=2){
    const x=p[i-2],y=p[i-1],u=p[i]-x,v=p[i+1]-y;
    if(c.x+26<min(x,p[i])||c.x-26>max(x,p[i])||c.y+26<min(y,p[i+1])||c.y-26>max(y,p[i+1]))continue;
    segments.push({x,y,u,v,den:u*u+v*v||1,offset,track})
   }
  }
  c.fittings=occupied;
  if(direct)direct.fit(c,segments);
  // In each direction equipment is to the entering road user's right.
  for(const side of [-1,1]){
   const yaw=c.yaw+(side>0?0:PI),u=sin(yaw),v=cos(yaw);
   const basis=(r,d)=>[c.x+v*r-u*d,c.y-u*r-v*d];
   if(!direct){
   function site(type,lateral,along,radius){
    let best,score=Infinity;
    for(let j=0;j<=50;j++){
     const d=along+Math.ceil(j/2)*.12*(j%2?1:-1);
     if(d<half-1.84)continue;
     for(let k=0;k<23;k++){
      const r=lateral+Math.sign(lateral)*.12*k;
      const penalty=(d-along)**2+(r-lateral)**2*1.26;
      if(penalty>score)break;
      const [x,y]=basis(r,d);
      let clearance=Infinity;
      for(const s of segments){
       const a=x-s.x,b=y-s.y,t=clamp((a*s.u+b*s.v)/s.den);
       clearance=min(clearance,hypot(a-t*s.u,b-t*s.v)-s.offset-radius)
      }
      for(const old of occupied)clearance=min(clearance,hypot(x-old.x,y-old.y)-radius-old.radius-.11);
      const cost=penalty+max(0,.018-clearance)*1000;
      if(cost<score){
       score=cost;best={type,x,y,r,d,radius,clearance}
      }
     }
    }
    occupied.push(best);return best
   }
   const armPoint=site('actuator',width*.5+.35,half,.254);
   const {x,y,r:inner,d:mountAt}=armPoint,z=H(x,y);
   const local=(r,d,h,W,D,L,color,roll=0)=>{
    const [a,b]=basis(r,d);stat.box(a,b,z+h,W,D,L,color,yaw,0,roll)
   };
   const {r:post,d:back}=site('signal',inner+.13,mountAt+.86,.115);
   local(post,back,1.974,.151,4.255,.15,black);
   for(let i=0;i<10;i++)local(post,back,.21+.397*i,.157,.193,.157,yellow);
   local(post,back,2.772,1.024,.103,.139,black);
   local(post,back,2.29,.773,.363,.248,black);
   local(post,back,3.251,.326,.321,.391,amber);
   for(const slope of [-1,1]){
    const theta=slope*1.01;
    local(post,back+.05*slope,3.832,.168,1.427,.111,yellow,theta);
    for(const k of [-1,0,1])
     local(post-sin(theta)*k*.409,back+.067*slope,3.832+cos(theta)*k*.409,.173,.181,.148,black,theta);
    const [a,b]=basis(post+slope*.379,back+.146);
    const cap=new T.Mesh(mount,hat),bulb=new T.Mesh(lens,dim);
    cap.position.set(a,z+2.785,-b);cap.rotation.y=-yaw;
    bulb.position.set(a-u*.151,z+2.777,-b+v*.151);bulb.rotation.y=-yaw;
    group.add(cap,bulb);c.lamps.push({bulb,cap,slope,red,dim})
   }
   local(inner,mountAt,.491,.345,1.04,.358,amber);
   local(inner,mountAt,.994,.351,.214,.356,black);
   const arm=boxes(T),len=width/2+inner-.07,N=Math.ceil(len/.282);
   for(let j=0;j<N;j++)arm.box(-(j+.5)*len/N,0,0,len/N+.002,.091,.092,j%2?black:yellow);
   const stick=new T.Mesh(arm.merge(cube),paint);
   stick.position.set(x,z+1.024,-y);stick.rotation.order='YXZ';stick.rotation.y=-yaw;
   group.add(stick);c.arms.push(stick);
   // Opposite guard board, painted stop bar and white road edge lines.
   const {r:guard,d:guardAt}=site('guard',-width*.5-.69,half+.268,.55);
   local(guard,guardAt,.723,1.041,.644,.18,black);
   for(const k of [-1,0,1])local(guard+k*.314,guardAt+.106,.719,.151,.706,.034,yellow,-.532);
   for(const k of [-1,1])local(guard+k*.366,guardAt,.32,.085,.821,.085,black);
   const board=printed(T,c.name,'#ffd43b','#17171b',.916,.276);
   if(board){
    const [a,b]=basis(guard,guardAt+.155);
    board.position.set(a,z+.731,-b);board.rotation.y=-yaw;group.add(board);labels.push({c,m:board})
   }
   }
   const [a,b]=basis(0,half+1.61);
   stat.box(a,b,H(a,b)+.036,width-.15,.019,.288,0xf6f1d6,yaw);
   for(const k of [-1,1]){
    const [X,Y]=basis(k*(width*.5-.155),half*.49);
    stat.box(X,Y,H(X,Y)+.035,.097,.024,half+.61,0xf2eee2,yaw)
   }
  }
  // Recess the rails in a rubber-panel deck at road crossings.
  for(const side of [-1,1]){
   let a=c.route.at(c.d+side*half),b=c.route.at(c.d+side*(half+1.47));
   a.h=H(a.x,a.y)+.177;b.h=H(b.x,b.y)+.004;
   stat.beam(a,b,width-.22,.075,-.0375,0x696968,0,.018)
  }
  const n=Math.ceil(half*2/1.5);
  for(let i=0;i<n;i++){
   const a=c.route.at(c.d-half+2*half*i/n),b=c.route.at(c.d-half+2*half*(i+1)/n);
   a.h=H(a.x,a.y);b.h=H(b.x,b.y);
   stat.beam(a,b,width-.22,.19,.082,0x595c5c,0,.014);
   for(let off of [-.32,.32])stat.beam(a,b,.026,.008,.178,0x3e4242,width*off,.014)
  }
 }
 stat.build(group,cube,lambert);
 if(direct)return ()=>{};
 return (cam,seconds)=>{
  for(const c of crossings){
   const visible=!cam||hypot(cam.position.x-c.x,cam.position.z+c.y)<325;
   for(const arm of c.arms){
    arm.visible=visible;arm.rotation.z=-1.53*(1-c.gate)
   }
   for(const {cap,bulb,slope,red,dim} of c.lamps){
    cap.visible=bulb.visible=visible;
    const flash=(Math.floor(seconds/.377)%2===1)===(slope===1);
    bulb.material=c.signal&&flash?red:dim
   }
  }
  for(const {c,m} of labels)m.visible=c.arms[0].visible
 }
}
function alarm(){
 let ctx,out,last=-Infinity;
 function unlockAudio(){
  const Audio=root.AudioContext||root.webkitAudioContext;
  if(!Audio)return false;
  if(!ctx){
   ctx=new Audio();out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
   root.document?.addEventListener('visibilitychange',()=>{
    if(root.document.hidden)out.gain.setTargetAtTime(0,ctx.currentTime,.012)
   })
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return true
 }
 function update(volume){
  if(!ctx||ctx.state!=='running')return;
  const s=ctx.currentTime;
  out.gain.setTargetAtTime(clamp(volume),s,.023);
  if(volume<=0||s-last<.421)return;
  last=s;
  // Inharmonic, damped bell. No recorded samples or external audio files.
  for(const [f,amp] of [[714,.091],[1051,.056],[1463,.029],[2120,.021]]){
   const osc=ctx.createOscillator(),g=ctx.createGain();
   osc.frequency.value=f;g.gain.setValueAtTime(.0001,s);
   g.gain.exponentialRampToValueAtTime(amp,s+.007);
   g.gain.exponentialRampToValueAtTime(.0001,s+.438);
   osc.connect(g);g.connect(out);osc.start(s);osc.stop(s+.45)
  }
 }
 return {unlockAudio,update,active:()=>ctx?.state==='running'}
}
function create({T,scene,osm,H,w,buildings}){
 const ways=new Map(osm.rails.map(r=>[r.id,r]));
 const ready=lines.every(s=>[...s.route,...s.other].every(i=>ways.has('w'+abs(i))))&&
   sites.every(([n,r])=>osm.points.some(p=>p.id==='n'+n)&&osm.roads.some(a=>a.id==='w'+r));
 if(!ready){
  // The separate rendering-only sample and third-party extracts have no matching IDs.
  return {update(){},cue(){},unlockAudio(){},driveLimit:()=>Infinity,crossingRoute:null,trains:[],crossings:[],
   status:()=>({train:false,signal:false,closed:false,waiting:false,state:'対象外',trains:[],crossings:[],stations:[],seconds:0,gate:0})}
 }
 const trains=lines.map(s=>makeTrain(s,ways,H)),crossings=locateSites(osm,trains,w);
 if(root.JourneyDirect)for(const t of trains)t.journey=root.JourneyDirect(t);
 const group=new T.Group(),cube=new T.BoxGeometry(),nearby=[];
 group.name='鉄道・踏切';scene.add(group);
 const paint=new T.MeshLambertMaterial({vertexColors:true}),lambert=new T.MeshLambertMaterial();
 const glass=new T.MeshLambertMaterial({color:0x264351,emissive:0x11202b});
 const headlight=new T.MeshBasicMaterial({color:0xfff7ce}),taillight=new T.MeshBasicMaterial({color:0xd82b19});
 const ctx={T,osm,H,w,buildings,group,cube,paint,lambert,glass,headlight,taillight,trains,crossings,nearby};
 const track=ctx.directTrack=root.NambuTrackDirect?.(ctx);
 const columns=infrastructure(ctx);
 // The linked GLBs own all of their carriages, bogies and lights.
 if(root.StockDirect03){
  for(const t of trains)t.place=()=>{t.front=t.path.at(t.d-10)};
 }else trains.forEach((t,i)=>rollingStock(ctx,t,i===1));
 const direct=root.NambuSignalsDirect?.({...ctx,railHeight});
 const paintCrossings=crossingModels(ctx,direct),sound=direct?.sound??alarm();
 const primary=crossings.find(c=>c.id===mainSite);
 const crossingRoute={p:primary.route.p,distance:primary.route.distance,stop:primary.d-primary.half-4.05,
   center:primary.d,half:primary.half,road:primary.road.id,ids:new Array(primary.route.p.length/2-1).fill(osm.roads.indexOf(primary.road))};
 let seconds=0,waiting=false,audible=0;
 function driveLimit(d){
  const stop=crossingRoute.stop,must=primary.closed&&d<=stop+.01;
  waiting=must&&d>=stop-.05;
  return must?stop:Infinity
 }
 function display(cam,full,night){
  glass.emissive.setHex(night?0xf8d59a:0x0e171b);
  for(const {x,y,m} of nearby){
   m.visible=!cam||hypot(x-cam.position.x,y+cam.position.z,cam.position.y-22)<(full?707:419)
  }
  for(const t of trains)t.place(cam,full);
  track?.update(cam,full);
  paintCrossings(cam,seconds)
 }
 function cue(kind){
  seconds=0;waiting=false;
  const jr=trains[0],od=trains[1];
  const arrive=(t,i)=>t.journey?t.journey.approach(i,4.4):resetTrain(t,t.stops[i].d-.5*braking*4.4*4.4,braking*4.4);
  if(kind==='crossing')resetTrain(jr,primary.railD-10.5*jr.spec.speed);
  if(kind==='station')arrive(jr,1);
  if(kind==='shuku')arrive(jr,0);
  if(kind==='odakyu')arrive(od,1);
  if(kind==='yuen')arrive(od,0);
  if(kind==='bridge')resetTrain(od,od.path.project(166,733).d);
  if(direct)direct.update(null,0,true,kind==='crossing'?primary:null);
  else for(const c of crossings)crossingStep(c,0,true);
  display(null,true,false)
 }
 function update(dt,cam,{enabled=true,full=false,night=false,volume=0}={}){
  seconds+=dt;
  for(let remaining=dt;remaining>1e-8;remaining-=.05){
   const s=min(remaining,.05);
   for(const t of trains)runTrain(t,s);
   if(direct)direct.update(cam,s);
   else for(const c of crossings)crossingStep(c,s)
  }
  if(direct&&!dt)direct.update(cam,0);
  group.visible=enabled;
  display(cam,full,night);
  if(!primary.closed)waiting=false;
  audible=0;
  if(cam&&enabled&&volume>0&&dt>0&&!root.document?.hidden){
   for(const c of crossings)if(c.signal){
    const d=hypot(c.x-cam.position.x,c.y+cam.position.z,H(c.x,c.y)+2-cam.position.y);
    audible=max(audible,(direct?(d<160?.24/(1+(d/24)**2):0):clamp((119-d)/97)**2)*volume)
   }
  }
  if(direct)sound.update(cam,dt,audible>0?volume:0);
  else sound.update(audible)
 }
 const report=c=>({name:c.name,state:c.state,gate:c.gate,signal:c.signal,closed:c.closed,
   train:c.train,x:c.x,y:c.y,remaining:c.remaining});
 function status(){
  return {...report(primary),waiting,seconds,audible,audio:sound.active(),directSignals:direct?.stats(),stations:trains.map(t=>t.station).filter(Boolean),
   directTrack:track?.stats(),crossings:crossings.map(report),trains:trains.map(t=>{
    const p=t.front,q=t.headNode?.position??t.cars?.[0].m.position;
    return {line:t.spec.name,head:t.d,kmh:t.v*3.6,station:t.station,stopSeconds:t.wait,
     motion:t.journey?'Journey':'legacy',doorSide:t.doors?.side??0,doorOpen:t.doors?.open??0,
     x:p.x,y:p.y,h:p.h,yaw:p.yaw,cars:t.carCount,offset:q?hypot(q.x-p.x,q.z+p.y):null}
   })}
 }
 resetTrain(trains[0],trains[0].stops[1].d-176);
 resetTrain(trains[1],trains[1].stops[0].d-211);
 cue('overview');
 return {update,cue,driveLimit,unlockAudio:sound.unlockAudio,crossingRoute,status,trains,crossings,columns,group,seconds:()=>seconds,directSignals:direct}
}
root.Railway={create,railHeight};
if(typeof module!=='undefined')module.exports=root.Railway
})(globalThis)
