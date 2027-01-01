// Compatibility examples for the two existing hosts, with no local data bundled.
import {bindRegion} from './portable.mjs'

export function kawasaki({spots, lineFor, places}) {
  return bindRegion({
    start() {
      const [,name,network,u,v] = spots.station
      if (network === 'road') return {x:u,z:v}
      const {lines,route} = lineFor(network)
      const stop = lines.stations.find(s => s.name === name)
      if (!stop) throw new RangeError('Unknown departure')
      const s = stop.middle + v, q = route.at(s), a = route.angle(s)
      return {x:q.x + Math.cos(a)*u, z:q.z - Math.sin(a)*u}
    },
    lookup: (x,z) => places.at(x,z),
    airAddress:'player'
  })
}

export function tokachi({stops, initial, address}) {
  const region = bindRegion({
    start() {
      // Use the ground camera origin, not the target or the aerial preset.
      const row = stops[initial]?.[3]
      if (row?.length !== 6) throw new RangeError('Missing ground preset')
      return {x:row[0], z:row[2]}
    },
    lookup(x,z) {
      const label = address.lookup(x,z)
      return label === '住所データ外' ? null : label
    },
    airAddress:'focus'
  })
  return {
    ...region,
    locateFromView(player,centre,aerial) {
      // Tokachi17.center() returns [x,z]. S.x and S.z remain the player.
      const focus = aerial ? {x:centre?.[0],z:centre?.[1]} : null
      return region.locate(player,focus,aerial)
    }
  }
}
