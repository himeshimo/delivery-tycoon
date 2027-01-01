"""Pack Cycles' linear irradiance and accessibility fields for airport probes."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from cycles_room import smooth

work=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
side=2048

def size(a,n):
    return np.asarray(Image.fromarray(a.astype('f')).resize((n,n),Image.Resampling.BILINEAR))

def blur(a,radius):
    # PIL's Gaussian blur uses 8-bit input. Keep the contact term independent.
    src=Image.fromarray(np.uint8(np.clip(np.rint(a*255),0,255)))
    return np.asarray(src.filter(ImageFilter.GaussianBlur(radius)),dtype=np.float32)/255

def region(data):
    h,w=data.shape
    rect=np.zeros((3,18))
    rect[:,14:]=[(0,0,w,h*3//8),(0,h*3//8,w,h*3//8),(0,h*6//8,w,h//4)]
    return rect

def tone(gi,ao,ceil):
    # Nambu room exposure, per space. Narrow conical apertures and occupied
    # surfaces are excluded from the reference white. Keep AO out of the GI.
    gi=np.maximum(0,gi)
    chart=region(gi)
    weight=np.ones_like(gi) if ceil else size(ao,gi.shape[0])
    # The tall ceiling uses a slightly wider filter than the floor irradiance.
    gi=smooth(gi,weight,chart)
    if ceil:gi=smooth(gi,weight,chart)
    for x,y,w,h in chart[:,14:].astype(int):
        tile=np.s_[y:y+h,x:x+w]
        spot=gi[tile]
        inside=(spot>.006)&(weight[tile]>.85)
        middle=np.median(spot[inside])
        print('median',int(ceil),y,float(middle))
        spot[:]=.65*np.clip((np.maximum(spot,1e-4)/middle)**.48,.31,1.47)
    return size(gi,side)

def main():
    image=np.load(work/'gi.npy')
    raw=np.load(work/'ao.npy')
    floor,ceiling=np.split(image,2)
    assert raw.shape[0]==raw.shape[1]==2*floor.shape[0]==2*floor.shape[1]
    assert np.isfinite(image).all() and np.isfinite(raw).all()
    r=tone(floor,raw,False)
    b=tone(ceiling,raw,True)
    # 1.05 m AO radius. Preserve seat legs and stanchion bases under
    # subpixel filtering while smoothing the broad gradient at the walls.
    ao=size(raw,side)
    g=np.clip(1.015*(.68*blur(ao,.86)+.32*blur(ao,2.12)),0,1)
    # Attenuate UV-edge bleed at the four open ends of the two bridges.
    # Reserve unused sheet regions as neutral samples for outside surfaces.
    z,x=np.mgrid[0:side,0:side]/side
    inside=((x>1.5/96)&(x<92.4/96)&((z%.375)>.016)&((z%.375)<.36)&(z<.75))|((z<.03)&(x>.78)&(x<.86))|(z>=.75)
    used=inside&((z<.75)|(blur(ao,3.3)>.002))
    rgb=np.where(used[:,:,None],np.stack((r,g,b),-1),[.65,1.,.65])
    img=Image.fromarray(np.uint8(np.clip(np.rint(rgb*255),0,255)))
    out.parent.mkdir(parents=True,exist_ok=True)
    img.save(out,compress_level=8)
    print('center vs base',img.getpixel((1664,121)),img.getpixel((1664,68)),out.stat().st_size)
    for label,box in [('gate',(1510,17,1850,216)),('lounge',(965,56,1574,271)),('bridge',(1250,1654,2048,2048))]:
        area=img.crop(box)
        r,g,b=map(lambda ch:np.asarray(ch)/255,area.split())
        y=(.3+1.08*r)*(.32+.68*g)
        print(label,np.percentile(y,[1,10,50,90,99]).round(3))
        Image.fromarray(np.uint8(np.clip(y*180,0,255))).save(work/(label+'.png'))

if __name__=='__main__':main()
