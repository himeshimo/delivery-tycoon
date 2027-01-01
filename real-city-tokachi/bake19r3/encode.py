"""Encode offline WebP packets from the approved, linear Cycles outputs."""
from pathlib import Path
from PIL import Image
from io import BytesIO
from hashlib import sha256
import json

root=Path(__file__).resolve().parent
assets=dict(base='surface/base.png',normal='surface/normal.png',orm='surface/orm.png',
            cavity='form/cavity.png',light='light/terminal.png')

def build(mode):
    data=bytearray()
    index={}
    for key,name in assets.items():
        source=root/name
        im=Image.open(source).convert('RGB')
        if mode=='lite':
            im=im.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS)
        w,h=im.size
        gpu=0
        while True:
            gpu+=w*h*4
            if w==h==1:break
            w=max(1,w//2);h=max(1,h//2)
        # Avoid chroma subsampling across the unrelated channels in data maps.
        sink=BytesIO()
        lossless=key in ['orm','normal','light']
        im.save(sink,'WEBP',lossless=lossless,quality=70 if lossless else (96 if mode=='full' else 94),method=4)
        raw=sink.getvalue()
        index[key]=dict(offset=len(data),width=im.width,height=im.height,gpu=gpu,bytes=len(raw),
                        original=sha256(source.read_bytes()).hexdigest(),hash=sha256(raw).hexdigest())
        data.extend(raw)
        print(mode,key,im.size,len(raw),gpu,flush=True)
    (root/(mode+'.bin')).write_bytes(json.dumps(index,separators=(',',':')).encode()+b'\n'+data)

if __name__=='__main__':
    for mode in ('full','lite'):build(mode)
