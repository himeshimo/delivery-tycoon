"""ROAD sources from the shared Studio edition, without badge/photo libraries."""
from pathlib import Path
from hashlib import sha256
from base64 import b64encode
import sys

ROOT=Path(__file__).resolve().parent
NAMES='instruments kit cabin pcx van gyro-cockpit gyro vehicles'.split()
SCRIPTS=ROOT/'studio'
RECORD=ROOT/'SOURCES.sha256'

def text(data):
    return '\n'.join(x.rstrip() for x in data.decode('utf-8-sig').splitlines()).strip()+'\n'

def admit(src):
    known={k:v for v,k in (line.split('  ',1) for line in (src/'SHA256.txt').read_text('utf-8-sig').splitlines())}
    lines=[]
    SCRIPTS.mkdir(exist_ok=True)
    for name in NAMES:
        f=name+'.js'
        raw=(src/f).read_bytes()
        assert sha256(raw).hexdigest()==known[f],f
        output=text(raw).encode()
        lines.append(known[f]+' '+sha256(output).hexdigest()+' '+f)
        (SCRIPTS/f).write_bytes(output)
    RECORD.write_bytes(('\n'.join(lines)+'\n').encode())

def road_factory(with_lod=True):
    table={f:h for _,h,f in (r.split() for r in RECORD.read_text('utf8').splitlines())}
    code=[]
    for name in NAMES:
        f=name+'.js'
        d=text((SCRIPTS/f).read_bytes()).encode()
        if sha256(d).hexdigest()!=table[f]:raise ValueError('VS ROAD source '+f)
        code.append(d.decode())
    # Keep Studio's optional attachments and globals local. No manufacturer
    # artwork, image or registration number from the review set is embedded.
    lod={}
    if with_lod:
        for line in (ROOT/'LOD.sha256').read_text('ascii').splitlines():
            checksum,f=line.split()
            blob=(ROOT/f).read_bytes()
            if sha256(blob).hexdigest()!=checksum:raise ValueError('ROAD proxy '+f)
            lod[Path(f).stem]=b64encode(blob).decode('ascii')
        if set(lod)!={'van','pcx','gyro'}:raise ValueError('ROAD proxy list')
    return "const RoadLOD="+repr(lod)+";\n"+"""const RoadFactory=(()=>{
const window={fitPlate(){},pcxBadges:()=>()=>new THREE.Group()};
"""+'\n'.join(code)+"""
const {makeCluster,makeKit}=window;
return window.VehicleLibrary
})();"""

if __name__=='__main__':
    if len(sys.argv)>1:admit(Path(sys.argv[1]))
    print(len(road_factory().encode()),'bytes of ROAD factories')
