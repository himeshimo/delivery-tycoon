"""Reconcile Shukugawara's station row with Kawasaki's retained shop signs."""
import json
from pathlib import Path


def require(test, label):
    if not test:
        raise ValueError('Unexpected Shukugawara input: ' + label)


def integrate(d):
    app = Path(d) / 'app'
    data = app / 'data'
    cuts = data / 'storefronts-cut.json'
    rc = app / 'rc-district.js'
    station = app / 'shukugawara.js'
    load = lambda f: json.loads(f.read_text(encoding='utf-8-sig'))
    plan = load(cuts)
    room = load(data / 'storefronts.json')['row']
    shops = load(data / 'shops.json')
    existing = shops['items']
    scene = station.read_text(encoding='utf-8-sig')
    district = rc.read_text(encoding='utf-8-sig')

    # The original cut keys are pre-032 coordinates. Kawasaki registered this
    # facade to its actual wall, so the old key would silently miss it.
    original = [-82311.2, -66718.7]
    adjusted = [-82295.63, -66716.76]
    require(plan['drop'].count(original) == 1, 'old cut key')
    require(not any(x[1:3] == original for x in existing), 'unadjusted shop')
    require([x[0] for x in existing if x[1:3] == adjusted] == ['lawson'], 'wall registration')
    original_shops = Path(__file__).resolve().parents[1] / 'work/native031/ref/app/data/shops.json'
    source = [x for x in load(original_shops)['items'] if x[1:3] == original]
    moved = next(x for x in existing if x[1:3] == adjusted)
    require(len(source) == 1 and source[0][0] == 'lawson' and source[0][4:] == moved[4:],
            'source storefront')
    moved[:] = source[0]
    require(len(plan['drop']) == 6 and all(
        sum(x[1:3] == p for x in existing) == 1 for p in plan['drop']
    ), 'dedicated storefronts must replace exactly six generic records')

    # Keep the blade and both illuminated faces, but attach it to the post of
    # the new curved facade instead of burying it behind the neighbour's wall.
    # Projected from row s=-0.45, d=0.50 + 0.115 + 0.43/2 to building 3549.
    require(room['room'][0] == 'lawson' and room['at'] == [-42.2, 2.75] and
            room['n'] == [0.945, -0.328] and
            any(b[:6] == [-0.67, -0.23, 3.5, 5.45, 0.24, 0.5] for b in room['boxes']),
            'blade support')
    require({'lawson_band', 'smbc_front'}.issubset(b[0] for b in room['boards']),
            'dedicated signs')
    start = '   const f=face(3549,0,0,13.93);'
    require(district.count(start) == 1, 'Kawasaki bay')
    a = district.index(start) + len(start)
    b = district.index('\n  }', a)
    require("f.mini('lawson'" in district[a:b] and "f.cabinet('lawson'" in district[a:b],
            'old frontage and projecting sign')
    district = district[:a] + "\n   f.cabinet('lawson',-4.849,4.21,.43,'blade',.9302);" + district[b:]

    # The station still draws the old bank plate in addition to the new
    # storefront. Keep the new photographed proportions and baked geometry.
    mark = '  sign(signboard("smbc.svg"'
    end = '5.4, 0.9, -39.7, 3.4, 9.5, [0.949, -0.316]);'
    require(scene.count(mark) == scene.count(end) == 1, 'legacy bank sign')
    scene = scene[:scene.index(mark)] + scene[scene.index(end) + len(end):]
    require('signboard("familymart.svg"' not in scene and 'rcApron(b)' not in scene and
            'plaza(b, street, sign);' in scene and 'storefronts(b, sign, street);' in scene,
            'station plaza and FamilyMart')
    (data / 'shops.json').write_text(json.dumps(shops, ensure_ascii=False, separators=(',', ':')),
                                    encoding='utf8')
    rc.write_text(district, encoding='utf8', newline='\n')
    station.write_text(scene, encoding='utf8', newline='\n')
