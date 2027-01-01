"""Assemble a local, personal-only 0.3.1 preview from a completed fused build."""
import hashlib
from pathlib import Path
import re
import shutil
from tempfile import TemporaryDirectory
import zipfile

BASE = Path(__file__).resolve().parent
WORK = BASE.parent / 'work' / 'native031'
FUSED = WORK / 'fused'
LABEL = 'REAL-CITY-0.3.1'
ZIP_NAME = LABEL + '-personal.zip'
MANIFEST = 'SHA256SUMS.txt'
MAC = 'Start-Mac.command'
WIN = 'Start-Windows.bat'
SONGS = {'train-nambu-v0.2.2.mp3', 'train-yokosuka-v1.0.0.mp3'}


def require(test, message):
    if not test:
        raise ValueError(message)


def scan():
    """Check the build before copying. No files are pulled from the reference tree."""
    files = []
    for f in FUSED.rglob('*'):
        require(not f.is_symlink() and not getattr(f, 'is_junction', lambda: False)(), f)
        if f.is_dir():
            continue
        name = f.relative_to(FUSED).as_posix()
        require(f.is_file() and not any(p.startswith('.') for p in Path(name).parts), name)
        require(f.name.lower() not in SONGS, name)
        if f.suffix.lower() in {'.mp3', '.mid', '.wav', '.m4a', '.ogg', '.flac'}:
            require(name in {'app/sounds/ic-touch.mp3', 'app/sounds/ic-touch.mid'}, name)
        files.append(name)
    for name in ('index.html', 'city.css', 'vendor/LICENSE.txt', 'vendor/three.module.js',
                 'app/ground.js', 'app/walker.js', 'app/solid.js', 'app/sound.js',
                 'models/ningen-web.vrm', 'app/sounds/ic-touch.mp3', 'e233-nambu-6cars.glb'):
        require(name in files, 'Required file missing: ' + name)
    html = (FUSED / 'index.html').read_text('utf8')
    require('id="licenses"' in html and 'id="city"' in html, 'Missing credits or REAL CITY shell')
    main = (FUSED / 'app/main.js').read_text('utf8')
    require('await startWalk()' in main and "rcVisit('station',true)" in main, 'Walking start missing')
    sound = (FUSED / 'app/sound.js').read_text('utf8')
    require('const MELODIES = { odakyu:null, keikyu:null, nambu:null, yokosuka:null };' in sound
            and not any(song in sound for song in SONGS), 'Unverified music settings')
    return sorted(files)


def ledger(root):
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(root.rglob('*')) if p.is_file() and p != root / MANIFEST}


def make_preview(root):
    files = scan()
    for name in files:
        target = root / 'city' / name
        target.parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(FUSED / name, target)
    shutil.copyfile(BASE / 'serve.py', root / 'serve.py')
    # Windows scripts use ASCII with CRLF. The shell script must keep LF and its shebang.
    for name in [WIN, MAC, 'README.txt', 'CREDITS.txt']:
        text = (BASE / name).read_text('utf-8-sig')
        if name == WIN:
            text = text.replace('\n', '\r\n')
        if name == 'CREDITS.txt':
            text += '\n' + (FUSED / 'vendor/LICENSE.txt').read_text('utf8')
        (root / name).write_bytes(text.encode('utf-8-sig' if name.endswith('.txt') else 'utf8'))
    (root / MAC).chmod(0o755)
    # Relative links in the source ledger refer to the developer checkout.
    sources = (BASE / 'SOURCES.md').read_text('utf-8-sig')
    def link(m):
        rel = (BASE / m.group(2)).resolve().relative_to(BASE.parent).as_posix()
        return m.group(1) + '（開発ツリー ' + chr(96) + rel + chr(96) + '）'
    sources = re.sub(r'\[([^\]]+)\]\(((?!https?://)[^)]+)\)', link, sources)
    (root / 'SOURCES.md').write_bytes(sources.encode('utf8'))
    hashes = ledger(root)
    (root / MANIFEST).write_bytes(''.join(f'{v}  {k}\n' for k, v in hashes.items()).encode('utf8'))
    print('Verified input: no departure MP3s, city files:', len(files), flush=True)
    return hashes


def archive(root, target, hashes):
    prefix = root.name + '/'
    with zipfile.ZipFile(target, 'w') as z:
        for name in sorted([*hashes, MANIFEST]):
            f = root / name
            item = zipfile.ZipInfo(prefix + name, (2026, 1, 1, 0, 0, 0))
            item.create_system = 3
            item.external_attr = (0o100755 if name == MAC else 0o100644) << 16
            codec = zipfile.ZIP_STORED if f.suffix in {'.webp', '.jpg', '.png', '.mp3'} else zipfile.ZIP_DEFLATED
            z.writestr(item, f.read_bytes(), compress_type=codec, compresslevel=3)
    with zipfile.ZipFile(target) as z:
        names = {prefix + name for name in [*hashes, MANIFEST]}
        require(len(z.infolist()) == len(names) and set(z.namelist()) == names, 'ZIP members')
        require((z.getinfo(prefix + MAC).external_attr >> 16) & 0o111, 'Mac script executable flag')
        require(z.read(prefix + MANIFEST) == (root / MANIFEST).read_bytes(), 'ZIP ledger')
        # Reading each member in full also validates its ZIP CRC.
        for name, expected in hashes.items():
            require(hashlib.sha256(z.read(prefix + name)).hexdigest() == expected, 'ZIP hash: ' + name)
    print('ZIP verified:', len(names), 'entries,', target.stat().st_size, 'bytes', flush=True)


def package(destination=WORK):
    destination.mkdir(parents=True, exist_ok=True)
    final, output = destination / LABEL, destination / ZIP_NAME
    with TemporaryDirectory(prefix='pack-', dir=destination) as tmp:
        root, zipped = Path(tmp) / LABEL, Path(tmp) / ZIP_NAME
        hashes = make_preview(root)
        archive(root, zipped, hashes)
        digest = hashlib.sha256(zipped.read_bytes()).hexdigest()
        if final.exists() or output.exists():
            # Preserve earlier local previews on rebuild, including user changes.
            previous = destination / ('previous-' + Path(tmp).name)
            previous.mkdir()
            for item in (final, output, destination / (ZIP_NAME + '.sha256')):
                if item.exists():
                    item.rename(previous / item.name)
            print('Previous preview retained:', previous)
        root.rename(final)
        zipped.rename(output)
        (destination / (ZIP_NAME + '.sha256')).write_bytes(f'{digest}  {ZIP_NAME}\n'.encode('ascii'))
    print(output, digest)


if __name__ == '__main__':
    package()
