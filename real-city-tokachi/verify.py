from pathlib import Path
import hashlib
root=Path(__file__).resolve().parent
rows=(root/'MANIFEST.sha256').read_text('utf8').splitlines()
for line in rows:
    expected,path=line.split('  ',1)
    f=(root/path).resolve()
    if not f.is_relative_to(root) or not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest()!=expected:
        raise SystemExit("Missing or different: "+path)
print("Verified",len(rows),"files")

html=root/'REAL-CITY-TOKACHI-0.1.2.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='e20b9325289a9efd7847c4606555f71dabda193479363528cb2b2a6e17c3611c':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
