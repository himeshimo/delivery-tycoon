"""Verify source reuse without shipping a duplicate checkout of Kawasaki."""
import hashlib
from pathlib import Path
import sys

module = Path(__file__).resolve().parents[1]
upstream = Path(sys.argv[1])
hashes = {
    'native032/visibility.js': '7ef6f6c020a3f6438cf8cb1a0c3b9603b930eb675bd7305506efafcf6ac64e9b',
    'native032/optimize.py': 'b644a74f53fc4adfecb7b6cefc9d04e3b6b8e02c03721c85cf49bb90d021e6ef',
    'engine/track03.js': '50621f6fa893b78535cf63d9ff81e699ef5fc1e30adb1b72f532048ff5f04ebc',
}
for name, digest in hashes.items():
    if hashlib.sha256((upstream/name).read_text('utf8').encode()).hexdigest() != digest:
        raise ValueError('Expected Kawasaki c1277859f93bf1f19a2891fe637186081f99b604: '+name)

# Compare complete unmodified sections. Renderer names and the shadow
# thresholds for three cascades are adaptations documented in README.md.
source = (upstream/'native032/visibility.js').read_text('utf8')
host = (module/'src/engine17/visibility.js').read_text('utf8')
for left, right in [('const clip=', 'if(obj.morphTexture'),
                    ('const attrs=', '// Independent clocks'),
                    ('const runs=csm.', 'return (time,turn'),
                    ('s.shadow.needsUpdate=due','s.rot.copy(camera.quaternion)')]:
    if source[source.index(left):source.index(right)] not in host:
        raise ValueError('Check '+left)
origin = (upstream/'engine/track03.js').read_text('utf8').splitlines()
batch = (module/'src/geometry.js').read_text('utf8')
for line in (701,706,712,713,718):
    if origin[line-1].strip() not in batch:
        raise ValueError('Check bounds or indices at '+str(line))
print('Kawasaki 0.3.2 originals and imported fragments OK')
