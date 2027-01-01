"""Check projected AO at physical anchors on master + runtime packets."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image

here=Path(__file__).resolve().parent
existing=here/'terminal.png'
digest=sha256(existing.read_bytes()).hexdigest()
assert digest=='bce963660e20d2b0fd6a1679e8d3a86900b4e100e2437cb5f010aacf3857ee76'

def check(img):
    n=img.width
    assert img.height==n and img.mode=='RGB'
    locations=set()
    def pixel(chart,x,z):
        locations.add((chart,x,z))
        if chart==2:
            u=(x-22)/24;v=.75+(z+78)/44*.25
        else:
            u=(x+36)/96;v=(z+36)/40*.375+chart*.375
        return img.getpixel((int(n*u),int(n*v)))
    def ao(*args):
        return pixel(*args)[1]
    assert ao(0,19,-25.7)<125<220<ao(0,19,-23.9)
    assert ao(0,38.5,-23.9)<18 and ao(0,42,-32.44)<18
    assert ao(0,40.065,-32.44)<70
    assert min(ao(0,x,-32.44) for x in (40.72,43.28))>125
    assert ao(1,-23.5,-3.53)<130<210<ao(1,6.7,-7)
    assert ao(1,-3,-12.65)<18
    assert ao(2,39.6,-44)<100<215<min(ao(2,42,-44),ao(2,34,-63.5),ao(2,25.7,-74))
    assert pixel(0,42,-28)[0]>pixel(0,42,-32.44)[0]+65
    assert abs(pixel(0,19,-25.7)[2]-pixel(0,19,-25.7)[0])>25
    print(n,'OK: two levels,',len(locations),'locations, 3 independent channels')

with Image.open(existing) as source:
    check(source)
    for mode in ['full','lite']:
        header,data=(here.parent/(mode+'.bin')).read_bytes().split(b'\n',1)
        meta=json.loads(header)['light']
        blob=data[meta['offset']:meta['offset']+meta['bytes']]
        assert meta['original']==digest and meta['hash']==sha256(blob).hexdigest()
        with Image.open(BytesIO(blob)) as img:
            check(img)
            if mode=='full':
                assert source.tobytes()==img.tobytes()
if len(sys.argv)>1:
    h='af340cc3f68aa757d06a76080041c7ba3a898880'
    lines=subprocess.check_output(['git','-C',sys.argv[1],'show',h+':scripts/bake_room.py']).decode().splitlines()
    local=(here/'cycles_room.py').read_text('utf8')
    for first,end in [(48,57),(63,104),(106,110),(150,169)]:
        assert '\n'.join(lines[first-1:end]) in local,first
    print('Direct Cycles excerpts verified',h)
