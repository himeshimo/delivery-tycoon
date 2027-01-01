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

html=root/'REAL-CITY-TOKACHI-0.2.0.html'
if hashlib.sha256(html.read_bytes()).hexdigest()!='7c25c94a3c932f7a2ad76219a1b7ae6f428310e74c4435b9fdcf16b60cdc35a5':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
