"""Build an unannotated, north-up survey image for the report. Never used in-game."""
from pathlib import Path
import argparse, json, subprocess, urllib.request, math
from aerial import local, SOURCE, PIXELS
ROOT=Path(__file__).resolve().parents[1]
cache=ROOT/'work'/'east-cache'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--online',action='store_true')
parser.add_argument('--out',type=Path,default=ROOT/'evidence')
args=parser.parse_args()
args.out.mkdir(exist_ok=True,parents=True)
cache.mkdir(exist_ok=True,parents=True)
def load(name,url):
    p=cache/name
    if not p.exists() and args.online:
        with urllib.request.urlopen(url,timeout=60) as r:b=r.read()
        p.write_bytes(b)
    return p
cx,cy,width,height=1020,-77,744,558
lon=139.5685+cx/90596
lat=35.616+cy/110950
col=round((lon+180)/360*PIXELS)
row=round((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*PIXELS)
i,j=col-width//2,row-height//2
west,top=local(i,j)
east,bottom=local(i+width,j+height)
a,b=local(col,row)
rect=[round(x,4) for x in (a,b,east-west,top-bottom)]
print('Coordinates',rect,'seam px',(1024-west)/(east-west)*width,flush=True)
print(f'https://maps.gsi.go.jp/#18/{35.616+b/110950:.7f}/{139.5685+a/90596:.7f}/&base=std&ls=std%7Cnendophoto2019&disp=11')
cmd=['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-n'];layout=[]
tiles=[]
for ty in range(j//256,(j+height-1)//256+1):
    for tx in range(i//256,(i+width-1)//256+1):
        url=f'{SOURCE}/18/{tx}/{ty}.png'
        tile=load(f'air2019-{tx}-{ty}.png',url)
        b=tile.read_bytes()
        assert b[:8]==bytes.fromhex('89504e470d0a1a0a') and b[16:24]==bytes.fromhex('0000010000000100')
        print(url,flush=True)
        cmd+=['-i',str(tile)]
        layout.append(f'{(tx-i//256)*256}_{(ty-j//256)*256}')
        tiles.append((tx//128,ty//128))
filt=f'xstack=inputs={len(layout)}:layout={"|".join(layout)},crop={width}:{height}:{i%256}:{j%256}:exact=1,format=yuvj444p'
subprocess.run(cmd+['-filter_complex',filt,'-frames:v','1','-q:v','1',str(args.out/'shuku-air.jpg')],check=True)
meta=ROOT/'tools'/'shuku-air.json' if args.out==ROOT/'evidence' else args.out/'shuku-air.json'
with meta.open('x',encoding='utf8') as f:json.dump(rect,f)
for tx,ty in sorted(set(tiles)):
    url=f'https://maps.gsi.go.jp/xyz/seamlessphoto_spec/11/{tx}/{ty}.geojson'
    p=load(f'air-spec-{tx}-{ty}.geojson',url)
    d=json.loads(p.read_bytes())
    print(url,len(d['features']),str(d['features'][0]['properties'])[:230])
