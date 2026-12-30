from pathlib import Path
import json,numpy as np,base64
D=np.load('dem/raw.npy')
def blur(d,axis):
 a=np.swapaxes(d,0,axis)
 p=np.pad(a,((2,2),(0,0)),mode='edge')
 return np.swapaxes((p[:-4]+p[4:]+(p[1:-3]+p[3:-1])*4+a*6)/16,0,axis)
H=D.copy()
for _ in range(3): H=blur(blur(H,0),1)
Z,X=np.ogrid[-3850:22801:10,-7150:5601:10]
pads=[]
def pad(x,z,a,w,d,fade,plane=False):
 global H
 u=(X-x)*np.cos(a)+(Z-z)*np.sin(a);v=(Z-z)*np.cos(a)-(X-x)*np.sin(a)
 r=np.hypot(np.maximum(abs(u)-w,0),np.maximum(abs(v)-d,0));k=np.clip(r/fade,0,1);k=k*k*(3-2*k)
 ok=r==0;t=float(np.median(D[ok]))
 if plane:
  bs=(abs(u)<1200)&(abs(v+175)<50)
  slope,t=np.polyfit(u[bs],D[bs],1);t=t+slope*u
 H=k*H+(1-k)*t
 pads.append([x,z,a,w,d,fade,float(np.median(D[ok])),float(np.median(H[ok]))])
for p in [(165,215,.555,174,92,100),(-2899,-986,-.096,93,42,90),(-6066,-427,-.097,73,36,75),(4537,752,.652,96,44,90),(-95,3525,-.096,177,193,100),(-36,3174,-.096,27,24,32),(175,3046,-.083,27,30,34),(-3097,-1060,-.097,91,62,75),(3470,209,-.092,126,116,95),(1024+175*.936,20860-175*.353,1.2104,1420,400,200,True),(1024,20860,1.2104,167,135,120)]:pad(*p)
A=np.rint(H*50).astype(np.int16);delta=np.diff(A,axis=1).flatten();e=np.nonzero(abs(delta)>127)[0]
out=dict(x=-7150,z=-3850,nx=A.shape[1],nz=A.shape[0],unit=.02,step=10,first=A[:,0].tolist(),d=base64.b64encode(delta.astype(np.int8).tobytes()).decode(),extra=list(zip(e.tolist(),delta[e].tolist())))
Path('src/dem.json').write_text(json.dumps(out,separators=(',',':')))
np.save('dem/sm.npy',A*.02)
report=dict(pads=pads,rawRange=[float(D.min()),float(D.max())],errors=np.percentile(abs(D-H),[50,90,95,99,100]).tolist())
Path('dem/levels.json').write_text(json.dumps(report));print(len(e),report)
