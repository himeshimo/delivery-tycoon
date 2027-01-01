import {loadPCX} from './pcx.js'
import {loadVan} from './van.js'
const key='real-city:kawasaki:vehicle:1'
const catalog={pcx:loadPCX,durvan:loadVan}
const loaded=new Map()
export function selection(){
  let name=new URLSearchParams(location.search).get('vehicle')
  try{name??=localStorage.getItem(key)}catch{}
  return name==='pcx'?'pcx':'durvan'
}
export async function getVehicle(id=selection()){
  if(!loaded.has(id)){
    const car=await catalog[id]()
    car.id=id;car.label=car.van?'DURVAN':'PCX 125'
    loaded.set(id,car)
  }
  return loaded.get(id)
}
export function remember(id){
  try{localStorage.setItem(key,id)}catch{}
  const u=new URL(location.href)
  if(u.searchParams.has('vehicle')){
    u.searchParams.set('vehicle',id)
    history.replaceState(history.state,'',u)
  }
}
