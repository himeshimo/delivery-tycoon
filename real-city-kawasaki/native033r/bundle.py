"""Pack a measured private R build only. Keep prior releases and their license notices."""
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location
import hashlib
import json
import re
import zipfile
from build import HERE, W, D, ORIG

LABEL = 'REAL-CITY-0.3.3-R'
WORK = W
ARCHIVE = LABEL + '-personal.zip'
# Existing inputs are reviewed per file. A later assembly adding other files needs review.
CHANGED = {'index.html', 'vendor/three.module.js'} | {
    'app/'+name+'.js' for name in ('cars', 'ground', 'main', 'overpasses', 'rooms',
                                  'route', 'scenery', 'shops', 'visibility')
} | {'app/perf-cache.mjs'} | {
    'app/data/'+name for name in ('grades.bin', 'network.bin', 'overpasses.json',
                                  'roads.json', 'traffic.json')
}
ADDED = {'app/headway.mjs', 'app/opt.mjs', 'app/packed.mjs', 'app/data/field.bin'}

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
    require('0.3.3-R' in (D/'index.html').read_text('utf8'), 'Wrong trial release')
    for flag in ('堰交差点・陸橋方面','堰交差点・南東側から'):
        require(flag in app, 'Missing trial destination '+flag)
    print('0.3.3 compared', len(changed), 'changed', len(files-old), 'added', flush=True)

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
            s = s.replace('0.3.3', '0.3.3-R', 1)
            s += '\n0.3.3-R　堰の交差点と勾配、路面の事前出力、描画処理を更新。詳細はSOURCES.md。\n'
        else:
            s = s.replace('0.3.3', '0.3.3-R')
        if name == 'README.txt':
            heading = '■ 0.3.3-R の試遊地点'
            require(s.count(heading)==1 and 'Mac 実機は未検証' in s, 'Check README version and scope')
            s = s.replace(heading, heading+'''
  受入確認用の暫定版です。性能と道路の整合性を引き続き検証しています。
  開始地点メニューで「堰交差点・陸橋方面」または「堰交差点・南東側から」を選び、
  5 で運転席へ切り替えます。W で加速、A・D で操舵、Space でブレーキを掛けます。
  路面と橋のつながり、交差点の横断歩道と停止線を両方向から確認できます。
  車線・勾配・支柱・信号などには推定を含みます。現地の交通案内には使えません。

■ 登戸の試遊地点''')
        (pack.BASE/name).write_text(s, encoding='utf8', newline='\n')
    # Reuse the validated allowlist for audio, safety checks, UTF-8 notices,
    # Mac executable flag and the old-preview preservation routine.
    pack.package(WORK)
    result = verify(WORK)
    (WORK/'package-check.json').write_text(json.dumps(result, indent=2)+'\n', encoding='utf8', newline='\n')
    return result

if __name__ == '__main__':
    make()
