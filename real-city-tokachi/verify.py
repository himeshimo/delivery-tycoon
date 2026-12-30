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

html=root/'REAL-CITY-TOKACHI-0.1.4.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='586565d1d2957f48ee97c3914bfd6bef4be4b09d44f33d347a6f6725f1a2db51':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
