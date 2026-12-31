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

html=root/'REAL-CITY-TOKACHI-0.1.6-open.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='87f3b0918b31e679f2e586f8801ae3152f7c0287554d3a9379a4f83e3f6e6cc0':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
