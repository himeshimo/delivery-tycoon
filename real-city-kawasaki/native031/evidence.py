"""Local proof only. Keep images, video and licensed inputs out of Git."""
from pathlib import Path
import subprocess,shutil, json, os
from build import base,work,read,write
shots=work/'tests'
walk=work/'walk-check'
gallery=work/'comparison'
gallery.mkdir(exist_ok=True)
def movie(*args):
    fonts=Path(os.getenv('WINDIR','.'))/'Fonts'
    cwd=None
    if (fonts/'arialbd.ttf').is_file():
        cwd=fonts
        args=[str(s).replace('drawtext=text=','drawtext=fontfile=arialbd.ttf:text=') for s in args]
    subprocess.run(['ffmpeg','-loglevel','error','-y',*map(str,args),'-an','-c:v','libx264','-threads','3','-crf','18','-preset','fast','-movflags','+faststart','-pix_fmt','yuv420p',str(gallery/'pending.mp4')],check=True,cwd=cwd)
def walkmovie():
    movie('-f','concat','-safe','1','-i',walk/'frames/frames.txt','-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2,fps=24')
    (gallery/'pending.mp4').replace(gallery/'walk.mp4')
def compare():
    inputs=[]
    for name in ['station','road']:
        for port in (8930,8932):
            inputs+=['-framerate','10','-start_number','0','-i',shots/f'{port}-{name}-pan/%d.jpg']
    movie(*inputs,'-filter_complex',
          '[0:v][1:v]hstack=2[a];[2:v][3:v]hstack=2[b];[a][b]concat=n=2:v=1:a=0,scale=1920:540,drawbox=color=white@0.85:x=959:y=0:w=2:h=ih:t=fill,drawtext=text=NAMBU:x=22:y=20:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=8,drawtext=text=REAL CITY 0.3.1:x=982:y=20:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=8')
    (gallery/'pending.mp4').replace(gallery/'comparison.mp4')
    for f in [*walk.glob('*report.json'),*walk.glob('*trace.json'),*shots.glob('893?-*.json'),*shots.glob('repeat-*.json'),base/'results.json']:
        shutil.copyfile(f,gallery/f.name)
    spots=json.loads(read(base/'spots.json'))
    entries=[]
    for k,v in spots.items():
        if not all((shots/f'{p}-{k}.jpg').is_file() for p in [8930,8932]):continue
        for p in (8930,8932):shutil.copyfile(shots/f'{p}-{k}.jpg',gallery/f'{p}-{k}.jpg')
        entries.append((k,v[0]))
    for k in ['arcade','hall','entry','south','north','ride','start','arcade-night','north-night','south-night']:
        clean=shots/f'8932-{k}.jpg'
        shutil.copyfile(clean if clean.exists() else shots/f'8932-play-{k}.jpg', gallery/f'{k}.jpg')
    doc=read(base/'gallery.html').replace('/*PAIRS*/',json.dumps(entries,ensure_ascii=False))
    write(gallery/'index.html',doc)
    shutil.copyfile(base/'SOURCES.md',gallery/'SOURCES.md')
    print('Compared',len(entries),'viewpoints')
if __name__=='__main__':
    if '--walk' in __import__('sys').argv:walkmovie()
    else:compare()
