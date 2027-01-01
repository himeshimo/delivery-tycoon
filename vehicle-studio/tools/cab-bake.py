"""Bake the four padded UV islands used by the driver's trim. No scene-light input."""
import base64, json, math, struct, zlib
from pathlib import Path
root = Path(__file__).resolve().parents[1]
dst = root / "assets/textures/bus-cab"
dst.mkdir(parents=True, exist_ok=True)
def png(n, pixels):
    def chunk(name,data):
        return struct.pack(">I",len(data))+name+data+struct.pack(">I",zlib.crc32(name+data))
    rows=b"".join(b"\0"+pixels[i:i+3*n] for i in range(0,len(pixels),3*n))
    return b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">2I5B",n,n,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(rows,9))+chunk(b"IEND",b"")
def clamp(a): return min(1,max(0,a))
encoded={}
# 0 cushion, 1 backrest, 2 heel mat, 3 upper dash. Heights are in material relief units.
for lod,n in (("high",256),("lite",128)):
    side=n//2
    pad=side//16
    channels={k:bytearray() for k in ("base","normal","orm")}
    for y in range(n):
        for x in range(n):
            k=2*(y//side)+x//side
            u=clamp((x%side-pad)/(side-2*pad-1))
            v=clamp((y%side-pad)/(side-2*pad-1))
            def height(u,v):
                if k<2:
                    seam=min(abs(u-.15),abs(u-.85))
                    return .006*(1-math.exp(-(seam/.019)**2))+.0014*math.sin(2*math.pi*26*u)*math.cos(2*math.pi*33*v)
                if k==2:return .004*math.cos(2*math.pi*24*u)
                return .0007*math.cos(2*math.pi*(28*u+4*v))*math.sin(2*math.pi*25*v)
            h=height(u,v);step=1/(side-2*pad)
            dx=(height(u+step,v)-height(u-step,v))/(2*step)
            dy=(height(u,v+step)-height(u,v-step))/(2*step)
            z=(1+dx*dx+dy*dy)**-.5
            # Horizon angles in eight tangent directions yield local hemispherical accessibility.
            horizon=0
            for i in range(8):
                a=i*math.pi/4;slopes=[max(0,(height(u+d*math.cos(a),v+d*math.sin(a))-h)/d) for d in (.012,.03,.065)]
                horizon+=math.sin(math.atan(max(slopes)))**2
            ao=1-horizon/8
            stripe=(math.sin(u*118)+math.cos(v*146))*1.8
            colors=[(48,61,74),(46,59,71),(49,53,53),(68,74,77)]
            rgb=colors[k];tone=(h-.004)*520+stripe
            channels["base"].extend(round(min(255,max(0,c+tone))) for c in rgb)
            channels["normal"].extend(round(127.5*(a+1)) for a in (-dx*z,dy*z,z))
            channels["orm"].extend((round(255*ao),round(255*clamp((.88,.87,.91,.64)[k]+h*3)),0))
    for key,data in channels.items():
        payload=png(n,data);name=f"{lod}-{key}"
        (dst/(name+".png")).write_bytes(payload)
        encoded[name]="data:image/png;base64,"+base64.b64encode(payload).decode()
# The file:// viewer loads these copies without cross-origin canvas restrictions.
(root/"transit/cab-textures.js").write_text("window.TransitCabTextureData="+json.dumps(encoded,separators=(",",":"))+";\n",encoding="ascii")
