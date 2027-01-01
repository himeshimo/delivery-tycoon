// Station anchors are inherited from stations.js, not projected a second time.
// u = right and v = into the concourse. Each gate uses its own local +Z outside.
window.StationSystems03=function({T,scene,rail,station,passage}){

 const kit=StationKit03.create(T,rail),esc=Escalator03({T,scene,passage});
 const stations={jr:'JR登戸',shuku:'宿河原',od:'小田急登戸',yuen:'向ヶ丘遊園'};
 const cue={jr:'station',od:'odakyu',shuku:'shuku',yuen:'yuen'};
 // Walkable bounds, central wide lane, number of standard lanes either side,
 // machine centres, and clear height. Proportions fitted to the existing bays.
 const sites={
  jr:{name:'JR登戸駅',bounds:[0,14,9.8],lane:[6.49,4.25,3,6],tickets:[.91,1.12,3],fare:[2.69,6.3],clear:3.43},
  shuku:{name:'宿河原駅',bounds:[.34,15.48,9.28],lane:[3.22,5.5,1,1],tickets:[12.17,3.54,3,1.08],fare:[6.66,7.22],clear:3.36},
  od:{name:'小田急登戸駅',bounds:[-5.42,5.42,9.1],lane:[0,3.67,3,3],tickets:[-4.87,.67,2],fare:[4.36,5.43],clear:2.93},
  south:{name:'向ヶ丘遊園駅 南口',bounds:[-3.84,3.84,6.38],lane:[.88,2.69,2,2],tickets:[-3.42,.16,3],fare:[-3.15,4.16],clear:2.68},
  north:{name:'向ヶ丘遊園駅 北口',bounds:[-4.45,4.45,9.51],lane:[2.96,3.24,2,1],tickets:[-.846,.16,3],fare:[-.46,5.31],clear:2.68}
 };
 const root=new T.Group(); root.name='駅設備';scene.add(root);
 const halls=station.halls.map(({id,f})=>{
  const line=id==='south'||id==='north'?'yuen':id,operator=['jr','shuku'].includes(line)?'jr':'odakyu';
  return {...sites[id],id,operator,line,f,...basis(f),devices:[],bank:[]}
 });
 const interiors=station.tours;
 const order=['jr','shuku','od','south','north','esc','jrUp','jrDown',...Object.keys(stations).map(k=>'track-'+k),...Object.keys(interiors?.labels??{})];
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function basis(f){
  const [x,y,z]=f(0,0),p=f(1,0),theta=Math.atan2(p[1]-y,p[0]-x);
  const c=Math.cos(theta),s=Math.sin(theta),group=new T.Group();
  group.position.set(x,z,-y);group.rotation.y=theta;root.add(group);
  return {x,y,z,yaw:-theta,group,uv:(a,b)=>[(a-x)*c+(b-y)*s,(b-y)*c-(a-x)*s]}
 }
 function place(h,obj,u,v,z=0,turn=0){
  obj.position.set(u,z,-v);obj.rotation.y=turn;h.group.add(obj)
 }
 const tracks=station.displays.map(d=>{
  const a={...d,...basis(d.f)};
  if(!d.native)place(a,kit.make('display',{station:stations[d.id],hang:d.clear-3.02,double:true,reverse:d.reverse}).group,0,0,2.68);
  return a
 });
 function build(h){
  if(h.built)return;
  const {id,operator,line,f,bounds:[left,right,end],lane:[u,v,a,b],tickets:[x,y,n,gap=.74],clear}=h;
  const jr=operator==='jr',sh=id==='shuku';
  h.group.name=h.name;h.built=true;
  let edge=u-.625-a*(sh?1.28:.9)-(id==='jr'?.35:0);
  h.left=edge;
  for(let k=-a;k<=b;k++){
   const wide=sh||k===0||id==='jr'&&k===-a,w=wide?1.25:.9;
   const g=kit.make('gate',{wide,operator,number:1+a+k,cards:jr&&k>0,direction:id==='jr'&&k===b?-1:0});
   const pos=edge+w/2;
   place(h,g.group,pos,v);
   h.bank.push({u:pos,width:w,g,cards:jr&&k>0,direction:id==='jr'&&k===b?-1:0});
   edge+=sh?1.28:w
  }
  h.right=edge;
  function machine(kind,u,v){
   const unit=kit.make(kind,{operator});
   place(h,unit.group,u,v,0,kind==='fare'?Math.PI:0);
   h.devices.push({kind,u,v,unit})
  }
  for(let i=0;i<n;i++)machine('ticket',x+gap*i,y);
  machine('fare',...h.fare);
  const height=Math.min(2.65,clear-.362);
  place(h,kit.make('display',{station:stations[line],hang:clear-height-.34}).group,u,v-.36,height);
  // Batched concourse fit-out, leaving the original street façade intact.
  const cases=[],lit=[],accent=jr?0x2c8b5f:0x1b7bb5;
  function rect(x,y,z,w,d,t,color,emit=false){
   if(w>.001&&d>.001&&t>.001)(emit?lit:cases).push([x,z+t/2,-y,w,t,d,color])
  }
  const mid=(left+right)/2,w=right-left;
  // Soft contact footprints in one draw call per hall.
  const footprints=[];
  for(const g of h.bank)for(const sign of [-1,1])
   footprints.push([g.u+sign*(g.width/2-.0875),v,.31,1.85]);
  for(const d of h.devices)footprints.push([d.u,d.v,.84,.63]);
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),
   new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;void main(){vec2 s=abs(st-.5)*2.;gl_FragColor=vec4(.065,.05,.04,.54*(1.-smoothstep(.42,1.,s.x))*(1.-smoothstep(.7,1.,s.y)));}'}),
   footprints.length);
  footprints.forEach(([x,y,a,b],i)=>shade.setMatrixAt(i,new T.Matrix4().makeRotationX(-Math.PI/2)
   .scale(new T.Vector3(a,b,1)).setPosition(x,.015,-y)));
  h.group.add(shade);
  if(!sh){
   rect(mid,end/2,-.082,w,end,.081,0xb6b0a5);
   for(let j=1;j<end/.61;j++)rect(mid,j*.61,0,w,.011,.004,0x8c857e);
   for(let j=1;j<w/.61;j++)rect(left+j*.61,end/2,0,.011,end,.004,0x8c857e);
   rect(mid,end-.04,0,w,.12,clear,0xebe6da);
   for(let s of [left+.05,right-.05]){
    rect(s,end/2,0,.1,end,clear,0xd6d2c9);
    rect(s,end/2,.8,.116,end,.13,accent);
    rect(s,end/2,.02,.125,end,.13,0x6d777c)
   }
   for(let s=left+.67;s<right-.35;s+=1.32){
    rect(s,end-.114,.78,1.18,.1,1.19,0x3c535a);
    rect(s,end-.165,.78,.038,.028,1.19,0xb4bcb8);
    rect(s,end-.162,1.69,1.17,.026,.028,0xb4bcb8)
   }
   rect(mid,end-.21,.48,w,.24,.1,0x887865);
   // No unverified exit arrows.
   const panel=document.createElement('canvas');panel.width=1024;panel.height=160;
   const pen=panel.getContext('2d');
   pen.fillStyle='#1d272e';pen.fillRect(0,0,1024,160);
   pen.fillStyle=jr?'#ffd047':'#28b7ee';pen.fillRect(0,0,19,160);
   pen.fillStyle='white';pen.font='bold 74px sans-serif';
   pen.fillText(jr?'南武線':'小田急線',52,89);
   pen.font='34px sans-serif';pen.fillText(jr?'Nambu Line':'Odakyu Line',54,137);
   pen.font='bold 52px sans-serif';pen.textAlign='right';pen.fillText(h.name.replace(/^(JR|小田急)/,''),978,97);
   const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
   place(h,new T.Mesh(new T.PlaneGeometry(3.1,.48),new T.MeshBasicMaterial({map})),mid,end-.19,2.29);
   for(let j=.42;j<end;j+=.83)rect(mid,j,clear-.067,w,.023,.034,0x939691);
   rect(mid,end/2,clear-.03,w,end,.063,0xdeddd5);
   rect(u,(v-.9)/2,.006,.275,v-.9,.013,0xe3b943);
   rect(u,(v+1+end)/2,.006,.275,end-v-1,.013,0xe3b943)
  }
  for(let j=1.13;j<end;j+=2.9)for(let s=left+1.34;s<(sh?7:right)-.52;s+=2.6){
   rect(s,j,clear-.107,1.32,.273,.076,0x797d81);
   rect(s,j,clear-.12,1.24,.212,.024,0xfff9dc,true)
  }
  // No passage between a bank end and the wall. JR Shukugawara has a staffed bay.
  for(let [p,q] of [[left,h.left],[h.right,sh?7.27:right]]){
   const l=q-p,m=(p+q)/2;
   rect(m,v,.012,l,.32,1,0xb3b6b5);
   rect(m,v,.89,l,.34,.094,accent);
   rect(m,v,1,l,.37,.044,0x4b5054);
   rect(m,v,1.044,l,.064,.37,0x72858b)
  }
  const tw=(n-1)*gap+.736,tx=x+(n-1)*gap/2;
  if(!sh){
   rect(tx,y+.27,.01,tw+.13,.16,1.91,0x65696c);
   rect(tx,y,1.885,tw+.094,.46,.077,accent);
   for(let t of [-1,1])rect(tx+t*(tw/2+.026),y,0,.048,.41,1.9,0x989695)
  }
  rect(h.fare[0],h.fare[1]-.234,0,.75,.076,1.87,0x62696d);
  for(const batch of [cases,lit]){
   const mat=batch===lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial({emissive:0x292725});
   const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,batch.length);
   batch.forEach(([x,y,z,w,t,d,c],i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,t,d).setPosition(x,y,z));
    mesh.setColorAt(i,new T.Color(c))
   });
   h.group.add(mesh)
  }
 }
 let active='',near=null,access='ic',inside=false,note='',ttl=0,walk=null,volume=0;
 const hallFor=id=>halls.find(h=>h.id===id);
 function notify(msg,seconds=2){note=msg;ttl=seconds}
 function leave(){active='';near=walk=null;inside=false;ttl=0}
 function visit(id,spot='gate'){
  const h=hallFor(id);
  if(!order.includes(id))return null;
  let pose;
  if(interiors?.labels[id])pose=interiors.visit(id);
  else if(h){
   build(h);
   const [u,v]=h.lane;
   const paid=active===id&&inside;
   const d=h.devices.find(d=>d.kind===(paid?'fare':'ticket'));
   const at=spot==='machine',dir=paid?-1:1;
   const p=at?h.f(d.u,d.v-(id==='jr'&&!paid?1.43:1.71)*dir):h.f(u,v+(paid?2.54:-4.05));
   pose=[p[0],p[1],h.yaw+(paid?Math.PI:0),at?-.29:paid?-.075:.019,h.z+1.58];
   inside=paid;
   if(spot==='gate'&&!paid)rail.cue(cue[h.line])
  }else if(id==='jrUp'||id==='jrDown'){
   pose=id==='jrUp'?[148.264454,504.888123,-1.096665423,.17,22.32]:[130.130701,518.33016,2.04492723,-.20,28.94]
  }else if(id==='esc'){
   pose=[...passage.from(-6.186,21.4).slice(0,2),-2.5271265248292942,.20,21.91]
  }else{
   const line=id.slice(6),t=tracks.find(t=>t.id===line&&!t.reverse);
   if(!t)return null;
   pose=[...t.f(.17,-3.65).slice(0,2),t.yaw-.046,.225,t.z+1.58];
   rail.cue(cue[line])
  }
  active=id;near=walk=null;ttl=0;
  return pose
 }
 function interact(){
  if(!near||!near.unit.use({volume}))return false;
  access=near.kind==='fare'?'settled':'ticket';
  notify(near.kind==='fare'?'精算完了　改札から出られます':'乗車券を発券しました',2.7);
  return true
 }
 function toggle(){
  access=access==='ic'?'none':'ic';
  notify(access==='none'?'ICをオフにしました':'ICをオンにしました');
  return access
 }
 function step(dt,x,y,alt,free,enabled,gain){
  near=null;volume=gain;ttl-=dt;
  const prev=walk;walk=null;
  esc.update(dt,{x,y,enabled});
  const rider=free&&enabled?esc.ride(x,y,alt,dt):esc.ride(NaN,NaN,NaN,0);
  if(!free||!enabled)return null;
  if(interiors?.labels[active])return interiors.step(dt,x,y,kind=>kit.beep(kind,gain));
  if(prev&&prev.v>.18){
   const h=prev.h,[l,r,end]=h.bounds,[u,v]=h.uv(x,y);
   if(Math.hypot(u-prev.u,v-prev.v)<.8)
    [x,y]=h.f(clamp(u,l+.18,r-.18),Math.min(v,end-.34))
  }
  // The last metre of the plaza landing overlaps the JR ticket alcove.
  if(rider){
   const [u,v]=hallFor('jr').uv(x,y);
   if(u<0||u>14||v< -1.82||v>0||Math.abs(rider.eye-28.925)>.04)return rider
  }
  if(active.startsWith('track-')){
   const t=tracks.find(t=>'track-'+t.id===active&&!t.reverse);
   const [u,v]=t.uv(x,y);
   // Keep the observation area between the platform edges.
   const p=t.f(clamp(u,-.89,.89),clamp(v,-4.6,4.6));
   return {x:p[0],y:p[1],eye:t.z+1.58}
  }
  for(const h of halls){
   const [l,r,end]=h.bounds,[gu,gv]=h.lane,[tu,tv,n,gap=.74]=h.tickets;
   let [u,v]=h.uv(x,y);
   if(Math.abs(alt-h.z-1.58)>1.27||u<l||u>r||v< -2.75||v>end+.65)continue;
   build(h);
   const old=prev?.h===h?prev:null;
   if(!old)inside=v>gv;
   if(v>0){
    u=clamp(u,l+.18,r-.18);
    v=Math.min(v,end-.34);
    if(h.id==='shuku'&&u>7.04&&v>3.17){
     if(old?.u<=7.04)u=7.04;else v=3.17
    }
   }
   function solid(a,b,c,d){
    if(u<=a||u>=b||v<=c||v>=d)return;
    if(old?.u<=a)u=a;else if(old?.u>=b)u=b;
    else if(old?.v>=d||!old&&v>(c+d)/2)v=d;else v=c
   }
   solid(tu-.58,tu+(n-1)*gap+.58,tv-.41,tv+.52);
   solid(h.fare[0]-.55,h.fare[0]+.55,h.fare[1]-.47,h.fare[1]+.41);
   if(h.id==='north')for(const a of [1.79,4.37,-1.46])solid(a-.36,a+.36,-.99,-.19);
   if(h.id==='south')solid(-.265,.265,-.34,.34);
   if(h.id==='jr')for(let i=0;i<5;i++)solid(1.74+i*3.03,2.26+i*3.03,-1.47,-.89);
   // Keep the lane while between the two cabinets; never teleport to a neighbour.
   const lane=old?.lane&&Math.abs(old.v-gv)<.836?old.lane:
    h.bank.find(g=>Math.abs(u-g.u)<=g.width/2+.00001);
   if(Math.abs(gv-v)<.84&&!lane)v=gv+(inside?.841:-.841);
   if(lane){
    const accepted=access==='ic'||(!lane.cards&&['ticket','settled'].includes(access));
    const z=gv-v,du=clamp(u-lane.u,-lane.width/2,lane.width/2);
    const res=lane.g.update(dt,{x:du,z,valid:accepted,volume});
    u=lane.u+res.x;v=gv-res.z;
    if(res.event==='denied')notify(lane.cards?'IC専用です　別の通路へ':'通過できません　少し戻って再タッチ',3);
    if(res.event==='accepted')notify('読取完了　そのまま進んでください');
    if(res.event==='passed'){
     inside=v>gv;
     if(!inside&&access!=='ic')access='none';
     notify(inside?'入場しました':'出場しました',2.5)
    }
   }
   for(const d of h.devices){
    const dz=(d.v-v)*(d.kind==='ticket'?1:-1);
    if(dz>.21&&dz<1.89&&Math.abs(d.u-u)<.61&&(!near||Math.abs(d.u-u)<Math.abs(near.u-u)))near=d
   }
   walk={u,v,h,lane};
   const p=h.f(u,v);return {x:p[0],y:p[1],eye:p[2]+1.58}
  }
  return null
 }
 function update(dt,{cam,phase,night,enabled,rails,full}){
  const indoor=interiors?.show(active,cam);
  root.visible=enabled&&!indoor;
  for(const h of halls){
   const distance=Math.hypot(cam.position.x-h.x,cam.position.z+h.y);
   const show=enabled&&distance<(full?69:36);
   h.group.visible=show;
   if(show)build(h);
   if(show&&night!==h.dark){
    h.dark=night;
    h.group.traverse(m=>{
     if(m.material?.isMeshStandardMaterial&&!m.material.emissiveMap)
      m.material.emissive.setHex(night?0x302e29:0x000000)
    })
   }
   if(!h.built||!show&&!h.was)continue;
   for(const g of h.bank)if(walk?.lane!==g)g.g.update(dt);
   for(const d of h.devices)d.unit.update(dt);
   h.was=show
  }
  kit.led.update(dt,{phase,night,enabled:enabled&&rails,camera:cam})
 }
 function label(id){
  if(id==='jrUp'||id==='jrDown')return '登戸駅 広場　'+(id==='jrUp'?'上り':'下り');
  if(id==='esc')return '小田急登戸駅　上り';
  return interiors?.labels[id]||hallFor(id)?.name||stations[id.slice(6)]+'　ホーム'
 }
 function ui(){
  const id=active||walk?.h.id;
  if(!id)return null;
  const paid=!!inside,device=near?.kind,bank=!!hallFor(id);
  return {id,label:label(id),bank,paid,device,pass:{ic:'IC オン',none:'IC オフ',ticket:'乗車券',settled:'精算済'}[access],
   message:interiors?.labels[id]?'W で改札を通過　ドラッグで見回す　Esc で終了':ttl>0?note:device?'E  '+(device==='ticket'?'きっぷを買う':'精算する'):bank?'W で進む　S で戻る　ドラッグで見回す':
     !id.startsWith('track-')?(esc.stats().riding?'移動中　キーを離してお待ちください':'W で乗り、キーを離す'):'列車に合わせて更新　／　ゲーム内時刻'}
 }
 function stats(){
  return {active,access,inside,interior:interiors?.stats(),device:near?.kind,ui:ui(),walk:walk&&[walk.u,walk.v],led:kit.led.stats(),esc:esc.stats(),
   platforms:tracks.map(t=>[t.id,t.reverse,t.x,t.y,t.z]),halls:halls.map(h=>({
    id:h.id,visible:h.group.visible,gates:h.bank.map(g=>g.g.stats()),machines:h.devices.map(d=>d.unit.stats())
   }))}
 }
 return {step,update,visit,stats,ui,toggle,interact,leave,order,label,service:kit.led.service,clock:()=>kit.led.clock?.()??kit.led.stats().clock,
  unlock:kit.unlock,slow:()=>!!(active||walk)}
};
