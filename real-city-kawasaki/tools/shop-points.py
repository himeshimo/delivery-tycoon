"""Additional OpenStreetMap points in the study area, for manual footprint matching.
© OpenStreetMap contributors https://www.openstreetmap.org/copyright ODbL 1.0
Run: python -X utf8 tools/shop-points.py work/shops-survey.json
"""
from pathlib import Path
from urllib import request, parse
import sys, json, datetime
out = Path(sys.argv[1])
out.parent.mkdir(exist_ok=True,parents=True)
q='''[out:json][timeout:35][bbox:35.60677,139.5572,35.62523,139.5798];(nw[shop~"^(convenience|supermarket|mall|department_store|bakery|chemist)$"];node[entrance];nw[amenity~"^(restaurant|cafe|fast_food)$"];);out body center;'''
for host in ('https://maps.vk.com/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter'):
    try:
        req=request.Request(host,parse.urlencode({'data':q}).encode('ascii'),headers={'User-Agent':'DeliveryTycoon-RealCity/0.2.1 local survey'})
        with request.urlopen(req,timeout=45) as f:
            obj=json.load(f)
        if obj.get('remark') or not obj.get('elements'):
            raise ValueError(obj.get('remark','empty response'))
        points=[]
        for row in obj['elements']:
            ll=row.get('center',row);tags=row.get('tags',{})
            x=round((ll['lon']-139.5685)*90596,2);y=round((ll['lat']-35.616)*110950,2)
            if max(abs(x),abs(y))>1024: continue
            p={k:v for k,v in tags.items() if k in ['entrance','name','branch','shop','brand','amenity','level','start_date','opening_hours']}
            p.update(id=row['type'][0]+str(row['id']),x=x,y=y)
            points.append(p)
        result={'source':host,'timestamp':obj.get('osm3s',{}).get('timestamp_osm_base'),'retrieved':datetime.datetime.now(datetime.timezone.utc).isoformat(),'attribution':'© OpenStreetMap contributors https://www.openstreetmap.org/copyright ODbL 1.0','points':points}
        out.write_text(json.dumps(result,ensure_ascii=False,indent=1),encoding='utf-8')
        print(result['timestamp'],host,len(points))
        break
    except (OSError,ValueError) as e:
        print(host,e,flush=True)
else:
    raise SystemExit('Could not retrieve points')
