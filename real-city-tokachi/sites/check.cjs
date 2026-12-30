/* node sites/check.cjs • static geography + deterministic model checks */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../src');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const src=['sites15.js','districts.js'].map(n=>read(n).split('function skip(')[0]).join('\n');
const context={window:{},unpack:q=>q,OSM:JSON.parse(read('osm.json')),ivory:0xf8f7f0,pi:Math.PI};
const {malls,match,stops,style}=vm.runInNewContext(src+'\n;({malls,match:mallMatch15,stops:window.districtStops15(),style:sites15.style})', Object.assign(context,{cos:Math.cos,sin:Math.sin,hypot:Math.hypot,floor:Math.floor}));
const buildings=JSON.parse(read('gsi.json')).b,shops=JSON.parse(read('shops.json'));
assert.equal(buildings.length,111303);
for(const [record,lot] of [[0,0],[7,5],[8,6],[9,7],[12,10],[13,11],[65,15],[67,16],[68,17],[69,19],[81,18]]){
 assert.equal(match(shops[record]),malls[lot],shops[record].name)
}
assert.ok(!match(shops[139]),'Leisure Field remains its own store');
for(const [idx,n] of [[98202,4],[52670,4],[52633,37],[20871,28]]){
 assert.equal(buildings[idx][1].length,2*n,'Footprint '+idx)
}
const ids=[558039192,558039193,558039194,558039200,558039203,558039209];
for(const code of ids){
 const route=context.OSM.roads.find(t=>t[0]===code);
 assert.equal(route[1],0);assert.equal(route[2],2.2);
 if(code===558039209)assert.deepEqual(route[7].slice(0,2),route[7].slice(-2))
}
const block=[98074,98078,98223,98224,98225,98238];
assert.equal(new Set(block.map(i=>style(i)[0])).size,6);
assert.equal(stops.length,3);
for(const [name,,air,street] of stops){
 assert.equal(air.length,6,name);assert.equal(street.length,6,name);assert.ok(street[1]<2)
}
console.log('OK: 11 retail matches, detached Leisure Field, 4 rings, 6 park paths, 6 roof choices, 3 ground/air views');
