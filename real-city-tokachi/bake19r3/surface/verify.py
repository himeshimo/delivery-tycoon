"""Read-only checks for the R3 baked swatch atlas and embedded glTF sample."""
from pathlib import Path
import hashlib
import json
import math
import struct
import sys

root = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
manifest = json.loads((root/'palette.json').read_bytes())


def require(x,why):
    if not x:
        raise ValueError(why)


def check_png(data,w,h):
    require(data[:8]==b'\x89PNG\r\n\x1a\n','PNG')
    require(struct.unpack_from('>II',data,16)==(w,h),'resolution')
    require(data[24]==8,'8 bit')
    require(b'IEND' in data[-16:],'IEND')


require(manifest['engine']=='Cycles' and manifest['samples']==4,'settings')
require(manifest['reference_quads']==524288 and manifest['receiver_quads']==8,'resolution')
for key in ('base','normal','orm'):
    stats = manifest['maps'][key]
    raw = (root/(key+'.png')).read_bytes()
    require(hashlib.sha256(raw).hexdigest()==stats['sha256'],key)
    check_png(raw,2048,1024)
    require(all(max(t)>.1 for t in stats['tile_stddev']),'flat tile')
    if key=='normal':
        require(all(min(r,g)>125 and max(r,g)<130 and b>245
                    for r,g,b in stats['tile_means']),'normal axes')
    elif key=='orm':
        require(stats['tile_means'][1][2]>180 and stats['tile_means'][3][1]>180,'channel order')

raw = (root/'palette.glb').read_bytes()
magic,version,size,n,kind = struct.unpack_from('<4sIII4s',raw)
require((magic,version,size,kind)==(b'glTF',2,len(raw),b'JSON'),'GLB header')
doc = json.loads(raw[20:20+n])
require(all('uri' not in item for kind in ('buffers','images') for item in doc[kind]),'external file')
require(len(doc['images'])==3,'texture slots')
payload = memoryview(raw)[28+n:]


def view(i):
    spec = doc['bufferViews'][i]
    off = spec.get('byteOffset',0)
    return payload[off:off+spec['byteLength']]


def attrib(key):
    spec = doc['accessors'][primitive['attributes'][key]]
    require(spec['componentType']==5126 and spec['count']==32,key)
    return list(struct.iter_unpack('<'+spec['type'][-1]+'f',view(spec['bufferView'])))


for im in doc['images']:
    check_png(bytes(view(im['bufferView'])),512,256)
mat = doc['materials'][0]
pbr = mat['pbrMetallicRoughness']
require(pbr['metallicRoughnessTexture']['index']==mat['occlusionTexture']['index'],'packed ORM')
require(len({pbr['baseColorTexture']['index'], mat['normalTexture']['index'],
             mat['occlusionTexture']['index']})==3,'material')
primitive = doc['meshes'][0]['primitives'][0]
indices = doc['accessors'][primitive['indices']]
require(indices['count']==48 and indices['componentType']==5123,'indices')
require(max(struct.unpack('<48H',view(indices['bufferView'])))==31,'index bounds')
primary, light = attrib('TEXCOORD_0'),attrib('TEXCOORD_1')
pos,norm,tangent = attrib('POSITION'),attrib('NORMAL'),attrib('TANGENT')
for i,t in enumerate(manifest['tiles']):
    start = i*4
    for j in range(start,start+4):
        u,v = primary[j]
        x,y = light[j]
        require(i%4<=u*4<=i%4+1 and i//4<=v*2<=i//4+1,'material UV')
        require(i%4<x*4<i%4+1 and i//4<y*2<i//4+1,'light UV')
        require(math.isclose(math.hypot(*norm[j]),1,abs_tol=.001),'normal')
        require(math.isclose(math.hypot(*tangent[j][:3]),1,abs_tol=.001),'tangent')
        require(abs(tangent[j][-1])==1 and abs(sum(a*b for a,b in zip(norm[j],tangent[j])))<.001,
                'tangent frame')
    for axis in (0,2):
        vals = [p[axis] for p in pos[start:start+4]]
        require(abs(max(vals)-min(vals)-t['width_m'])<.0001,'scale')
print('PASS 8 swatches, 3 full Cycles maps, 3 embedded preview maps, tangent frame, UV0/UV1, metric scale')
