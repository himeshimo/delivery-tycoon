"""Read-only inspection of PLATEAU CityGML building candidates. No map edits."""
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from pack import DEFAULT, local

GML = '{http://www.opengis.net/gml}'
BLDG = '{http://www.opengis.net/citygml/building/2.0}'


def inspect(source, frame):
    """Stream CityGML 2.0. Only JGD2011 lat/lon/height and simple LoD0 rings."""
    crs = None
    active = []
    for event, obj in ET.iterparse(source, events=('start', 'end')):
        if event == 'start':
            active.append(obj)
            srs = obj.get('srsName')
            if srs:
                if srs not in ('http://www.opengis.net/def/crs/EPSG/0/6697',
                               'urn:ogc:def:crs:EPSG::6697'):
                    raise ValueError('unverified CRS: '+srs)
                crs = srs
            continue
        active.pop()
        if obj.tag == BLDG+'Building':
            if not crs:
                raise ValueError('missing srsName')
            row = {'id':obj.get(GML+'id'), 'srsName':crs,
                   'usage':[u.text for u in obj.findall(BLDG+'usage')],
                   'lod':sorted({int(n.tag.split('}')[-1][3]) for n in obj.iter()
                                 if n.tag.startswith(BLDG+'lod') and n.tag[len(BLDG)+3:][:1].isdigit()}),
                   'rings':[]}
            for footprint in obj.findall(BLDG+'lod0FootPrint'):
                for polygon in footprint.iter(GML+'Polygon'):
                    rings = []
                    for tag in ('exterior','interior'):
                        for item in polygon.findall(GML+tag):
                            coords = item.find(GML+'LinearRing/'+GML+'posList')
                            if coords is None or coords.get('srsDimension','3') != '3':
                                raise ValueError('requires inline 3D posList')
                            fields = list(map(float,coords.text.split()))
                            if (len(fields)<12 or len(fields)%3 or not all(map(math.isfinite, fields))
                                    or fields[:3] != fields[-3:]):
                                raise ValueError('invalid 3D ring')
                            ring = []
                            for lat,lon,h in zip(fields[::3],fields[1::3],fields[2::3],strict=True):
                                if not (-90<=lat<=90 and -180<=lon<=180):
                                    raise ValueError('coordinate order')
                                x,z = local(frame,lon,lat)
                                ring.append([round(x,3),round(z,3),h])
                            rings.append([tag,ring])
                    row['rings'].append(rings)
            yield row
            obj.clear()
        if obj.tag.endswith('}cityObjectMember') and active:
            active[-1].remove(obj)


if __name__=='__main__':
    frame = json.loads(Path(sys.argv[2] if len(sys.argv)>2 else DEFAULT).read_bytes())['frame']
    for candidate in inspect(sys.argv[1],frame):
        print(json.dumps(candidate,ensure_ascii=False))
