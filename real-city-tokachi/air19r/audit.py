"""Inspect all static inputs and recorded camera pairs without a GPU or Blender."""
import base64
import hashlib
import json
from pathlib import Path
import struct
import sys

from pack import compile_glb

root = Path(__file__).resolve().parents[1]
air = root / 'air19r'
shots = root / 'views/airport19r'
game = root / 'REAL-CITY-TOKACHI-0.1.9-R.html'
models = air / 'studio/interior.glb'


def sha(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()


def check_glb():
    payload = models.read_bytes()
    size = struct.unpack_from('<I', payload, 12)[0]
    doc = json.loads(payload[20:20 + size])
    assert not {'animations', 'cameras', 'images', 'skins'} & doc.keys()
    assert len(doc['nodes']) == 8 and len(doc['materials']) == 19
    assert len(doc['buffers']) == 1 and 'uri' not in doc['buffers'][0]
    assert sha(models) in (air / 'studio/説明.md').read_text('utf-8')
    kit = compile_glb(models)
    assert kit['hash'] == sha(models)
    totals = [0, 0, 0]
    for key, encoded in kit['models'].items():
        points, near, far = (base64.b64decode(data, validate=True) for data in encoded)
        count = len(points) // 24
        assert len(points) == count * 24
        xyz = []
        for row in struct.iter_unpack('<3h4b2h10B', points):
            assert .97 < sum((i/127)**2 for i in row[3:6]) < 1.03
            xyz.append(row[:3])
        for dimension in zip(*xyz):
            assert 0 < max(dimension)-min(dimension) < 6250*5
        assert 0 < len(far) < .92 * len(near)
        for indices in (near, far):
            assert len(indices) % 6 == 0
            assert all(max(face) < count and len(set(face)) == 3
                       for face in struct.iter_unpack('<3H', indices))
        stats = [count, len(near)//6, len(far)//6]
        print(key, *stats)
        totals = [a+b for a,b in zip(totals, stats)]
    assert totals[:2] == [16555, 18936]
    print('Kit totals', *totals)


def check_cameras():
    poses = json.loads((air/'poses.json').read_bytes())
    before, after = (json.loads((shots/(s+'.json')).read_bytes()) for s in ('pre','post'))
    assert len(poses) == 16 and not before['errors'] and not after['errors']
    assert before['edge'] == after['edge']
    assert before['sha256'] == 'fa47c062838765d1e627c92f0a15dfb89d6f88cdf8fa94b5cf61154887dc31eb'
    assert after['sha256'] == sha(game)
    for i, (old, new, view) in enumerate(zip(before['results'],after['results'],poses,strict=True)):
        assert old['id'] == new['id'] == view['id'] and view['place'] == 124+i
        assert len(new['pose']) == 6 and old['pose'] == new['pose']
        assert new['loaded'] == 18
        for name, row in [('pre',old),('post',new)]:
            assert not row['err'] and row['inside'] and min(row['gpu']) > 0
            assert abs(row['floor'] - row['height']) < .001
            if '--images' in sys.argv:
                assert sha(shots/(row['id']+'-'+name+'.jpg')) == row['sha256']
    print('Matched 16 pairs, resolved floor heights, both builds, Edge',after['edge'])


def check_reuse(path):
    # Code below the compatibility layer should remain traceable to the creator.
    src = (air.parent / 'src/air18/design.js').read_text('utf8')
    for file, names in [('rooms',['plant','meal']), ('plaza',['flight'])]:
        data = (path/(file+'.js')).read_text('utf8').splitlines()
        for name in names:
            start = next(i for i,line in enumerate(data) if 'function '+name+'(' in line)
            line = data[start].strip()
            print(file, name, 'line',start+1)
            if name == 'flight':
                lines = [s.strip() for s in data[start+7:start+15]]
                assert all(s in src for s in lines)
            else:
                assert line in src
    assert sha(path/'wickets.js') in (air / 'studio/説明.md').read_text('utf8')


if __name__ == '__main__':
    check_glb()
    check_cameras()
    if '--app' in sys.argv:
        check_reuse(Path(sys.argv[sys.argv.index('--app')+1]))
