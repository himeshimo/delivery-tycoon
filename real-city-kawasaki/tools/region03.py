"""Build REAL CITY 0.3 regional geography. Python 3.10+, no third party packages.
Run with --fetch once (creator consent required), then rerun with the same work cache.
See docs/region03.md for credits, scope and data licence conditions.
"""
import argparse
import base64
import gzip
import hashlib
import itertools
import json
import math
import re
import struct
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'work' / 'wide03'
DATA = CACHE / 'app' / 'data'
TARGET = ROOT / 'engine' / 'region-data.js'
SOURCE = 'Himeyama/nambu-simulator'
REV = 'f55cace443171e3b6fa390d719c99397c9f08187'
OSM = 'https://maps.vk.com/osm/tools/overpass/api/interpreter'
IZUMI = ('[out:json][timeout:45];(node["railway"="station"](35.600,139.498,35.637,139.595);'
         'way["highway"](35.622,139.568,35.636,139.591);way["building"](35.622,139.568,35.636,139.591);'
         'way["railway"="rail"](35.622,139.568,35.636,139.591););out geom;')
EDGE = ('[out:json][timeout:50];(way["highway"](35.603,139.553,35.629,139.595);'
        'way["railway"="rail"](35.603,139.553,35.629,139.595););out geom;')


def read(p):
    return json.loads(p.read_bytes())


def fetch():
    """Restrict paths to project data files, verify every blob against the pinned tree."""
    url = 'https://api.github.com/repos/' + SOURCE + '/git/trees/' + REV + '?recursive=1'
    with urlopen(url, timeout=60) as r:
        tree = json.load(r)
    if tree.get('truncated'):
        raise RuntimeError('incomplete source manifest')
    pattern = r'app/data/((buildings|roads|lines|route|shops|overpasses|water)\.json|city/(-?\d+_-?\d+\.bin|tiles\.json|roads\.bin|terrain\.bin))'

    def grab(item):
        f = CACHE / item['path']
        f.parent.mkdir(exist_ok=True, parents=True)
        for attempt in range(3):
            try:
                buf = f.read_bytes() if f.exists() else urlopen(
                    f'https://raw.githubusercontent.com/{SOURCE}/{REV}/' + item['path'], timeout=40).read()
                if hashlib.sha1(b'blob %d\0' % len(buf) + buf).hexdigest() != item['sha']:
                    raise ValueError('blob mismatch ' + item['path'])
                if not f.exists():
                    f.write_bytes(buf)
                return
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(1 + attempt)

    with ThreadPoolExecutor(5) as pool:
        list(pool.map(grab, [t for t in tree['tree'] if re.fullmatch(pattern, t['path'])]))
    for name, query in [('izumi', IZUMI), ('edge', EDGE)]:
        dest = CACHE / (name + '.json')
        if not dest.exists():
            with urlopen(OSM, data=urlencode({'data': query}).encode(), timeout=110) as r:
                raw = r.read()
            if not json.loads(raw).get('elements'):
                raise ValueError('Overpass returned no data')
            dest.write_bytes(raw)


# Nambu metric frame from scripts/build_city.py, longitude/latitude from REAL CITY metadata.
CORE = read(ROOT / 'data/osm.json')
(LON, LAT), (SX, SY), EAST_EDGE = (CORE['meta'][k] for k in ('origin', 'scale', 'rightEdge'))
W = math.sqrt(1 - 6.69437999014e-3 * math.sin(math.radians(35.555)) ** 2)
FX = SX * 180 / math.pi / (6378137 / W * math.cos(math.radians(35.555)))
FY = SY * 180 / math.pi / (6378137 * (1 - 6.69437999014e-3) / W ** 3)
OX, OY = (139.67 - LON) * SX, (35.555 - LAT) * SY
SIZE = 512


def world(x, z):
    return OX + x * FX, OY - z * FY


def native(p):
    return (p['lon'] - LON) * SX, (p['lat'] - LAT) * SY


def edge(y):
    for (x1, y1), (x2, y2) in itertools.pairwise(EAST_EDGE):
        if y <= y2:
            return x1 + (x2 - x1) * (y - y1) / (y2 - y1)
    return 1024


def gap(x, y):
    return max(-1024 - x, abs(y) - 1024, x - edge(y))


def zone(i, j):
    # Wide residential coverage west and south of Noborito, then a band down to Kawasaki.
    return ((-13 <= i <= 6 and -10 <= j <= 3) or
            (7 <= i <= 16 and -13 <= j <= 3 - (i - 3) // 2) or
            (12 <= i <= 20 and -16 <= j <= -6) or
            (15 <= i <= 25 and -22 <= j <= -12))


def tile(x, y):
    return math.floor(x / SIZE), math.floor(y / SIZE)


def pairs(values, x=0, z=0):
    it = iter(values)
    for dx, dz in zip(it, it):
        x += dx / 10
        z += dz / 10
        yield world(x, z)


class Reader:
    """Decode planar integer channels from Nambu city files."""
    def __init__(self, f, fields):
        self.data = gzip.decompress(f.read_bytes())
        self.head = struct.unpack_from('<%di' % fields, self.data)
        self.pos = fields * 4

    def raw(self, n):
        self.pos += n
        return self.data[self.pos - n:self.pos]

    def short(self, n):
        return [a + ((b if b < 128 else b - 256) << 8) for a, b in zip(self.raw(n), self.raw(n))]

    def steps(self, n):
        v = 0
        for a, b, c, d in zip(*(self.raw(n) for _ in range(4))):
            v = (v + a + (b << 8) + (c << 16) + (d << 24)) & 0xffffffff
            yield v


class Pack(bytearray):
    def add(self, v):
        if v < 0:
            raise ValueError(v)
        while v > 127:
            self.append(128 | (v & 127))
            v >>= 7
        self.append(v)

    def signed(self, v):
        self.add(2 * v if v >= 0 else -2 * v - 1)

    def ring(self, ring, k, unit):
        self.add(len(ring))
        x, y = k[0] * SIZE * unit, k[1] * SIZE * unit
        for a, b in ring:
            px, py = round(a * unit), round(b * unit)
            self.signed(px - x)
            self.signed(py - y)
            x, y = px, py

    def b64(self):
        return base64.b64encode(self).decode('ascii')


class Block:
    def __init__(self):
        self.layers = [Pack() for _ in range(4)]
        self.count = [0] * 4

    def push(self, idx, k, p, *attrs):
        self.count[idx] += 1
        out = self.layers[idx]
        for item in attrs:
            out.add(item)
        out.ring(p, k, 100 if idx in (1, 2) else 10)

    def export(self):
        return self.count + [a.b64() for a in self.layers]


GRID = {(i, j): Block() for j in range(-22, 4) for i in range(-13, 26)
        if zone(i, j) and not (-2 <= i < 2 and -2 <= j < 2)}
STATS = Counter()
STATIONS = []
SHOPS = []
SEAM = []
MATCH = set()


def building(p, height, kind):
    if len(p) < 3:
        return
    x, y = sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p)
    k = tile(x, y)
    if k not in GRID or gap(x, y) < 0:
        return
    if len(p) > 3 and p[0] == p[-1]:
        p.pop()
    if gap(x, y) < 220 and any(gap(*v) < -.5 for v in p):
        STATS['cross-boundary footprints omitted'] += 1
        return
    GRID[k].push(0, k, p, max(1, int(height)), kind if kind in range(5) else 2)


def water(p):
    if len(p) < 3:
        return
    xs, ys = zip(*p)
    i0, j0 = tile(min(xs), min(ys))
    i1, j1 = tile(max(xs), max(ys))
    for i in range(i0, i1 + 1):
        for j in range(j0, j1 + 1):
            if (i, j) in GRID:
                GRID[i, j].push(3, (i, j), p)


def houses(route, city):
    for key in city['tiles']:
        a, c = map(int, key.split(','))
        x, z = (a + .5) * 1024, (c + .5) * 1024
        i, j = tile(*world(x, z))
        if not any((i + u, j + v) in GRID for u in range(-2, 3) for v in range(-2, 3)):
            continue
        r = Reader(DATA / f'city/{a}_{c}.bin', 5)
        n, points, nv, ni, nc = r.head
        kinds, sides = r.raw(n), r.raw(n)
        r.raw(n)
        heights = r.short(n)
        r.raw(2 * n)
        dx, dz = r.short(points), r.short(points)
        at = 0
        for h in range(n):
            px, pz = x, z
            ring = []
            for m in range(at, at + sides[h]):
                px += dx[m] / 10
                pz += dz[m] / 10
                ring.append(world(px, pz))
            building(ring, heights[h] & 65535, kinds[h])
            at += sides[h]
        assert at == points
        verts = [world(x + u / 10, z + w / 10) for u, w in zip(r.short(nv), r.short(nv))]
        r.raw(nv * 2)
        ids = r.steps(ni)
        for a1, b1, c1 in zip(ids, ids, ids):
            water([verts[a1], verts[b1], verts[c1]])
    for key, rows in read(DATA / 'buildings.json').items():
        at = min(len(route['x']) - 1, max(0, int(key) * 50 // route['step']))
        for kind, h, *deltas in rows:
            building(list(pairs(deltas, route['x'][at], route['z'][at])), h, kind)
    for area in read(DATA / 'water.json')['areas']:
        water(list(pairs(area[0])))


FOOT = {'footway', 'pedestrian', 'steps', 'cycleway', 'path', 'bridleway', 'platform'}
MAIN = {'primary', 'primary_link', 'secondary', 'tertiary', 'motorway', 'trunk'}


def seams():
    for layer in ('roads', 'rails'):
        for obj in CORE[layer]:
            p = obj['p']
            for x, y in (p[:2], p[-2:]):
                if abs(gap(x, y)) < .06:
                    row = (x, y, 2 if layer == 'rails' else int(obj['kind'] not in FOOT), obj['id'])
                    if row not in SEAM:
                        SEAM.append(row)


def snap(p, mode):
    i = min(((math.dist(p, q[:2]), i) for i, q in enumerate(SEAM) if q[2] == mode),
            default=(99, -1))
    if i[0] <= (5.5 if mode else 3):
        MATCH.add(i[1])
        return SEAM[i[1]][:2]
    return p


def intervals(a, b):
    """Split lines at grid and non-rectangular legacy map boundaries."""
    x, y = a
    dx, dy = b[0] - x, b[1] - y
    if dx == dy == 0:
        return
    knots = [0., 1.]
    for start, end in zip(a, b):
        for n in range(math.floor(min(start, end) / SIZE) + 1, math.ceil(max(start, end) / SIZE)):
            knots.append((n * SIZE - start) / (end - start))
    if min(x, b[0]) <= 2048 and max(x, b[0]) >= 1024 and max(y, b[1]) > -1024 and min(y, b[1]) < 1024:
        for (u, v), (s, t) in itertools.pairwise(EAST_EDGE):
            denom = dx * (t - v) - dy * (s - u)
            if denom:
                q = ((u - x) * (t - v) - (v - y) * (s - u)) / denom
                if 0 < q < 1 and v <= y + q * dy <= t:
                    knots.append(q)
    for u, v in itertools.pairwise(sorted(knots)):
        if v - u < 1e-8:
            continue
        m = (u + v) * .5
        mid = x + dx * m, y + dy * m
        k = tile(*mid)
        if k in GRID and gap(*mid) > 0:
            yield k, (x + dx * u, y + dy * u), (x + dx * v, y + dy * v)


def line(p, kind=None, width=0, one=0, lanes=0, bridge=0):
    track = kind is None
    mode = 2 if track else int(kind > 0)

    def emit(k, arr):
        if len(arr) < 2 or (len(arr) == 2 and math.dist(*arr) < .08):
            return
        if track:
            GRID[k].push(2, k, arr)
        else:
            GRID[k].push(1, k, arr, max(5, int(width)), int(kind), int(bool(one)), max(0, int(lanes)), int(bool(bridge)))
            STATS['oneway'] += bool(one)
            STATS['bridge'] += bool(bridge)
            STATS['walk'] += not kind

    prev, points = None, []
    for a, b in itertools.pairwise(p):
        for k, left, right in intervals(a, b):
            if abs(gap(*left)) < .02:
                left = snap(left, mode)
            if abs(gap(*right)) < .02:
                right = snap(right, mode)
            if k != prev or math.dist(points[-1], left) > .01:
                emit(prev, points)
                prev, points = k, [left]
            if math.dist(points[-1], right) >= .01:
                points.append(right)
    emit(prev, points)


def roads():
    r = Reader(DATA / 'city/roads.bin', 3)
    n, points, decks = r.head
    a, c, kinds, widths, lanes, ones = (r.raw(n) for _ in range(6))
    r.raw(n * 2)
    lengths, dx, dz = r.short(n), r.short(points), r.short(points)
    at = 0
    for h in range(n):
        x, z = [((v if v < 128 else v - 256) + .5) * 1024 for v in (a[h], c[h])]
        path = []
        for m in range(at, at + lengths[h]):
            x += dx[m] / 10
            z += dz[m] / 10
            path.append(world(x, z))
        at += lengths[h]
        line(path, kinds[h] & 7, widths[h], ones[h], lanes[h], kinds[h] >= 8)
    assert at == points and len(r.data) == r.pos + decks * 2
    for kind, width, lanes, one, _, _, *deltas in read(DATA / 'roads.json')['roads']:
        line(list(pairs(deltas)), kind, width, one, lanes)
    for row in read(DATA / 'overpasses.json')['chains']:
        pts = row['pts']
        path = [world(x, z) for x, z in zip(pts[::3], pts[2::3])]
        line(path, 2 if row['lanes'] else 0, round(row['width'] * 10), row['oneway'], row['lanes'], 1)


def railway(route):
    tracks = read(DATA / 'lines.json')
    x, z = route['x'], route['z']
    line([world(a, b) for a, b in zip(x, z)])
    other = []
    for i, d in enumerate(tracks['down']):
        start, end = max(0, i - 1), min(len(x) - 1, i + 1)
        dx, dz = x[end] - x[start], z[end] - z[start]
        f = d / math.hypot(dx, dz)
        other.append(world(x[i] + f * dz, z[i] - f * dx))
    line(other)
    for pts in tracks['tracks']:
        line([world(a, b) for a, b in zip(pts[::3], pts[2::3])])
    for name, m in route['stations']:
        at = round(m / route['step'])
        a, b = world(x[at], z[at])
        STATIONS.append(dict(name=name, x=round(a, 1), y=round(b, 1)))


def from_osm(row):
    tags = row['tags']
    road = tags['highway']
    if road in ('construction', 'proposed', 'raceway', 'abandoned') or tags.get('area') == 'yes':
        return
    path = [native(v) for v in row['geometry']]
    one = tags.get('oneway')
    if one == '-1':
        path.reverse()
    kind = 0 if road in FOOT or tags.get('motor_vehicle') == 'no' else 2 if road in MAIN else 1
    default = (2, 4.5, 7.2)[kind]
    width = str(tags.get('width', default))
    width = float(width) if re.fullmatch(r'\d+(?:\.\d+)?', width) else default
    n = tags.get('lanes', '')
    lanes = int(n) if n.isdigit() else kind
    line(path, kind, round(min(30, width) * 10), one in ('yes', '1', '-1', 'true'), lanes, tags.get('bridge') == 'yes')


def supplement():
    izumi = read(CACHE / 'izumi.json')
    missing = {r[3] for i, r in enumerate(SEAM) if i not in MATCH and r[2] != 2}
    supplied = set()
    for row in read(CACHE / 'edge.json')['elements']:
        if 'w' + str(row['id']) in missing and 'highway' in row['tags']:
            from_osm(row)
            supplied.add(row['id'])
    for row in izumi['elements']:
        tags = row['tags']
        if row['type'] == 'node':
            if tags.get('name') in ('生田', '読売ランド前', '百合ヶ丘', '新百合ヶ丘', '向ヶ丘遊園', '和泉多摩川'):
                x, y = native(row)
                STATIONS.append(dict(name=tags['name'], x=round(x, 1), y=round(y, 1)))
            continue
        p = [native(v) for v in row['geometry']]
        x = sum(a for a, _ in p) / len(p)
        y = sum(b for _, b in p) / len(p)
        if x < -15 or y < 938 - .33 * x or gap(x, y) < 0:
            continue
        if 'building' in tags and p[0] == p[-1]:
            category = tags['building']
            levels = tags.get('building:levels', '2')
            height = tags.get('height', '')
            h = float(height) if re.fullmatch(r'\d+(\.\d+)?', height) else 3 * (int(levels) if levels.isdigit() else 2)
            kind = {'apartments': 1, 'commercial': 2, 'retail': 2, 'industrial': 3, 'school': 4}.get(category, 0)
            building(p, min(3000, round(h * 10)), kind)
            STATS['izumi houses'] += 1
        elif 'highway' in tags and row['id'] not in supplied:
            from_osm(row)
    shops = read(DATA / 'shops.json')
    for i, (kind, a, c, angle, w, d, idx) in enumerate(shops['items']):
        if kind not in {'seven', 'famima', 'lawson', 'mcd', 'starbucks', 'gusto', 'sukiya', 'yoshinoya', 'seijo', 'post'}:
            continue
        x, y = world(a / 10, c / 10)
        if tile(x, y) in GRID and gap(x, y) > 0:
            SHOPS.append(dict(id='ns-' + str(i), name=shops['names'][idx] or kind, x=round(x, 1), y=round(y, 1), kind=kind))


def terrain(spec):
    # The upstream coarse grid already includes samples of its denser railway corridor.
    raw = gzip.decompress((DATA / 'city/terrain.bin').read_bytes())
    nx, nz, cell = spec['nx'], spec['nz'], spec['cell']
    n = nx * nz
    assert len(raw) == 3 * n
    i0 = math.floor(((-7000 - OX) / FX - spec['x']) / cell)
    j0 = math.floor(((OY - 2300) / FY - spec['z']) / cell)
    i1 = math.ceil(((13600 - OX) / FX - spec['x']) / cell) + 1
    j1 = math.ceil(((OY + 11600) / FY - spec['z']) / cell) + 1
    assert 0 <= i0 < i1 <= nx and 0 <= j0 < j1 <= nz
    packed = Pack()
    for j in range(j0, j1):
        prev = h = 0
        start = j * nx
        for k in range(start, start + i1):
            b = raw[n + k]
            h += raw[k] + ((b - 256 if b >= 128 else b) << 8)
            if k >= start + i0:
                v = (round(h * spec['unit'] * 10) << 1) | (raw[2 * n + k] & 1)
                packed.signed(v - prev)
                prev = v
    x, y = world(spec['x'] + i0 * cell, spec['z'] + j0 * cell)
    return [x, y, FX * cell, FY * cell, i1 - i0, j1 - j0, packed.b64()]


JS = r"""
// A small synchronous reader so the portable edition can run with file:// offline.
const size=512, tiles={}, lineCache=new Map();
for(const [key,v] of Object.entries(records))tiles[key]=v.slice(0,4);
function decoder(encoded){
 const s=atob(encoded);
 let p=0;
 function read(){
  let v=0,r=0,b;
  do {
   if(p>=s.length)throw Error('Region03: incomplete record');
   b=s.charCodeAt(p++);v|=(b&127)<<r;r+=7;
  }while(b&128);
  return v
 }
 function signed(){const v=read();return (v>>>1)^-(v&1)}
 function points(i,j,scale){
  const n=read(),arr=new Array(2*n);
  let x=i*size*scale,y=j*size*scale;
  for(let m=0;m<n;m++){
   arr[2*m]=(x+=signed())/scale;
   arr[2*m+1]=(y+=signed())/scale
  }
  return arr
 }
 return {read,signed,points}
}
function lines(i,j){
 const key=i+','+j,rec=records[key];
 if(!rec)return {roads:[],rails:[]};
 if(lineCache.has(key))return lineCache.get(key);
 const roads=[],rails=[],r=decoder(rec[5]),t=decoder(rec[6]);
 for(let n=0;n<rec[1];n++){
  const w=r.read()/10,k=r.read(),one=r.read(),lanes=r.read(),bridge=r.read();
  roads.push([w,r.points(i,j,100),k,one,lanes,bridge])
 }
 for(let n=0;n<rec[2];n++)rails.push(t.points(i,j,100));
 const value={roads,rails};
 lineCache.set(key,value);
 return value
}
function load(i,j){
 const rec=records[i+','+j],buildings=[],water=[];
 if(rec){
  const b=decoder(rec[4]),w=decoder(rec[7]);
  for(let n=0;n<rec[0];n++){
   const height=b.read()/10,kind=b.read();
   buildings.push([height,b.points(i,j,10),kind])
  }
  for(let n=0;n<rec[3];n++)water.push(w.points(i,j,10))
 }
 return {...lines(i,j),buildings,water}
}
const [x0,y0,dx,dy,nx,ny,raw]=dem;
function elevation(){
 const d=decoder(raw),buf=new Int16Array(nx*ny);
 for(let j=0,k=0;j<ny;j++){
  let v=0;
  for(let i=0;i<nx;i++)buf[k++]=(v+=d.signed())
 }
 return buf
}
const land=elevation();
function H(x,y){
 const a=Math.max(0,Math.min(nx-1.00001,(x-x0)/dx)),b=Math.max(0,Math.min(ny-1.00001,(y0-y)/dy));
 const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=j*nx+i;
 return (((land[k]>>1)*(1-u)+(land[k+1]>>1)*u)*(1-v)+((land[k+nx]>>1)*(1-u)+(land[k+nx+1]>>1)*u)*v)/10
}
function green(x,y){
 const i=Math.max(0,Math.min(nx-1,Math.round((x-x0)/dx))),j=Math.max(0,Math.min(ny-1,Math.round((y0-y)/dy)));
 return (land[i+j*nx]&1)!==0
}
let all;
function network(){
 if(all)return all;
 const roads=[],rails=[];
 for(const key of Object.keys(records)){
  const [i,j]=key.split(',').map(Number),v=lines(i,j);
  roads.push(...v.roads);rails.push(...v.rails)
 }
 return all={roads,rails}
}
globalThis.Region03={size,tiles,load,lines,stations,shops,H,green,
 exportOSM(){return {credit:'© OpenStreetMap contributors / ODbL 1.0 https://www.openstreetmap.org/copyright',origin:[139.5685,35.616],scale:[90596,110950],stations,shops,...network()}},
 get roads(){return network().roads},get rails(){return network().rails}};
})();
"""


def generate():
    seams()
    route, city = read(DATA / 'route.json'), read(DATA / 'city/tiles.json')
    roads()
    railway(route)
    STATS['snapped before supplement'] = len(MATCH)
    supplement()
    houses(route, city)
    terrain_data = terrain(city['terrain'])
    coverage = {f'{i},{j}': b.export() for (i, j), b in GRID.items()}
    counts = [sum(v[k] for v in coverage.values()) for k in range(4)]
    print('tiles, buildings/roads/rails/water:', len(coverage), counts)
    print('stations, shops, boundary (matched/total):', len(STATIONS), len(SHOPS), len(MATCH), len(SEAM))
    print(STATS)
    assert len(MATCH) >= len(SEAM) * .96 and counts[0] > 230000 and counts[1] > 28000
    assert len(STATIONS) == 20 and all(gap(d['x'], d['y']) < 0 or tile(d['x'], d['y']) in GRID for d in STATIONS)
    TARGET.parent.mkdir(exist_ok=True)
    with TARGET.open('w', encoding='utf-8', newline='\n') as f:
        f.write('// Generated with tools/region03.py. See docs/region03.md for permissions and attributions.\n')
        f.write('// Adapted from Himeyama/nambu-simulator ' + REV + '\n')
        f.write('// © OpenStreetMap contributors (ODbL 1.0), 国土地理院 地理院タイル加工, 国土交通省 Project PLATEAU.\n')
        f.write("(()=>{\n'use strict';\n")
        for key, val in [('stations', STATIONS), ('shops', SHOPS), ('dem', terrain_data)]:
            f.write('const ' + key + '=' + json.dumps(val, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('const records={\n')
        for k, v in coverage.items():
            f.write('"' + k + '":' + json.dumps(v, separators=(',', ':')) + ',\n')
        f.write('};\n' + JS)
    print(TARGET.name, TARGET.stat().st_size, hashlib.sha256(TARGET.read_bytes()).hexdigest())


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--fetch', action='store_true', help='fetch or verify pinned sources and cache Overpass responses')
    if args.parse_args().fetch:
        fetch()
    generate()
