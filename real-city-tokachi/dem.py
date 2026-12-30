from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import math,urllib.request,json,numpy as np,base64,time,sys
from PIL import Image
# Kawasaki 0.2.2 tools/elevation.js coordinate convention adapted to Tokachi.
Path('dem').mkdir(exist_ok=True)
X=np.arange(-7150,5610,10);Z=np.arange(-3850,22810,10)
def uv(n):
 return (180+143.2+X/81650)/360*(256<<n)-.5,(1-np.arcsinh(np.tan(np.radians(42.92-Z/111094)))/math.pi)*(128<<n)-.5
def fetch(arg):
 kind,n,i,j=arg
 url=f'https://cyberjapandata.gsi.go.jp/xyz/{kind}/{n}/{i}/{j}.png'
 file=Path('dem')/f'{kind}_{i}_{j}.png'
 if not file.exists():
  for r in range(3):
   try:
    data=urllib.request.urlopen(url,timeout=20).read()
    if data[:4]==b'\x89PNG':file.write_bytes(data);break
   except urllib.error.HTTPError as e:
    if e.code==404:return None
    if r==2:raise
    time.sleep(1)
   except Exception:
    if r==2:raise
    time.sleep(1)
 return file,url,i,j
if 'probe'in sys.argv:
 print(fetch(('dem_png',14,int(uv(14)[0][715]//256),int(uv(14)[1][385]//256))));quit()
records=[]
def process(kind,n,rows,xlo,xhi):
 u,v=uv(n);v=v[:rows];u=u[xlo:xhi];I,J=int(u.min()//256),int(v.min()//256);ii,jj=int((u.max()+1)//256),int((v.max()+1)//256)
 ar=np.full(((jj-J+1)*256,(ii-I+1)*256),np.nan,dtype=np.float32)
 req=[(kind,n,i,j) for i in range(I,ii+1) for j in range(J,jj+1)]
 print(kind,len(req),flush=True)
 with ThreadPoolExecutor(max_workers=4) as exe:
  for rec in exe.map(fetch,req):
   if not rec:continue
   f,url,i,j=rec;a=np.asarray(Image.open(f).convert('RGBA'),np.int32)
   h=(a[:,:,0]<<16)+(a[:,:,1]<<8)+a[:,:,2];k=h==8388608;h[h>8388608]-=16777216;h=h/100;h[k|(a[:,:,3]==0)]=np.nan
   ar[(j-J)*256:(j-J+1)*256,(i-I)*256:(i-I+1)*256]=h
   records.append([url,f.stat().st_size])
 u-=I*256;v-=J*256
 i=np.floor(u).astype(int);j=np.floor(v).astype(int)[:,None];a=u-i;b=v[:,None]-j
 return (ar[j,i]*(1-a)+ar[j,i+1]*a)*(1-b)+(ar[j+1,i]*(1-a)+ar[j+1,i+1]*a)*b
D=process('dem_png',14,len(Z),0,len(X));print('10B missing',np.isnan(D).sum(),flush=True)
count=0
for lo,hi,top,btm in [(300,1135,0,820),(710,983,0,0)]:
 if not btm:continue
 A=process('dem5a_png',15,btm,lo,hi);ok=np.isfinite(A);D[top:btm,lo:hi][ok]=A[ok];count+=int(ok.sum())
if not np.isfinite(D).all():raise ValueError('missing')
np.save('dem/raw.npy',D)
Path('dem/meta.json').write_text(json.dumps(dict(records=records,dem5a=count,dem10b=D.size-count)),encoding='utf8')
print('DEM',D.shape,np.min(D),np.max(D),count,len(records))
