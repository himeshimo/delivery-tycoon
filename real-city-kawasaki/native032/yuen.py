"""Kawasaki forecourts, shops and roads in the native station and urban builders."""
import gzip
import json
import math
from pathlib import Path
import struct

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent


def read(path):
    return path.read_text(encoding="utf-8-sig")


def write(path, source):
    path.write_text(source, encoding="utf8", newline="\n")


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def replace(text, key, value):
    if text.count(key) != 1:
        raise ValueError(f"Unexpected 0.3.1 source anchor: {key[:70]}")
    return text.replace(key, value)


def section(text, start, end):
    at = text.index(start)
    return text[at:text.index(end, at)]


def xz(x, y):
    # Tangent plane from the Kawasaki PLATEAU/OSM export to the native route.
    return ((x - 9195.494) / .9992113793544003, (-6767.95 - y) / .9999930320398419)


def coords(x, z, steps):
    out = []
    for a, b in zip(steps[::2], steps[1::2]):
        x += a / 10
        z += b / 10
        out.append((round(x, 4), round(z, 4)))
    return out


# RC footprint ID -> native track chunk and row, or wide-area tile and row.
TRACK = {1605: (13, 2), 1966: (13, 5), 1194: (13, 1), 2149: (13, 6),
         3549: (42, 51), 3237: (43, 8), 9766: (44, 105), 6975: (25, 40), 5631: (19, 6)}
CITY = {942: 0, 851: 18}


def shells(data):
    old = json.loads(read(SOURCE / "data/plateau.json"))["buildings"]
    route = json.loads(read(data / "route.json"))
    blocks = json.loads(read(data / "buildings.json"))
    actual = {}
    for key, (chunk, idx) in TRACK.items():
        _, height, *steps = blocks[str(chunk)][idx]
        t = chunk * 50 // route["step"]
        actual[key] = height, coords(route["x"][t], route["z"][t], steps)
    # Read only the two matched buildings. Don't duplicate the streamed meshes.
    tile = data / "city"
    size = json.loads(read(tile / "tiles.json"))["tile"]
    raw = gzip.decompress((tile / "-10_-7.bin").read_bytes())
    n, points = struct.unpack_from("<ii", raw)
    sides = raw[20+n:20+2*n]

    def short(at, length, i):
        v = raw[at+i] + 256*raw[at+length+i]
        return v if v < 32768 else v-65536

    for key, i in CITY.items():
        begin = sum(sides[:i])
        steps = [short(p, points, k) for k in range(begin, begin+sides[i])
                 for p in [20+7*n, 20+7*n+2*points]]
        actual[key] = short(20+3*n, n, i), coords(-9.5*size, -6.5*size, steps)
    out = {}
    for key, (tall, native) in actual.items():
        h, ring, *_ = old[key]
        if abs(tall/10 - h) > .11:
            raise ValueError(f"Unmatched building {key}")
        # Match the old corner order to the actual rendered wall; preserve
        # omitted intermediate corners. Neither set of shells is moved.
        corners = []
        for pt in map(xz, ring[::2], ring[1::2]):
            p = min(native, key=lambda q: math.dist(q, pt))
            a, b = p if math.dist(p, pt) < .32 else pt
            corners.extend((round(a, 4), round(-b, 4)))
        out[key] = [h, corners]
    return out


# Keep native glazed entrances and room/LOD systems. Only position the front
# against the specific wall used by the old handmade fascia. j is its edge.
ROOMS = [
    ("famima", -95938.2, 1605, 5, 5, 0),
    ("gusto", -95988, 1605, 5, 5, 4.0),
    ("lawson", -94993, 851, 8, 5, 0),
    ("lawson", -82311.2, 3549, 0, 11, 0),
    ("famima", -81949.6, 3237, 3, 11, 0),
    ("seven", -80708, 9766, 3, 11, 0),
    ("mcd", -91589.6, 5631, 7, 11, 0),
    ("famima", -89580.7, 6975, 6, 11, 0),
]


def shop_points(app, matched):
    path = app / "data/shops.json"
    payload = json.loads(read(path))
    for name, old_x, key, j, w, up in ROOMS:
        items = [r for r in payload["items"] if r[0] == name and r[1] == old_x]
        if len(items) != 1:
            raise ValueError(f"Unknown shop {name} {old_x}")
        row = items[0]
        p = matched[key][1]
        x, y, a, b = (p*2)[2*j:2*j+4]
        length = math.hypot(x-a, y-b)
        if length < w-.06:
            raise ValueError(f"Short entrance {key} / {length}")
        ux, uy = (x-a)/length, (y-b)/length
        mid = {1605: 2.63, 3549: 13.93/2, 6975: 1.35+16.37/2, 5631: length/2+1.94}.get(key, length/2)
        cx, cy = a+ux*mid+uy*.04, b+uy*mid-ux*.04
        row[1:5] = [round(cx*10, 2), round(-cy*10, 2), round(math.atan2(uy, ux)*1000, 3), w*100]
        if up:
            row.append(up)
    # Keep the original lateral stripe returns on the Seven, remove the
    # duplicate band on the face now covered by the Kawasaki fascia.
    payload["belts"] = [row for row in payload["belts"] if not (
        row[0] == 'seven' and math.dist(((row[1]+row[3])/20, (row[2]+row[4])/20), xz(1125, 69)) < 3)]
    write(path, encode(payload))
    path = app / 'shops.js'
    s = replace(read(path), "kind, x10, z10, a, w, d, n] of data.items",
                "kind, x10, z10, a, w, d, n, rcFloor = 0] of data.items")
    s = replace(s, "const top = Math.max(...[-0.4, 0, 0.4]", "const top = rcFloor + Math.max(...[-0.4, 0, 0.4]")
    write(path, s)


def retail(app, matched):
    # Reuse the existing sign source and decoder instead of a second copy.
    path = app / 'rc-shops.js'
    s = read(path)
    key = 'const source='
    selected = section(read(SOURCE / 'signage.js'), key, ';\n')
    source = json.loads(selected[len(key):])
    names = 'seven family lawson kfc mcd yoshi matsu gusto life bamiyan coffee'.split()
    names += [v+'Mark' for v in 'life family lawson seven matsu mcd'.split()]
    write(path, replace(s, section(s, key, ';\n'), key+encode({n: source[n] for n in names})))
    store = read(SOURCE / 'storefronts.js')
    store = replace(store, 'window.Storefronts=(()=>{', 'const Storefronts=(()=>{')
    store = replace(store, section(store, "  zone(148,471);", "  {\n   const f=face(6975"), "  zone(148,471);\n")
    store = replace(store, 'if(buildings[9766]?.[1]?.[0]===1132.5)', 'if(buildings[9766])')
    store = replace(store, 'T.MeshLambertMaterial()', 'T.MeshStandardMaterial({roughness:.72,metalness:.07})')
    store = replace(store, 'return {update,views}', 'return {update,views,solid,zones}')
    store = replace(store, '  function zone(x,y){', '''  function zone(x,y){
   x=(x-9195.494)/.9992113793544003; y=(y+6767.95)/.9999930320398419;''')
    store = replace(store, '   skip.add(p);', '''   skip.add(p);
   const opening=({1605:5,3549:11,3237:11,9766:11,6975:11,5631:11})[id] || (id===851&&i===8?5:0);
   const faceOffset=.037;''')
    store = replace(store, 'function point(x,y,z){return', 'function point(x,y,z){z+=faceOffset;return')
    # Retain native room glass. Keep RC signs, consoles, awnings and upper bays.
    store = replace(store, '    const n=max(1,round(w/pitch))', '''    if(opening && (y<.5||id===1605)) {
     if(w>opening+.05)for(const side of [-1,1]){
       const span=(w-opening)/2;
       box(x+side*(opening+span)/2,y+h/2,.048,span,h,.109,frame);
     }
     return;
    }
    const n=max(1,round(w/pitch))''')
    store = replace(store, '    const base=y>0?y-.15:y-.46;', '''    if(opening)return;
    const base=y>0?y-.15:y-.46;''')
    store = replace(store, '    const color=brands[key][1];', '''    if(opening && (y<4||id===1605)) {
     y=3.16+(y>4?4:0); h=1.19;
    }
    const color=brands[key][1];''')
    # The platform-side sign in the native station is a second copy of
    # FamilyMart on this same street. shop_points retains the physical store.
    path = app / 'shukugawara.js'
    s = read(path)
    s = replace(s, section(s, '  sign(signboard("familymart.svg"', '\n'), '')
    write(path, s)
    # Keep artwork private in the regenerated local build.
    return 'import "./rc-shops.js";\nconst buildings='+encode(matched)+';\n'+store


def roads(data):
    """Transfer measured road alignment and hybrid width estimates, not the raster."""
    src = SOURCE / 'data'
    network = json.loads(read(src / 'network.json'))
    areas = [(-361, 178), (-362, 71), (991, -93)]

    def inside(x, y):
        return min(math.dist((x, y), c) for c in areas) < 64

    eligible = {w['id']: w for w in network['ways']
                if w.get('method') == 'hybrid' and (w.get('tranFraction') or 0) > .75}
    roads_by_id = {}
    for way in json.loads(read(src / 'osm.json'))['roads']:
        if way['id'] not in eligible or way.get('bridge') or way.get('tunnel'):
            continue
        pts = list(zip(way['p'][::2], way['p'][1::2]))
        if any(inside(*q) for q in pts):
            roads_by_id[way['id']] = [xz(*q) for q in pts]
    roadfile = data / 'roads.json'
    native = json.loads(read(roadfile))
    anchors = [xz(*q) for q in areas]
    changed = []
    for row in native['roads']:
        if row[0] != 1:
            continue
        poly = coords(0, 0, row[6:])
        if not any(math.dist(v, center) < 63 for center in anchors for v in poly):
            continue
        for ref, candidates in roads_by_id.items():
            ends = [min(range(len(candidates)), key=lambda i: math.dist(v, candidates[i]))
                    for v in [poly[0], poly[-1]]]
            if ends[0] == ends[1] or max(math.dist(poly[0], candidates[ends[0]]),
                                        math.dist(poly[-1], candidates[ends[1]])) > .36:
                continue
            line = candidates[min(ends):max(ends)+1]
            if ends[0] > ends[1]:
                line.reverse()
            if any(min(math.dist(p, q) for q in line) > .55 for p in poly):
                continue
            if abs(sum(map(math.dist, line, line[1:]))-sum(map(math.dist, poly, poly[1:]))) > 1:
                continue
            width = round(eligible[ref]['nominal']*10)
            if not 35 <= width <= 67 or abs(width-row[1]) > 10:
                continue
            # Preserve both joined endpoints, the native stop-line trims and
            # traffic network. Restore the intermediate OSM curve if simplified.
            line[0], line[-1] = poly[0], poly[-1]
            scaled = [(round(p*10), round(q*10)) for p, q in line]
            row[1] = width
            row[6:] = [k for (x,z), (p,q) in zip([(0,0)]+scaled, scaled) for k in (p-x,q-z)]
            changed.append(ref)
            break
    text = read(SOURCE / 'road-atlas.js')
    atlas = json.JSONDecoder().raw_decode(text[text.index('{'):])[0]
    arrows = []
    for x, y, yaw, skew in atlas['arrows']:
        if inside(x, y):
            arrows.append([*(round(n, 4) for n in xz(x, y)), yaw, skew])
    for x, y, yaw, span, _, one, *_ in atlas['zebra']:
        if not inside(x, y):
            continue
        p = xz(x, y)
        z = min(native['zebras'], key=lambda v: math.dist(p, (v[0]/10, v[1]/10)))
        if math.dist(p, (z[0]/10, z[1]/10)) < .5:
            z[3] = round(span*10)
    write(roadfile, encode(native))
    print('RC station streets', changed, 'direction arrows', len(arrows))
    return arrows


def forecourts(app):
    """Attach the legacy frontage to the station builder, outside the gate/stair bays."""
    old = read(SOURCE / 'stations.js')
    helper = read(HERE / 'yuen-forecourt.js')
    north = section(old, '    // Bronze downpipes', '    for(let j=0;j<5;j++)')
    north = north.replace('-11,-4.7,17.1,-.26', '-9.5,-4.7,13.7,0')
    north = north.replace('11.9,-4.7,8.3,-.23', '11.9,-4.7,8.3,0')
    south = section(old, '    // Route map, lamps', '    art.view(0,f,-9.48')
    queue = section(old, '  function queueShelter(', '\n  }\n') + '\n  }\n'
    path = app / 'yuen.js'
    key = '\n  }\n}\n\n// The heritage facade'
    text = replace(read(path), key, '\n  }\n  rcAprons(b);\n}\n\n// The heritage facade')
    write(path, text + '\nfunction rcAprons(b) {\n' + helper + queue + '''
  {
    const z=LOW, H=()=>LOW;
    const f=(u,v,h=0)=>[-33.4+v,LOW+h,-9.5+u];
    for(let j=-8;j<=7;j++)for(let i=0;i<4;i++){
      const x=2*j,y=-1.83*i;
      face((j+i)%2?0xbcb4a6:0xc0b9ac,[[x,y],[x+2,y],[x+2,y-1.83],[x,y-1.83]].map(([u,v])=>f(u,v,.006)));
    }
''' + north + '''
  }
  {
    const f=(u,v,h=0)=>[28.6-v,GROUND+h,39.3-u];
''' + south + '''
  }
}
''')
    shuku = section(old, '   // Red and ochre pedestrian apron', '   // A single-storey, recessed gate')
    shuku = replace(shuku, 'for(let u=1.4;u<23;u+=2.4){',
                    'for(let u=1.4;u<23;u+=2.4){if(u>2&&u<12)continue;')
    path = app / 'shukugawara.js'
    key = '  pave([[-37.5, 1.2]'
    text = replace(read(path), key, '  rcApron(b);\n'+key)
    write(path, text + '\nfunction rcApron(b) {\n' + helper + '''
   const g=(u,v,h=0)=>[-25+v*.794,GROUND+h,1.2+u*.9275];
   const offset=g,verge=()=>.081;
''' + shuku + '\n}\n')


def integrate(main, page, d):
    app = Path(d) / "app"
    matched = shells(app / "data")
    shop_points(app, matched)
    district = retail(app, matched)
    arrows = roads(app / 'data')
    forecourts(app)
    district += '\nconst directions=' + encode(arrows) + ';\n' + read(HERE / "yuen.js")
    write(app / 'rc-district.js', district)
    main = 'import { district } from "./rc-district.js";\n' + main
    hook = 'const shops = new Shops(world, terrain, chains);'
    main = replace(main, hook, hook + '\nconst rcRetail = await district(THREE,world,terrain,light);')
    hook = '  shops.update(at.here, view === "walk" ? walker.at : null, now);'
    main = replace(main, hook, hook + '\n  rcRetail(at.here);')
    return main, page
