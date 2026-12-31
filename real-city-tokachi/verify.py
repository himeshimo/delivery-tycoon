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

html=root/'REAL-CITY-TOKACHI-0.1.8-R.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='6c6bdb6ab99cad19f46f06b2cb756982d64225e2c1618e588109726870d3f905':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
