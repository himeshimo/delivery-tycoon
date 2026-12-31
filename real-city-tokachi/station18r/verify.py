"""Verify exact Nambu lines supplied by a local authorized source checkout."""
from pathlib import Path
import hashlib
import subprocess
import sys

if len(sys.argv) != 2:
    raise SystemExit('usage: python station18r/verify.py path/to/nambu-simulator')

commit = 'f55cace443171e3b6fa390d719c99397c9f08187'
# Resolve by the complete upstream object, not the current source worktree.
source = Path(__file__).resolve().parents[1] / 'src'
lift = (source / 'lift18r/main.js').read_text(encoding='utf8')
move = (source / 'mobility17/motion.js').read_text(encoding='utf8')
for name, target, spans in [
    ('escalators', lift, [(1,4),(8,14),(17,124),(125,134),(136,174),(175,227)]),
    ('scenery', lift, [(52,58),(103,112),(251,269)]),
    ('blocks', lift, [(65,66)]),
    ('stations', lift, [(61,61)]),
    ('roomlight', lift, [(10,10)]),
    ('walker', move, [(96,112),(114,117),(119,125),(249,255),(264,284)]),
    ('solid', move, [(4,165)]),
]:
    raw = subprocess.check_output(['git','-C',sys.argv[1],'show',commit+':app/'+name+'.js'])
    lines = raw.decode('utf8').splitlines()
    for a,b in spans:
        if b > len(lines) or '\n'.join(lines[a-1:b]).replace('export ','') not in target:
            raise ValueError((name,a,b))
    print(name,hashlib.sha256(raw).hexdigest(),sum(b-a+1 for a,b in spans),len(lines))
print('PASS')
