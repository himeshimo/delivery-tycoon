"""Offline audit against a local nambu-simulator Git object store, no checkout needed."""
from pathlib import Path
from hashlib import sha256
import subprocess
import sys

if len(sys.argv) != 2:
    raise SystemExit('usage: python mobility17/verify.py path/to/nambu-simulator')

commit = 'f55cace443171e3b6fa390d719c99397c9f08187'
src = Path(__file__).resolve().parents[1] / 'src'
motion = (src / 'mobility17/motion.js').read_text(encoding='utf8')
junction = (src / 'junction.js').read_text(encoding='utf8')
checks = {
    'solid.js': [(4, 165)],
    'walker.js': [(63, 68), (102, 112), (264, 278), (307, 314)],
    'people.js': [(17, 139), (190, 220), (241, 264)],
    'cars.js': [(34, 79), (110, 155), (162, 169), (202, 308), (322, 346)],
    'site.js': [(8, 15)],
    'shade.js': [(24, 37)],
    'fleet.js': [(7, 16), (59, 76), (86, 105)],
    'lamps.js': [(174, 174), (183, 183), (190, 190), (217, 217), (219, 219)],
    'textures/contact.jpg': [],
}
for name, ranges in checks.items():
    raw = subprocess.check_output(['git','-C',sys.argv[1],'show',commit+':app/'+name])
    print(sha256(raw).hexdigest(), name)
    if not ranges:
        if raw != (src / 'mobility17/contact.jpg').read_bytes():
            raise ValueError(name)
        continue
    lines = raw.decode('utf8').splitlines()
    target = junction if name == 'lamps.js' else motion
    for start, end in ranges:
        # 0.1.8 retained the original lines and inserted one local check
        # in each of two ranges. Verify both insertions in place as well.
        piece = lines[start-1:end]
        if (name, start, end) == ('cars.js', 34, 79):
            piece.insert(59-start, "        lane.cutId = typeof Cuts18!=='undefined'?Cuts18.trafficWay(edges[id][6]):undefined;")
        if (name, start, end) == ('people.js', 190, 220):
            piece.insert(203-start, "          if(typeof Cuts18!=='undefined'&&Cuts18.footway(px,pz))continue;")
        # 0.1.9 adds a flash interval before the two original vehicle branches.
        if (name, start, end) == ('cars.js', 162, 169):
            piece[1]=piece[1].replace('id, group)', 'id, group, pedestrian=false)')
            piece[5:5]=[
                '    // Tokachi pedestrian heads flash green only in the last four seconds',
                '    // of walk. 3 = both lenses unlit. The car state machine stays unchanged.',
                '    if (pedestrian && phase === (group ? 3 : 0) && plan[phase]-t<=4 &&',
                '        (Math.floor((plan[phase]-t)*4)&1)) return 3;',
            ]
        block = '\n'.join(piece).replace('export ', '')
        if block not in target:
            raise ValueError((name, start, end))
print('PASS')
