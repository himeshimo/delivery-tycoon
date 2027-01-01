'use strict';
const assert=require('node:assert/strict'),{convert}=require('./osm.js');
// Synthetic geometry fixtures exclusively for tests. Not a map or a data fallback.
const point=(x,y)=>({lon:139.5685+x/90596,lat:35.616+y/110950});
const way=(id,tags,ps,nodes)=>({type:'way',id,tags,nodes,geometry:ps.map(([x,y])=>point(x,y))});
const node=(id,tags,x,y)=>({type:'node',id,tags,...point(x,y)});
const rect=[[-6,0],[1,0],[1,1026],[-6,1026],[-6,0]];
const elements=[
 way(1,{highway:'primary',oneway:'-1',width:'8.2 m',bridge:'yes',layer:'1'},[[-1200,0],[0,0],[1200,0]],[1,2,3]),
 way(2,{highway:'unclassified',width:'6-8'},[[0,0],[0,40]],[2,4]),
 way(3,{highway:'secondary'},[[-5,90],[5,1400],[9,1570],[12,45]]),
 way(4,{railway:'rail',tunnel:'yes'},[[1,1],[1,20]]),
 way(5,{natural:'water'},rect),way(6,{building:'yes'},rect),way(7,{leisure:'park'},rect),
 node(9,{amenity:'cafe',name:'Sample'},1,2),node(10,{highway:'traffic_signals'},0,0),
 node(11,{railway:'crossing'},3,8),node(12,{place:'locality'},1100,-3),
 way(20,{building:'yes',height:'15.5'},rect), way(21,{waterway:'river'},[[-2000,0],[2000,0]]),
 {type:'relation',id:1,tags:{natural:'water'},members:[way(80,{},rect.slice(0,3)),way(81,{},rect.slice(2).reverse())]},
];
const d=convert({elements});
assert.equal(d.roads.length,4);assert.equal(d.roads[0].oneway,'-1');assert.equal(d.roads[0].width,8.2);assert.equal(d.roads[0].bridge,true);
assert.deepEqual(d.roads[0].p,[-1024,0,0,0,1024,0]);assert.equal(d.roads[1].width,null);
assert.equal(d.rails[0].tunnel,true);assert.equal(d.rails[0].layer,null);
assert.equal(d.intersections.length,1);assert.equal(d.intersections[0].degree,3);
assert.deepEqual(d.points.map(p=>p.kind),['food','signal','crossing']);
assert.equal(d.buildings[0][0],null);assert.equal(d.buildings[1][0],15.5);assert.equal(d.buildings[1][2],null);
assert.equal(d.areas.length,3);assert.equal(d.waterlines.length,1);assert.ok(d.areas.every(a=>a.p.every(v=>Math.abs(v)<=1024)));
assert.throws(()=>convert({remark:'timeout',elements:[]}),/timeout/);
console.log('OSM geometry, metadata and missing-value fixtures OK');
