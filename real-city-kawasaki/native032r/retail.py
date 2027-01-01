"""Attach one store sign to each matched face in the personal native build."""
import json
import math
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / 'native032' / 'yuen.py'


def once(text, anchor, replacement):
    if text.count(anchor) != 1:
        raise ValueError('Unexpected retail anchor: ' + anchor[:70])
    return text.replace(anchor, replacement)


def owners(district, items):
    # The registered 0.3.2 room list is the source of floor and wall IDs.
    # Check each against the actual exported opening, including stacked shops.
    buildings = json.loads(district.split('const buildings=', 1)[1].split(';', 1)[0])
    faces = {}
    for native, _, building, edge, width, floor in runpy.run_path(str(BASE))['ROOMS']:
        ring = buildings[str(building)][1]
        x, y, a, b = (ring * 2)[2*edge:2*edge+4]
        length = math.hypot(x-a, y-b)
        u, v = (x-a)/length, (y-b)/length
        viable = []
        for row in items:
            if row[0] != native or row[4] != width * 100 or (row[7] if len(row) > 7 else 0) != floor:
                continue
            ax, ay = row[1]/10-a, -row[2]/10-b
            along = ax*u+ay*v
            normal = ax*v-ay*u
            if (width/2-.04 <= along <= length-width/2+.04 and
                    abs(normal-.04) < .002 and abs(row[3]/1000 - math.atan2(v, u)) < .00001):
                viable.append(row)
        key = f"{building}/{edge}/{floor:g}"
        if len(viable) != 1 or key in faces:
            raise ValueError(f'Expected one native storefront at {key}, found {len(viable)}')
        faces[key] = 'family' if native == 'famima' else native
    return faces


def integrate(d):
    app = Path(d) / 'app'
    district = app / 'rc-district.js'
    shops = app / 'shops.js'
    text = district.read_text(encoding='utf-8-sig')
    source = shops.read_text(encoding='utf-8-sig')
    items = json.loads((app/'data/shops.json').read_text(encoding='utf8'))['items']
    registry = owners(text, items)
    # Reuse the original SVG requests and canvas. No second decode, URL or shader.
    source = once(source, 'Promise.allSettled(jobs).then((list) => {',
                  '''const settled = Promise.allSettled(jobs);
  map.rcLogoStatus = settled.then((results) =>
    new Set(Object.keys(LOGOS).filter((key,i) => results[i].status === "fulfilled")));
  settled.then((list) => {''')
    text = ('import {shopSheet,cellUV} from "./shops.js?v=84";\n'
            'import {signFaces} from "./rc-shop-faces.js";\n'
            'const signs = signFaces(' + json.dumps(registry, separators=(',', ':')) + ');\n') + text
    text = once(text, 'return {map,cells}', '''signs.fill(map,cells,shopSheet(),cellUV);
  return {map,cells}''')
    text = once(text, '''if(opening && (y<4||id===1605)) {
     y=3.16+(y>4?4:0); h=1.19;
    }''', '''if(signs.front(id,i,y,key))return;''')
    text = once(text, 'box(0,2.693,.213,W,.099,.447,0x323734);',
                '''if(signs.owns(id,i,0,key))box(0,2.555,.042,W,.05,.11,0x323734);
    else box(0,2.693,.213,W,.099,.447,0x323734);''')
    text = once(text, 'const [l,b,r,t]=cells[key],side=size*.472,z=d;',
                '''signs.cabinet(id,i,brand,pole,point(x,y,d));
    const [l,b,r,t]=cells[key],side=size*.472,z=d;''')
    text = once(text, 'window.rcDistrict={zones:', 'window.rcDistrict={signs:signs.audit,zones:')
    helper = (HERE/'shop-faces.js').read_text(encoding='utf8')
    (app/'rc-shop-faces.js').write_text(helper, encoding='utf8', newline='\n')
    district.write_text(text, encoding='utf8', newline='\n')
    shops.write_text(source, encoding='utf8', newline='\n')
    return registry
