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

html=root/'REAL-CITY-TOKACHI-0.1.9-R.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='ea026d16f449ac162e3155c237c84120694c51ec000a7056620faddc76748eb2':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
