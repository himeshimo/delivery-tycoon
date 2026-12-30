"""Rebuild a self-contained Windows and macOS test copy. Python 3.9+, offline."""
import html,zipfile,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def src(n):return (root/n).read_text(encoding='utf-8-sig')
def inline(m):
 s=src(m[1])
 assert '</script' not in s.lower()
 return '<script>\n'+s+'\n</script>'
out=root.parent/'VEHICLE-STUDIO-0.3-Play.html'
page=src('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+src('style.css')+'</style>')
page=re.sub('<script src="([^"]+)"></script>',inline,page)
notes=src('README-Play.txt')+'\n\n'+src('vendor/LICENSE-three.txt')
page=page.replace('</body>','<template id="credits">'+html.escape(notes)+'</template></body>')
out.write_bytes(page.encode('utf8'))
with zipfile.ZipFile(out.with_suffix('.zip'),'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 z.write(out,out.name)
 z.writestr('README.txt',notes.replace('\n','\r\n').encode('utf-8-sig'))
with zipfile.ZipFile(out.with_suffix('.zip')) as z:
 assert not z.testzip()
 assert z.read(out.name)==out.read_bytes()
print(out.name,out.stat().st_size)
