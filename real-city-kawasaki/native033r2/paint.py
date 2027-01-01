"""Bake only material coverage, in metre coordinates. No extra geometry or height bias."""
from base import once,read,write,W,json,config
import gzip,math
config()
import shapely as g
from shapely.affinity import affine_transform
import numpy as np

def raster(poly,w,h):
    # Even/odd scan conversion with two samples per axis. Rings include all holes.
    b=np.zeros((2*h,2*w),np.uint8)
    for part in g.get_parts(poly):
        if not isinstance(part,g.Polygon) or not part.area:continue
        for loop in [part.exterior,*part.interiors]:
            points=np.array(loop.coords)*2
            for (x,y),(a,c) in zip(points,points[1:]):
                if c==y:continue
                lo,hi=sorted((y,c))
                row=np.arange(math.ceil(lo-.5),math.ceil(hi-.5))
                if not len(row):continue
                col=np.ceil(x+(row+.5-y)*((a-x)/(c-y))-.5).astype(int)
                b[row,col]^=1
    # In-place inclusive prefix parity, then average a 2x2 cell.
    np.cumsum(b,axis=1,dtype=np.uint8,out=b)
    b&=1
    return ((b[0::2,0::2]+b[0::2,1::2]+b[1::2,0::2]+b[1::2,1::2])*63.75+.5).astype('u1')

def rect(row,scale):
    kind,zone,paint=row
    assert kind in ('deck','ground') and zone.area>0
    p=np.asarray(zone.minimum_rotated_rectangle.exterior.coords)
    u=max(np.diff(p,axis=0),key=np.linalg.norm)
    u=u/np.linalg.norm(u)
    if u[0]<0:u*=-1
    axes=np.stack([u,[-u[1],u[0]]])
    center=p[:4].mean(0)
    spans=np.ptp(p@axes.T,axis=0)
    wh=np.ceil((spans*scale+32)/8).astype(int)*8
    return (int(wh[0]),int(wh[1]),axes,center,row)

def pack(rows):
    width=4096
    for scale in (24,22,20,18,16):
        boxes=sorted((rect(r,scale) for r in rows),key=lambda t:-t[1])
        if any(b[0]>width for b in boxes):continue
        slots=[];pos=[]
        for w,h,*_ in boxes:
            x,y=0,sum(s[1] for s in slots)
            for s in slots:
                if s[0]+w<=width:
                    x,y=s[0],s[2];s[0]+=w
                    break
            else:slots.append([w,h,y])
            pos.append((x,y))
        height=sum(s[1] for s in slots)
        if height<=4096:return width,height,scale,boxes,pos
    raise ValueError('Mask regions too large')

def vec(a):
    return 'vec2('+','.join(f'{x:.8f}' for x in a)+')'

def bake(d,rows):
    width,height,scale,boxes,pos=pack(rows)
    maps=np.zeros((height,width,2),np.uint8)
    variants={'deck':[],'ground':[]}
    stats=[]
    for (w,h,axes,center,(kind,zone,white)),(x,y) in zip(boxes,pos):
        zone=g.buffer(zone,0)
        white=g.buffer(white,0).intersection(zone)
        assert zone.is_valid and white.area>0
        mid=np.array([w,h])/2
        trans=[*(axes*scale).ravel(),*(mid-axes@center*scale)]
        for k,geom in enumerate((zone,white)):
            maps[y:y+h,x:x+w,k]=raster(affine_transform(geom,trans),w,h)
        pixels=maps[y:y+h,x:x+w,:]
        measured=float(pixels[:,:,1].sum())/255/scale**2
        assert abs(measured/white.area-1)<.05,(measured,white.area)
        assert np.all(pixels[:,:,1]<=pixels[:,:,0])
        stats.append(dict(layer=kind,centre=list(center),size=[w,h],area=round(zone.area,2),
                          painted=round(white.area,2),sampled=round(measured,2)))
        u,v=axes
        # Explicit texture gradients keep mips stable across each region boundary.
        variants[kind].append(f"""
      {{
        vec2 q = p - {vec(center)};
        if(max(abs(q.x),abs(q.y)) < {np.linalg.norm(mid)/scale+1:.5f}) {{
          mat2 xf=mat2({vec(axes[:,0]*scale)}, {vec(axes[:,1]*scale)});
          vec2 localUV=xf*q;
          if(all(lessThan(abs(localUV),{vec(mid-8)}))) {{
            vec2 a=textureGrad(rcInk,(localUV+{vec(mid+[x,y])})*texel,(xf*dx)*texel,(xf*dy)*texel).rg;
            base=base*(1.0-a.r)+a.g;
          }}
        }}
      }}""")
    glsl=f"""
  uniform highp sampler2D rcInk;
  float rcPaint(vec2 p,float base){{
    const vec2 texel=1.0/{vec([width,height])};
    vec2 dx=dFdx(p),dy=dFdy(p);
    // Fade the new coverage at extreme minification to avoid cross-tile bleed.
    float footprint=max(length(dx),length(dy))*{scale}.0;
    float initial=base;
    float grad=min(1.0,10.0/max(footprint,.01));
    dx*=grad; dy*=grad;
    #ifdef DECK
      {''.join(variants['deck'])}
    #else
      {''.join(variants['ground'])}
    #endif
    return mix(base,initial,smoothstep(15.0,28.0,footprint));
  }}"""
    app=d/'app'
    raw=maps.tobytes()
    (app/'data/ink.bin').write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
    write(W/'ink.json',json.dumps(dict(size=[width,height],pixelsPerM=scale,bytes=len(raw),sections=stats),indent=1))
    js=f"""import * as T from 'three'
export const inkMap={{value:null}}
export const inkShader=`{glsl}`
export function installInk(bytes){{
  if(bytes.byteLength!=={len(raw)})throw Error('Wrong road marking atlas')
  const ink=new T.DataTexture(new Uint8Array(bytes),{width},{height},T.RGFormat)
  ink.generateMipmaps=true
  ink.magFilter=T.LinearFilter
  ink.minFilter=T.LinearMipmapLinearFilter
  ink.anisotropy=4
  ink.needsUpdate=true
  inkMap.value?.dispose()
  inkMap.value=ink
}}
"""
    write(app/'paint-r2.mjs',js)
    route=once(read(app/'route.js'),'rcGrade, rcNet]','rcGrade, rcNet, rcInkData]')
    route=once(route,'"field.bin")]);','"field.bin"),unzip("ink.bin")]);')
    route=once(route,'  const terrain = new Terrain','  installInk(rcInkData);\n  const terrain = new Terrain')
    write(app/'route.js',"import {installInk} from './paint-r2.mjs';\n"+route)
    shader=once(read(app/'ground.js'),'white * mask * mix','rcPaint(place,white * mask) * mix')
    shader=once(shader,'  uniforms: PHOTOS,','  uniforms: name==="road" ? {...PHOTOS,rcInk:inkMap} : PHOTOS,')
    shader=once(shader,'varying vec3 ends;${LINE}`','varying vec3 ends;${LINE}${name==="road"?inkShader:""}`')
    write(app/'ground.js',"import {inkShader,inkMap} from './paint-r2.mjs';\n"+shader)
    print('Coverage',width,height,scale,'px/m',len(stats))
