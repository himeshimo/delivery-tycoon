"""Pack a private R2 trial only. Keep prior releases and their license notices."""
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location
import hashlib
import json
import re
import zipfile
from base import HERE, W, D, BASE as ORIG

LABEL = 'REAL-CITY-0.3.3-R2'
WORK = W
ARCHIVE = LABEL + '-personal.zip'
# Existing inputs are reviewed per file. A later assembly adding other files needs review.
CHANGED = {'index.html'} | {
    'app/'+v+'.js' for v in ('ground','cars','main','overpasses','route')
} | {'app/data/'+v for v in ('field.bin','grades.bin','network.bin','overpasses.json','roads.json','traffic.json')}
ADDED = {'app/paint-r2.mjs','app/nobo-route.mjs','app/data/ink.bin'}

def require(test, message):
    if not test:
        raise ValueError(message)

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def check():
    require(D.resolve() != ORIG.resolve() and D.is_dir() and ORIG.is_dir(), 'Missing independent copy')
    old = {p.relative_to(ORIG).as_posix() for p in ORIG.rglob('*') if p.is_file()}
    files = {p.relative_to(D).as_posix() for p in D.rglob('*') if p.is_file()}
    require(not old-files, ('Removed', sorted(old-files)))
    require(files-old == ADDED, ('Check added files', sorted((files-old)^ADDED)))
    changed = {n for n in old if digest(D/n) != digest(ORIG/n)}
    require(changed == CHANGED, ('Check modifications', sorted(changed^CHANGED)))
    declared = set(json.loads((WORK/'fused.json').read_text('utf8')))
    require(declared == changed|ADDED, 'Run build.py on the release input first')
    require('app/logos/mybasket.png' not in files, 'Official source image')
    require(len([n for n in files if re.fullmatch(r'app/data/rooms/rc-[^/]+\.bin', n)]) == 12, 'Indoor meshes')
    require('The MIT License' in (D/'vendor/LICENSE.txt').read_text('utf8'), 'Three.js notice')
    for lang in ('jp', 'kr', 'sc'):
        notice = (D/'fonts'/(lang+'-OFL.txt')).read_text('utf-8-sig')
        require('SIL Open Font License' in notice, lang+' license')
    app = (D/'app/main.js').read_text('utf8')
    require('0.3.3-R2' in (D/'index.html').read_text('utf8'), 'Wrong trial release')
    for flag in ('登戸交差点・南西へ','登戸陸橋・側方道路','多摩水道橋交差点・堤防','堰交差点・陸橋方面','堰交差点・南東側から'):
        require(flag in app, 'Missing trial destination '+flag)
    print('0.3.3-R compared', len(changed), 'changed', len(files-old), 'added', flush=True)

def verify(folder):
    folder = Path(folder)
    root, archive = folder/LABEL, folder/ARCHIVE
    sha = digest(archive)
    require(sha == (folder/(ARCHIVE+'.sha256')).read_text('ascii').split()[0], 'ZIP SHA-256')
    with zipfile.ZipFile(archive) as z:
        rows = (root/'SHA256SUMS.txt').read_text('utf8').splitlines()
        require(len(z.namelist()) == len(rows)+1, 'Member count')
        for row in rows:
            h,n = row.split('  ', 1)
            data = z.read(LABEL+'/'+n)
            require(data == (root/n).read_bytes() and hashlib.sha256(data).hexdigest() == h, n)
            if n.startswith('city/'):
                require(data == (D/n[5:]).read_bytes(), 'Not measured build: '+n)
        require(z.read(LABEL+'/SHA256SUMS.txt') == (root/'SHA256SUMS.txt').read_bytes(), 'Ledger')
        mac = LABEL+'/Start-Mac.command'
        require((z.getinfo(mac).external_attr >> 16) & 0o111, 'Mac mode')
        require(z.read(mac).startswith(b'#!/bin/sh\n') and b'\r' not in z.read(mac), 'Mac shell encoding')
        require(b'\r\n' in z.read(LABEL+'/Start-Windows.bat'), 'Windows script line endings')
        require(b'The MIT License' in z.read(LABEL+'/CREDITS.txt'), 'Missing Three.js text')
    print(archive.name, len(rows), archive.stat().st_size, sha)
    return dict(files=len(rows), bytes=archive.stat().st_size, sha256=sha)

def notes():
    def local(m):
        rel = (HERE/m[2]).resolve().relative_to(HERE.parent)
        return m[1]+'（開発ツリー '+rel.as_posix()+'）'
    return re.sub(r'\[([^\]]+)\]\(((?!https?://)[^)]+)\)', local, (HERE/'SOURCES.md').read_text('utf8'))

def make():
    check()
    spec = spec_from_file_location('kawasaki_package', HERE.parent/'native031/package.py')
    pack = module_from_spec(spec)
    spec.loader.exec_module(pack)
    pack.BASE = WORK/'kit'
    pack.FUSED, pack.LABEL, pack.ZIP_NAME = D, LABEL, ARCHIVE
    pack.BASE.mkdir(exist_ok=True)
    for name in ('serve.py', pack.WIN, pack.MAC, 'README.txt', 'SOURCES.md', 'CREDITS.txt'):
        s = (ORIG.parent/'kit'/name).read_text('utf-8-sig')
        if name == 'SOURCES.md':
            s = notes()+'\n---\n\n'+s
        elif name == 'CREDITS.txt':
            s = s.replace('0.3.3-R', '0.3.3-R2', 1)
            s += '\n0.3.3-R2　登戸・堰・多摩水道橋で路面、白線と経路を調整。出典と推定はSOURCES.md。\n'
        else:
            s = s.replace('0.3.3-R', '0.3.3-R2')
        if name == 'README.txt':
            heading = '■ 0.3.3-R2 の試遊地点'
            require(s.count(heading)==1 and 'Mac 実機は未検証' in s, 'Check README version and scope')
            s = s.replace(heading, heading+'''
  個人試遊用・ユーザー受入待ち
  開始地点メニューから以下の地点を選びます。
  ・登戸交差点・南西へ　　陸橋を背に交差点へ
  ・登戸陸橋・側方道路　　側道の一時停止から地上区間への合流
  ・多摩水道橋交差点・堤防　　交差点を北西から南東へ
  ・堰交差点・陸橋方面　　東から西、橋へのつなぎ目へ
  5 で運転席へ。W で加速、A・D で左右、Space で制動。
  標示と規制、道路高さには推定を含みます。実際の通行判断には使えません。

■ 旧版からの試遊ガイド''')
        (pack.BASE/name).write_text(s, encoding='utf8', newline='\n')
    # Reuse the validated allowlist for audio, safety checks, UTF-8 notices,
    # Mac executable flag and the old-preview preservation routine.
    pack.package(WORK)
    result = verify(WORK)
    (WORK/'package-check.json').write_text(json.dumps(result, indent=2)+'\n', encoding='utf8', newline='\n')
    return result

if __name__ == '__main__':
    make()
