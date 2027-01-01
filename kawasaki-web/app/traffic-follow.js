// Vehicle following is opt-in per bridge. No changes to NPCs, rails or Solid.
export function frontLimit(cars, bridge) {
  if(!bridge)return null
  const lanes=cars.lanes.filter(l=>l.deck===bridge.id)
  const over=cars.overpasses
  return (rider,dt)=>{
    const {at,pace,face}=rider
    if(!(dt>0 && pace>0))return pace
    const floor=over.height(bridge.id,at.x,at.z)
    if(floor==null || Math.abs(floor-at.y)>.45)return pace
    const fx=Math.sin(face),fz=Math.cos(face)
    let limit=pace
    for(const lane of lanes)for(const car of lane.cars){
      if(car.gone)continue
      const [x,z]=cars.point(car,car.s)
      const dx=x-at.x,dz=z-at.z,along=dx*fx+dz*fz
      if(along<=0||along>50)continue
      const [x1,z1]=cars.point(car,car.s+.6),len=Math.hypot(x1-x,z1-z)
      if(len<.001)continue
      const ux=(x1-x)/len,uz=(z1-z)/len
      const cos=ux*fx+uz*fz
      if(cos<.82||Math.abs(dx*uz-dz*ux)>1.6||Math.abs(dx*fz-dz*fx)>2.1)continue
      const y=over.height(bridge.id,x,z)
      if(y==null||Math.abs(y-floor)>.5+along*.08)continue
      // Reserve 1.15 m for the scooter nose and 1.45 m of stationary space.
      const gap=Math.max(0,along-car.half-2.60)
      const ahead=Math.max(0,car.v*cos)
      if(ahead<.05&&gap<.45)return 0
      const target=Math.max(0,ahead+(gap-.95*pace)/1.45)
      // Prefer gradual braking. Also bound the stopping envelope and never
      // consume more than the current free gap, even after a delayed frame.
      const safe=Math.sqrt(ahead*ahead+10*gap)
      limit=Math.min(limit,Math.max(target,pace-6*dt),safe,gap/dt)
    }
    return limit<.035&&limit<pace ? 0 : limit
  }
}
