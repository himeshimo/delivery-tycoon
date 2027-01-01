// Run with node tools/link03.cjs. No server, third-party test framework or remote map access.
'use strict';
const assert=require('node:assert/strict'),T=require('../vendor/three.min.js'),geo=require('./prepare.js');
const osm=require('../data/osm.json'),network=require('../data/network.json');
const dem=require('../data/dem.json'),plateau=require('../data/plateau.json'),buildings=plateau.buildings;
const w=require('../integrity.js').prepare(geo.prepare(osm,dem,plateau),buildings).width;
const {H}=require('../landscape.js').prepare(osm,dem,w,geo),scene=new T.Scene();
const rail=require('../railway.js').create({T,scene,osm,H,w,buildings});
global.window={};
// Station signs & surface samples need drawing primitives. Only geometry and data are checked here.
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
for(const mod of ['underpass-light','passage','station-art','stations','urban/people','urban/traffic',
 'urban/surface','urban/grove','urban/library','engine/link03'])require('../'+mod+'.js');
window.Stations.create({T,scene,osm,H,w,buildings});
const link=window.CityLink03,library=link.library;
const assets=library.list();
assert.equal(new Set(assets.map(a=>a.id)).size,27);
let built=0;
for(const rec of assets){
 for(const k of ['id','label','size','unit','origin','up','forward','source','license','conditions','lod','model','version']){
  assert.ok(rec[k],rec.id+' '+k)
 }
 for(const region of ['kawasaki','tokachi'])for(const distance of [5,200]){
  const model=library.create(T,rec.id,{distance,region});
  scene.add(model);
  const b=new T.Box3().setFromObject(model,true);
  assert.equal(model.userData.lod,distance<55?0:1);
  assert.ok(Math.abs(b.min.y)<.1);
  assert.ok(b.getSize(new T.Vector3()).toArray().every(n=>Number.isFinite(n)&&n>0));
  library.dispose(model);assert.equal(model.parent,null);built++
 }
}
assets[26].parts[0].id='overwritten';
assert.notEqual(library.list()[26].parts[0].id,'overwritten');
assert.throws(()=>library.create(T,'set.unknown'));
let wideReads=0;
const region={stations:[{name:'駅',x:7600,y:-400}],shops:[{id:'ns-9',name:'店',x:7600,y:-419,kind:'mart'}],
 get roads(){wideReads++;return [[5,[7600,-410,7600,-420],1,0,1,0]]}};
const state={x:433.52,y:270.02,mode:2,driver:true,dist:81,speedKmh:23,headingRad:.42,choice:'F',paused:false};
const api=link.create({osm,network,region,rail,surface:H,w,time:()=> 'night',status:()=>({...state,rail:rail.status()})});
assert.ok(Object.isFrozen(api));
const map=api.network();
assert.equal(map.vertices.length,3691);assert.equal(map.edges.length,7421);
assert.equal(new Set(api.roads().map(a=>a.id)).size,osm.roads.length);
assert.equal(api.roads({routable:true}).length,725);
assert.equal(api.roads().filter(a=>a.sourceId==='w59266077').length,2);
assert.equal(api.stations({zone:'core'}).length,4);
assert.equal(api.shops({zone:'core'}).length,90);
const doors=api.shops().flatMap(a=>a.doors||[]);
assert.equal(doors.length,5);
for(const door of doors){
 assert.deepEqual(api.facility(door.id),door);
 assert.ok(api.facility(door.shopId).doors.some(e=>e.id===door.id))
}
const site=api.facility('noborito:starbucks');
site.doors[0].x=-20000;
assert.notEqual(api.facility(site.id).doors[0].x,-20000);
assert.equal(api.facility('wide:shops:ns-9').name,'店');
const report={assets:assets.length,models:built,vertices:map.vertices.length,edges:map.edges.length,doors:doors.length};
function trip(k,options){
 const ids=network[k].vertices;
 return api.route({vertex:ids[0]},{vertex:ids.at(-1)},options)
}
rail.cue('crossing');
for(const k of ['F','G','J','K']){
 const r=trip(k);
 assert.ok(r.ok&&r.etaSeconds>0&&r.distanceM>0,k);
 assert.equal(r.vertices.length,r.roadIds.length+1);
 for(const [j,edge] of r.edgeIds.entries()){
  assert.ok(network.usableEdges.includes(edge));
  assert.deepEqual(network.edges[edge].slice(0,2),r.vertices.slice(j,j+2));
  assert.equal(api.road(r.roadIds[j]).sourceId,osm.roads[network.edges[edge][2]].id)
 }
 report[k]=[+r.distanceM.toFixed(2),+r.etaSeconds.toFixed(2)]
}
const p=api.route([183,488.15],[960.79,-92.04]);
assert.ok(p.ok);assert.equal(p.start.offsetM+p.end.offsetM,0);
assert.equal(api.route('wide:shops:ns-9',p.points.at(-1)).error,'outside-network');
assert.equal(api.route([0,0],[1,1],{speedKmh:0}).error,'options');
map.vertices[0][0]=-20000;assert.notEqual(network.vertices[0][0],-20000);
const road=api.road(p.roadIds[0]);
road.p[0]=-20000;assert.notEqual(api.road(road.id).p[0],-20000);
const first=api.snapshot();
assert.equal(first.view,'driver');assert.equal(first.vehicle.speedKmh,23);assert.equal(first.time,'night');
assert.equal(first.crossings.length,10);assert.equal(first.position.roadId,'w46149284');
const active=()=>api.crossings().find(c=>c.id==='n588382143');
assert.ok(!active().closed);assert.equal(trip('F').waitSeconds,0);
rail.update(3,null);
assert.ok(active().closed);
const blocked=trip('F');
assert.ok(blocked.waitSeconds>0);assert.equal(blocked.crossings[0].id,active().id);
assert.ok(blocked.etaSeconds>report.F[1]);
report.closedSeconds=+blocked.waitSeconds.toFixed(2);
report.connectedCrossings=api.crossings().filter(c=>c.roadId).length;
assert.equal(report.connectedCrossings,6);
const diversion=trip('F',{avoidClosed:true});
assert.ok(!diversion.ok||diversion.crossings.every(c=>!c.closed));
rail.driveLimit(rail.crossingRoute.stop);
assert.equal(api.snapshot().vehicle.waitingAtCrossing,true);
rail.update(35,null);
assert.equal(api.snapshot().vehicle.waitingAtCrossing,false);
assert.equal(trip('F').waitSeconds,0);
state.mode=1;state.x=7600;
assert.equal(api.snapshot().vehicle.speedKmh,null);assert.equal(api.snapshot().position.roadId,null);
assert.equal(wideReads,0);
assert.equal(api.roads({zone:'wide'})[0].routable,false);
assert.equal(api.road('wide:road:0').p[0],7600);assert.equal(wideReads,2);
require('../engine/region-data.js');
const wide=link.create({osm,network,region:global.Region03});
const stations=wide.stations({zone:'wide'});
report.regionalStations=stations.length;
report.regionalShops=wide.shops({zone:'wide'}).length;
report.regionalRoads=wide.roads({zone:'wide'}).length;
assert.equal(report.regionalStations,20);
assert.equal(stations.filter(s=>s.nearbyCoreId).length,3);
assert.ok(report.regionalShops>500&&report.regionalRoads>30000);
assert.equal(wide.facility('n2091354340').ref,'OH18');
assert.equal(wide.route(stations.find(a=>a.name==='川崎').id,'n2091354340').error,'outside-network');
// Access, directed paths, held segments, missing permission and future unsupported restrictions.
const tiny={vertices:[[0,0],[60,0],[75,30],[75,-30]],edges:[[0,1,0],[1,2,1],[1,3,2],[3,2,3]],usableEdges:[0,1,2]};
const grid={roads:[{id:'A',oneway:'yes',maxspeed:'20'},{id:'B',motor_vehicle:'no'},{id:'C',access:'private'},{id:'D'}]};
const toy=link.create({network:tiny,osm:grid});
assert.equal(toy.network().edges.length,1);
assert.equal(toy.route({vertex:0},{vertex:1}).etaSeconds,10.8);
assert.equal(toy.route({vertex:1},{vertex:0}).error,'unreachable');
assert.equal(link.create({network:{...tiny,usableEdges:undefined},osm:grid}).network().edges.length,0);
assert.equal(link.create({network:{...tiny,restrictions:[1]},osm:grid}).route([0,0],[60,0]).error,'unsupported-turn-rules');
console.log('OK',JSON.stringify(report));
