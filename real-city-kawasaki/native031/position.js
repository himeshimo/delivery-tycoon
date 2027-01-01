// Surface coordinates of the curved station axis, in metres. No absolute world shifts.
async function standAt(r,spec){
 const [label,name,network,u,v,turn,pitch,h]=spec
 const {lines,route}=network==='odakyu'?r.rides.find(t=>t.id===network):r
 const station=lines.stations.find(a=>a.name===name),s=station.middle+v,q=route.at(s),a=route.angle(s)
 const pose=network==='road'?[u,r.terrain.at(u,v)+h,v,turn]:[q.x+Math.cos(a)*u,q.g+h,q.z-Math.sin(a)*u,a+turn],w=r.walker
 w.far=.35
 w.place(...pose)
 if(network==='odakyu'||name!=='登戸'||r.current().busy)await r.prepare(0)
 r.world.updateMatrixWorld(true)
 w.place(...pose)
 w.pitch=pitch
 return {label,pose,actual:w.at.toArray()}
}
