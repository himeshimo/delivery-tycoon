// Portable equipment factories. All dimensions in metres, y up. No map data or UI.
(function(root){
 'use strict';
 const source='Himeyama/nambu-simulator@f55cace443171e3b6fa390d719c99397c9f08187';
 const parts=[
  ['gate','自動改札機','wickets.js, passage.js','floor / enter -Z'],
  ['ticket','券売機','sellers.js','floor / face +Z'],
  ['fare','精算機','sellers.js','floor / face +Z'],
  ['display','発車案内ビジョン','led.js','case centre / face +Z'],
  ['escalator','エスカレーター','escalators.js','lower landing / ascend -Z']
 ];
 function create(T,rail){
  const kit=root.Wickets03(T),led=root.Led03(T,rail),units=new Set();
  function make(id,options={}){
   switch(id){
    case 'gate':return kit.gate(options);
    case 'ticket':case 'fare':return kit.machine({...options,kind:id});
    case 'display':return {group:led.create(options)};
    case 'escalator':{
     const unit=root.Escalator03.create(T,options);units.add(unit);return unit
    }
    default:throw new RangeError('Unknown station asset '+id)
   }
  }
  return {make,led,beep:kit.beep,unlock:kit.unlock,dispose(){
   for(const u of units)u.dispose();units.clear();kit.dispose();led.dispose()
  }}
 }
 root.StationKit03=Object.freeze({create,list:()=>parts.map(([id,name,files,origin])=>({
  id,name,source,files,origin,terms:'個人制作・試遊用。第三者への再配布は別途確認'
 }))})
})(window);
