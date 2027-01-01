"""Verify geometry preservation, UV gutters, baked channels and wordmark alpha inside binary glTF."""
import argparse
import hashlib
import json
import struct
import zlib
from pathlib import Path
args=argparse.ArgumentParser()
args.add_argument("baseline",type=Path)
args.add_argument("current",type=Path)
args.add_argument("report",type=Path)
args.add_argument("--personal",type=Path)
opts=args.parse_args()
keys=["bus","bus-kawasaki","bus-tokyu","bus-odakyu","bus-takushoku","air-jal"]
def read(path):
    data=path.read_bytes()
    length,=struct.unpack_from("<I",data,12)
    return json.loads(data[20:20+length]),data[28+length:]
def view(doc,bin,i):
    v=doc["bufferViews"][i];start=v.get("byteOffset",0)
    return bin[start:start+v["byteLength"]]
def mask(png):
    assert png[:8]==b"\x89PNG\r\n\x1a\n"
    w,h,depth,col=struct.unpack_from(">IIBB",png,16)
    assert depth==8 and col==6
    pos=8;packed=bytearray()
    while pos<len(png):
        n,=struct.unpack_from(">I",png,pos)
        if png[pos+4:pos+8]==b"IDAT":packed.extend(png[pos+8:pos+8+n])
        if png[pos+4:pos+8]==b"IEND":break
        pos+=n+12
    raw=zlib.decompress(packed);stride=w*4;prev=bytearray(stride)
    xmin,xmax,ymin,ymax=w,-1,h,-1;count=0
    for y in range(h):
        start=y*(stride+1);f=raw[start];row=bytearray(raw[start+1:start+stride+1])
        for i in range(3,stride,4):
            a=row[i-4] if i>=4 else 0;b=prev[i];c=prev[i-4] if i>=4 else 0
            if f==4:
                p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
                delta=a if pa<=pb and pa<=pc else b if pb<=pc else c
            else:delta=(0,a,b,(a+b)//2)[f]
            row[i]=(row[i]+delta)&255
            if row[i]>127:
                x=i//4;count+=1;xmin=min(xmin,x);xmax=max(xmax,x);ymin=min(ymin,y);ymax=y
        prev=row
    return count/((xmax+1-xmin)*(ymax+1-ymin))
def image(doc,bin,tex):
    img=doc["images"][doc["textures"][tex["index"]]["source"]]
    return view(doc,bin,img["bufferView"])
def uv_values(doc,bin,i):
    a=doc["accessors"][i];assert a["componentType"]==5126 and a["type"]=="VEC2"
    v=doc["bufferViews"][a["bufferView"]];raw=view(doc,bin,a["bufferView"]);step=v.get("byteStride",8)
    return [struct.unpack_from("<ff",raw,a.get("byteOffset",0)+j*step) for j in range(a["count"])]
def check(path,base):
    doc,bin=read(path);old,oldbin=read(base)
    assert [a["name"] for a in doc["animations"]]==[a["name"] for a in old["animations"]]
    if path.name.startswith("air"):
        # Surface and decal positions, normals, UVs, indices and animation keyframes.
        assert doc["meshes"]==old["meshes"]
        assert len(doc["accessors"])==len(old["accessors"])
        for a,b in zip(doc["accessors"],old["accessors"]):
            assert a==b and view(doc,bin,a["bufferView"])==view(old,oldbin,b["bufferView"])
        result={}
        for m in doc["materials"]:
            if m["name"] not in ("Enamel Title_L","Enamel Title_R"):continue
            assert m["alphaMode"]=="MASK" and abs(m["alphaCutoff"]-.35)<.0001
            coverage=mask(image(doc,bin,m["pbrMetallicRoughness"]["baseColorTexture"]))
            assert .15<coverage<.82
            result[m["name"]]=coverage
        assert len(result)==2
        return {"alphaCoverage":result,"identicalGeometryAndAnimationAccessors":len(doc["accessors"])}
    i,m=next((i,m) for i,m in enumerate(doc["materials"]) if m["name"]=="Cab_trim_atlas")
    maps=[m["pbrMetallicRoughness"]["baseColorTexture"],m["normalTexture"],m["occlusionTexture"],m["pbrMetallicRoughness"]["metallicRoughnessTexture"]]
    dims=[struct.unpack_from(">II",image(doc,bin,t),16) for t in maps]
    n=128 if "-lite" in path.name else 256
    assert all(d==(n,n) for d in dims)
    islands=set();triangles=0
    for mesh in doc["meshes"]:
        for p in mesh["primitives"]:
            if p["material"]!=i:continue
            assert "TANGENT" in p["attributes"]
            uv=uv_values(doc,bin,p["attributes"]["TEXCOORD_0"])
            # glTF exporter converts V to top-origin; each triangle belongs to a single island.
            idx=doc["accessors"][p["indices"]] if "indices" in p else None
            if idx:
                fmt={5121:"B",5123:"H",5125:"I"}[idx["componentType"]]
                ids=struct.unpack_from("<"+str(idx["count"])+fmt,view(doc,bin,idx["bufferView"]),idx.get("byteOffset",0))
            else:ids=range(len(uv))
            for j in range(0,len(ids),3):
                parts=set()
                for v in ids[j:j+3]:
                    u,t=uv[v];parts.add((int(2*u),int(2*t)))
                    assert all(.06<=((k*2)%1)<=.94 for k in (u,t))
                assert len(parts)==1
                islands.update(parts);triangles+=1
    assert len(islands)==4
    return {"islands":len(islands),"triangles":triangles,"textureSize":n,"uvGutterPixels":n//32}
old=opts.baseline;new=opts.current
data={};unchanged={}
allowed={k+s for k in keys for s in ("-high.glb","-lite.glb",".blend",".json")}
for p in (old/"assets").rglob("*"):
    if not p.is_file():continue
    rel=p.relative_to(old)
    if rel.parent==Path("assets/transit") and p.name in allowed:continue
    fingerprint=hashlib.sha256(p.read_bytes()).hexdigest()
    assert fingerprint==hashlib.sha256((new/rel).read_bytes()).hexdigest(),str(rel)
    unchanged[rel.as_posix()]=fingerprint
for k in keys:
    folder=Path("assets/transit")
    for low in ("high","lite"):
        name=k+"-"+low+".glb";data[name]=check(new/folder/name,old/folder/name)
        if opts.personal and k=="air-jal":data["personal-"+name]=check(opts.personal/name,old/folder/name)
    a,b=[json.loads((r/folder/(k+".json")).read_text(encoding="utf8")) for r in (old,new)]
    if k.startswith("bus"):b["cameras"].pop("driverLook")
    if k=="bus" and "frontEntry" not in a["layout"]:
        assert b["layout"].pop("frontEntry") is False  # Already present at runtime in 0.5-R.
    assert a==b,k
opts.report.write_text(json.dumps({"checked":data,"unchanged":unchanged},indent=2)+"\n",encoding="utf8")
print(len(unchanged),"unchanged source assets;",len(data),"GLB checks")
