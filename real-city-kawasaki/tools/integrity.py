"""Plan-view audit of the 0.1 snapshot, plus reproducible 0.2 display edits.

Run python -B tools/integrity.py [--write] with Shapely 2.2.0 installed.
The bundled preview runs without Shapely. Source JSONs are never modified.
"""
import argparse
import hashlib
import json
import math
import statistics
from pathlib import Path

import shapely as sh
from shapely.geometry.polygon import orient


ROOT = Path(__file__).resolve().parents[1]
WIDTHS = dict(trunk=15, primary=13, secondary=10, tertiary=8, residential=4.8,
              service=3, unclassified=5, living_street=3.7, footway=1.6,
              steps=1.5, path=1.4, cycleway=2.2, motorway=14)
KINDS = {'primary','secondary','tertiary','trunk','residential','unclassified','living_street','road'}
STATION = {7653,7710,5967,6453,6963,5918,6191,6595,5517,5524,6538,7160,3228}
OSM_RAW = 'a1ef47ff07a02073b5f3fb6b4b31c62ea83aaac485a1ad73ec4cd935e7f075f6'
PL_LAYER = 'c1a12d9f765d1476898cd962608f0ebb961324fec4437f61e08ec6a4ca68a9f5'

# Explicit footprint review list. Block layout checked against the Kawasaki
# City progress map for 2026-04-01. These are candidate display edits, not
# claims of demolition. No transfer of these IDs to a new data vintage.
REVIEWED = {
    'noborito-east': [6324,5580,6382,7521,7010,7166,7213,5943,5891],
    'noborito-west': [7378,6348,6325,5607,7467,5506,7389,7383,6710,6192,
                       7633,6831,6312,7251,6568,7256,6853,6095,5656,6619,6508],
    'yuen-north': [7513,6182,7424,6540,5863,7185,7584,5575,5650,6960,6150,
                    7048,6361,6697,7594,5591,6217,6633,6799,6313,6301,6397,7418,
                    7097,7436,6255,6515,6350,7300,6357],
    'tama-ward-office': [7230,7605,5350,7613,5722],
    'along-odakyu': [6820,7374,7530,7662,5628,7669,7294,6458,6094],
    # Width-only candidates on the same reconfigured streets. Retain if
    # the area test fails or OSM buildings substantially support the outline.
    'roadside': [5928,6190,7543,5796,6465,6680,5903,7430,7507,5632,5999,
                 6450,5699,6359,5870]
}
ZONE = {i:k for k,v in REVIEWED.items() for i in v}
assert not STATION.intersection(ZONE)


def xy(p):
    return list(zip(p[::2], p[1::2]))


def drivable(r):
    # Keep the exact rule in tools/prepare.js, including its treatment of bridges.
    return (r['kind'] in KINDS and not r['tunnel'] and not r['bridge']
            and all(r.get(k) not in ('no','private') for k in ('access','motor_vehicle')))


def old_width(r):
    return min(40, max(1, r.get('width') or WIDTHS.get(r['kind'], 3)))


def read():
    inputs, values = {}, []
    for name in ('osm', 'plateau', 'dem'):
        raw = (ROOT/'data'/f'{name}.json').read_bytes()
        inputs[name] = hashlib.sha256(raw).hexdigest()
        values.append(json.loads(raw))
    osm, pl, dem = values
    for m in (osm['meta'], pl['metadata'], dem):
        assert m['origin'] == [139.5685,35.616] and m['scale'] == [90596,110950]
    assert (dem['n'] - 1) * dem['step'] == 2048
    if osm['meta']['rawSHA256'] != OSM_RAW or pl['metadata']['buildingSHA256'] != PL_LAYER:
        raise ValueError('A new data vintage requires a fresh review of station and redevelopment IDs.')
    return inputs, osm, pl, dem


def overlaps(line, building):
    # Count interior only. Each 0.1 drivable OSM way is a simple polyline.
    return line.intersection(building).difference(building.boundary)


def width_edits(osm, poly, tree):
    changes = {}
    for r in osm['roads']:
        old = new = old_width(r)
        if r.get('width') or r.get('widthTag') or r['tunnel']:
            continue
        lanes = r.get('lanes')
        if r['id'] == 'w46149284':
            new, reason = 6, 'crossing-plaque'
        elif r['kind'] == 'primary' and lanes in ('1','2','3'):
            new, reason = min(old, 3.25*int(lanes)+1.5), 'lane-count'
        elif drivable(r) and r['kind'] in ('residential','unclassified') and not lanes:
            # Infer a conservative way-wide width only on built-up streets.
            # Exclude unresolved centerline crossings and reviewed sites.
            line = sh.LineString(xy(r['p']))
            band = old/2 + 1.5
            near = tree.query(line, predicate='dwithin', distance=band)
            if any(j in ZONE or j in STATION or line.intersects(poly[j]) for j in near):
                continue
            dist = sorted(line.distance(poly[j]) for j in near if poly[j].area >= 15)
            if len(dist) < 4 or dist[0] >= old/2:
                continue
            low = dist[(len(dist)-1)//10]
            new = min(old, max(3.5, math.floor((2*low - 0.2) * 4)/4))
            reason = 'frontage-gap'
        if new != old:
            changes[r['id']] = {'old':old, 'new':new, 'basis':reason}
    return changes


class Corridors:
    def __init__(self, ways, widths):
        self.ways = ways
        self.lines = [sh.LineString(xy(r['p'])) for r in ways]
        self.widths = widths
        self.bands = [l.buffer(w/2, quad_segs=16) for l,w in zip(self.lines, widths)]
        self.tree = sh.STRtree(self.bands)


def footprints(osm, buildings, road):
    observed = [sh.Polygon(xy(b[1])).buffer(0) for b in osm['buildings']]
    refs = sh.STRtree(observed)
    after = list(buildings)
    changes, review = {}, []
    for j, area in sorted(ZONE.items()):
        q = buildings[j]
        ids = sorted(road.tree.query(q, predicate='intersects'))
        if not ids:
            continue
        area_share = q.intersection(sh.union_all([road.bands[i] for i in ids])).area/q.area
        line_share = sum(overlaps(road.lines[i],q).length for i in ids)
        supported = q.intersection(sh.union_all([observed[i] for i in refs.query(q)])).area/q.area
        record = dict(id=j, zone=area, ways=[road.ways[i]['id'] for i in ids],
                      centerM=round(line_share,3), roadShare=round(area_share,4),
                      osmSupport=round(supported,4), areaM2=round(q.area,2), action='keep')
        review.append(record)
        if supported >= .65 or (not line_share and (area_share < .15 or supported >= .20)):
            continue
        # Small clearance for coordinate rounding and the edge of a painted road.
        space = sh.union_all([road.lines[i].buffer(road.widths[i]/2 + .20, quad_segs=16) for i in ids])
        cut = q.difference(space)
        parts = [p for p in sh.get_parts(cut) if p.geom_type == 'Polygon' and p.area > 0]
        left = max(parts, key=lambda a:a.area, default=sh.Polygon())
        # Avoid unsupported material loss where there is some OSM agreement.
        too_small = (left.area < 14 or left.area < q.area*.22 or left.buffer(-1.25).is_empty)
        if too_small:
            if not line_share or supported >= .35:
                continue
            changes[j], after[j], record['action'] = None, sh.Polygon(), 'hold'
        else:
            if left.interiors:
                raise ValueError(f'Unsupported hole in edited building {j}')
            # Normalize clockwise winding, matching the untouched buildings.
            p = orient(sh.set_precision(left, .01), sign=-1)
            assert p.is_valid and not p.is_empty and p.geom_type == 'Polygon'
            assert all(road.bands[i].disjoint(p) for i in ids)
            coords = [round(v,2) for pair in list(p.exterior.coords)[:-1] for v in pair]
            after[j] = sh.Polygon(xy(coords))
            changes[j], record['action'] = coords, 'trim'
        record['renderAreaM2'] = round(after[j].area,2)
    return after, changes, review


def registration(osm, poly):
    # Empirical agreement, not an accuracy estimate: OSM buildings may share
    # source material with PLATEAU. Use only unambiguous high-IoU matches.
    osb = [sh.Polygon(xy(b[1])).buffer(0) for b in osm['buildings']]
    tree = sh.STRtree(osb)
    diffs = []
    for p in poly:
        for i in tree.query(p):
            other = osb[i]
            if min(p.area, other.area) < .8*max(p.area, other.area):
                continue
            common = p.intersection(other).area
            if common >= .8*(p.area + other.area - common):
                diffs.append((other.centroid.x-p.centroid.x,other.centroid.y-p.centroid.y))
                break
    distances = sorted(math.hypot(*d) for d in diffs)
    # Local differential of the WGS84 ellipsoid at the scene origin.
    phi = math.radians(35.616)
    f = 1/298.257223563
    e2 = 2*f-f*f
    d = 1-e2*math.sin(phi)**2
    unit = 6378137*math.pi/180
    east, north = unit*math.cos(phi)/math.sqrt(d), unit*(1-e2)/d**1.5
    return dict(matches=len(diffs), medianEastM=round(statistics.median(x for x,y in diffs),4),
                medianNorthM=round(statistics.median(y for x,y in diffs),4),
                medianDistanceM=round(statistics.median(distances),4),
                p95DistanceM=round(distances[math.floor(.95*(len(distances)-1))],4),
                originMetersPerDegree=[round(east,4),round(north,4)],
                scaleOnlyAt1024m=[round(1024*(east/90596-1),4),round(1024*(north/110950-1),4)])


def diagnose(c, poly, tree, details=False):
    """Union by way. Distinct OSM ways can occupy the same junction."""
    total_length = sum(l.length for l in c.lines)
    total_area = sum(q.area for q in c.bands)
    touched, crossed, pairs = set(), set(), []
    count_bands = count_lines = count_cross = 0
    length = area = ordinary_length = ordinary_area = 0
    for i, band in enumerate(c.bands):
        found = []
        line = c.lines[i]
        for j in sorted(map(int, tree.query(band, predicate='intersects'))):
            q = poly[j]
            shared = band.intersection(q).area
            if shared < 1e-8:
                continue
            found.append(j)
            touched.add(j)
            along = overlaps(line, q).length
            if along > 1e-8:
                crossed.add(j)
                count_cross += 1
            pairs.append([c.ways[i]['id'],j,round(along,5),round(shared,5)])
        if not found:
            continue
        count_bands += 1
        merged = sh.union_all([poly[j] for j in found])
        covered = overlaps(line, merged).length
        count_lines += int(covered > 1e-8)
        length += covered
        area += band.intersection(merged).area
        ordinary = sh.union_all([poly[j] for j in found if j not in STATION])
        if not ordinary.is_empty:
            ordinary_length += overlaps(line, ordinary).length
            ordinary_area += band.intersection(ordinary).area
    result = dict(ways=len(c.ways), centerWays=count_lines, centerBuildings=len(crossed),
                  centerPairs=count_cross, centerStationBuildings=sorted(crossed & STATION),
                  centerM=round(total_length,4), coveredM=round(length,4),
                  centerPercent=round(100*length/total_length,6) if total_length else 0,
                  nonStationM=round(ordinary_length,4),
                  roadWays=count_bands, roadBuildings=len(touched), roadPairs=len(pairs),
                  roadStationBuildings=sorted(touched & STATION), roadM2=round(total_area,4),
                  coveredM2=round(area,4), nonStationM2=round(ordinary_area,4),
                  roadPercent=round(100*area/total_area,6) if total_area else 0)
    if details:
        result['pairs'] = pairs
    return result


def compare(osm, poly, changes, new):
    report = {}
    index = sh.STRtree(poly)
    sets = {
        'drivable': [r for r in osm['roads'] if drivable(r)],
        'otherSurface': [r for r in osm['roads'] if not drivable(r) and not r['bridge'] and not r['tunnel']],
        'roadBridge': [r for r in osm['roads'] if r['bridge'] and not r['tunnel']
                       and r['kind'] in KINDS|{'service','primary_link'}],
        'pathBridge': [r for r in osm['roads'] if r['bridge'] and not r['tunnel']
                       and r['kind'] not in KINDS|{'service','primary_link'}],
        'tunnel': [r for r in osm['roads'] if r['tunnel']],
        'railBridge': [r for r in osm['rails'] if r['bridge'] and not r['tunnel']],
        'railSurface': [r for r in osm['rails'] if not r['bridge'] and not r['tunnel']],
        'railTunnel': [r for r in osm['rails'] if r['tunnel']]
    }
    assert sum(map(len, sets.values())) == len(osm['roads']) + len(osm['rails'])
    for name, ways in sets.items():
        if name.startswith('rail'):
            widths = [3.70 if new else 4.10] * len(ways)
        else:
            widths = [changes.get(r['id'],{}).get('new',old_width(r)) if new else old_width(r) for r in ways]
        corridor = Corridors(ways, widths)
        if name == 'drivable':
            assert all(l.is_simple for l in corridor.lines)
        report[name] = diagnose(corridor, poly, index, details=name != 'otherSurface')
    return report


RUNTIME = """// Generated by tools/integrity.py. Preserve originals and station references.
// © OpenStreetMap contributors, ODbL 1.0. PLATEAU 川崎市 2022 加工。See docs/integrity.md.
(function(root){
'use strict';
const source=__SOURCE__;
const widths=__WIDTHS__;
const profiles=__PROFILES__;
const edits=__EDITS__;
const prepared=new WeakMap();
function prepare(bundle,buildings){
  if(prepared.has(bundle))return prepared.get(bundle);
  const core=bundle.core;
  const active=!!(buildings && buildings.length===source.count &&
    core.plateau?.buildingSHA256===source.pl && core.osm.meta?.rawSHA256===source.osm);
  const stats={active,held:0,trimmed:0,widths:0,rendered:core.stats.buildings};
  if(active){
    const byRef=new Map(Object.entries(edits).map(([i,p])=>[buildings[i],p]));
    const next=bundle.chunks.map(list=>{
      const result=[];
      for(const b of list){
        const p=byRef.get(b);
        if(p===undefined)result.push(b);
        else if(p===null)stats.held++;
        else { result.push([b[0],p.slice(),b[2]]); stats.trimmed++; }
      }
      return result;
    });
    if(stats.trimmed+stats.held!==byRef.size)throw Error('PLATEAU と区画の建物参照が一致しません');
    stats.widths=Object.keys(profiles).length;
    stats.rendered-=stats.held;
    bundle.chunks=next;
  }
  function width(r){
    const est=active && !r.widthTag && profiles[r.id];
    return Math.min(40,Math.max(1,r.width || est || widths[r.kind] || 3));
  }
  const result={width,stats};
  prepared.set(bundle,result);
  return result;
}
root.Integrity={prepare};
if(typeof module!=='undefined')module.exports=root.Integrity;
})(globalThis);
"""


def runtime(count, widths, edits):
    source = dict(count=count, pl=PL_LAYER, osm=OSM_RAW)
    profiles = {k:v['new'] for k,v in widths.items()}
    code = RUNTIME
    for label, data in [('SOURCE',source),('WIDTHS',WIDTHS),('PROFILES',profiles),('EDITS',edits)]:
        code = code.replace('__'+label+'__',json.dumps(data, separators=(',',':')))
    return code


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write',action='store_true',help='Regenerate runtime and detailed audit')
    args = parser.parse_args()
    inputs, osm, pl, dem = read()
    raw = [sh.Polygon(xy(b[1])) for b in pl['buildings']]
    assert all(p.is_valid and p.area>0 for p in raw)
    widths = width_edits(osm, raw, sh.STRtree(raw))
    assert sum(r['id'] in widths for r in osm['roads']) == len(widths)
    roads = [r for r in osm['roads'] if drivable(r)]
    route = Corridors(roads,[widths.get(r['id'],{}).get('new',old_width(r)) for r in roads])
    changed, edits, decisions = footprints(osm, raw, route)
    before, after = compare(osm,raw,widths,False), compare(osm,changed,widths,True)
    held = sum(p is None for p in edits.values())
    meta = dict(roads=len(osm['roads']), railWays=len(osm['rails']), rawBuildings=len(raw),
                renderedSources=len(raw)-held, specialStationIds=sorted(STATION),
                trimmed=len(edits)-held, held=held, widths=len(widths),
                sumBeforeM2=round(sum(q.area for q in raw),4),sumAfterM2=round(sum(q.area for q in changed),4))
    fixed = diagnose(Corridors(roads,[old_width(r) for r in roads]),changed,sh.STRtree(changed))
    report = dict(sourceSHA256=inputs, counts=meta, agreement=registration(osm,raw),
                  before=before, after=after, drivableAfterKeepingOldWidths=fixed,
                  pairColumns=['osmWay','plateauIndex','centerM','areaM2'], widths=widths, reviewed=decisions)
    assert abs(before['drivable']['coveredM']-638.996) < .01
    assert after['drivable']['nonStationM'] < 1
    assert all(changed[i] is raw[i] for i in STATION)
    files = {
        ROOT/'integrity.js':runtime(len(raw), widths, edits),
        ROOT/'tools'/'integrity-report.json':json.dumps(report,ensure_ascii=False,indent=2)+'\n',
    }
    for path, text in files.items():
        if args.write:
            path.write_bytes(text.encode('utf8'))
        elif text != path.read_text('utf8'):
            raise SystemExit(f'{path.name} differs. Check inputs and Shapely version.')
    print(meta)
    for label, data in [('before',before),('after',after),('oldWidths',{'drivable':fixed})]:
        for group, stats in data.items():
            print(label,group, {k:v for k,v in stats.items() if k!='pairs'})


if __name__ == '__main__':
    main()
