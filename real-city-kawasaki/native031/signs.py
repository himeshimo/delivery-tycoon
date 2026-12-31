"""Fit the Kawasaki signs, heritage details and Ikuta-ryokuchi plaza to the native stations."""
from pathlib import Path
import shutil

here = Path(__file__).resolve().parent
module = here.parent


def read(path):
    return path.read_text(encoding='utf-8-sig')


def put(path, source):
    path.write_text(source, encoding='utf8', newline='\n')


def one(source, old, new):
    if source.count(old) != 1:
        raise ValueError('station integration anchor changed: ' + old[:80])
    return source.replace(old, new)


def section(source, first, end):
    a = source.index(first)
    return source[a:source.index(end, a)]


def _yuen(source):
    old = read(module / 'stations.js')
    fit = read(here / 'signs-yuen.js')
    windows = section(old, 'const windows=north?', '   if(!north){')
    north = section(old, 'const chalk=0xfffbef', '   // Individual navy letters.')
    clock = section(old, 'g.translate(W/2,128);g.fillStyle=', '\n    })')
    for key, text in [('WINDOWS', windows), ('NORTH', north), ('CLOCK', clock)]:
        fit = one(fit, '/*RC_' + key + '*/', text)
    source = one(source, '5.2, { roof: BROWN_ROOF }', '5.2, { arch:false, roof: BROWN_ROOF }')
    a = section(source, '    sign(nameSign(), 5.2, 1, FRONT', '    // 右に続く低い棟')
    source = one(source, a, '    rcGable(b,sign,FRONT,35.5,H,true);\n')
    b = section(source, '    for (const s of [-1, 1]) { // ひさしの上の窓', '    slope(b, [FRONT, (A + C)')
    source = one(source, b, '    rcGable(b,sign,FRONT,MID,H,false);\n    rcCanopyLetters(b,sign,far,eave,MID);\n')
    return source + '\n' + fit + '\n'


def _noborito(source):
    a = section(source, '  // 駅名。左の会社の標章', '\n  yield;')
    source = one(source, a, '  sign("rc:jrWall", 7.548, 1.659, FACE - .08, 4.281, 17.6, [-1,0], true);\n')
    source = one(source, '7.4, 1.4, 0.12, "#8e9597"', '8.72, 1.65, 0.12, "#d7dcdb"')
    source = one(source, 'sign(odakyuName(), 7.2, 1.275,', 'sign("rc:odGlass", 8.58, 1.953,')
    # Keep the JR steps, shelter above them and paired escalators. The two island plans
    # cannot be layered. Leave the pavement at the stair nosing at its native height.
    apron = section(source, '  const plaza = [[FACE, -17]', '  yield;')
    source = one(source, apron, '''  prism(b, [[FACE,-17],[FACE,40],[-26,38],[-26,-17]],
    GROUND, GROUND+.09, "#a39f98", {under:false});
  sign.rcPlaza();
''')
    return source


def _shuku(source):
    source = one(source, 'W = 8.4, H = 2.72, low = 2.75', 'W = 8.47, H = W*448/2560, low = 3.01')
    source = one(source, 'sign(nameBoard(), W, H, FRONT - 1.02, low + H / 2, mid, [-1, 0]);',
                 '''b.box(FRONT-.65,3.81,mid,.32,.88,8.97,"#543c3f");
  sign("rc:jrGableBase", W,H, FRONT-1.035, low + H/2, mid, [-1,0], true);''')
    return one(source, '  const gable = (d) => [[low, -W / 2], [low, W / 2], [low + H * 0.565, W / 2], [low + H, 0], [low + H * 0.565, -W / 2]]',
               '  const gable = (d) => [[low, -W / 2], [low, W / 2], [low + H * .25, W / 2], [low + H, 0], [low + H * .25, -W / 2]]')


def _stations(source):
    source = 'import {rcBoard, rcPlaza} from "./signs-native.js";\n' + source
    source = one(source, '''    if (!materials.includes(material)) materials.push(material);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);''',
                 '''    const rcKey = typeof material === "string" && material.startsWith("rc:") && material.slice(3);
    if (!rcKey && !materials.includes(material)) materials.push(material);
    const mesh = rcKey ? rcBoard(group,rcKey,width,height) : new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);''')
    return one(source, '  const { draw, width: long, frame } =',
               '  hang.rcPlaza = () => rcPlaza(group,land,origin,route,middle);\n  const { draw, width: long, frame } =')


def integrate(main, page, d):
    app = d / 'app'
    tags = []
    for name in ['station-art.js', 'plaza-road.js', 'plaza-garden.js']:
        shutil.copyfile(module / name, app / name)
        tags.append('<script src="app/' + name + '"></script>')
    page = one(page, '</head>', '\n'.join(tags) + '\n</head>')
    shutil.copyfile(here / 'signs-native.js', app / 'signs-native.js')
    for name, adapt in [('yuen', _yuen), ('shukugawara', _shuku), ('noborito', _noborito), ('stations', _stations)]:
        path = app / (name + '.js')
        put(path, adapt(read(path)))
    return main, page
