"""Compare approved geography & authored landmarks, then check the camera pairs."""
from pathlib import Path
import hashlib, json, math, sys
root = Path(__file__).resolve().parents[1]
def digest(path):
    data = path.read_bytes()
    if path.suffix in {'.js', '.json', '.txt', '.svg'}:
        data = data.replace(b'\r\n',b'\n')
    return hashlib.sha256(data).hexdigest()
def verify():
    manifest = root / 'verification/fusion/protected.sha256'
    rows = manifest.read_text('utf8').splitlines()
    for row in rows:
        value, name = row.split('  ',1)
        if digest(root / name) != value:
            raise ValueError('Detail 1 protected file changed: ' + name)
    print(len(rows), 'protected files OK')
def compare():
    folder=root/'work/fusion'
    a,b=[json.loads((folder/(v+'.json')).read_text('utf8')) for v in ('before','after')]
    assert a['samples']==b['samples'] and not a['errors'] and not b['errors']
    cameras=[]
    for i,source in a['shots'].items():
        target=b['shots'][i]
        dist=math.dist(source['eye'],target['eye'])
        aim=math.dist(source['sight'],target['sight'])
        cameras.append(dict(index=int(i),eye=target['eye'],sight=target['sight'],fov=target['fov'],night=target['night'],shift=dist,aimError=aim))
        assert dist<.02 and aim<.002 and source['fov']==target['fov'] and source['night']==target['night'], cameras[-1]
    assert len(cameras)==27
    (folder/'pairs.json').write_text(json.dumps(cameras,indent=2)+'\n','utf8')
    assert digest(root/'evidence/detail/paths.json')==digest(root/'verification/detail/paths.json')
    print('27 cameras and passage match')
if __name__=='__main__':
    verify()
    if '--pairs' in sys.argv:
        compare()
