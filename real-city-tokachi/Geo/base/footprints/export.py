"""Prepare an offline geometry layer from the GSI extracts. Python 3.13, shapely 2.x.
Run in work/footprints after gsi.py, extract.py, extras.py and town.py.
All XY calculations here are in metres. Save flattened decimetres as integers.
"""
import sys, json, math
from pathlib import Path
from collections import Counter
sys.path.insert(0,'packages')
import shapely as s
import numpy as np

def rows(name):
    with open(name+'.ndjson',encoding='utf-8') as f:
        for line in f:
            yield json.loads(line)

def xy(ll):
    lon,lat=ll
    return (lon-143.2)*81650, (42.92-lat)*111094

def pack(seq):
    out=[]
    for x,z in seq:
        q=[round(x*10),round(z*10)]
        if not out or out[-2:]!=q:out.extend(q)
    return out

def polygon(seq):
    v=pack(seq)
    if v[-2:]==v[:2]:v=v[:-2]
    return v

def parts(p,kind='Polygon'):
    if p.is_empty:return
    if p.geom_type==kind:
        yield p
    elif hasattr(p,'geoms'):
        for component in p.geoms:
            yield from parts(component,kind)

bounds=(-6900,-3600,5350,5900)
box=s.box(*bounds)
hokuei=s.Polygon(list(map(xy,json.loads(Path('hokuei.json').read_text()))))
meta={'extent_m':list(bounds),'units':'dm'}

def buildings():
    geoms=[]
    codes=[]
    for a in rows('b'):
        geoms.append(s.Polygon(list(map(xy,a['coords']))))
        codes.append(a['code'])
    geoms=np.asarray(geoms)
    codes=np.asarray(codes)
    keep=s.intersects(geoms,box) & (s.area(geoms)>=3)
    geoms=geoms[keep]
    codes=codes[keep]
    outside=~s.covered_by(geoms,box)
    geoms[outside]=s.intersection(geoms[outside],box)
    simple=s.simplify(geoms,.18,preserve_topology=True)
    risky=(np.abs(s.area(simple)-s.area(geoms))>s.area(geoms)*.025)
    simple[risky]=geoms[risky]
    simple=s.set_precision(simple,.1)
    assert s.is_valid(simple).all()
    records=[]
    counts=Counter()
    town_counts=Counter()
    for code,g in zip(codes.tolist(),simple):
        for q in parts(g):
            if q.area<3 or q.is_empty:continue
            coords=polygon(q.exterior.coords)
            if len(coords)<6:continue
            records.append([code,coords])
            counts[code]+=1
            if 2370<=coords[0]/10<=3320 and 30<=coords[1]/10<=710 and hokuei.contains(q.centroid):
                town_counts[code]+=1
    meta.update(building_codes=dict(counts),buildings=len(records),hokuei_codes=dict(town_counts))
    print('Buildings',len(records),counts,'town',town_counts,flush=True)
    return records

def split_holes(q,level=0):
    if q.area<.5:return
    if not q.interiors:
        yield q
        return
    assert level<50
    x0,y0,x1,y1=q.bounds
    vertical=(x1-x0)>(y1-y0)
    holes=[s.Polygon(h) for h in q.interiors]
    centers=sorted((h.representative_point().x if vertical else h.representative_point().y) for h in holes)
    c=centers[len(centers)//2]
    bboxes=([(x0,y0,c,y1),(c,y0,x1,y1)] if vertical else [(x0,y0,x1,c),(x0,c,x1,y1)])
    for t in bboxes:
        for sub in parts(s.intersection(q,s.box(*t))):
            yield from split_holes(sub,level+1)

def water():
    sources=[]
    for row in rows('water'):
        g=s.Polygon(list(map(xy,row['coords'])),[list(map(xy,h)) for h in row['holes']])
        if not g.is_valid:g=s.make_valid(g)
        sources.extend(parts(g))
    union=s.unary_union(sources,grid_size=.1).intersection(box)
    area0=union.area
    out=[]
    geoms=[]
    x0,y0,x1,y1=bounds
    for x in range(x0,x1,450):
        for y in range(y0,y1,450):
            cell=s.box(x,y,x+450,y+450)
            clipped=s.intersection(union,cell)
            for q in parts(clipped):
                for p in split_holes(q):
                    fixed=s.set_precision(p,.1)
                    for r in parts(fixed):
                        if r.area<.5:continue
                        if r.interiors:
                            for piece in split_holes(r):
                                geoms.append(s.set_precision(piece,.1))
                        else:geoms.append(r)
    area1=0
    for g in geoms:
        for r in parts(g):
            coords=polygon(r.exterior.coords)
            if len(coords)<6:continue
            assert r.is_valid and not r.interiors
            out.append(coords)
            area1+=r.area
    assert abs(area0-area1)<area0*.0005
    meta.update(water_polygons=len(out),water_area_m2=round(area1,1),water_before_m2=round(area0,1))
    print('Water',len(out),round(area0,2),round(area1,2),flush=True)
    return out

def paths():
    # Selected by visual comparison with the town boundary and road overlay in hokuei.png.
    # Source geometry is the GSI RdCL line itself, never snapped to another dataset.
    include={32,33,35,36,37,39,40,42,380,392,393,394,397,401,402,403,404}
    out=[]
    length=0
    for i,row in enumerate(rows('roads')):
        if i not in include:continue
        assert row['tags']['vt_rnkwidth']=='3m未満'
        seq=list(map(xy,row['coords']))
        if i==39:seq=seq[:2] # the continuation is already present as a road
        line=s.LineString(seq)
        assert line.bounds[2]<2790 and line.intersects(hokuei)
        out.append(pack(seq))
        length+=line.length
    meta.update(paths=len(out),path_length_m=round(length,1))
    print('Paths',len(out),round(length,1),flush=True)
    return out

if __name__=='__main__':
    result={'water':water(),'paths':paths(),'hokuei':polygon(hokuei.exterior.coords),'b':buildings()}
    outfile=Path('../src/gsi.json')
    outfile.parent.mkdir(exist_ok=True)
    tmp=outfile.with_suffix('.building')
    tmp.write_text(json.dumps(result,separators=(',',':')),encoding='utf-8')
    meta['bytes']=tmp.stat().st_size
    tmp.replace(outfile)
    Path('stats.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False),encoding='utf-8')
    print(meta)
