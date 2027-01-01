// Compare the shipped path network to the terrain rendered in the browser.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const G=require('./prepare.js'),osm=require('../data/osm.json'),pl=require('../data/plateau.json'),dem=require('../data/dem.json'),net=require('../data/network.json');
const base=require('../sources/base/plateau.json');
assert.deepEqual(pl.buildings.slice(0,base.buildings.length),base.buildings);
const {width}=require('../integrity.js').prepare(G.prepare(osm,dem,pl),pl.buildings);
const {H}=require('../landscape.js').prepare(osm,dem,width,G);
let failures=0,maxDelta=0;
for(const [x,y,h] of net.vertices){
 const raw=H(x,y);
 if(+raw.toFixed(3)!==h)failures++;
 maxDelta=Math.max(maxDelta,Math.abs(raw-h));
}
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'..',f))).digest('hex');
const result={baseBuildingsUnchanged:base.buildings.length,vertices:net.vertices.length,differencesAfterRounding:failures,maxTerrainRoundingM:maxDelta,sha256:{}};
for(const file of ['data/plateau.json','data/osm.json','data/dem.json','road-atlas.js','data/network.json','landscape.js','REAL-CITY-0.2.3-Play.html']){
 if(fs.existsSync(path.resolve(__dirname,'..',file)))result.sha256[file]=hash(file)
}
assert.equal(failures,0);assert(maxDelta<=.000501);
console.log(JSON.stringify(result,null,2));
