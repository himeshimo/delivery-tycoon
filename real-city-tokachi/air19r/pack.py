"""Compile the static glTF 2.0 subset to interleaved device data, without Blender."""
import base64, struct, math, json, hashlib
from pathlib import Path

def compile_glb(source):
    glb=Path(source).read_bytes()
    sign,v,length,count,tag=struct.unpack_from('<4s4I',glb)
    assert (sign,v,length,tag)==(b'glTF',2,len(glb),0x4E4F534A)
    doc=json.loads(glb[20:20+count])
    n,kind=struct.unpack_from('<II',glb,20+count)
    data=memoryview(glb)[28+count:]
    assert len(data)==n and kind==0x004E4942 and 'images' not in doc
    def fetch(i):
        a=doc['accessors'][i]
        b=doc['bufferViews'][a['bufferView']]
        off=b.get('byteOffset',0)+a.get('byteOffset',0)
        slots={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
        fmt=struct.Struct('<'+str(slots)+{5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']])
        stride=b.get('byteStride',fmt.size)
        assert b['buffer']==0 and 'sparse' not in a
        return [fmt.unpack_from(data,off+j*stride) for j in range(a['count'])]
    result={}
    for node in doc['nodes']:
        if 'mesh' not in node:continue
        assert not any(k in node for k in ('scale','rotation','matrix','translation','skin','children')),node
        name=node['name'].split('.')[0]
        assert name not in result and name.isascii()
        mesh=doc['meshes'][node['mesh']]
        vert=bytearray()
        faces=[]
        proxy=[]
        clusters={}
        used=set()
        for part in mesh['primitives']:
            assert part.get('mode',4)==4 and 'targets' not in part
            attrs=part['attributes']
            pos,norm,uv=[fetch(attrs[k]) for k in ['POSITION','NORMAL','TEXCOORD_0']]
            mat=doc['materials'][part['material']]
            label=mat['name'].lower()
            pbr=mat['pbrMetallicRoughness']
            tint=pbr.get('baseColorFactor',[1,1,1,1])[:3]
            metal=pbr.get('metallicFactor',1)
            rough=pbr.get('roughnessFactor',1)
            emission=max(mat.get('emissiveFactor',[0]))*mat.get('extensions',{}).get('KHR_materials_emissive_strength',{}).get('emissiveStrength',1)
            eff=1 if label.startswith(('leather.seat','paint.accent','paint.case','light.go')) else 0
            surf=2 if 'wood' in label else 3 if 'fabric' in label or 'leather' in label else 4 if metal>.35 else 1
            base=len(vert)//24
            remap=[]
            pack=lambda x:round(255*max(0,min(1,x)))
            for j,(p,no,tex) in enumerate(zip(pos,norm,uv,strict=True)):
                if not all(map(math.isfinite,p+no+tex)):raise ValueError(name)
                # signed 0.16 mm position, normalized octet normals, 1/2048 UV.
                vert.extend(struct.pack('<3h4b2h10B',*[round(c*6250) for c in p],
                    *[round(max(-1,min(1,c))*127) for c in no],0,
                    *[round(c*2048) for c in tex],
                    *[pack(math.sqrt(c)) for c in tint],eff,pack(rough),pack(metal),pack(emission/4),surf,0,0))
                key=(part['material'],*(round(c*32) for c in p),*(round(c*1.1) for c in no))
                remap.append(clusters.setdefault(key,base+j))
            ind=fetch(part['indices'])
            assert len(ind)%3==0
            for i in range(0,len(ind),3):
                face=[n[0] for n in ind[i:i+3]]
                assert all(0<=j<len(pos) for j in face)
                faces.extend(j+base for j in face)
                tri=tuple(remap[j] for j in face)
                if len(set(tri))==3 and tri not in used:
                    proxy.extend(tri)
                    used.add(tri)
        assert vert and faces and proxy and len(vert)//24<=65535
        enc=lambda b:base64.b64encode(b).decode('ascii')
        result[name]=[enc(vert),enc(struct.pack('<%dH'%len(faces),*faces)),enc(struct.pack('<%dH'%len(proxy),*proxy))]
    assert set(result)==set('chair baggage column counter case reader strip stanchion'.split()),list(result)
    return {'hash':hashlib.sha256(glb).hexdigest(),'models':result}

if __name__=='__main__':
    for name,(v,i,j) in compile_glb(Path(__file__).parent/'studio/interior.glb')['models'].items():
        print(name,len(base64.b64decode(v))//24,len(base64.b64decode(i))//6,len(base64.b64decode(j))//6)
