"""Portable glTF 2.0 detail meshes. Run after bake.py with the same work directory.
UV1 seams split vertices. _OBO_VERTEX keeps the lookup into the authored UV0,
paint and moving LED buffers, so all instances retain their original controls.
"""
from pathlib import Path
import json, struct, math, sys, base64

root=Path(__file__).resolve().parent
def save(work):
    src=json.loads((work/'uv.json').read_bytes())
    gl={'asset':{'version':'2.0','generator':'Tokachi R3 / Blender Cycles'},'scene':0,
        'scenes':[{'nodes':[]}],'meshes':[],'nodes':[],'accessors':[],'bufferViews':[],
        'materials':[{'name':'OBO baked cavities','occlusionTexture':{'index':0,'texCoord':1,'strength':.68},
            'pbrMetallicRoughness':{'metallicFactor':.13,'roughnessFactor':.45}}],
        'textures':[{'source':0}]}
    data=bytearray()
    def view(raw):
        data.extend(bytes(-len(data)%4))
        gl['bufferViews'].append({'buffer':0,'byteOffset':len(data),'byteLength':len(raw)})
        data.extend(raw)
        return len(gl['bufferViews'])-1
    def field(t,rows,dim,bounds=False):
        fmt=struct.Struct('<'+str(dim)+{5126:'f',5123:'H'}[t])
        index=view(b''.join(fmt.pack(*v) for v in rows))
        a=dict(bufferView=index,componentType=t,type=['','SCALAR','VEC2','VEC3','VEC4'][dim],count=len(rows))
        if bounds:
            a.update(min=[min(col) for col in zip(*rows)],max=[max(col) for col in zip(*rows)])
        gl['accessors'].append(a)
        return len(gl['accessors'])-1

    gl['images']=[{'bufferView':view((root/'cavity.png').read_bytes()),'mimeType':'image/png'}]
    for name,piece in src.items():
        keys={}
        triangles=[]
        a=piece['vertices']
        for i,j in enumerate(piece['faces']):
            uv=piece['light'][2*i:2*i+2]
            triangles.append([keys.setdefault((j,*uv),len(keys))])
        indices=list(keys)
        v=[a[k*16:k*16+16] for k,u,b in indices]
        def unit(n):
            d=math.hypot(*n)
            return [x/d for x in n] if d>.00001 else [0,1,0]
        attrs={'POSITION':field(5126,[k[:3] for k in v],3,True),
               'NORMAL':field(5126,[unit(k[3:6]) for k in v],3),
               'TEXCOORD_0':field(5126,[k[6:8] for k in v],2),
               'TEXCOORD_1':field(5126,[[u/65535,1-b/65535] for j,u,b in indices],2),
               'COLOR_0':field(5126,[k[8:11] for k in v],3),
               '_OBO_VERTEX':field(5126,[[j] for j,u,b in indices],1)}
        g=dict(attributes=attrs,material=0,indices=field(5123,triangles,1))
        gl['scenes'][0]['nodes'].append(len(gl['nodes']))
        m=piece['at']
        gl['nodes'].append(dict(name=name,mesh=len(gl['meshes']),translation=m[12:15],scale=[m[i] for i in [0,5,10]]))
        gl['meshes'].append(dict(name=name,primitives=[g],extras={'vertices':len(a)//16}))
    data.extend(bytes(-len(data)%4))
    gl['buffers']=[{'byteLength':len(data)}]
    header=json.dumps(gl,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    raw=struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(header),len(header),b'JSON')+header
    (root/'fittings.glb').write_bytes(raw+struct.pack('<I4s',len(data),b'BIN\0')+data)

def packet():
    """Read the GLB during HTML assembly. Runtime only needs the additional UV stream."""
    raw=(root/'fittings.glb').read_bytes()
    _,version,total,n,sig=struct.unpack_from('<4sIII4s',raw)
    assert version==2 and total==len(raw) and sig==b'JSON'
    doc=json.loads(raw[20:20+n])
    def data(i):
        v=doc['bufferViews'][i]
        start=28+n+v['byteOffset']
        return raw[start:start+v['byteLength']]
    assert data(doc['images'][0]['bufferView'])==(root/'cavity.png').read_bytes()
    def field(a):
        return data(doc['accessors'][a]['bufferView'])
    enc=lambda v:base64.b64encode(v).decode()
    out={}
    for m in doc['meshes']:
        p=m['primitives'][0]
        attr=p['attributes']
        u=struct.iter_unpack('<ff',field(attr['TEXCOORD_1']))
        vs=struct.iter_unpack('<f',field(attr['_OBO_VERTEX']))
        layout=b''.join(struct.pack('<3H',int(k),round(x*65535),round((1-y)*65535)) for (x,y),(k,) in zip(u,vs,strict=True))
        out[m['name']]=[m['extras']['vertices'],enc(layout),enc(field(p['indices']))]
    return out

if __name__=='__main__':
    save(Path(sys.argv[-1]))
    print('Packed',len(packet()),'models',(root/'fittings.glb').stat().st_size)
