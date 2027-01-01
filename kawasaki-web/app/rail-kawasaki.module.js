import {makeSigns} from './rail-signs.module.js'
import jre from './rail-jre.module.js'
import odakyu from './rail-odakyu.module.js'

// Install on the existing hosts. All physical poses and margins stay station-specific.
const api=makeSigns({jre,odakyu},key=>window.StationArt.logoSource(key))
const schemes={
  jrEntry:{operator:'jre',role:'gate',station:'登戸',cells:[
    {brand:'jre',number:'14',ja:'南武線のりば',en:'Nambu Line',span:1.35,centre:true,stripe:'jre',size:92},
    {arrow:'up',ja:'川崎・立川方面',en:'for Kawasaki & Tachikawa',centre:true,stripe:'jre'}
  ]},
  jrExit:{operator:'jre',role:'exit',station:'登戸',cells:[
    {arrow:'left',ja:'生田緑地口',en:'Ikuta-ryokuchi Exit',centre:true},
    {arrow:'left',brand:'odakyu',ja:'小田急線',en:'Odakyu Line',tone:'transfer',stripe:'odakyu',centre:true},
    {arrow:'right',ja:'多摩川口',en:'Tamagawa Exit',centre:true}
  ]},
  odEntry:{operator:'odakyu',role:'gate',station:'登戸',cells:[
    {brand:'odakyu',number:'18',ja:'小田急線のりば（中央口改札）',en:'Odakyu Line Entrance (Central Gate)',span:1.72},
    {arrow:'up',ja:'新宿・小田原方面',en:'for Shinjuku & Odawara',stripe:'odakyu'}
  ]},
  odExit:{operator:'odakyu',role:'exit',station:'登戸',cells:[
    {arrow:'up',ja:'生田緑地口・多摩川口',en:'Ikuta-ryokuchi Exit / Tamagawa Exit',span:1.35},
    {arrow:'up',tone:'transfer',brand:'jre',ja:'南武線',en:'Nambu Line',stripe:'jre'}
  ]}
}

function lit(mat) {
  const refresh=()=>mat.color.setScalar(window.rcNight ? 1.08 : .88)
  refresh()
  window.addEventListener('rc-light',refresh)
  mat.addEventListener('dispose',function release(){
    window.removeEventListener('rc-light',refresh)
    mat.removeEventListener('dispose',release)
  })
  return mat
}
export const gateFace=(panel,id,w,h)=>lit(api.board(panel,schemes[id],w,h))
export const trackFace=(panel,number,ja,en)=>lit(api.board(panel,{
  station:'登戸',operator:'odakyu',role:'track',cells:[
    {arrow:'up',ja:number,en:'Tracks',span:.4,size:92},
    {ja,en,stripe:'odakyu'}
  ]},3.2,.48))

export function footbridge(panel,exit,way) {
  return lit(api.board(panel,{station:'向ヶ丘遊園',operator:'odakyu',role:'exit',cells:[
    {arrow:way,ja:exit,en:exit==='北口'?'North Exit':'South Exit',centre:true}
  ]},1.9,.4))
}

export function stationFace(native,station,left,right,direction,look,nambuNames) {
  const profile=!look?'jre':look.mark==='OH'?'odakyu':null
  return api.platform(profile,native,station,left,right,direction,look,look?.names??nambuNames)
}
