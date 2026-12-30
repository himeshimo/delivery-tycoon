"""Extract all tagged OSM nodes and ways plus relation multipolygon outlines.
Input: https://download.geofabrik.de/asia/japan/hokkaido/hokkaido-261229.osm.pbf
Data © OpenStreetMap contributors, ODbL 1.0. Run with Python 3 and osmium 4.4.
"""
import os, sys, json, time, collections
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0, 'lib')
import osmium

west, south, east, north = 143.104, 42.710, 143.30, 42.96
timer = time.perf_counter()
counts = collections.Counter()
def inbounds(x,y):
    return west<=x<=east and south<=y<=north
def inregion(coords):
    return any(inbounds(x,y) for x,y in coords)

def row(obj,kind,coords,**extra):
    tags = dict(obj.tags)
    if kind == 'way':
        for k in ('aeroway','leisure','railway','highway','building','amenity','landuse','water','shop'):
            if k in tags:
                counts[k] += 1
    counts[kind]+=1
    return json.dumps(dict(id=obj.orig_id() if kind=='relation' else obj.id, type=kind,tags=tags,coords=coords,**extra),separators=(',',':'),ensure_ascii=False)+'\n'

fp = osmium.FileProcessor('hokkaido.osm.pbf').with_areas().with_filter(osmium.filter.EmptyTagFilter())
print('Header',fp.header.get('osmosis_replication_timestamp'),flush=True)
with open('region.tmp','w',encoding='utf-8') as of, open('areas.tmp','w',encoding='utf-8') as areas:
    for obj in fp:
        if obj.is_node():
            x,y=obj.location.lon,obj.location.lat
            if inbounds(x,y):
                of.write(row(obj,'node',[[x,y]]))
        elif obj.is_way():
            if len(obj.nodes)<2: continue
            a=obj.nodes[0].location
            if a.valid() and not (west-.2<a.lon<east+.2 and south-.2<a.lat<north+.2) and len(obj.nodes)<15: continue
            coords=[(n.lon,n.lat) for n in obj.nodes if n.location.valid()]
            if len(coords)>=2 and inregion(coords):
                of.write(row(obj,'way',coords))
        elif obj.is_area() and not obj.from_way():
            for ring in obj.outer_rings():
                coords=[(n.lon,n.lat) for n in ring if n.location.valid()]
                if len(coords)>=3 and inregion(coords):
                    holes = [[(n.lon,n.lat) for n in r if n.location.valid()] for r in obj.inner_rings(ring)]
                    areas.write(row(obj,'relation',coords,holes=holes))
os.replace('region.tmp','region.ndjson')
os.replace('areas.tmp','areas.ndjson')
print(counts, 'Seconds', time.perf_counter()-timer)
