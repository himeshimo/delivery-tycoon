from validate import *
if not Path('town.json').exists():
    from urllib.request import urlopen
    with urlopen('https://geoshape.ex.nii.ac.jp/ka/topojson/2020/01/r2ka01643.topojson',timeout=20) as response:
        Path('town.json').write_bytes(response.read())
town=json.loads(open('town.json','rb').read())
arcs=town['arcs']
ids=next(k for k in town['objects']['town']['geometries'] if k['properties']['KEY_CODE']=='016430260')['arcs'][0]
pts=[p for i in ids for p in (arcs[i] if i>=0 else arcs[~i][::-1])[:-1]]
ring=[xy(*p) for p in pts]
area=S.Polygon(ring)
print('area',area.bounds,area.area,area.length,area.is_valid,area.simplify(1))
Path('hokuei.json').write_text(json.dumps(pts+[pts[0]]))
def near(ll):
    x,y=ll
    return 143.222<x<143.245 and 42.910<y<42.925
osm=[]
gsi=[]
openspace=[]
def lines(p):
    if p.is_empty:return
    if p.geom_type=='LineString':yield p
    elif hasattr(p,'geoms'):
        for g in p.geoms:yield from lines(g)
for a in rows('../osm/region'):
    t=a['tags']
    if not any(near(p) for p in a['coords']):continue
    q=[xy(*p) for p in a['coords']]
    if 'highway' in t and len(q)>1:
        cl=t['highway']
        for line in lines(S.LineString(q).intersection(area.buffer(10))):
            if line.length>0:osm.append((cl,line))
    if 'leisure' in t and len(q)>3:
        park=S.Polygon(q)
        if park.is_valid and park.intersects(area):openspace.append((park,t.get('name',''),t['leisure']))
for a in rows('roads'):
    t=a['tags']
    p=S.LineString([xy(*p) for p in a['coords']]).intersection(area)
    for line in lines(p):
        if line.length>0:gsi.append((t['vt_rnkwidth'],line))
for park,name,what in openspace:print('park',name,what,round(park.area),park.centroid)
for name,items in [('osm',osm),('gsi',gsi)]:
    print(name,{cl:round(sum(p.length for k,p in items if k==cl),1) for cl in set(k for k,p in items)})
allroads=S.unary_union([p for k,p in osm])
drivable=S.unary_union([p for k,p in osm if k not in {'footway','path','cycleway'}])
roadcheck=[p for k,p in gsi if k!='3m未満']
print('Width classes >=3m in Hokuei (m)',sum(p.length for p in roadcheck))
print('Outside 5m of non-footway OSM highway (m)',sum(p.difference(drivable.buffer(5)).length for p in roadcheck))
for width in [3,5,7]:
    buffered=allroads.buffer(width)
    potentially_missing=[(k,p) for k,g in gsi for p in lines(g.difference(buffered))]
    print('missing',width,{cl:round(sum(p.length for k,p in potentially_missing if k==cl),1) for cl in set(k for k,p in potentially_missing)})
    if width==5:
        for name,p in potentially_missing:
            if p.length>7:print(name,round(p.length,1),[(round(x,1),round(z,1)) for x,z in p.simplify(.7).coords])
buildings=[]
for a in rows('b'):
    if not near(a['coords'][0]):continue
    poly=S.Polygon([xy(*p) for p in a['coords']])
    if area.contains(poly.centroid): buildings.append((a['code'],poly))
print('bld',Counter(k for k,p in buildings),Counter(k for k,p in buildings if p.area>40))
sys.path.insert(0,'../lib')
from PIL import Image, ImageDraw
im=Image.new('RGB',(1250,880),'#ebe9e7')
def px(q):return [(round((x-2260)*1.13),round((y+20)*1.13)) for x,y in q]
d=ImageDraw.Draw(im)
d.polygon(px(ring),'white')
for p,n,k in openspace:d.polygon(px(p.exterior.coords),'#8db344')
for k,p in buildings:d.polygon(px(p.exterior.coords),'#93897f' if k<3110 else '#ddd4c6')
for k,p in osm:d.line(px(p.coords),'#37839d',width=5)
for k,p in gsi:d.line(px(p.coords),'#f49873' if k=='3m未満' else '#e14f1a',width=1)
d.line(px(ring+[ring[0]]),'#9a588e',width=2)
im.save('hokuei.png')
