"""Build-time R3 receiver. No Blender or imaging dependency on the play machine."""
from pathlib import Path
import json, hashlib, base64
from .form.glb import packet
root=Path(__file__).resolve().parent

def collect():
    files={}
    originals={k:hashlib.sha256((root/p).read_bytes()).hexdigest() for k,p in dict(
        base='surface/base.png',normal='surface/normal.png',orm='surface/orm.png',
        cavity='form/cavity.png',light='light/terminal.png').items()}
    for mode in ('full','lite'):
        bundle=(root/(mode+'.bin')).read_bytes()
        index,raw=bundle.split(b'\n',1)
        files[mode]={}
        assert set(json.loads(index))==set(originals)
        for name,spec in json.loads(index).items():
            assert originals[name]==spec['original'],'stale bake: '+mode+' '+name
            start=spec['offset']
            blob=raw[start:start+spec['bytes']]
            assert blob[:4]==b'RIFF' and blob[8:12]==b'WEBP'
            assert hashlib.sha256(blob).hexdigest()==spec['hash'],name
            files[mode][name]={**spec,'webp':base64.b64encode(blob).decode('ascii')}
    return {'maps':files,'uv':packet()}
