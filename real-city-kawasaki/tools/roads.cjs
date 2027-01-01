#!/usr/bin/env node
// Convert a saved get-roads.py response using the unmodified REAL CITY importers.
// Usage: node tools/roads.cjs [sources/overpass-*.json] [sources/osm.checked.json]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const hash = bytes => require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const OSM = require('./osm.js');
const Geo = require('./prepare.js');
const root = path.resolve(__dirname, '..');
const sources = path.join(root, 'sources');
const latest = () => {
  const name = fs.readdirSync(sources).filter(x => /^overpass-\d{8}-\d{6}\.json$/.test(x)).sort().pop();
  assert(name, 'Run get-roads.py first, or pass a saved Overpass JSON filename.');
  return path.join(sources, name);
};
const input = process.argv[2] || latest();
const output = process.argv[3] || path.join(sources, 'osm.checked.json');
const bytes = fs.readFileSync(input);
const raw = JSON.parse(bytes);
const osm = OSM.convert(raw, raw.realCitySource || 'local Overpass JSON', raw.realCityAcquired || null);
const byID = new Map(raw.elements.map(e => [e.type[0] + e.id, e]));
osm.meta.rawSHA256 = hash(bytes);
osm.meta.elements = raw.elements.length;

// Preserve extra attributes as strings. A lane count is never a measured width.
for (const item of [...osm.roads, ...osm.points.filter(p => p.kind === 'station')]) {
  const tags = byID.get(item.id).tags;
  for (const k of (item.kind === 'station' ? ['operator', 'ref'] : ['lanes', 'maxspeed', 'ref'])) {
    if (tags[k]) item[k] = tags[k];
  }
}

function contains(p, x, y) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if ((p[i+1] > y) !== (p[j+1] > y) &&
        x < (p[j]-p[i]) * (y-p[i+1]) / (p[j+1]-p[i+1]) + p[i]) inside = !inside;
  }
  return inside;
}
// Reuse the original ring assembler and clipper for inner ways. A clipped
// vertex may lie exactly on the study boundary, so test every vertex.
let innerRings = 0;
for (const relation of raw.elements.filter(e => e.type === 'relation')) {
  const members = relation.members.filter(m => m.role === 'inner').map(m => ({...m, role:'outer'}));
  if (!members.length) continue;
  const holes = OSM.convert({elements:[{...relation, members}]}).areas;
  for (const hole of holes) {
    const parents = osm.areas.filter(a => a.id === hole.id &&
      hole.p.some((x,i,p) => i % 2 === 0 && contains(a.p,x,p[i+1])));
    assert.equal(parents.length, 1, 'Ambiguous inner ring in ' + hole.id);
    (parents[0].holes ??= []).push(hole.p);
    innerRings++;
  }
}
osm.meta.innerMembersBeforeClipping = osm.meta.skippedInner;
delete osm.meta.skippedInner;
osm.meta.holesInBounds = innerRings;

// Validate the full domain, including all optional fallback building outlines.
const inBounds = v => Number.isFinite(v) && Math.abs(v) <= osm.meta.half;
function validate(p, ring) {
  assert(p.length % 2 === 0 && p.length >= (ring ? 6 : 4) && p.every(inBounds));
  if (ring) {
    let area2 = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      area2 += p[j]*p[i+1] - p[i]*p[j+1];
    assert(Math.abs(area2) > 1e-8, 'Zero-area ring');
  }
}
for (const list of [osm.roads, osm.rails, osm.waterlines]) {
  assert(list.length > 0);
  for (const obj of list) validate(obj.p, false);
}
for (const a of osm.areas) for (const p of [a.p, ...a.holes || []]) validate(p, true);
for (const b of osm.buildings) validate(b[1], true);
for (const p of [...osm.points, ...osm.intersections]) assert(inBounds(p.x) && inBounds(p.y));
const stations = osm.points.filter(p => p.kind === 'station').map(s => {
  const node = byID.get(s.id);
  const roundTrip = Math.hypot((node.lon - 139.5685)*90596 - s.x, (node.lat - 35.616)*110950 - s.y);
  if (s.position === 'node') assert(roundTrip < 0.008);
  const line = Geo.nearest(osm.rails, s.x, s.y);
  assert(line.d < 60, 'Station too far from rail geometry: ' + s.id);
  return {name:s.name, id:s.id, ref:s.ref, lat:node.lat, lon:node.lon,
    roundingM:roundTrip, nearestRail:osm.rails[line.id].name, separationM:line.d};
});
for (const name of ['登戸','向ヶ丘遊園']) assert(stations.some(s => s.name === name));

function checkRoute(route) {
  const xy = ({lon, lat}) => [Math.round((lon-139.5685)*90596*100)/100, Math.round((lat-35.616)*110950*100)/100];
  let previous, total = 0;
  for (const [i, index] of route.ids.entries()) {
    const road = osm.roads[index], way = byID.get(road.id);
    const [x,y,u,v] = route.p.slice(2*i, 2*i+4);
    const points = way.geometry.map(xy);
    let pair;
    for (let j=0; j<points.length; j++) {
      if (points[j][0] !== x || points[j][1] !== y) continue;
      for (const k of [j-1,j+1]) {
        if (points[k]?.[0] === u && points[k][1] === v) pair = [j,k];
      }
    }
    assert(pair && Geo.drivable(road), 'Missing or unsuitable road edge: ' + road.id);
    const [a,b] = pair;
    assert(a < b ? road.oneway !== '-1' : !['yes','1','true'].includes(road.oneway));
    if (previous != null) assert.equal(previous, way.nodes[a], 'Disconnected OSM nodes');
    previous = way.nodes[b];
    total += Math.hypot(x-u,y-v);
  }
  assert(Math.abs(total - route.distance) < 0.001);
  return {edges:route.ids.length, ways:new Set(route.ids.map(i => osm.roads[i].id)).size,
    lengthM:total, originOffsetM:route.originOffset, destinationOffsetM:route.destinationOffset};
}
const demFile = path.join(root, 'data/dem.json');
const plateauFile = path.join(root, 'data/plateau.json');
const routes = {};
if (fs.existsSync(demFile)) {
  const dem = JSON.parse(fs.readFileSync(demFile));
  const pl = fs.existsSync(plateauFile) ? JSON.parse(fs.readFileSync(plateauFile)) : null;
  const {core} = Geo.prepare(osm, dem, pl);
  routes.original = checkRoute(core.route);
  const clear = require('./roads-route.js').find(core, pl);
  if (clear) routes.clear = {...checkRoute(clear), minimumClearance:clear.minimumClearance};
}
const converted = JSON.stringify(osm);
fs.writeFileSync(output, converted, {flag:'wx'});
console.log(JSON.stringify({output, outputBytes:Buffer.byteLength(converted), sha256:hash(converted),
  meta:osm.meta, counts:Object.fromEntries(Object.entries(osm).filter(([,a]) => Array.isArray(a)).map(([k,a]) => [k,a.length])),
  stations, routes}, null, 2));
