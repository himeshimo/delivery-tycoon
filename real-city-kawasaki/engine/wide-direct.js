// Regional stations use the original station and platform door modules.
// Keep their station frames in the same metre grid as tools/region03.py.
(function(root){
'use strict';
root.WideDirect03=function({T,scene,level,height,stations,obstacles,size}){
 const N=root.NambuRail,{jr,od}=root.PlatformDirect03.source;
 const main=new N.Route({...N.geo('route'),g:N.geo('terrain').g});
 const lat=35.555*Math.PI/180,e2=.00669437999014,w=Math.sqrt(1-e2*Math.sin(lat)**2);
 const fx=90596*180/Math.PI/(6378137/w*Math.cos(lat)),fy=110950*180/Math.PI/(6378137*(1-e2)/w**3);
 const ox=(139.67-139.5685)*90596,oy=(35.555-35.616)*110950;
 const features=new Map(),live=new Map();
 let made=0,released=0,peak=0,waiting=0;

 function mapped(base,id){
  function point(s){
   const p=base.at(s);
   return {x:ox+p.x*fx,z:-oy+p.z*fy}
  }
  return {angle(s){
    const a=point(s-base.step),b=point(s+base.step);
    return Math.atan2(b.x-a.x,b.z-a.z)
   },at(s){
    const {x,z}=point(s),g=level(x,-z),deck=Math.max(0,height(id,s,g));
    return {x,z,h:g+.32+deck,g:g+.32,deck}
   }}
 }
 const list=stations.map(([name],i)=>{
  const lines=i<12?jr:od.lines,site=lines.stations.find(s=>s.name===name);
  if(!site)throw Error('広域ホームの原版データがありません。'+name);
  const route=mapped(i<12?main:od.route,i<12?-2:84);
  const {x,z}=route.at(site.middle);
  return {name,site,lines,route,x,y:-z}
 });

 function attach(entry){
  const {name,site,lines,route,x,y}=entry;
  const before=lines.stations[site.i-1]?.name??lines.look?.ends[0];
  const next=lines.stations[site.i+1]?.name??lines.look?.ends[1];
  const footprint=obstacles(Math.floor(x/size),Math.floor(y/size));
  let step;
  do{step=footprint.next()}while(!step.done);
  const land={hasRoad:(a,b)=>step.value(a,-b,0),terrain:{at:(a,b)=>level(a,-b)+.6}};
  const model=N.buildStation(route,lines,0,site,before,next,land);
  // The deferred surroundings include outside buildings managed by the city.
  model.userData.later?.return();
  delete model.userData.later;
  const group=new T.Group();
  group.name='広域ホーム '+name;
  group.add(model);
  const gates=new N.Gates(group,route,{...lines,stations:[site],edge:lines.edge.bind(lines)});
  const labels=model.children.filter(m=>m.geometry?.parameters?.height===.92).length;
  const leaves=gates.sets.reduce((sum,set)=>sum+set.leaves.length,0);
  const platformM=site.platforms.reduce((sum,p)=>sum+p.to-p.from,0);
  features.set(name,{labels,leaves,platformM,platforms:site.platforms.length,models:model.children.length});
  live.set(name,{group,model,gates,entry});
  scene.add(group);
  made++;peak=Math.max(peak,live.size)
 }
 function release(name){
  const {model,gates,group}=live.get(name);
  group.removeFromParent();
  model.traverse(o=>o.geometry?.dispose());
  for(const material of model.userData.materials??[]){
   material.map?.dispose();material.dispose()
  }
  // Gates reuses the same door geometry and label atlas across all stations.
  for(const set of gates.sets)for(const mesh of set.meshes)mesh.dispose();
  for(const material of gates.materials)material.dispose();
  live.delete(name);released++
 }
 function update({x,y,enabled,full,dt}){
  const radius=full?710:490;
  for(const e of list)e.range=Math.hypot(e.x-x,e.y-y);
  const wanted=enabled?list.filter(e=>e.range<=radius+(live.has(e.name)?110:0))
   .sort((a,b)=>a.range-b.range).slice(0,2):[];
  for(const [name,{entry}] of live)if(!wanted.includes(entry))release(name);
  const todo=wanted.filter(e=>!live.has(e.name));
  if(todo.length)attach(todo.shift());
  waiting=todo.length;
  for(const {entry,gates} of live.values()){
   // No trains are routed here yet. Never open the platform doors on a timer.
   gates.update(entry.site.middle,dt,()=>false)
  }
 }
 function stats(){
  const stations=[...live.keys()],details=Object.fromEntries(stations.map(name=>[name,features.get(name)]));
  const sum=k=>stations.reduce((n,name)=>n+details[name][k],0);
  return {stations,signs:sum('labels')/2,platformM:sum('platformM'),
   direct:{available:list.length,made,released,peak,waiting,details}}
 }
 function dispose(){for(const name of live.keys())release(name);features.clear();waiting=0}
 return {update,dispose,stats}
};
})(globalThis);
