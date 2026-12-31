// REAL CITY 0.2.4 • east/north metres. Control logic adapted under project permission
// from Himeyama/nambu-simulator app/cars.js (see docs/traffic24.md). No external models.
'use strict';
(function(root){
 const {abs,min,max,sin,cos,hypot,PI}=Math,clamp=(v,l,h)=>max(l,min(h,v));
 const specs=[
  ['compact',1.54,3.46,1.49],['wagon',1.66,4.19,1.53],['van',1.48,3.37,1.87]
 ];
 const paint=[0xdddcd6,0xedede8,0xd2d4d1,0x222731,0x2a2c31,0x888f97,0x57738a,0x223950,0x803030,0xa28a6d,0x506863];
 // Consecutive, checked OSM ways only. Negative ids mean opposite OSM digitisation.
 const runs=[
  [675782333,-39351981],[462278497,32694630,1276728610],[32757462],[32757608],
  [-47377994,46254393,52250451],[796887389,252714327,252714329],[47362202],
  [27886194,259141528],[25532255],[46149284],[1081323168],[37376231],[98875460],[32723873]
 ];
 const cycle=[26,3,3,18,3,3];
 function state(seconds,id,side){
  let t=(seconds+id*17.3)%56,i=0;
  while(t>=cycle[i])t-=cycle[i++];
  return i===side*3?0:i===side*3+1?1:2
 }
 function line(points){
  let d=0;
  const segments=[];
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],u=points[i][0]-x,v=points[i][1]-y,L=hypot(u,v);
   if(L>.001){segments.push({x,y,u:u/L,v:v/L,d,L});d+=L}
  }
  function at(s){
   let i=0;while(i<segments.length-1 && s>segments[i+1].d)i++;
   const a=segments[i];return [a.x+a.u*(s-a.d),a.y+a.v*(s-a.d)]
  }
  function project(x,y){
   let best=Infinity,s=0,angle;
   for(const a of segments){
    const t=clamp((x-a.x)*a.u+(y-a.y)*a.v,0,a.L),r=hypot(x-a.x-a.u*t,y-a.y-a.v*t);
    if(r<best){best=r;s=a.d+t;angle=Math.atan2(a.u,a.v)}
   }
   return {s,best,angle}
  }
  return {at,project,length:d}
 }
 function lanesFor({osm,w,rail,streets}){
  const map=new Map(osm.roads.map(r=>[r.id,r])),lanes=[];
  runs.forEach((ways,index)=>{
   const roads=ways.map(k=>map.get('w'+abs(k)));
   if(roads.some(r=>!r||r.tunnel||r.bridge||['no','private'].includes(r.access)||r.motor_vehicle==='no'))return;
   const width=min(...roads.map(w)),one=!!roads.find(r=>r.oneway==='yes');
   let points=[];
   for(let i=0;i<ways.length;i++){
    const p=roads[i].p,q=[];
    for(let j=0;j<p.length;j+=2)q.push([p[j],p[j+1]]);
    if(ways[i]<0)q.reverse();
    if(i&&hypot(points.at(-1)[0]-q[0][0],points.at(-1)[1]-q[0][1])>.2)return;
    points.push(...q)
   }
   const center=line(points),narrow=width<5.4;
   for(const reverse of one||narrow?[false]:[false,true]){
    const offset=one||narrow?0:min(width*.23,1.88),dir=reverse?-1:1;
    const stops=[],gates=[],route=[];
    // Stay out of the previously approved plaza and avoid terminating inside an intersection.
    const trim=index===1?36:4;
    if(index===6&&reverse)continue; // narrow frontage on the westbound side, omitted after footprint audit
    const start=trim, end=center.length-trim;
    for(let a=start;a<=end;a+=1.25){
     const s=reverse?center.length-a:a,[x,y]=center.at(s),p=center.at(s-3),q=center.at(s+3),l=hypot(q[0]-p[0],q[1]-p[1]);
     route.push([x-dir*offset*(q[1]-p[1])/l,y+dir*offset*(q[0]-p[0])/l])
    }
    const lane=line(route),{length}=lane;
    for(let i=0;i<streets.signals.length;i++){
     const signal=streets.signals[i],{s,best,angle}=lane.project(signal.x,signal.y);
     if(best<4.1&&s>15)stops.push({s:s-11,id:i,side:+(abs(cos(angle-signal.angle))<.7)})
    }
    for(const gate of rail?.crossings||[]){
     if(!roads.includes(gate.road))continue;
     const {s}=lane.project(gate.x,gate.y);
     gates.push({gate,s,stop:s-gate.half-1.2,exit:s+gate.half+1.2})
    }
    const limit=min(...roads.map(r=>min(width<6.4?5.8:9,(+r.maxspeed||30)/3.6)));
    lanes.push({...lane,index,reverse,width,route,stops,gates,limit,vehicles:[],ways})
   }
  });
  return lanes
 }
 // Original joint-free body meshes, -Z forward. Layers mark paint, headlamps and brake lights.
 function body(T,index,near){
  const [,width,length,h]=specs[index],w=width/2,l=length/2,van=index===2;
  const pos=[],cols=[],masks=[],indices=[],colour=new T.Color;
  function poly(v,c,mask=0){
   const i=pos.length/3;colour.set(c);
   for(const point of v){pos.push(...point);cols.push(colour.r,colour.g,colour.b);masks.push(mask)}
   for(let j=2;j<v.length;j++)indices.push(i,i+j-1,i+j)
  }
  const dark=0x191e23,silver=0xc1c7c9;
  function shell(x,y,z,a,b,d,c,m=0,tw=a,td=d,dz=0){
   const rim=(W,Y,D,Z)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*W/2,Y,z+Z+j*D/2]);
   const low=rim(a,y,d,0),top=rim(tw,y+b,td,dz);
   for(let i=0;i<4;i++)poly([low[i],low[(i+1)%4],top[(i+1)%4],top[i]],c,m);
   poly(top,c,m)
  }
  const belt=van?1.02:.89;
  shell(0,.175,0,width*.94,.16,length-.06,dark);
  shell(0,.27,0,width,.39,length,0xffffff,1);
  shell(0,.66,0,width,belt-.66,length,0xffffff,1,width-.036,length-.095);
  const back=van?.07:.15,drop=van?.17:.51,hood=van?.24:.84;
  shell(0,belt,(hood-back)/2,width-.049,h-belt-.07,length-hood-back,0x1b3242,0,width-.214,length-hood-back-drop-.12,(drop-.12)*.5);
  shell(0,h-.07,(hood+drop-back-.12)/2,width-.195,.07,length-hood-back-drop-.08,0xffffff,1,width-.273,length-hood-back-drop-.22);
  for(const side of [-1,1]){
   shell(side*w*.724,.586,-l-.017,width*.212,.119,.041,0xfbf3d8,2);
   shell(side*w*.796,.574,l+.016,.221,.174,.042,0xaf1c11,3);
   if(near){
    shell(0,.41,side*(l+.027),.34,.168,.021,van?0xedd156:0xfcf9eb);
    shell(side*(w+.04),belt+.012,hood-l+.17,.182,.112,.121,dark);
    shell(side*w,.414,0,.021,.022,length-.22,0x818688);
    for(let z of [0,l-.58])shell(side*w,belt-.119,z,.017,.03,.164,silver);
    for(let z of [.094,l-back-.111]){
     const x=side*(w-.017),top=side*(w-.1);
     poly([[x,belt,z-.066],[x,belt,z+.066],[top,h-.04,z+.046],[top,h-.04,z-.125]],dark)
    }
   }
   for(let axle of [-1,1]){
    const r=.298,center=axle*(l-.626),n=near?14:7;
    const p=(k,a,b)=>[side*(w+b),r+a*cos(k*2*PI/n),center+a*sin(k*2*PI/n)];
    for(let k=0;k<n;k++){
     poly([p(k,r,-.182),p(k+1,r,-.182),p(k+1,r,.017),p(k,r,.017)],dark);
     poly([p(k,r,.017),p(k+1,r,.017),p(k+1,r*.584,.017),p(k,r*.584,.017)],0x19191e);
     poly([p(k,r*.584,.017),p(k+1,r*.584,.017),p(k,0,.033)],k%2?0x74777a:silver)
    }
   }
  }
  shell(0,.477,-l-.007,.757,.18,.028,dark);
  if(near)for(let i=0;i<3;i++)shell(0,.501+i*.051,-l-.026,.716,.012,.018,silver);
  const g=new T.BufferGeometry;
  for(const [attr,a,N] of [['position',pos,3],['color',cols,3],['part',masks,1]])g.setAttribute(attr,new T.Float32BufferAttribute(a,N));
  g.setIndex(indices);g.computeVertexNormals();return g
 }

 function create({T,scene,osm,H,w,rail,streets}){
  const lanes=lanesFor({osm,w,rail,streets}),group=new T.Group();
  scene.add(group);group.name='UrbanTraffic';
  const maxCars=180;
  const nightLight={value:0};
  const paintMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  paintMat.onBeforeCompile=s=>{
   s.uniforms.darkHours=nightLight;
   s.vertexShader='attribute vec4 coat;attribute float part;attribute float brake; varying vec3 litCar; uniform float darkHours;\n'+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    if(part==1.)vColor.rgb=coat.rgb;
    litCar=vec3(coat.w,part==2.?darkHours:0.,part==3.?(.13+.24*darkHours+.79*brake):0.);
   `);
   s.fragmentShader='varying vec3 litCar;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(litCar.x<1. && litCar.x<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
    outgoingLight+=litCar.y*vec3(1.,.895,.689)+litCar.z*vec3(1.,.021,.004);
    #include <opaque_fragment>
   `)
  };
  const fleet=[];
  for(let i=0;i<6;i++){
   const g=body(T,i%3,i<3);
   for(const [name,size] of [['coat',4],['brake',1]])g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(size*maxCars),size));
   const mesh=new T.InstancedMesh(g,paintMat,maxCars);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);fleet.push(mesh)
  }
  const rgba=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const k=(i+j*64)*4;rgba[k+3]=Math.round(167*max(0,1-((i-31.5)/31.5)**4)*max(0,1-((j-31.5)/31.5)**6))
  }
  const shade=new T.DataTexture(rgba,64,64);
  shade.magFilter=shade.minFilter=T.LinearFilter;shade.needsUpdate=true;
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false}),maxCars);
  shadows.frustumCulled=false;shadows.count=0;group.add(shadows);
  const palette=paint.map(c=>new T.Color(c)),dummy=new T.Object3D,light=new T.Color();
  dummy.rotation.order='YXZ';
  const lamps=[0x39ddb2,0xffbf27,0xff3930];
  const counts={lanes:lanes.length,vehicles:0,visible:0,waitingRed:0,waitingRail:0,stopped:0,resumed:0,railDepartures:0,signalDepartures:0};
  let time=0,serial=0;
  // Reproducible traffic pattern. Centralise handling of oncoming trains, headway and amber.
  function spawn(lane,d){
   const id=serial++,type=id%5===1?2:id%3===2?1:0;
   return {s:d,v:0,speed:lane.limit*(.81+.19*(id*13%23)/22),type,half:specs[type][2]/2+.066,paint:palette[(id*31+7)%palette.length],hold:''}
  }
  for(let lane of lanes){
   const spacing=lane.width>=6.4?92:80;
   for(let d=lane.length-12-(serial*19%42);d>4;d-=spacing){
    if(lane.gates.some(g=>d>g.stop-4&&d<g.exit+6))continue;
    if(lane.stops.some(k=>d>k.s-3&&d<k.s+22))continue;
    lane.vehicles.push(spawn(lane,d))
   }
  }
  function step(dt,railEnabled){
   time+=dt;
   for(const lane of lanes){
    const queue=lane.vehicles;
    let front=null;
    for(const car of queue){
     const nose=car.s+car.half;
     let reason='',space=100;
     if(front){space=front.s-front.half-nose-1.8;reason='car'}
     for(let stop of lane.stops){
      const rest=stop.s-nose;
      if(rest<-.01||rest>=space)continue;
      const color=state(time,stop.id,stop.side);
      if(color===2||color===1&&rest>car.v*car.v/5){reason='red';space=rest}
     }
     if(railEnabled)for(let g of lane.gates){
      const rest=g.stop-nose;
      if(rest<-.01||rest>=space)continue;
      if(g.gate.closed||front&&front.v<3.5&&front.s-front.half<g.exit+car.half*2+3){reason='rail';space=rest}
     }
     const target=min(car.speed,Math.sqrt(4.8*max(0,space-.25)));
     const v=clamp(target,max(0,car.v-6*dt),car.v+1.7*dt);
     car.braking=v<car.v-.002||target<.6;
     car.s+=min(max(0,space),.5*(car.v+v)*dt);
     car.v=v;
     if(car.hold&&v>.35){
      counts.resumed++;
      if(car.hold==='rail')counts.railDepartures++;
      if(car.hold==='red')counts.signalDepartures++;
      car.hold=''
     }
     if(!car.hold&&space<.5&&v<.1){car.hold=reason;counts.stopped++}
     front=car
    }
    if(queue[0]?.s>=lane.length)queue.shift();
    lane.cooldown=(lane.cooldown||0)-dt;
    if(lane.cooldown<=0&&(!queue.length||queue.at(-1).s>33)){
     queue.push(spawn(lane,0));lane.cooldown=(lane.width<6.4?14:10)+(serial*17%8)
    }
   }
  }
  for(let i=0;i<35;i++)step(.1,true);
  function update(dt,cam,{enabled=true,full=true,night=false,driverPosition=null,railEnabled=true}={}){
   group.visible=enabled;
   if(!enabled){counts.visible=0;return}
   step(clamp(dt,0,.1),railEnabled);nightLight.value=+night;
   streets.signals.forEach((q,id)=>{
    const color=state(time,id,0);
    if(q.active===color)return;
    q.active=color;
    for(const lens of q.lamps||[]){
     if(!lens.mesh)continue;
     lens.mesh.setColorAt(lens.slot,light.set(lens.state===color?lamps[color]:0x161f23));
     lens.mesh.instanceColor.needsUpdate=true
    }
   });
   for(const mesh of fleet)mesh.count=0;
   shadows.count=counts.visible=counts.waitingRail=counts.waitingRed=counts.vehicles=0;
   const radius=full?365:139;
   for(const lane of lanes)for(const car of lane.vehicles){
    counts.vehicles++;
    if(car.hold==='red')counts.waitingRed++;
    if(car.hold==='rail')counts.waitingRail++;
    const d=car.s,[x,y]=lane.at(d),range=hypot(cam.position.x-x,-cam.position.z-y);
    if(range>radius||counts.visible>=maxCars)continue;
    const [px,py]=lane.at(d-1.41),[qx,qy]=lane.at(d+1.41),angle=Math.atan2(qx-px,qy-py);
    let alpha=min(1,d/9,(lane.length-d)/9,(radius-range)/35);
    if(driverPosition){
     const dx=driverPosition[0]-x,dy=driverPosition[1]-y;
     const lateral=abs(dx*cos(angle)-dy*sin(angle));
     if(lateral<2.32)alpha=min(alpha,clamp((hypot(dx,dy)-5)/12,0,1))
    }
    if(alpha<=0)continue;
    let h=H(x,y)+.028;
    if(railEnabled)for(let gate of lane.gates)h+=.177*clamp((gate.gate.half+1.47-abs(d-gate.s))/1.47,0,1);
    dummy.position.set(x,h,-y);
    dummy.rotation.set(Math.atan2(H(qx,qy)-H(px,py),2.82),-angle,0,'YXZ');
    dummy.scale.set(1,1,1);dummy.updateMatrix();
    const m=fleet[car.type+(range<(full?107:49)?0:3)],i=m.count++,c=car.paint;
    m.setMatrixAt(i,dummy.matrix);m.geometry.attributes.coat.setXYZW(i,c.r,c.g,c.b,alpha);
    m.geometry.attributes.brake.setX(i,+car.braking);
    counts.visible++;
    if(range<137&&alpha>.35){
     const [,width,length]=specs[car.type];
     dummy.scale.set(width*1.48,1,length*1.16);dummy.updateMatrix();
     shadows.setMatrixAt(shadows.count++,dummy.matrix)
    }
   }
   shadows.instanceMatrix.needsUpdate=true;
   for(const m of fleet)if(m.count){
    m.instanceMatrix.needsUpdate=true;m.geometry.attributes.coat.needsUpdate=true;m.geometry.attributes.brake.needsUpdate=true
   }
  }
  function dispose(){
   scene.remove(group);
   for(const mesh of [...fleet,shadows]){mesh.dispose();mesh.geometry.dispose()}
   paintMat.dispose();shadows.material.dispose();shade.dispose()
  }
  return {update,dispose,stats:()=>({...counts,time}),lanes}
 }
 root.UrbanTraffic={create,state,lanesFor,specs,body}
})(typeof window!=='undefined'?window:module.exports);
