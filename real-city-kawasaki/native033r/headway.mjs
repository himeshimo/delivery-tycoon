// Longitudinal assistance, scoped by the regional adapter. No NPC or signal state edits.
export function followTraffic(traffic, previous, [cx,cz,radius]) {
  return (rider,dt)=>{
    const {at,face,pace}=rider
    let cap=previous?previous(rider,dt):pace
    if(!(dt>0 && cap>0) || (at.x-cx)**2+(at.z-cz)**2>radius*radius)return cap
    const fx=Math.sin(face),fz=Math.cos(face)
    for(const car of traffic.cars){
      if(car.gone)continue
      const lane=traffic.lanes[car.lane]
      const [mx,mz,r]=lane.box
      if(Math.abs(mx-at.x)>r+52||Math.abs(mz-at.z)>r+52)continue
      const [x,z]=traffic.point(car,car.s)
      const dx=x-at.x,dz=z-at.z,d=dx*fx+dz*fz
      if(d<=0||d>46||Math.abs(dx*fz-dz*fx)>1.55)continue
      const [ax,az]=traffic.point(car,car.s+.5)
      const len=Math.hypot(ax-x,az-z)
      if(len<.001)continue
      const tx=(ax-x)/len,tz=(az-z)/len,cos=tx*fx+tz*fz
      if(cos<.7||Math.abs(dx*tz-dz*tx)>1.75)continue
      const y=(lane.deck===null?null:traffic.overpasses.height(lane.deck,x,z))
        ??traffic.ramps.at(x,z)??traffic.terrain.roadAt(x,z)
      if(!Number.isFinite(y)||Math.abs(y-at.y)>.55+d*.105)continue
      const forward=Math.max(0,car.v*cos)
      const gap=Math.max(0,d-car.half-2.75)
      if(forward<.05&&gap<1.05)return 0
      const target=Math.max(0,forward+(gap-.8*pace)/1.05)
      cap=Math.min(cap,Math.max(target,pace-dt*6),Math.sqrt(forward*forward+9*gap),gap/dt)
    }
    return cap<.035&&cap<pace?0:cap
  }
}

// Restrict the native braking distance of traffic coming up behind a scooter.
// Returning Infinity preserves the original limit, including at signals and gates.
export function rearRoom(traffic,rider,[cx,cz,radius]){
  const {at,face,riding}=rider
  if(!riding||(at.x-cx)**2+(at.z-cz)**2>radius*radius)return null
  const fx=Math.sin(face),fz=Math.cos(face)
  return (car,lane)=>{
    const [mx,mz,r]=lane.box
    if(Math.abs(mx-at.x)>r+52||Math.abs(mz-at.z)>r+52)return Infinity
    const [x,z]=traffic.point(car,car.s)
    const dx=at.x-x,dz=at.z-z,d=dx*fx+dz*fz
    if(d<=0||d>46||Math.abs(dx*fz-dz*fx)>1.65)return Infinity
    const [a,b]=traffic.point(car,car.s+.5),len=Math.hypot(a-x,b-z)
    if(len<.001||((a-x)*fx+(b-z)*fz)<.7*len||Math.abs(dx*(b-z)-dz*(a-x))>1.85*len)return Infinity
    const y=(lane.deck===null?null:traffic.overpasses.height(lane.deck,x,z))
      ??traffic.ramps.at(x,z)??traffic.terrain.roadAt(x,z)
    return Number.isFinite(y)&&Math.abs(at.y-y)<=.55+d*.105?Math.max(0,d-car.half-2.4):Infinity
  }
}
