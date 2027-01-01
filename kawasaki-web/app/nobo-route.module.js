// Attach to an initialized Cars instance. All coordinates, turn exceptions
// and local access windows are supplied by the Kawasaki traffic adapter.
export function junction(cars, spec) {
  const {tip,bans,hours,straight,stops,axis:[x,z,u,v]}=spec
  const get=(a,b)=>cars.lanes.find(l=>l.from===a && l.to===b)
  for(const l of cars.lanes)if(l.light?.signal===6)l.light=null
  for(const [a,b] of straight)get(a,b).offset=0
  // Keep the standard narrow-road offset through the three tight bends.
  get(32,33).offset=get(33,32).offset=.95
  const incoming=cars.lanes.find(l=>l.to===tip && l.deck===null)
  const outgoing=cars.lanes.find(l=>l.from===tip && l.deck===null)
  const edge=cars.lanes.find(l=>l.from===tip && l.deck!==null)
  incoming.rcOffset=[0,edge.offset]
  outgoing.rcOffset=[edge.offset,0]
  for(const [a,b,group,target] of stops){
    const l=get(a,b)
    const along=([xx,zz])=>group?(zz-z)*u-(xx-x)*v:(xx-x)*u+(zz-z)*v
    const start=along(cars.spot(l,0)),end=along(cars.spot(l,l.length))
    const frac=(target-start)/(end-start)
    if(!(frac>=0&&frac<=1))throw Error('Noborito signal mismatch '+a+' '+b)
    l.light={signal:6,group}
    l.line_=l.length*frac
    l.rcApproach=true
  }
  const block=new Map()
  for(const [a,b,lo,hi] of hours)block.set(get(a,b),[lo,hi])
  cars.rcTime=36000
  cars.rcClosed=(l,time=cars.rcTime)=>{
    const range=block.get(l)
    if(!range)return false
    const now=((time%86400)+86400)%86400
    return now>=range[0] && now<range[1]
  }
  const prohibited=new Map()
  for(const moves of bans){
    const [prior,a,b,c]=[undefined,...moves].slice(-4)
    const l=get(a,b)
    if(!l||!get(b,c))throw Error('Turn references a missing approach')
    if(!prohibited.has(l))prohibited.set(l,[])
    prohibited.get(l).push([prior,c])
  }
  cars.rcAllow=(last,lane,next,time=cars.rcTime)=>{
    if(next.dead || next===lane.twin || next.from!==lane.to || cars.rcClosed(next,time))return false
    return !prohibited.get(lane)?.some(([prev,to])=>next.to===to && (prev===undefined||prev===last))
  }
  // Search directed lanes using the same transitions as NPCs. A history of
  // one preceding node distinguishes opposite turns at split junctions.
  cars.rcPath=(from,to,time=cars.rcTime)=>{
    if(!cars.nodes[from]||!cars.nodes[to])return null
    const queue=[{at:from}],visited=new Set()
    for(let i=0;i<queue.length;i++){
      const curr=queue[i]
      if(curr.at===to){
        const result=[]
        for(let link=curr;link;link=link.parent)result.push(link.at)
        return result.reverse()
      }
      for(const id of cars.nodes[curr.at].out){
        const l=cars.lanes[id]
        if(curr.lane?!cars.rcAllow(curr.parent?.parent?.at,curr.lane,l,time):l.dead||cars.rcClosed(l,time))continue
        const key=curr.parent?.at+'/'+id
        if(visited.has(key))continue
        visited.add(key)
        queue.push({at:l.to,lane:l,parent:curr})
      }
    }
    return null
  }
}
