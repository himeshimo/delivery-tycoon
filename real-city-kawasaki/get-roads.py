"""Optional Windows / macOS fallback for browsers unable to request Overpass.
Only the fixed public study area is sent. No login or file upload.
"""
from pathlib import Path
from urllib import request, parse
import json
import datetime

root=Path(__file__).resolve().parent
out=root / 'sources'
out.mkdir(exist_ok=True)
ql=(root/'overpass-query.txt').read_text(encoding='utf-8').strip()
for host in ('https://overpass.private.coffee/api/interpreter','https://maps.vk.com/osm/tools/overpass/api/interpreter'):
    try:
        req=request.Request(host,parse.urlencode({'data':ql}).encode('ascii'),headers={'User-Agent':'DeliveryTycoon-RealCity/0.1 local data preparation'})
        print('Requesting the Noborito area from',host,flush=True)
        with request.urlopen(req,timeout=110) as f:
            buf=f.read(80*1024*1024+1)
        if len(buf)>80*1024*1024:
            raise ValueError('Response exceeds 80 MiB')
        obj=json.loads(buf)
        if obj.get('remark') or not obj.get('elements'):
            raise ValueError(obj.get('remark','No data'))
        obj['realCitySource']=host
        obj['realCityAcquired']=datetime.datetime.now(datetime.timezone.utc).isoformat()
        dest=out/('overpass-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json')
        with open(dest,'x',encoding='utf-8') as stream:
            json.dump(obj,stream,ensure_ascii=False,separators=(',',':'))
        print('In the startup page, import this file:',dest)
        break
    except (ValueError,OSError) as err:
        print(err)
else:
    raise SystemExit('Could not download OSM data. Try again later.')
