// Supply local OSM centre lines and ground heights to the upstream rail builder.
(function(root){
'use strict';
root.NambuTrackDirect=function({group,H,trains},source=root.NambuRail){
 if(typeof source?.bindTrack!=='function')throw Error('軌道の原実装を読み込めません。track-adapter.js');
 const tracks=[],level=[],poles=[],main=new Set();
 let rails,wire,counts;
 let ways=0;
 function send(path,slab){
  if(slab)level.push(tracks.length);
  // REAL CITY horizontal coordinates point east/north, Nambu expects XYZ.
  tracks.push(path.v.flatMap(p=>[p.x,p.h,-p.y]))
 }
 // Keep continuous through routes together at switches. Joining the short OSM
 // ways by straightness alone can lead a passenger train down a turnout.
 for(const [i,t] of trains.entries()){
  for(const id of [...t.spec.route,...t.spec.other])main.add('w'+Math.abs(id));
  send(t.path,i===1);send(t.other,i===1)
 }
 function addPath(path,slab,id){
  ways++;
  if(!main.has(id))send(path,slab)
 }
 function addMasts(feet){
  for(const p of feet)poles.push([p.x,p.h,-p.y])
 }
 function build(){
  ({rails,wire}=source.bindTrack(group,tracks,level,poles,{at:(x,z)=>H(x,-z)}));
  // Junctions evens the height of crossings and inserts intermediate points.
  // Share the resulting centreline with the train while preserving chainage.
  for(const [i,{path}] of trains.entries()){
   const through=rails.junctions.tracks[2*i];
   if(Math.abs(through.length-path.distance)>.001||through.pts.some(([x,,z],j)=>{
    const p=path.at(through.t[j]);
    return Math.hypot(x-p.x,z+p.y)>.001
   }))throw Error('列車経路と軌道の距離程が一致しません。線路の接続を確認してください。');
   path.v.splice(0,path.v.length,...through.pts.map(([x,h,z],j)=>({x,h,y:-z,d:through.t[j]})))
  }
  counts={ways,paths:rails.junctions.tracks.filter(t=>t.length>0).length,
   toes:rails.junctions.toes.length,cells:rails.cells.size,masts:rails.masts.length,
   spans:wire.spans.length,arms:wire.arms.length,pulls:wire.pulls.length};
  if(!counts.paths||!counts.spans||!counts.masts)throw Error('軌道・架線の生成に失敗しました。')
 }
 function update(cam,full){
  if(!cam)return;
  rails.update(cam.position,Math.max(full?1200:750,cam.position.y*1.5));
  wire.update(cam.position)
 }
 function stats(){return {...counts,active:wire.meshes.wire.reduce((sum,m)=>sum+m.count,0)}}
 return {addPath,addMasts,build,update,stats}
};
})(globalThis);
