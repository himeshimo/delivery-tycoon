// The route source runs in +s towards Kawasaki / Odawara. The city's
// train-head chainage runs the other way on the down track, in metres.
window.PlatformDirect03=function({T,rail,station,H}){
 const N=window.NambuRail;
 const terrain=awaitedTerrain03;
 const layout=terrain.raise(N.geo('lines')),od=new N.Ride('odakyu',layout,terrain);
 const jr=new N.Lines(layout,N.geo('route').stations.map(([name,middle])=>({name,middle,at:middle+60})));
 // The regional traffic objects supply both departure times. Do not attach a second operator timetable.
 od.lines.coming=()=>[];
 jr.timetable=[];jr.ups=[];
 window.PlatformDirect03.source={terrain,layout,jr,od};
 const bands=[],tours=InsideDirect03(T,station,rail);
 function attach(id,cityName,train,lines,before,next){
  const name=cityName.replace(/^(JR|小田急)/,'');
  const site=lines.stations.find(s=>s.name===name);
  const stop=train.stops.find(s=>s.name===cityName),m=site.middle;
  const sample=s=>train.path.at(stop.center+site.down-(s-m));
  const route={
   angle(s){
    const a=sample(s-3),b=sample(s+3);
    return Math.atan2(b.x-a.x,a.y-b.y)
   },
   at(s){
    const p=sample(s),a=this.angle(s),d=lines.downAt(s);
    const x=p.x-Math.cos(a)*d,z=-p.y+Math.sin(a)*d,g=H(x,-z);
    return {x,z,h:p.h,g,deck:p.h-g}
   }
  };
  const container=new T.Group();container.name='Rail / '+cityName;
  rail.group.add(container);
  // Keep the host's station shell and entrances. The deferred "around"
  // generator includes other shops, plazas and buildings outside the platforms.
  const group=N.buildStation(route,lines,0,site,before,next,{hasRoad:()=>true});
  container.add(group);
  const gates=new N.Gates(container,route,{...lines,stations:[site],edge:lines.edge.bind(lines)});
  const boards=new Set(),views=new Map();
  group.updateMatrixWorld(true);
  for(const mesh of group.children){
   const board=mesh.material,info=board?.userData.rc;
   if(!info)continue;
   boards.add(board);
   const reverse=info.track!=='down';
   if(views.has(reverse))continue;
   const p=mesh.getWorldPosition(new T.Vector3()),turn=mesh.rotation.y;
   const c=Math.cos(turn),s=Math.sin(turn),z=p.y-2.68;
   const f=(u,v)=>[p.x+c*u-s*v,-p.z+s*u+c*v,z];
   views.set(reverse,{id,reverse,f,native:true});
  }
  if(!views.has(false))throw Error('Missing original platform display: '+cityName);
  station.displays.push(...views.values());
  const origin=route.at(m);
  tours.register(id,group,origin,route,m);
  const signal=[...boards].find(b=>b.userData.rc.track==='down');
  let last='',changes=0;
  function update(cam,dt,equipment){
   const near=Math.hypot(cam.position.x-origin.x,cam.position.z-origin.z);
   container.visible=near<930;
   gates.update(near<420?m:-1e6,dt,(st,track)=>train.doorOpenings.get(st.name+' '+track));
   if(near>=255||!equipment)return;
   const data=equipment.service(cityName);
   const key=[data.departure,data.next,data.destination].join('/');
   if(last===key||!data.departure||!data.next)return;
   for(const board of boards){
    const {track,label}=board.userData.rc;
    if(track!=='down')continue;
    const map=board.map,g=map.image.getContext('2d');
    g.save();g.resetTransform();
    N.drawBoard(g,label,[data.departure,data.next].map(t=>['各停',t,data.destination]),'"Yu Gothic",Meiryo,sans-serif');
    g.restore();map.needsUpdate=true;
   }
   last=key;changes++;
  }
  const stats=()=>({id,cityName,models:group.children.length,platforms:site.platforms.length,
   doors:site.doors??null,leaves:gates.sets.reduce((sum,set)=>sum+set.leaves.length,0),
   open:gates.sets.find(set=>set.track==='down')?.open??null,boards:boards.size,
   next:last,changes,track:signal?.userData.rc.number});
  bands.push({update,stats});
 }
 attach('jr','JR登戸',rail.trains[0],jr,'中野島','宿河原');
 attach('shuku','宿河原',rail.trains[0],jr,'登戸','久地');
 attach('od','小田急登戸',rail.trains[1],od.lines,'和泉多摩川','向ヶ丘遊園');
 attach('yuen','向ヶ丘遊園',rail.trains[1],od.lines,'登戸','生田');
 station.tours=tours;
 return {update:(...args)=>bands.forEach(b=>b.update(...args)),stats:()=>bands.map(b=>b.stats())};
};
let awaitedTerrain03;
window.PlatformDirect03.prepare=async function(){
 if(awaitedTerrain03)return;
 const N=window.NambuRail,stream=new Blob([N.bytes('data/terrain.bin')]).stream();
 const data=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 awaitedTerrain03=new N.Terrain(N.geo('terrain'),data)
};
