"""Audit the curated frontages using the frozen records or a fresh OSM survey.
Run in the distribution root: python -X utf8 tools/shop-check.py [work/shops-survey.json]
Geographic inputs © OpenStreetMap contributors, ODbL 1.0 / PLATEAU / MLIT.
The selected point snapshot (2026-12-30T07:37:24Z) is available under ODbL 1.0.
"""
import json,sys,math
from pathlib import Path

# POI, x, y, building index, wall index, distance from wall end to test point.
# The last field is a frontage sample, not a measured entry coordinate.
rows=[
 ("n12101774252",-407.57,64.41,2149,5,2.66),
 ("n539376788",-401.36,53.53,1194,2,11.62),
 ("n12101697389",-398.08,49.68,1194,2,2.77),
 ("n6018973433",-394.20,38.48,1966,2,3.76),
 ("n1851364997",-388.09,33.35,1605,5,2.63),
 ("n1851365000",-397.71,26.58,1605,5,2.63),
 ("n12101744790",-358.65,35.35,942,15,32.09),
 ("n12101744791",-357.28,32.46,942,15,32.27),
 ("n5325125623",-301.12,-11.34,851,5,2.80),
 ("n13371250451",-307.03,-18.24,851,8,3.32),
 ("n1872722618",159.01,459.42,5880,3,2.73),
 ("n588380577",246.21,355.27,6975,6,10.33),
 ("n603028354",45.50,622.33,5631,7,9.58),
]
def read(file):
    return json.loads(Path(file).read_text(encoding="utf-8"))
def pairs(flat):
    return list(zip(flat[0::2],flat[1::2]))
def edges(poly):
    return zip(poly,poly[1:]+poly[:1])
def inside(poly,x,y):
    return sum(1 for (a,b),(c,d) in edges(poly) if (b>y)!=(d>y) and a+(c-a)*(y-b)/(d-b)>x)%2==1
def cross(x,y,a,b):
    return x*b-y*a
def hit(start,unit,segments):
    """Forward crossing distance in metres."""
    x,y=start
    u,v=unit
    for (a,b),(c,d) in segments:
        den=cross(u,v,c-a,d-b)
        if abs(den)<1e-9: continue
        t=cross(a-x,b-y,c-a,d-b)/den
        s=cross(a-x,b-y,u,v)/den
        if 0<=s<=1 and t>0: yield t

source={p['id']:p for p in read(sys.argv[1])['points']} if len(sys.argv)>1 else None
walls=[pairs(row[1]) for row in read("data/plateau.json")["buildings"]]
roads=[(r['id'],pairs(r['p'])) for r in read("data/osm.json")["roads"] if r['kind'] in ('footway','pedestrian','service','unclassified','primary','tertiary')]
issues=0
print("node,building,edge,point_inside,front_x,front_y,bearing_deg,first_road,ray_m,clear")
for node,x,y,b,i,s in rows:
    if source is not None:
        if node not in source:
            print(node,'missing',sep=',')
            issues+=1
            continue
        x,y=source[node]['x'],source[node]['y']
    poly=walls[b]
    a,t=poly[i]
    c,d=poly[(i+1)%len(poly)]
    L=math.hypot(a-c,t-d)
    assert 0<s<L and sum(cross(*p,*q) for p,q in edges(poly))<0,"Check footprint order"
    u,v=(a-c)/L,(t-d)/L
    pt=(c+s*u,d+s*v)
    normal=(v,-u)
    dist,way=min((k,way) for way,points in roads for k in hit(pt,normal,zip(points,points[1:])))
    clear=dist<20 and all(k>dist for n,p in enumerate(walls) if n!=b for k in hit(pt,normal,edges(p)))
    ok=inside(poly,x,y)
    issues+=int(not (ok and clear))
    print(node,b,i,ok,round(pt[0],2),round(pt[1],2),round(math.degrees(math.atan2(*normal))%360,1),way,round(dist,2),clear,sep=',')
if issues: raise SystemExit(f"{issues} site(s) require manual review")
