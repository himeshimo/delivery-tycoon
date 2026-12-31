"""Offline alignment checks for the two approaches, the viaduct and both rail directions."""
from array import array
from math import dist, ceil, hypot
from pathlib import Path
import gzip
import json
import sys
from crossing import BRIDGE, MAINS, unpack

root = Path(__file__).resolve().parents[1]
base = root / 'work/native032/fused/app/data'
current = Path(sys.argv[1] if len(sys.argv)>1 else root/'work/native032r/fused')/'app/data'
def load(folder,name):
    return json.loads((folder/(name+'.json')).read_text(encoding='utf-8-sig'))
def need(ok, note):
    if not ok:
        raise ValueError(note)

old=load(base,'traffic')
roads=load(base,'roads')['roads']
br=load(current,'overpasses')
traffic=load(current,'traffic')
n=len(old['edges'])
need(traffic['nodes']==old['nodes'] and traffic['edges'][:n]==old['edges'],'Old traffic graph changed')
need(len(traffic['edges'])==n+1 and traffic['edges'][n][:2]==[94,1958],'Restored main link')
need(traffic['edges'][n][7:]==roads[BRIDGE][6:],'Centreline changed')
rail=load(base,'route')
need(rail==load(current,'route'),'Rail geometry or crossings changed')
head=load(base,'terrain')
nx=head['nx']
raw=array('h',gzip.decompress((base/'terrain.bin').read_bytes())[:nx*head['nz']*2])
if sys.byteorder!='little': raw.byteswap()
def ground(x,z):
    u,v=(x-head['x'])/head['cell'],(z-head['z'])/head['cell']
    def at(i,k):
        return sum(raw[k*nx:k*nx+i+1])*head['unit']-.6
    i,k=int(u),int(v)
    s,t=u-i,v-k
    a,b,c,d=at(i,k),at(i+1,k),at(i,k+1),at(i+1,k+1)
    return a+(b-a)*s+(c-a)*t if s+t<=1 else d+(c-d)*(1-s)+(b-d)*(1-t)

idx=br['edges'][str(n)][0]
deck=br['chains'][idx]
pts=[list(pair) for pair in zip(*(deck['pts'][i::3] for i in range(3)))]
for end in pts[0],pts[-1]:
    end[1]=ground(end[0],end[2])+.025
parts=list(zip(pts,pts[1:]))
need(len(parts)==len(deck['solid'])==len(deck['rcFence']),'Invalid deck indexing')
grades=[(b[1]-a[1])/dist(a[::2],b[::2]) for a,b in parts]
need(max(map(abs,grades))<.061,'Grade >6.1%')
def near(x,z):
    best=None
    for j,((a,h,b),(u,k,v)) in enumerate(parts):
        dx,dz=u-a,v-b
        t=min(1,max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
        d=hypot(x-a-t*dx,z-b-t*dz)
        extra=deck['rcFlare'][j]*(1-t)+deck['rcFlare'][j+1]*t
        if best is None or d<best[0]:
            best=(d,h+t*(k-h),extra)
    return best
count=0
margin=100
for edge in [*MAINS.values(),n]:
    need(br['edges'][str(edge)]==[idx,0],'Incorrect deck traffic')
    a,b,kind,width,lanes,oneway,_,*steps=traffic['edges'][edge]
    path=list(unpack(steps))
    for node,point in [(a,path[0]),(b,path[-1])]:
        need(dist([i/10 for i in traffic['nodes'][node][:2]],point)<.001,'Disconnected road')
    for line in [path] if oneway else [path,path[::-1]]:
        shift=width/40 if lanes>1 else 0
        for (x,z),(u,v) in zip(line,line[1:]):
            dx,dz=u-x,v-z
            length=hypot(dx,dz)
            steps=ceil(length*2)
            for i in range(steps+1):
                t=i/steps
                d,_,extra=near(x+t*dx+shift*dz/length,z+t*dz-shift*dx/length)
                margin=min(margin,deck['width']/2+extra-d)
                count+=1
need(margin>.95,'Lane too close to curb')
# Intersection of the original short line segments and the new bridge centre.
intersections=[]
for i in range(1,210):
    a,b=rail['x'][i-1],rail['z'][i-1]
    c,d=rail['x'][i]-a,rail['z'][i]-b
    for (x,h,z),(u,k,v) in parts:
        e,f=u-x,v-z
        det=c*f-d*e
        if abs(det)<1e-12: continue
        s,t=((x-a)*f-(z-b)*e)/det,((x-a)*d-(z-b)*c)/det
        if not (0<=s<1 and 0<=t<1): continue
        level=sum((head['g'][j]+rail['h'][j])*w for j,w in [(i-1,1-s),(i,s)])
        intersections.append([(i-1+s)*rail['step'],x+e*t,z+f*t,h+(k-h)*t,level])
need(len(intersections)==1,'Expected one JR rail intersection')
s,x,z,h,level=intersections[0]
need(h-level-1.1>6.5 and min(abs(s-q) for q in rail['crossings'])>60,'Clearance or level crossing error')
print(json.dumps(dict(chain=idx,edge=n,points=len(pts),checks=count,
    lengthM=round(sum(dist(a[::2],b[::2]) for a,b in parts),3),
    gradePercent=[round(q*100,3) for q in (min(grades),max(grades))],
    minLaneCenterToCurbM=round(margin,3),jrStationM=round(s,3),
    intersection=[round(x,3),round(z,3)],deckM=round(h,3),
    railM=round(level,3),undersideToRailM=round(h-level-1.1,3)),indent=2))
