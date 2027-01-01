from pathlib import Path
import json,sys,subprocess,shutil
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
W=ROOT/'work/native033r2'
BASE=ROOT/'work/native033r/fused'
D=W/'fused'
T=W/'tests'
for folder in (W,T,W/'runs'):folder.mkdir(parents=True,exist_ok=True)
def read(f):return f.read_text('utf8')
def write(f,s):f.write_text(s,encoding='utf8',newline='\n')
def once(s,a,b):
    assert s.count(a)==1,a[:70]
    return s.replace(a,b)
def config():sys.path.insert(0,str(ROOT/'work/native033/vendor'))
