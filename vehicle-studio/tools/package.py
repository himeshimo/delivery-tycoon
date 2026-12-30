"""Check and package the desktop deliverables. Only project files are included."""
import hashlib, json, re, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
name='VEHICLE-STUDIO-0.3'
assert root.name==name
def read(n):return json.loads((root/'evidence'/(n+'.json')).read_text(encoding='utf8'))
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def out(suffix):return root.parent/(name+suffix)
def collect():
 for f in sorted(root.rglob('*')):
  if not f.is_file() or f.is_symlink() or any(p in ('node_modules','.git','__pycache__') or p.startswith('.') for p in f.relative_to(root).parts):continue
  if f.suffix.lower() not in ('.html','.bat','.txt','.js','.md','.cjs','.py','.jpg','.json','.css','.glb','.blend','.png'):continue
  assert not re.search(rb'(?i)(?:[a-z]:[\\/]+Users[\\/]|/Users/)[a-z0-9_-]{2,}[\\/]',f.read_bytes()) or f.suffix=='.blend',f
  if f.parent.name=='textures' and f.name not in used:continue
  yield f
used={Path(m[k]).name for f in (root/'assets').glob('*.json') for m in json.loads(f.read_text(encoding='utf8'))['materials'] for k in ('map','normalMap') if m.get(k)}
files=list(collect())
records=[f for f in files if f.name!='MANIFEST-SHA256.txt']
manifest=root/'MANIFEST-SHA256.txt'
manifest.write_text(''.join(digest(f)+'  '+f.relative_to(root).as_posix()+'\n' for f in records),encoding='utf8')
files=records+[manifest]
assert len(read('screens')['checks'])==57 and len(read('bench')['speeds'])==18
for n in ['screens','bench','lap']:
 d=read(n)
 assert not d.get('failure') and not d['errors'] and not d['network']
assert all(r['wrap'] and r['manualBrakeRelease'] for r in read('lap')['laps'])
assert len(read('roundtrip'))==6 and len(read('meshes'))==10
assert len(read('lap')['laps'])==3 and len(read('blender'))==4
assert len(read('switch')['rows'])==27 and len(read('gyro')['checks'])>=30
assert not read('gyro')['errors'] and not read('gyro')['external']
for row in read('gyro')['geometry']:
 assert row['maxContact']<1.5 and len(row['grid'])==81
for row in read('stitch-glb')['results']:
 assert digest(root/'assets'/(row['name']+'.glb'))==row['sha256']
 assert row['differentRGB']==row['differentUV']==row['standaloneThreads']==0
for m in read('meshes'):
 f=root/'assets'/m['name']
 assert not m['missing'] and not m['numErrors'] and not m['numWarnings']
 assert f.with_suffix('.glb').stat().st_size==m['bytes']
 for a in json.loads(f.with_suffix('.json').read_text(encoding='utf8'))['materials']:
  for k in ['map','normalMap']:
   if a.get(k):assert (f.parent/a[k]).is_file(),a[k]
for m in read('blender'):assert m['reopened'] and (root/'assets'/(m['asset']+'.blend')).exists()
for f,h in read('city-test')['modelSources'].items():assert digest(root/f)==h,f
for record in ('city-test',):
 d=read(record)
 assert d['originalUnchanged'] and d['sha256']==read('city-test')['sha256'] and len(d['samples'])==10
 assert d['modelSources']==read('city-test')['modelSources']
assert out('-City.mp4').stat().st_size==read('drive')['bytes'] and read('drive')['unique']>800
assert out('-Swing.mp4').stat().st_size==read('video')['size'] and read('video')['kept']>1500
for f in [root/'docs/report.html',root/'evidence/gyro-sheet.jpg',root/'evidence/pcx-sheet.jpg',root/'evidence/van-sheet.jpg']:assert f in files
with zipfile.ZipFile(out('-Play.zip')) as z:
 assert not z.testzip() and z.read(out('-Play.html').name)==out('-Play.html').read_bytes()
def pack(suffix,selection):
 path=out(suffix)
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
  for f in selection:z.write(f,name+'/'+f.relative_to(root).as_posix())
 with zipfile.ZipFile(path) as z:
  assert not z.testzip() and len(z.namelist())==len(selection)
  for f in selection:assert z.read(name+'/'+f.relative_to(root).as_posix())==f.read_bytes()
 print(path.name,len(selection),path.stat().st_size)
pack('-Windows-Mac.zip',files)
pack('-Views.zip',[f for f in files if (f.parent.name=='evidence' and f.suffix=='.jpg' and f.stem.startswith(('pcx-','van-','gyro-','studio','city-','stitch-'))) or f.name in ('README-Play.txt','LICENSE-three.txt','licenses.md','pcx.md','gyro.md','gyro-cockpit.md')])
suffixes=['-Play.html','-Play.zip','-Windows-Mac.zip','-Views.zip','-Swing.mp4','-City.mp4']
checks=[out(s) for s in suffixes]+[f for f in files if f.suffix in ('.glb','.blend')]
out('-SHA256.txt').write_text(''.join(digest(f)+'  '+f.relative_to(root.parent).as_posix()+'\n' for f in checks),encoding='utf8')

