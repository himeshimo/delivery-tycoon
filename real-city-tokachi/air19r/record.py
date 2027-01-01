"""Record only non-personal, version-bound test results and screenshot hashes."""
import hashlib
import json
import sys
from pathlib import Path

base = Path(__file__).resolve().parents[1]
qa = Path(sys.argv[1])
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
build = digest(base/'REAL-CITY-TOKACHI-0.1.9-R.html')
checks = {}
for path in sorted(qa.glob('*.status')):
    record = json.loads(path.read_bytes())
    assert record == {'sha256':build,'code':0}, path
    checks[path.stem] = {'exitCode':record['code'], 'logHash':digest(path.with_suffix('.log'))}
required = set('models land levels pavement plain cuts roads airport airwalk boarding walk stairs transfer free trips retain signal19 street19 map address home19 shops19 gates bridges rail junctions movement hall station'.split())
assert required <= checks.keys(), sorted(required - checks.keys())
frames = base/'views/airport19r'
pictures = {p.relative_to(base).as_posix():digest(p) for p in sorted(frames.glob('*.jpg'))}
assert len(pictures) == 41, len(pictures)
proof = [base/'perf19r',frames]
measurements = {p.relative_to(base).as_posix():digest(p) for folder in proof for p in sorted(folder.glob('*.json'))}
assert json.loads((base/'perf19r/release.json').read_bytes())['sha256'] == build
res = json.loads((qa/'retention.json').read_bytes())
assert res['sha256'] == build and not res['issues']
models = next(json.loads(row) for row in (qa/'models.log').read_text('utf8').splitlines() if row.startswith('{"initial"'))
summary = dict(sha256=build,tests=checks,measurements=measurements,pictures=pictures,models=models,
               retention=[r['after'] for r in res['passes']])
(base/'evidence/regression19r.json').write_bytes((json.dumps(summary,ensure_ascii=False,indent=2)+'\n').encode())
print('Recorded',build, len(checks),'programs',len(measurements),'measurements',len(pictures),'images')
