"""Reconstruct the appearance-only rail bundle from two verified upstream GLBs.
Private development use. See docs/rail03.md for provenance and limits.
Python 3.9+, no packages. Original images and fonts never enter the bundle.
"""
from base64 import b64encode
from hashlib import sha1, sha256
from pathlib import Path
import argparse
import json
import struct
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'work/rail03'
REV = 'f55cace443171e3b6fa390d719c99397c9f08187'
MODELS = [('e233-nambu-6cars.glb', 'b40062a442eb8c40a95068b793bd13c83149cef6'),
          ('odakyu-4000.glb', 'a0b776e77bcc2d4d5bf3a14dd627eefc52d6a734')]
PARTS = {0: 'cab', 2: 'middle', 3: 'bogie', 4: 'collector'}


def source(name, expected, fetch):
    path = CACHE / name
    if not path.exists() and fetch:
        CACHE.mkdir(exist_ok=True, parents=True)
        with urllib.request.urlopen('https://raw.githubusercontent.com/Himeyama/nambu-simulator/' +
                                    REV + '/' + name, timeout=90) as response:
            raw = response.read()
    else:
        raw = path.read_bytes()
    if sha1(('blob %d\0' % len(raw)).encode() + raw).hexdigest() != expected:
        raise ValueError('Wrong source file: ' + name)
    if not path.exists():
        path.write_bytes(raw)
    length = struct.unpack_from('<I', raw, 12)[0]
    return json.loads(raw[20:20 + length]), memoryview(raw)[28 + length:]


def attribute(glb, data, index):
    a = glb['accessors'][index]
    b = glb['bufferViews'][a['bufferView']]
    offset = a.get('byteOffset', 0) + b.get('byteOffset', 0)
    components = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    element = struct.Struct('<' + components * {5123: 'H', 5125: 'I', 5126: 'f'}[a['componentType']])
    assert b.get('byteStride', element.size) == element.size
    return list(element.iter_unpack(data[offset:offset + a['count'] * element.size]))


def part_key(name):
    if name in ('lamp', 'front_number', 'clear_glass'):
        return None
    if name == 'interior':
        return 'seats'
    if name in ('window', 'front_glass'):
        return 'glass'
    if name in ('headlight', 'taillight', 'display'):
        return name
    return 'skin'


def unit8(value):
    return max(0, min(255, round(255 * value)))


def pack(geometries, group, index):
    # Weld only exactly identical packed vertices. Texture coordinates survive
    # solely for our replacement destination boards.
    positions, faces, lookup = bytearray(), bytearray(), {}
    for glb, data, primitive in group:
        read = lambda i: attribute(glb, data, i)
        attrs = primitive['attributes']
        p = read(attrs['POSITION'])
        normal = read(attrs['NORMAL'])
        mat = glb['materials'][primitive['material']]
        color = mat['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1])[:3]
        rgb = read(attrs['COLOR_0']) if 'COLOR_0' in attrs else [color] * len(p)
        uv = read(attrs['TEXCOORD_0']) if index == 'display' else None
        local = []
        for i, (xyz, n, c) in enumerate(zip(p, normal, rgb)):
            value = struct.pack('<hhhbbbBBB', *[round(v * 3000) for v in xyz],
                                *[round(v * 127) for v in n], *map(unit8, c[:3]))
            if uv is not None:
                value += struct.pack('<HH', *[round(min(1, max(0, v)) * 65535) for v in uv[i]])
            if value not in lookup:
                lookup[value] = len(lookup)
                positions.extend(value)
            local.append(lookup[value])
        for (j,) in read(primitive['indices']):
            faces.extend(struct.pack('<H', local[j]))
    assert 0 < len(lookup) < 65536 and len(faces) % 6 == 0
    code = b64encode(positions + faces).decode()
    row = [len(lookup), len(faces) // 2, code]
    if row not in geometries:
        geometries.append(row)
    return geometries.index(row)


def build(fetch):
    types, geometries = [], []
    for name, blob in MODELS:
        glb, data = source(name, blob, fetch)
        mesh = {}
        assert [x['name'] for x in glb['meshes']] == [
            'Car_Lead', 'Car_Lead_Tail', 'Car_Middle', 'Bogie', 'Pantograph']
        for number, key in PARTS.items():
            groups = {}
            for primitive in glb['meshes'][number]['primitives']:
                mat = glb['materials'][primitive['material']]
                purpose = part_key(mat['name'])
                if purpose:
                    groups.setdefault(purpose, []).append((glb, data, primitive))
            mesh[key] = {k: pack(geometries, group, k) for k, group in groups.items()}
        types.append(mesh)
    header = ('// Generated with tools/rail03.py. Restricted development use, see docs/rail03.md.\n'
              '// Himeyama, nambu-simulator @ ' + REV + '. Geometry only.\n'
              'globalThis.Rail03Data={types:' + json.dumps(types, separators=(',', ':')) + ',buffers:[\n')
    result = header + ',\n'.join(json.dumps(row, separators=(',', ':')) for row in geometries) + '\n]};\n'
    path = ROOT / 'engine/rail03-data.js'
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(result.encode('ascii'))
    print('Stored', len(geometries), 'unique parts', sum(n // 3 for _, n, _ in geometries),
          'triangles', path.stat().st_size, 'bytes', sha256(result.encode('ascii')).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='download missing inputs to work/rail03/')
    build(parser.parse_args().fetch)
