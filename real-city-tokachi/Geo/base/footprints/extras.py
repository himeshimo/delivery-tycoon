from gsi import *
import shapely as S, json
from collections import Counter,defaultdict
import mapbox_vector_tile.Mapbox.vector_tile_pb2 as pb
u=268435456
def ll(x,y):
    return round(x*360/u-180,7), round(math.degrees(math.atan(math.sinh(math.pi*(1-2*y/u)))),7)
def pp(lon,lat):
    return ((lon+180)/360*u,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*.5*u)
def geomparts(p,kind='Polygon'):
    if p.is_empty:return
    if p.geom_type==kind:yield p
    elif hasattr(p,'geoms'):
        for g in p.geoms:yield from geomparts(g,kind)
def dumps(**kwargs):return json.dumps(kwargs,separators=(',',':'),ensure_ascii=False)+'\n'
def trace(ring):return [ll(x,y) for x,y in ring]
def bbox(bb):
    w,s,e,n=bb
    return S.box(*pp(w,n),*pp(e,s))
east=(143.224,42.911,143.244,42.924)
eastbox=bbox(east)
roads=defaultdict(list)
water=[]
def slim(blob,layers):
    t=pb.tile()
    t.ParseFromString(gzip.decompress(blob))
    for i in reversed(range(len(t.layers))):
        if t.layers[i].name not in layers: del t.layers[i]
    return decode(t.SerializeToString())
for k,((i,j),bts) in enumerate(gettiles([city,airport])):
    tile=S.box(i*4096,j*4096,(i+1)*4096,(j+1)*4096)
    process_road=tile.intersects(eastbox)
    data=slim(bts,['WA','RdCL'] if process_road else ['WA'])
    for feat in data.get('WA',{}).get('features',[]):
        g=feat['geometry']
        for rings in [g['coordinates']] if g['type']=='Polygon' else g['coordinates']:
            pts=[[(i*4096+x,j*4096+y) for x,y in rr] for rr in rings]
            p=S.Polygon(pts[0],pts[1:])
            if not p.is_valid:p=p.buffer(0)
            if p.area>0:water.append(p)
    for feat in data.get('RdCL',{}).get('features',[]):
        g=feat['geometry']
        attrs=tuple(sorted(feat['properties'].items()))
        for line in [g['coordinates']] if g['type']=='LineString' else g['coordinates']:
            pts=[(i*4096+x,j*4096+y) for x,y in line]
            p=S.LineString(pts).intersection(tile).intersection(eastbox)
            for l in geomparts(p,'LineString'):
                if l.length>1:roads[attrs].append(l)
print('Water',len(water),flush=True)
with open('water.ndjson','w',encoding='utf8') as f:
    water_union=S.unary_union(water,grid_size=1).intersection(bbox(city).union(bbox(airport)))
    print('WA final',len(list(geomparts(water_union))))
    for poly in sorted(geomparts(water_union),key=lambda p:-p.area):
        if poly.area<150:continue
        p=poly.simplify(5)
        f.write(dumps(coords=trace(p.exterior.coords),holes=[trace(r.coords) for r in p.interiors if S.Polygon(r).area>350]))
with open('roads.ndjson','w',encoding='utf8') as f:
    for attrs,ls in roads.items():
        t=dict(attrs)
        p=S.line_merge(S.unary_union(ls,grid_size=2))
        for line in geomparts(p,'LineString'):
            if line.length>5:
                f.write(dumps(coords=trace(line.simplify(1.5).coords),tags=t))
