"""0.3.3. Preserve Overpasses' geometry and adapt its deck paint to Ground."""
from pathlib import Path
import json
import re
import shutil


def once(s, start, repl):
    if s.count(start) != 1:
        raise ValueError('bridge hook mismatch: '+start[:64])
    return s.replace(start, repl)


def approaches(data):
    """Local adjustments in metres. Keep rail levels and projected street axes."""
    chains = data['chains']
    if len(chains) != 20 or any(v[0] in (9, 12, 13) for v in data['edges'].values()):
        raise ValueError('check traffic links and bridge order')

    def points(k, length, start, end):
        c = chains[k]
        v = c['pts']
        if len(v) != length*3 or v[:2] != start or v[-2:] != end or any(c['solid']):
            raise ValueError('check approach '+str(k))
        return v

    # Match the deck to the DEM at the ends. Keep both knots over Odakyu.
    a = points(9, 11, [-14663.39,63.43], [66.23,-5470.61])
    a[1::3] = [64.525,64.99,65.46,65.93,66.38,66.79,67.12,67.40,67.15,66.73,66.275]
    b = points(13, 34, [-10635.2,33.05], [25.93,-6779.62])
    b[1:18:3] = [33.055,33.17,33.24,33.26,33.26,33.25]
    b[3*22+1::3] = [34.10,33.58,32.88,32.07,31.23,30.39,29.55,28.71,27.88,27.10,26.42,25.93]

    # Replace only the first link of at-grade road 17474, up to its junction
    # with 17303. The opposite bank of the cutting rises by ten metres here.
    c = points(12, 21, [-11309.8,32.45], [32.98,-6793.17])
    levels = [42.575,42.35,42.15,41.97,41.80,41.64,41.45,41.21,
              40.94,40.64,40.32,40.01,39.74,39.49,39.29,39.16,39.11,39.05]
    c[1:18:3] = levels[12:]
    head = []
    for i,h in enumerate(levels[:12]):
        head.extend((round(-11306.9-2.9*i/12,5), h, round(-6606.4-67.74*i/12,5)))
    chains[12]['pts'] = head + c
    chains[12]['solid'] = [1]*8 + [0]*4 + chains[12]['solid']
    return data


def apply(d):
    app = Path(d)/'app'
    path = app/'overpasses.js'
    s = path.read_text(encoding='utf-8-sig')
    reference = re.search(r'from "(\./ground\.js[^"]*)";', (app/'main.js').read_text(encoding='utf8'))
    if not reference:
        raise ValueError('missing Ground import')
    prefix = 'import { surface } from "' + reference[1] + '";\n'
    prefix += 'import { deckMaterial, deckFace, finishDeck } from "./bridge-deck.mjs";\n'
    s = prefix + s[:s.index("const DASH =")] + "\n" + s[s.index('export class Overpasses'):]
    start = s.index('        const key = \x60deck-')
    end = s.index('        this.#build(c, key', start)
    s = s[:start] + '''        const key = "rcRoad";
        if (Boolean(c.far) !== far) continue;
        MATERIALS.rcRoad ??= deckMaterial(surface, "road");
        MATERIALS.rcWalk ??= deckMaterial(surface, "walk");
''' + s[end:]
    s = once(s, '      block.group = block.b.build();',
             '''      block.group = block.b.build();
      finishDeck(block.b, block.group, MATERIALS, THREE.Float32BufferAttribute);''')
    s = once(s, '    let run = 0;', '''    const total = pts.reduce((v,p,i) => i ? v + Math.hypot(p[0]-pts[i-1][0], p[2]-pts[i-1][2]) : v, 0);
    const section = (i, left, right) => {
      const w = half + (c.rcFlare?.[i] || 0);
      const lateral = d => d === half ? w : d === -half ? -w :
        Math.sign(d) * (w + walk + (c.rcFlare ? (d < 0 ? .65 : -.65) : 0));
      return [lateral(left), lateral(right), w];
    };
    const inset = (c.width > c.lanes*3.5+1) ? (c.width - c.lanes*3.5)/2 : .5;
    let run = 0;''')
    start = s.index('      quad(skin, off(')
    end = s.index('      const strip =', start)
    s = s[:start]+'''      const slope = (q[1]-p[1])/l;
      deckFace(b, skin, [off(i-1,half),off(i-1,-half),off(i,-half),off(i,half)],
        section(i-1,half,-half), section(i,half,-half), inset, c.lanes, +c.oneway,
        run,l,total,u,slope);
''' + s[end:]
    s = once(s, '        quad("plain", lift(a, y1), lift(g, y1), lift(f, y1), lift(e, y1), [0, 1, 0], null, tint);',
             '''        if (walk && y1 === 0.18) {
          deckFace(b, "rcWalk", [lift(a,y1),lift(g,y1),lift(f,y1),lift(e,y1)],
            section(i-1,left,right), section(i,left,right), 0,0,0, run,l,total,u,slope);
        } else quad("plain", lift(a, y1), lift(g, y1), lift(f, y1), lift(e, y1), [0, 1, 0], null, tint);''')
    # Keep the triangle winding for collision, approach fillets and pier positions intact.
    shutil.copy2(Path(__file__).with_name('bridge-deck.mjs'), app/'bridge-deck.mjs')
    path.write_text(s, encoding='utf8', newline='\n')
    geometry = app/'data'/'overpasses.json'
    data = approaches(json.loads(geometry.read_text(encoding='utf-8-sig')))
    geometry.write_text(json.dumps(data, ensure_ascii=False, separators=(',',':')), encoding='utf8')
