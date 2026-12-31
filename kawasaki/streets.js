'use strict';
const Streets=(()=>{
 const T=THREE,{min,max,hypot,sin,cos,abs,PI,round,floor}=Math;
 // Local XY east / north, Z elevation; store matrices in Three's east / up / south.
 let crown;
 function batch(){
  const list={},rot=new T.Quaternion,dir=new T.Vector3,up=new T.Vector3(0,1,0),m=new T.Matrix4,point=new T.Vector3,s=new T.Vector3;
  function item(type,x,y,z,a,b,c,tint,lamp){
   m.compose(point.set(x,z,-y),rot,s.set(a,c,b));(list[type]??=[]).push([m.clone(),tint,lamp])
  }
  function box(x,y,z,a,b,c,yaw,tint,type='box',lamp){rot.setFromAxisAngle(up,yaw);item(type,x,y,z,a,b,c,tint,lamp)}
  function beam(a,b,r,col,type='box',depth=r){
   dir.set(b[0]-a[0],b[2]-a[2],a[1]-b[1]);let len=dir.length();if(len<.001)return;
   rot.setFromUnitVectors(up,dir.normalize());item(type,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,depth,len,col)
  }
  function finish(parent,shadows=true){
   let group=new T.Group,mat=new T.MeshLambertMaterial({flatShading:true}),color=new T.Color;
   for(let [t,arr] of Object.entries(list)){
    if(t==='canopy'&&globalThis.UrbanGrove)crown??=UrbanGrove.leafy(T,true);
    let g=t==='canopy'&&crown?crown.geo:t==='canopy'||t==='tree'?(globalThis.UrbanGrove?.lump(T)??new T.DodecahedronGeometry(.5)):t==='pole'?new T.CylinderGeometry(.5,.51,1,7):new T.BoxGeometry;
    let mesh=new T.InstancedMesh(g,t==='canopy'&&crown?crown.mat:t==='lit'?new T.MeshBasicMaterial:t==='tree'?new T.MeshLambertMaterial({vertexColors:g.hasAttribute('color')}):mat,arr.length);
    arr.forEach(([matrix,col,lamp],i)=>{if(lamp){lamp.mesh=mesh;lamp.slot=i}mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(col))});
    mesh.castShadow=shadows&&t!=='lit';mesh.receiveShadow=true;group.add(mesh)
   }
   parent.add(group);return group
  }
  return {box,beam,finish}
 }
 function setup({scene,osm,land,w,bundle}){
  const {H,spans}=land, bridges=batch(),mesh=new T.Group;scene.add(mesh);
  const cols=bundle.cols||4,props=Array.from({length:cols*4},()=>batch()),vec=[],colors=[],idx=[],color=new T.Color;
  const lights=[],signals=[],trees=[],walls=[],blocks=new Map;
  const key=(x,y)=>floor(x/24)*1000+floor(y/24);
  function register(a,b,c,d,obj,pad){
   for(let x=floor((a-pad)/24);x<=floor((c+pad)/24);x++)for(let y=floor((b-pad)/24);y<=floor((d+pad)/24);y++){
    const k=x*1000+y;if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push(obj)
   }
  }
  for(let chunk of bundle.chunks)for(let [,p] of chunk){
   let a=1e5,b=1e5,c=-1e5,d=-1e5;for(let i=0;i<p.length;i+=2){a=min(a,p[i]);b=min(b,p[i+1]);c=max(c,p[i]);d=max(d,p[i+1])}
   register(a,b,c,d,{p},1)
  }
  for(let r of [...osm.roads,...osm.rails]){
   if(r.tunnel||r.bridge&&r.kind!=='rail'||/footway|path|steps|cycleway/.test(r.kind))continue;
   let p=r.p,margin=r.kind==='rail'?4:w(r)/2+.18;
   for(let i=2;i<p.length;i+=2){
    let x=p[i-2],y=p[i-1],a=p[i],b=p[i+1];register(min(x,a),min(y,b),max(x,a),max(y,b),{x,y,u:a-x,v:b-y,margin},margin+3)
   }
  }
  function clear(x,y,pad=0){
   for(let a of blocks.get(key(x,y))||[]){
    if(a.p){let p=a.p,inside=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
     if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])inside=!inside
    }if(inside)return false}
    else{
     let dx=x-a.x,dy=y-a.y,t=max(0,min(1,(dx*a.u+dy*a.v)/(a.u*a.u+a.v*a.v||1)));
     if((dx-a.u*t)**2+(dy-a.v*t)**2<(a.margin+pad)**2)return false
    }
   }return true
  }
  const zone=(x,y)=>props[Geo.key(x,y,cols)];
  // Reliable ground clearance at both kerbs. Mapped station footbridges are part of the station.
  for(let {r,pts,width,length} of spans){
   if(bundle.core.osm.tours&&['w46149574','w1084618702'].includes(r.id))continue;
   if(!pts.length||(!Landscape.major(r)&&hypot(pts[0].x-110,pts[0].y-523)<82&&width<3.5))continue;
   const e=width/2,thick=length>50&&width>=4?1.16:.41;
   let next=16,post=0;
   pts.forEach((q,i)=>{
    let a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],f=hypot(b.x-a.x,b.y-a.y)||1;
    q.dx=(b.y-a.y)/f;q.dy=(a.x-b.x)/f;
    const at=(l,h)=>[q.x+l*q.dx,q.y+l*q.dy,q.z+h];
    if(q.s>=post){for(let sign of [-1,1])bridges.beam(at(e*sign,0),at(e*sign,1.05),.09,0x778183);post+=3.2}
    if(q.s>=next&&length-q.s>10&&width>=4&&q.z-H(q.x,q.y)>3&&clear(q.x,q.y,1.1)){
     let h=H(q.x,q.y),yaw=Math.atan2(q.dy,q.dx);
     bridges.box(q.x,q.y,(q.z+h)/2-1.05,2.15,1.72,q.z-h-.65,yaw,0xa7a49b);
     bridges.box(q.x,q.y,q.z-thick-.57,width*.84,1.68,1.16,yaw,0xb5b3a8);
     next=q.s+26
    }
   });
   function strip(l,m,h,k,tint,dashed=false){
    color.set(tint);for(let [i,q] of pts.entries()){
     let base=vec.length/3;
     for(let [r,z] of [[l,h],[m,k]]){
      vec.push(q.x+q.dx*r,q.z+z,-q.y-q.dy*r);colors.push(color.r,color.g,color.b)
     }
     if(i&&(!dashed||q.s%10<5))idx.push(base-2,base-1,base,base,base-1,base+1)
    }
   }
   strip(-e,e,0,0,width<3.3?0xaaa8a4:0x515861);strip(e,-e,-thick,-thick,0x73736d);
   for(let s of [-1,1]){
    strip(s*e,s*e,.15,-thick,0x989990);strip(s*e,s*(e-.18),.15,.15,0xd0ccc3);
    strip(s*e,s*e,1.11,1.01,0x647476);strip(s*e,s*e,.61,.55,0x7e8986);
    if(width>=4)strip(s*(e-.4),s*(e-.54),.027,.027,0xede8dc);
    if(width>10)strip(e*s*.51,e*s*.51+.15,.027,.027,0xf4f2e6,true)
   }
   if(width>=6.5)strip(-.095,.095,.029,.029,r.oneway==='yes'?0xf0ece0:0xf1ab3c,r.oneway==='yes')
  }
  if(idx.length){
   let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(vec,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;mesh.add(m)
  }
  bridges.finish(mesh);
  for(let s of osm.points.filter(p=>p.kind==='signal')){
   const q=Geo.nearest(osm.roads,s.x,s.y,r=>Geo.drivable(r)&&w(r)>5.4);if(q.d>6)continue;
   if(signals.some(a=>hypot(a.x-q.x,a.y-q.y)<15))continue;
   const width=w(osm.roads[q.id]),u=sin(q.angle),v=cos(q.angle);const lamps=[];signals.push({...q,width,lamps});
   for(let sign of [1,-1]){
    let x=q.x+sign*(v*(width*.5+.86)+u*10),y=q.y+sign*(-u*(width*.5+.86)+v*10);if(!clear(x,y))continue;
    let z=H(x,y),{box,beam}=zone(x,y),t=sign*v,b=-sign*u;
    box(x,y,z+2.8,.19,.19,6.1,0,0x676760,'pole');beam([x,y,z+5.42],[x-t*3.1,y-b*3.1,z+5.42],.1,0x616867);
    box(x-t*2.78,y-b*2.78,z+5.13,1.33,.28,.52,-q.angle,0x2c3439);
    for(let j=-1;j<=1;j++){
     const lamp={state:1-j};lamps.push(lamp);
     box(x-t*(2.78+j*.41),y-b*(2.78+j*.41),z+5.13,.29,.31,.29,-q.angle,j===1?0x39ddb2:0x161f23,'lit',lamp)
    }
   }
  }
  // Roadside dressing. Leave railway clearance, intersections and occupied footprints open.
  for(let r of osm.roads.filter(Geo.drivable)){
   let p=r.p,wide=w(r),big=wide>=6.4,seed=Number(r.id?.slice(1))||1,next=5+seed%14,past=null,since=0;
   for(let i=2;i<p.length;i+=2){
    let dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],len=hypot(dx,dy);if(!len)continue;
    let u=dx/len,v=dy/len,rot=Math.atan2(v,u);
    for(let j=next;j<=len;j+=big?19:24){
     let X=p[i-2]+j*u,Y=p[i-1]+j*v,sign=seed%2?1:-1,off=(wide/2+(big?1.12:.56))*sign,x=X+v*off,y=Y-u*off;
     let z=H(x,y),{box,beam}=zone(x,y);since++;
     if(!clear(x,y,.09)||window.PlazaRoad?.contains?.(x,y)||hypot(x-122,y-515)<42||hypot(x+350,y-152)<48)continue;
     if(big&&since%2===0){
      lights.push([x-.97*v*sign,y+.97*u*sign,9]);
      box(x,y,z+3.2,.135,.135,6.66,0,0x465152,'pole');box(x-.56*v*sign,y+.56*u*sign,z+6.47,1.47,.19,.16,rot-PI/2,0x657170);
      box(x-.97*v*sign,y+.97*u*sign,z+6.36,.66,.18,.08,rot-PI/2,0xffefbd,'lit');
      if(seed%3!==0)for(let j of [-1,1]){
       let a=x+u*j*5,b=y+v*j*5;if(!clear(a,b,.4))continue;let h=H(a,b);
       box(a,b,h+1.78,.23,.23,3.95,0,0x594837,'pole');
       for(let k of [0,1,2])box(a+sin(k*4)*.71,b+cos(k*4)*.68,h+3.87+k*.48,2.85,2.55,3.6,k+seed,[0xced5c7,0xe9e8c4,0xfdfad8][k],'canopy');
       trees.push([a,b])
      }
     }else{
      box(x,y,z+4.27,.24,.24,9,0,0x898880,'pole');box(x,y,z+7.97,1.42,.092,.14,rot+PI/2,0x565d60);
      box(x+.29*v,y-.29*u,z+6.8,.44,.44,.78,0,0x747d7e,'pole');box(x,y,z+1.34,.27,.27,.9,0,0x313433,'pole');
      for(let k=0;k<3;k++)box(x,y,z+1+k*.29,.279,.279,.085,0,0xe7b649,'pole');
      if(past&&hypot(x-past[0],y-past[1])<48){
       for(let k of [-.53,.53,0]){
        const a=[past[0]+v*k,past[1]-u*k,past[2]+(k?8.1:6.27)],b=[x+v*k,y-u*k,z+(k?8.1:6.27)],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2-.48];
        beam(a,mid,k?.028:.052,0x343638);beam(mid,b,k?.028:.052,0x343638)
       }
      }
      past=[x,y,z]
     }
    }
    next=(next-len)%(big?19:24);if(next<0)next+=big?19:24;
    // Mixed low boundary walls, garden planting, road mirrors, pale pipe rails.
    // These are landscape details, not mapped objects or regulations.
    for(let j=4;j<len-3;j+=7.4){
     let sign=(seed+floor(j*.24))%2?1:-1,selector=(seed+floor(j)+i*7)%11;
     if(selector>7||!big&&selector===6)continue;
     let side=sign*(wide/2+(big?.64:.82)),x=p[i-2]+j*u+v*side,y=p[i-1]+j*v-u*side;
     let z=H(x,y),{box,beam}=zone(x,y);if(!clear(x,y,.14)||window.PlazaRoad?.contains?.(x,y)||hypot(x-122,y-515)<48||hypot(x+350,y-152)<61)continue;
     let first=[x-2.33*u,y-2.33*v],last=[x+2.33*u,y+2.33*v];
     if(!clear(...first,.15)||!clear(...last,.15))continue;
     let z0=H(...first),z1=H(...last);if(abs(z0-z1)>.56)continue;
     if(big&&selector<5){
      for(let dy of [.39,.77])beam([...first,z0+dy],[...last,z1+dy],.061,0xeeeade,'pole');
      for(let a of [first,[x,y],last])box(...a,H(...a)+.35,.105,.105,.96,0,0xe8e5dd,'pole')
     }else if(!big&&selector<5){
      let high=selector===0?.95:.43;
      box(x,y,z+high/2-.11,4.51,.24,high+.32,rot,selector===1?0x968477:0xabadac);
      box(x,y,z+high+.07,4.54,.32,.09,rot,0xe1ddd0);
      if(selector!==0){
       for(let n=-2;n<=2;n++){
        let X=x+u*n*.86,Y=y+v*n*.86;
        box(X,Y,z+high+.38,1.48,.88,1.22+n*.099,rot, [0x425e2b,0x597535,0x647d39,0x4b732e,0x597a42][(seed+n+5)%5],'tree')
       }
      }
     }else if(selector===7&&!bundle.core.plateau){
      box(x,y,z+1.59,.083,.083,3.44,0,0x8f979d,'pole');
      for(let [r,c,k] of [[.67,0xbc3a30,0],[.55,0x35599b,.03]]){
       beam([x+u*(k-.036),y+v*(k-.036),z+3.07],[x+u*(k+.036),y+v*(k+.036),z+3.07],r,c,'pole')
      }
      beam([x-v*.21+u*.08,y+u*.21+v*.08,z+3.30],[x+v*.21+u*.08,y-u*.21+v*.08,z+2.84],.079,0xc93b30)
     }
    }
    // A partial retaining face only where the upslope exceeds the roadside.
    for(let j=1;j<len-1;j+=2)for(let sign of [1,-1]){
     const e=sign*(wide/2+.72),x=p[i-2]+j*u+v*e,y=p[i-1]+j*v-u*e,h=H(x,y),rise=H(x+v*sign*3.5,y-u*sign*3.5)-h;
     if(rise<.69||!clear(x,y))continue;
     const height=min(2.5,rise*.87),{box}=zone(x,y);
     box(x,y,h+height*.5-.23,2.01,.34,height+.58,rot,0x9b9b8e);box(x,y,h+height+.08,2.02,.42,.136,rot,0xc8c7b8)
    }
   }
  }
  if(typeof RoadAtlas!=='undefined'&&bundle.core.plateau){
   for(let [x,y] of RoadAtlas.mirrors){
    const q=Geo.nearest(osm.roads,x,y,Geo.drivable);
    const {box,beam}=zone(x,y),h=H(x,y),u=sin(q.angle),v=cos(q.angle);
    box(x,y,h+1.35,.092,.092,3.12,0,0xee7337,'pole');
    for(let j of [-1,1]){
     const a=u*j*.72+v*.69,b=v*j*.72-u*.69;
     const front=t=>[x+j*u*.38+t*a,y+j*v*.38+t*b,h+2.84-t*.22];
     beam([x,y,h+2.56],front(-.05),.062,0xee7532);
     beam(front(-.06),front(.04),.77,0xe66228,'pole');
     beam(front(.04),front(.065),.66,0x93b9c9,'pole')
    }
   }
   for(const [x,y,angle,b] of RoadAtlas.zebra){
    if(b<6.4)continue;
    const u=sin(angle),v=cos(angle);
    // Warning signs are illustrative, only at mapped pedestrian crossings.
    if(signals.some(s=>hypot(x-s.x,y-s.y)<23))continue;
    let a=x-v*(b/2+.62)-3.4*u,c=y+u*(b/2+.62)-3.4*v;
    if(!clear(a,c,.20))continue;
    const h=H(a,c),{box,beam}=zone(a,c),rot=-angle;
    const at=(s,z,d=0)=>[a+s*v+d*u,c-s*u+d*v,h+z];
    box(a,c,h+1.49,.078,.078,3.22,0,0xbac0bd,'pole');
    box(a,c,h+2.76,.64,.076,.64,rot,0x275891);
    for(let i of [-1,1])beam(at(-.24*i,2.52,-.05),at(0,2.98,-.05),.042,0xf9f7e4);
    beam(at(-.24,2.52,-.05),at(.24,2.52,-.05),.04,0xf9f7e4);
    beam(at(0,2.58,-.05),at(.03,2.78,-.05),.059,0xf9f7e4)
   }
  }
  // Static attenuation per lamp. Lighting level is applied in the terrain material.
  function illumination(){
   const c=document.createElement('canvas');c.width=cols*256;c.height=1024;
   const ctx=c.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,1024,1024);
   ctx.globalCompositeOperation='lighter';
   const stationLights=[[147,508,12],[87,498,11],[-336,181,14],[-357,98,13],[-390,51,12],[-397,45,10],[-377,30,11]];
   for(let [x,y,r] of [...lights,...stationLights]){
    x=512+x/2;y=512-y/2;r/=2;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'white');g.addColorStop(.32,'#b3b3b3');g.addColorStop(1,'#000');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
   }
   return new T.CanvasTexture(c)
  }
  let detail=props.map(p=>p.finish(scene));
  function update(cam,enabled,full){
   mesh.visible=enabled;
   detail.forEach((g,i)=>g.visible=full&&enabled&&hypot(cam.position.x-(i%cols)*512+768,-cam.position.z-floor(i/cols)*512+768)<780&&cam.position.y<355)
  }
  function stripe(ctx,path,roads,near){
   for(let r of roads)if(!r.tunnel&&!r.bridge){
    const b=w(r);
    path(r.p,b>=6.4?'#b7b5ad':'#c6c5b9',b+(b>=6.4?3.75:.96));
    if(b>=6.4)path(r.p,'#e3ded4',b+.53)
   }
   for(let r of roads)if(!r.tunnel&&!r.bridge)path(r.p,w(r)>=6.4?'#535960':w(r)<2.9?'#a29f96':w(r)<4?'#85888a':'#656b70',w(r));
   for(let r of roads)if(!r.tunnel&&!r.bridge&&w(r)>=4.55){
    let b=w(r),p=r.p;
    if(b>=6.4)path(p,r.oneway==='yes'?'#f4f2e7':b>=7.7?'#eead43':'#f6f0db',near?.165:.32,r.oneway==='yes'||b<7.7?[3.6,5]:[]);
    function side(t){
     let q=[];for(let i=0;i<p.length;i+=2){
      let l=max(0,i-2),h=min(p.length-2,i+2),dx=p[h]-p[l],dy=p[h+1]-p[l+1],k=t/(hypot(dx,dy)||1);
      q.push(p[i]+dy*k,p[i+1]-dx*k)
     }return q
    }
    if(near&&r.kind==='residential'&&b<=5.4&&p[0]>-550&&p[0]<410&&p[1]<220&&p[1]>-310){
      for(let s of [-1,1])path(side(s*(b*.5-.225)),'#62877b',.44)
    }
    if(near)for(let s of [-1,1])path(side(s*(b*.5-(b>=6.4?.38:.49))),'#e9e8dd',.125);
    if(Number(r.lanes)>2&&b>=9)for(let s of [-1,1])path(side(s*b*.26),'#fffef3',near?.145:.3,[3.6,5])
   }
   for(let a of signals){
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(-a.angle);ctx.fillStyle='#eae9df';const e=a.width*.5;
    for(let k of [-1,1]){
     for(let j=-e+.43;j<e-.56;j+=.82)ctx.fillRect(j,k*8-1.54,.42,3.08);
     ctx.fillRect(k>0?.18:-e+.39,k*11-.16,e-.56,.32)
    }ctx.restore()
   }
   for(let [x,y] of trees){ctx.fillStyle='rgba(34,42,25,.19)';ctx.beginPath();ctx.arc(x,y,1.5,0,2*PI);ctx.fill()}
  }
  return {update,stripe,illumination,lights,signals}
 }
 return {setup,batch}
})();
