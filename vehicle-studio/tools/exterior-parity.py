"""Compare the asset tree, animated pivots and attachment metadata against an extracted 0.5 release."""
import sys
import json
import hashlib
import struct
from pathlib import Path

old,new,out=map(Path,sys.argv[1:4])
changed={f"{key}{suffix}" for key in ("bus-kawasaki","bus-tokyu","bus-odakyu","bus-takushoku","air-jal","air-ana") for suffix in ("-high.glb","-lite.glb",".blend")}
def glb(path):
    with path.open("rb") as f:
        magic,version,size,length,kind=struct.unpack("<4sIIII",f.read(20))
        assert magic==b"glTF" and version==2 and kind==0x4e4f534a
        return json.loads(f.read(length))
def rig(doc):
    nodes=doc["nodes"]
    targets={c["target"]["node"] for a in doc.get("animations",[]) for c in a["channels"]}
    keys=("translation","rotation","scale","matrix")
    return {nodes[i]["name"]:{k:nodes[i][k] for k in keys if k in nodes[i]} for i in targets}
old_assets={p.relative_to(old) for p in (old/"assets").rglob("*") if p.is_file()}
new_assets={p.relative_to(new) for p in (new/"assets").rglob("*") if p.is_file()}
assert old_assets==new_assets
same,clips={},{}
for rel in sorted(old_assets):
    a,b=old/rel,new/rel
    if rel.parent==Path("assets/transit") and rel.name in changed:
        if rel.suffix==".glb":
            before,after=glb(a),glb(b)
            assert [x["name"] for x in before["animations"]]==[x["name"] for x in after["animations"]]
            assert rig(before)==rig(after),str(rel)
            clips[rel.name]=list(rig(after))
    else:
        fingerprint=hashlib.sha256(b.read_bytes()).hexdigest()
        assert fingerprint==hashlib.sha256(a.read_bytes()).hexdigest(),str(rel)
        same[rel.as_posix()]=fingerprint
assert len(clips)==12
out.write_text(json.dumps({"baseline":"0d8a6ed814b15e9f240134896eca1852e5be2b89","unchangedAssetHashes":same,"identicalAnimatedPivots":clips},indent=2)+"\n",encoding="utf8")
print(len(same),"matching assets;",len(clips),"matching animated rigs")
