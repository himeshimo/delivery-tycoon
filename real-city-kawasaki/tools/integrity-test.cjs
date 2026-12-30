// Offline smoke test of the bundled JS edits. No browser, npm or Python required.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const Geo = require('./prepare.js');
const Integrity = require('../integrity.js');
const report = require('./integrity-report.json');
const { counts } = report;
function load(name) {
  const buf = fs.readFileSync(path.join(__dirname,'..','data',name+'.json'));
  assert.equal(createHash('sha256').update(buf).digest('hex'),report.sourceSHA256[name]);
  return JSON.parse(buf);
}
const osm=load('osm'), pl=load('plateau'), dem=load('dem');
const original=JSON.stringify([osm,pl,dem]);
const bundle=Geo.prepare(osm,dem,pl);
const before=bundle.chunks;
const result=Integrity.prepare(bundle,pl.buildings);
assert.equal(Integrity.prepare(bundle,pl.buildings),result);
assert.deepEqual(result.stats, {
  active:true,trimmed:counts.trimmed,held:counts.held,widths:counts.widths,rendered:counts.renderedSources
});
const byRef = new Set(bundle.chunks.flat());
assert.equal(byRef.size,counts.renderedSources);
const changes = new Map(report.reviewed.map(r=>[pl.buildings[r.id],r]));
for (const b of counts.specialStationIds) assert.ok(byRef.has(pl.buildings[b]));
let total = 0;
for (const [id,chunk] of before.entries()) {
  const next = bundle.chunks[id];
  let n=0;
  for (const b of chunk) {
    const action=changes.get(b)?.action;
    if (action==='hold') { assert.ok(!byRef.has(b)); continue; }
    const replacement=next[n++];
    if (action==='trim') {
      assert.ok(!byRef.has(b));
      assert.equal(b[0],replacement[0]);
      assert.equal(b[2],replacement[2]);
    } else {
      assert.equal(b,replacement);
    }
    const p=replacement[1];
    let area=0;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) area+=(p[i]*p[j+1]-p[j]*p[i+1])/2;
    assert.ok(area>0 && Number.isFinite(area),'Invalid building ring');
    if(action==='trim') assert.ok(Math.abs(area-changes.get(b).renderAreaM2)<.00501);
    total += area;
  }
  assert.equal(n,next.length);
}
assert.ok(Math.abs(total-counts.sumAfterM2)<.0001);
for (const road of osm.roads) {
  const profile=report.widths[road.id];
  if(profile) {
    assert.ok(!road.width && !road.widthTag);
    assert.equal(result.width(road),profile.new);
  }
}
assert.equal(result.width({id:'w46149284',kind:'unclassified',width:5.25}),5.25);
assert.equal(result.width(osm.roads.find(r=>r.id==='w46149284')),6);
assert.equal(osm.roads.filter(Geo.drivable).length,report.after.drivable.ways);
assert.equal(JSON.stringify([osm,pl,dem]),original);
const fallback = Geo.prepare(osm,dem,null);
const unchanged = fallback.chunks;
assert.ok(!Integrity.prepare(fallback,null).stats.active);
assert.equal(fallback.chunks,unchanged);
console.log('Integrity OK',result.stats);
