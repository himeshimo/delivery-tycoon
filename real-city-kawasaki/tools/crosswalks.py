"""Supplementary OSM nodes / ways for the bundled 2-km study. ODbL 1.0."""
from pathlib import Path
from urllib import request,parse
import json,datetime
root=Path(__file__).resolve().parents[1]
query='''[out:json][timeout:55][bbox:35.605635,139.5558063,35.6263650,139.5811937];
(node[highway~"^(crossing|stop|give_way|traffic_mirror|street_lamp)$"];node[traffic_mirror];way[footway=crossing];way[cycleway=crossing];way[highway][lanes];way[highway][sidewalk];way[highway][surface];way[highway][junction];way[highway][cycleway];relation[type=restriction];);out body geom;'''
def project(lon,lat,**kw):
 return [round((lon-139.5685)*90596,2),round((lat-35.616)*110950,2)]
def get():
 for host in ['https://maps.vk.com/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter']:
  try:
   r=request.Request(host,parse.urlencode({'data':query}).encode(),headers={'User-Agent':'REALCITY/0.2.1 Kawasaki local modelling'})
   with request.urlopen(r,timeout=70) as f:data=json.load(f)
   if not data.get('elements') or data.get('remark'):raise ValueError(data.get('remark'))
   print(host,data['osm3s']['timestamp_osm_base']);break
  except (ValueError,OSError) as e:print(e)
 else:raise RuntimeError('Unavailable')
 out={'credit':'© OpenStreetMap contributors https://www.openstreetmap.org/copyright ODbL 1.0','source':host,'query':query,'snapshot':data['osm3s']['timestamp_osm_base'],'retrieved':datetime.datetime.now(datetime.timezone.utc).isoformat(),'nodes':[], 'ways':{},'restrictions':[]}
 for a in data['elements']:
  t=a.get('tags',{})
  if a['type']=='node':
   x,y=project(**a)
   if max(abs(x),abs(y))<1024:out['nodes'].append([a['id'],x,y,t])
  elif a['type']=='way':
   d={k:v for k,v in t.items() if k in ('footway','cycleway','sidewalk','surface','junction','lanes','lanes:forward','lanes:backward','turn:lanes','turn:lanes:forward','turn:lanes:backward','crossing','crossing:markings','bicycle','highway','segregated','oneway')}
   if 'crossing' in [d.get('footway'),d.get('cycleway')]:d['line']=[project(**pt) for pt in a['geometry']]
   out['ways']['w'+str(a['id'])]=d
  else:out['restrictions'].append([a['id'],t,[[m['type'],m['ref'],m['role'],project(**m) if 'lat' in m else None] for m in a['members']]])
 (root/'data/streets-extra.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 from collections import Counter
 print(Counter(t.get('highway') for i,x,y,t in out['nodes']),len(out['ways']),len(out['restrictions']))
if __name__=='__main__':get()
