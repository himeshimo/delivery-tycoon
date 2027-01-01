"""Receive the Studio authors' offline model factories and passenger state."""
from hashlib import sha256
from pathlib import Path
import json
from .road.pack import road_factory

root=Path(__file__).resolve().parent/'studio'
def source():
    spec=json.loads((root/'source.json').read_bytes())
    files=['bus-layout','bus-signs','bus-ride','bus','rail','airline-marks','air']
    for key in files:
        name=key+'.js'
        raw=(root/name).read_bytes()
        if sha256(raw).hexdigest()!=spec['code']['transit/'+name]['lf']:
            raise ValueError(name+' changed, review vehicle source')
        yield raw.decode()
    yield road_factory()
