"""Offline layer gate. No downloads or coordinate inference at build time."""
import base64
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEFAULT = ROOT / 'tokachi.json'


def local(frame, lon, lat):
    return tuple((a - b) * c for a, b, c in zip(
        (lon, lat), frame['origin'], frame['scale'], strict=True))


def geographic(frame, x, z):
    return tuple(b + a / c for a, b, c in zip(
        (x, z), frame['origin'], frame['scale'], strict=True))


def validate(layers, frame):
    osm, gsi, dem = (layers[k] for k in ('osm', 'gsi', 'dem'))
    if any(frame[k] != osm[k] for k in ('origin', 'scale')):
        raise ValueError('inconsistent horizontal frame')
    if len(layers['shops']) != len(layers['hosts']):
        raise ValueError('missing POI bindings')
    for i, x, z, w, d, angle in layers['hosts']:
        if not -1 <= i < len(gsi['b']) or not all(map(math.isfinite, (x,z,w,d,angle))):
            raise ValueError('invalid Building reference')
    if any(not 0 <= int(i) < len(gsi['b']) for i in layers['use']):
        raise ValueError('usage without footprint')
    for _, ring in gsi['b']:
        if len(ring) % 2 or len(ring) < 6:
            raise ValueError('degenerate footprint record')
    nx, nz = dem['nx'], dem['nz']
    count = (nx - 1) * nz
    if len(dem['first']) != nz or len(base64.b64decode(dem['d'], validate=True)) != count:
        raise ValueError('bad DEM shape')
    prev = -1
    for i, _ in dem['extra']:
        if not prev < i < count:
            raise ValueError('bad DEM delta')
        prev = i
    p = osm['tour']['points']
    route = [(a/10,b/10) for a,b in zip(p[::2],p[1::2],strict=True)]
    for pair in route:
        if any(not 0 <= (v-dem[k])/dem['step'] <= n-1
               for v,k,n in zip(pair,'xz',(nx,nz))):
            raise ValueError('route outside height field')
        if math.dist(pair,local(frame,*geographic(frame,*pair))) > 1e-6:
            raise ValueError('coordinate roundtrip')
    length = sum(math.dist(a,b) for a,b in zip(route,route[1:]))
    if abs(length-osm['tour']['length']) > 1:
        raise ValueError('route length')
    return {'roads':len(osm['roads']), 'rail':len(osm['rails']), 'buildings':len(gsi['b']),
            'facilities':len(layers['shops']), 'water':len(gsi['water']), 'landuse':len(osm['areas']),
            'heightNodes':nx*nz, 'airportVertices':len(route), 'airportMetres':round(length,6)}


def load(src=ROOT.parent/'src', manifest=DEFAULT):
    spec = json.loads(manifest.read_bytes())
    if spec['version'] != 1:
        raise ValueError('unknown city package')
    contents = {}
    for key, entry in spec['layers'].items():
        if not key.isidentifier():
            raise ValueError('bad layer name')
        raw = (src/(key+'.json')).read_bytes()
        if hashlib.sha256(raw).hexdigest() != entry['sha256']:
            raise ValueError('review geographic change before packing: '+key)
        contents[key] = raw.decode('utf8')
    spec['counts'] = validate({k:json.loads(v) for k,v in contents.items()},spec['frame'])
    return contents, spec


if __name__ == '__main__':
    print(load()[1]['counts'])
