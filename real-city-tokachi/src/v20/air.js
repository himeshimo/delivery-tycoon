// OBO, airport-local metres. VEHICLE STUDIO 0.5-R2 transit/air.js
// add() and flight() are direct imports. Only the bank sign changes for
// a left-hand circuit. Keep the original independent TransitFlight intact.
const Air20=(()=>{
  const choices=[
    ['air','737-700　AIRDO 参考配色'],['airStudio','737-700　STUDIO 04'],
    ['airJal','737-800　JAL'],['airAna','737-800　ANA'],
    ['airPush','スポット2　プッシュバック'],['airReturn','スポット2　帰着'],
    ['airDeck','展望ホール　離陸を眺める'],['airLounge','搭乗待合室　着陸を眺める'],
    ['airDoor','搭乗橋3　前方乗降口'],['airTaxi','誘導路走行'],
    ['airRise','離陸　RWY 17'],['airLand','着陸　RWY 17']
  ];
  const clamp=v=>Math.min(1,Math.max(0,v));
  const smooth=v=>(v=clamp(v),v*v*(3-2*v));
  const a=Math.atan2(2448,922.5), apron=.105, pi=Math.PI;
  // Existing runway centreline z=-427.5 and parallel taxiway z=-243.5.
  // The R55 fillets, timing, airborne path and altitude are illustrative.
  const phases=[];
  let X=-48,Z=-96,H=-pi,elapsed=0,travel=0;
  function add(name,length,v0,v1,turn=0,opts={}){
    const duration=opts.hold||2*length/(v0+v1);
    const p={name,length,v0,v1,turn,duration,at:elapsed,from:travel,x:X,z:Z,h:H,opts};
    phases.push(p);
    if(turn){const k=turn/length;X+=(Math.cos(H)-Math.cos(H+turn))/k;Z-=(Math.sin(H+turn)-Math.sin(H))/k;}
    else{X+=length*Math.sin(H);Z-=length*Math.cos(H);}
    H+=turn;elapsed+=duration;travel+=length;
  }
  // Stand 3 stays connected. Back out of stand 2 along the OSM lead-in.
  // Signed distances keep wheel spin and orientation continuous in reverse.
  add('駐機',0,0,0,0,{hold:18});
  add('プッシュバック',-109.5,0,-3);
  add('機首転向',-38*pi/2,-3,0,pi/2);
  add('出発待機',0,0,0,0,{hold:5});
  add('誘導路走行',104,0,10);
  add('地上滑走',1070.7,10,6);
  add('取付誘導路へ',55*pi/2,6,6,pi/2);
  add('滑走路へ',74,6,6);
  add('滑走路へ進入',55*pi/2,6,6,pi/2);
  add('離陸滑走',940,6,69,0,{rotate:true});
  add('上昇',1334,69,76,0,{rise:true});
  add('周回旋回',700*pi,76,76,-pi,{aloft:true,bank:true});
  add('ダウンウィンド',3389.3,76,76,0,{aloft:true});
  add('最終進入旋回',700*pi,76,65,-pi,{aloft:true,bank:true,deploy:true});
  add('最終進入',1300,65,62,0,{descend:true});
  add('着陸滑走',1250,62,9,0,{rollout:true});
  add('減速',432.3,9,6);
  add('滑走路を離脱',55*pi/2,6,6,pi/2);
  add('平行誘導路へ',74,6,6);
  add('誘導路へ旋回',55*pi/2,6,6,pi/2);
  add('誘導路復帰',692.3,6,5);
  add('スポット進入',38*pi/2,5,3,-pi/2);
  add('帰着',109.5,3,0);
  if(Math.hypot(X+48,Z+96)>1e-5)throw Error('OBO path does not close');
  function flight(seconds){
    const t=((seconds%elapsed)+elapsed)%elapsed;
    const p=phases.find(s=>t<s.at+s.duration)||phases[phases.length-1];
    const u=clamp((t-p.at)/p.duration), speed=p.v0+(p.v1-p.v0)*smooth(u);
    const d=p.duration*(p.v0*u+(p.v1-p.v0)*(u**3-.5*u**4));
    const f=p.length?clamp(d/p.length):0, h=p.h+p.turn*f;
    let x=p.x+d*Math.sin(p.h), z=p.z-d*Math.cos(p.h);
    if(p.turn){const k=p.turn/p.length;x=p.x+(Math.cos(p.h)-Math.cos(h))/k;z=p.z-(Math.sin(h)-Math.sin(p.h))/k;}
    let y=0,pitch=0,roll=0,gear=1;
    if(p.opts.rotate)pitch=.07*smooth((f-.85)/.15);
    if(p.opts.rollout)pitch=.068*(1-smooth(f/.30));
    if(p.opts.aloft){y=105;gear=p.opts.deploy?smooth((u-.38)/.53):0;}
    if(p.opts.rise||p.opts.descend){
      const rise=p.opts.rise;
      const v=rise?f:1-f;y=105*smooth(v);
      const slope=(rise?1:-1)*105*6*v*(1-v)/p.length;
      pitch=rise?Math.atan(slope)+.07*(1-smooth(v/.4)):.035*smooth((1-v)/.21)+.033*(1-smooth(v/.23));
      gear=rise?1-smooth((v-.10)/.28):1;
    }
    // Pitch about the main tyre contact while rotating and lowering the nose on rollout.
    if(gear>.995)y+=Math.max(0,2.40*Math.sin(pitch)+.56*(1-Math.cos(pitch)))*(1-smooth(y/2));
    if(p.opts.bank){
      // Roll in and out separately to keep passengers' horizon continuous on entry and exit.
      roll=.36*smooth(u/.16)*smooth((1-u)/.16);
    }
    return {x,y,z,yaw:-h,pitch,roll,speed,distance:p.from+d,gear,phase:p.name,duration:elapsed};
  }
  flight.duration=elapsed;
  flight.phases=phases.map(p=>({name:p.name,time:p.at,duration:p.duration}));

  let stand,traffic,paint=0,clock=0,shot=null,anchor=null,latest=null;
  const variants=['','','jal','ana'],names=['AIRDO','STUDIO','JAL','ANA'];
  const fleet=new Map();
  function plane(lite){
    const type=variants[paint],key=type+Number(lite);
    if(!fleet.has(key)){
      const m=Studio20.make('air',lite,type);shadow(m);fleet.set(key,m)
    }
    return fleet.get(key)
  }
  function select(i){
    if(variants[i]!==variants[paint]){
      for(const m of fleet.values())m.contact.visible=m.root.visible=false;
      traffic=stand=null;standPaint=-1;latest=null
    }
    paint=i
  }
  let nextTraffic=0,nextIdleFrame=0,standPaint=-1,occlusion;
  // Shared contact mask. Local X right, nose -Z. Wing shadows and six tyres.
  function shadow(unit){
    if(!occlusion){
      const n=256,data=new Uint8Array(4*n*n);
      function lobe(x,z,w,h,strength,skew=0){
        const u0=Math.max(0,Math.floor((x-w+20)*n/40));
        const u1=Math.min(n,Math.ceil((x+w+20)*n/40));
        for(let u=u0;u<u1;u++){
          const dx=(u+.5)*40/n-20-x,centre=z+skew*dx;
          for(let v=Math.max(0,Math.floor((20-centre-h)*n/40));v<Math.min(n,(20-centre+h)*n/40);v++){
            const dz=20-(v+.5)*40/n-centre;
            const f=Math.max(0,1-(dx/w)**2-(dz/h)**2);
            const i=4*(u+n*v);
            data[i]=19;data[i+1]=23;data[i+2]=32;
            data[i+3]+=Math.round((255-data[i+3])*strength*f*f)
          }
        }
      }
      lobe(0,-.3,5.8,19.2,.45);
      lobe(0,-5,3.5,12,.20);
      for(const side of [-1,1]){
        lobe(8*side,2.5,11,4.35,.24,.39*side);
        lobe(5.1*side,0,2.35,4,.49);
        lobe(2.86*side,2.4,1.6,1.6,.78);
        lobe(.21*side,-10.2,.83,1.18,.61)
      }
      occlusion=new T.DataTexture(data,n,n);
      occlusion.magFilter=T.LinearFilter;occlusion.minFilter=T.LinearMipmapLinearFilter;
      occlusion.generateMipmaps=true;occlusion.needsUpdate=true;
    }
    const m=new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-pi/2),
      new T.MeshBasicMaterial({map:occlusion,transparent:true,depthWrite:false}));
    m.name='OBO 73D · contact';m.visible=false;
    unit.root.parent.add(m);
    unit.contact=m
  }
  // World position of the L1 threshold is fixed by the boarding bridge.
  // The parked nose faces +Z so both horizontal offsets change sign.
  function park(){
    stand=plane(false);
    const [dx,dy,dz]=stand.meta.anchors.boardingLeftFront;
    const [x,z]=Air18.point(24.53+dx,-74+dz);
    const root=stand.root;
    root.position.set(x,ground(x,z)+apron,z);
    root.rotation.y=pi-a;root.updateMatrix();
    stand.contact.visible=true;
    stand.contact.position.set(x,root.position.y+.013,z);
    stand.contact.rotation.y=pi-a;
    const v=new T.Vector3(dx,dy,dz).applyMatrix4(root.matrix);
    const [u,w]=Air18.uv(v.x,v.z);
    anchor=[u,v.y-ground(x,z),w];
  }
  function blocked(x,z,car){
    if(!Studio20.enabled)return false;
    const w=Math.abs(x-22.7),l=z+85.85+(variants[paint]?3:0),k=car?1.15:.29;
    return w<1.95+k&&Math.abs(l)<(variants[paint]?18:15)+k ||
      Math.hypot(w-2.86,l+2.4)<.71+k || Math.hypot(w-5.1,l-1.4)<1.48+k
  }
  function leave(){shot=null}
  function visit(id){
    const moving={airPush:['プッシュバック',32],airReturn:['帰着',32],airTaxi:['地上滑走',3],airRise:['上昇',-1.4],airLand:['着陸滑走',-1.65]}[id];
    if(!choices.some(row=>row[0]===id))return false;
    // V20 has already stopped the previous mode. Stream just the final pose,
    // not the terminal followed immediately by a second runway jump.
    Object.assign(S,{area:4,cab:false,air:false,drive:false,run:false});
    if(typeof freeMoved!=='undefined')freeMoved=true;
    leave();
    const scheme=['air','airStudio','airJal','airAna'].indexOf(id);
    if(scheme>=0)select(scheme);
    if(id==='airDeck'||id==='airLounge'){
      const deck=id==='airDeck';
      clock=phases.find(p=>p.name===(deck?'上昇':'着陸滑走')).at+(deck?1:20.6);
      const [x,z]=Air18.point(deck?3.95:15.92,deck?-31.2:-32.95),[u,w]=Air18.point(-80,-427);
      pose(x,deck?13.16:6.29,z,u,6,w);
      shot={id,x,z,h:S.h,yaw:S.yaw,pitch:S.pitch,age:0}
    }else if(moving){
      const [name,shift]=moving;
      clock=phases.find(p=>p.name===name).at+shift;
      const p=flight(clock);
      const [x,z]=Air18.point(p.x+(id==='airTaxi'?-24:53),p.z+(id==='airTaxi'?39:48));
      const [u,w]=Air18.point(p.x,p.z);
      pose(x,5.1,z,u,4+p.y,w);
      shot={id,x,z,h:S.h,yaw:S.yaw,pitch:S.pitch,age:0};
    }else{
      const door=id==='airDoor';
      const [x,z]=door?Air18.point(34,-79.8):Air18.point(-11,-60);
      const [u,w]=door?Air18.point(24.53,-74):Air18.point(22.7,-86);
      pose(x,door?8.8:7,z,u,door?3.8:4.7,w)
    }
    nextTraffic=0;
    refresh(true,true);return true
  }
  function hide(){
    if(stand)stand.root.visible=stand.contact.visible=false;
    if(traffic)traffic.root.visible=traffic.contact.visible=false;
    latest=null;leave()
  }
  function step(dt,time){
    if(!Studio20.enabled||Math.hypot(S.x-1024,S.z-20860)>3300){
      if(stand?.root.visible||traffic?.root.visible||shot)hide();
      return
    }
    // A fixed camera for the fly-by. Release tracking on any manual input.
    if(shot&&(S.x!==shot.x||S.z!==shot.z||S.h!==shot.h||S.pitch!==shot.pitch||S.yaw!==shot.yaw||
      S.air||S.drive||S.cab||(shot.age+=dt)>12))leave();
    clock+=dt*(shot&&shot.id!=='airTaxi'?.28:1);
    const [px,pz]=Air18.point(22.7,-85.85);
    const pd=Math.hypot(px-S.x,pz-S.z);
    const building=!stand&&pd<640;
    if(building)park();
    if(stand){
      stand.root.visible=pd<640;
      stand.contact.visible=pd<240;
      if(stand.root.visible&&standPaint!==paint){
        // Engines off and beacon dark while the boarding bridge is attached.
        stand.update({gear:1,lights:false,time:.56,livery:paint});
        standPaint=paint
      }
    }
    if(building&&!shot)return;
    if(!shot&&time<nextTraffic&&latest&&Math.hypot(latest.x-S.x,latest.z-S.z)>300){
      if(traffic?.root.visible)Studio20.sound('air',latest.x,latest.z,latest.speed,0);
      return
    }
    const p=flight(clock),[x,z]=Air18.point(p.x,p.z);
    const d=Math.hypot(x-S.x,z-S.z);
    if(shot){
      shot.yaw=S.yaw=Math.atan2(z-S.z,x-S.x);
      shot.pitch=S.pitch=Math.atan2(p.y+3.8-S.h,d);
      dirty=true
    }
    latest={x,z,phase:p.phase,speed:Math.abs(p.speed),height:p.y,gear:p.gear};
    nextTraffic=time+(d>650?.1:d>300?.046:0);
    if(d>1550){
      if(traffic?.root.visible){traffic.root.visible=traffic.contact.visible=false;dirty=true}
      return
    }
    // Urban traffic does not tick the idle camera this far south. Keep a
    // visible fly-by moving even after the 12 s guided preview is released.
    if(time>=nextIdleFrame&&(S.air||(x-S.x)*Math.cos(S.yaw)+(z-S.z)*Math.sin(S.yaw)>-.18*d)){
      dirty=true;nextIdleFrame=time+(d<280?1/30:1/16)
    }
    if(!traffic)traffic=plane(true);
    traffic.root.visible=true;
    // Do not follow DEM undulations in flight. Hold the field datum aloft.
    const field=ground(1024,20860),t=smooth(p.y/30);
    const base=field+(1-t)*(ground(x,z)-field);
    // Align tyres with local runway grade, preserving the Studio rotation.
    const yaw=p.yaw-a,r=9,dx=r*Math.sin(yaw),dz=r*Math.cos(yaw);
    const slope=t>=1?0:(1-t)*Math.atan2(ground(x-dx,z-dz)-ground(x+dx,z+dz),2*r);
    const pavement=base+.105+.023*smooth((-p.z-397)/12);
    traffic.root.position.set(x,pavement+p.y,z);
    traffic.root.rotation.set(p.pitch+slope,yaw,p.roll,'YXZ');
    traffic.update({time,distance:p.distance,gear:p.gear,lights:p.phase!=='駐機',livery:paint});
    const contact=traffic.contact;
    contact.visible=d<275&&p.y<6;
    if(contact.visible){
      contact.position.set(x,pavement+.024,z);
      contact.rotation.set(slope,yaw,0,'YXZ');
      contact.material.opacity=1-smooth(p.y/6)
    }
    Studio20.sound('air',x,z,p.speed,0)
  }
  function status(){
    return {stand:!!stand?.root.visible,flight:!!traffic?.root.visible,anchor,
      operator:names[paint],paint:stand?.meta.liveryNames[variants[paint]?0:paint],preview:shot?.id,...latest}
  }
  return {step,visit,leave,choices,status,blocked,
    scope:()=>shot&&(shot.id==='airLounge'||shot.id==='airDeck')}
})();
