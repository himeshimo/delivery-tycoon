"""Offline release audit. Optionally compare original local source trees as well."""
from pathlib import Path
from hashlib import sha256
import json
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SRC = ROOT / 'src'
baseline = json.loads((HERE/'source.json').read_bytes())


def require(condition, label):
    if not condition:
        raise ValueError(label)


def block(file, first, last):
    rows = file.read_text('utf8').splitlines()
    return '\n'.join(x.strip() for x in rows[first-1:last])


def audit(origin=None):
    # 0.2.0 slopes the last PBB span down to the Studio 737 L1 sill.
    # R2-Gate3 widens the threshold for two lanes and requires a verified crossing.
    # Retain both previous hashes in source.json for auditing older packages.
    updated={
        'air18/pier.js':'c2ef0c07ea186d2a3b50e0c2093db84090ff426888ef1bd4c3ea47f33a7122d2',
        'air18/link.js':'e7ee94a14e080d5e774609e45613dad4da0be7772957061b1a917c601903fc38',
    }
    for f, key in baseline['protected'].items():
        require(sha256((SRC/f).read_bytes()).hexdigest() == updated.get(f,key), f)
    bake = (SRC/'signals19/signal-shade.bin').read_bytes()
    require(len(bake)==10212+16236 and sha256(bake).hexdigest()==baseline['bake'], 'shade')
    lines=0
    for entry in baseline['code']:
        code=block(SRC/entry['target'],1,100000)
        for i,j,digest in entry['extracts']:
            n=j-i+1
            if origin:
                excerpt=block(origin[entry['project']]/entry['source'],i,j)
                require(sha256(excerpt.encode()).hexdigest()==digest and excerpt in code,entry)
            else:
                local=code.splitlines()
                require(any(sha256('\n'.join(local[k:k+n]).encode()).hexdigest()==digest
                            for k in range(len(local)-n+1)),entry)
            lines+=n
    if origin:
        require(bake==(origin['nambu']/'data/signal-shade.bin').read_bytes(),'Nambu vertex order')
    print('PASS',len(baseline['protected'])-len(updated),'preserved files, two updated door files,',lines,'matched lines,',len(bake),'baked vertices')


if __name__=='__main__':
    if len(sys.argv)==1:
        audit()
    elif len(sys.argv)==3:
        audit(dict(nambu=Path(sys.argv[1]),kawasaki=Path(sys.argv[2])))
    else:
        raise SystemExit('usage: python urban19/audit.py [nambu/app kawasaki/native032r]')
