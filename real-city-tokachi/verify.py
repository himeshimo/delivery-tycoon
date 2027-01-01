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
if hashlib.sha256(html.read_bytes()).hexdigest()!='4ce57a987898ea7a89f489f5f621da6c4b73fab02aac83054edd551bb5e6fe86':
    raise SystemExit('Release HTML mismatch')
print('Release HTML verified')
