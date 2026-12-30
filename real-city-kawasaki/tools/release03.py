"""Package only tracked module sources and explicitly named local outputs."""
import hashlib, re, subprocess, sys, zipfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
work = root/'work'/'v03'
dist = root/'work'/'dist'
base = 'REAL-CITY-0.3'
def inline(m):
    fn = (root/'urban'/m.group(1)).resolve()
    assert root in fn.parents
    data = fn.read_text(encoding='utf-8-sig')
    assert '</script' not in data.lower()
    return '<script>\n'+data+'\n</script>'
def library():
    sample = (root/'urban'/'sample.html').read_text('utf8')
    lib = re.sub(r'<script src="([^"]+)"></script>',inline,sample)
    notice = (root/'vendor'/'LICENSE-three.txt').read_text('utf8')
    lib = lib.replace('</main>', '<details><summary>個人試遊・制作検証用　出典と利用条件</summary><p>REAL CITY 川崎　自作モデル・看板。実在商標は各社に帰属。Himeyama氏の南武線シミュレーター（https://github.com/Himeyama/nambu-simulator）人物・樹木・舗装・交通等を許可に基づき改変。外部再配布・公開は未確認。</p><pre style="white-space:pre-wrap">'+notice+'</pre></details></main>')
    (dist/(base+'-Library.html')).write_bytes(lib.encode())
def release():
    files = subprocess.check_output(['git','ls-files','-z','--','.'], cwd=root).decode().rstrip('\0').split('\0')
    assert 'docs/engine03.md' in files and 'urban/library.js' in files
    assert all(not f.startswith(('work/','evidence/','../')) and (root/f).is_file() for f in files)
    with zipfile.ZipFile(dist/(base+'-Windows-Mac.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for f in sorted(files):
            z.write(root/f,base+'/'+f)
        for name in ('Play.html','Library.html'):
            z.write(dist/(base+'-'+name),base+'/'+base+'-'+name)
        for name in ('Report.html','Tour.mp4','Compare.html','Atlas.jpg'):
            p=work/(base+'-'+name)
            z.write(p,base+'/review/'+p.name)
    with zipfile.ZipFile(dist/(base+'-Windows-Mac.zip')) as z:
        assert z.testzip() is None
        print(len(files),'tracked files and',len(z.namelist())-len(files),'local artifacts')
        assert z.read(base+'/'+base+'-Play.html')==(root/(base+'-Play.html')).read_bytes()
    for f in dist.glob(base+'*'):
        print(f.name,f.stat().st_size,hashlib.sha256(f.read_bytes()).hexdigest())
if __name__=='__main__':
    dist.mkdir(exist_ok=True,parents=True)
    library()
    if '--library-only' not in sys.argv:
        release()
