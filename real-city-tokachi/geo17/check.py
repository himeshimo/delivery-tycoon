import io
from citygml import inspect
from pack import load, local, geographic
import json

contents, spec = load()
frame = spec['frame']
assert spec['counts']==dict(roads=12678, rail=122, buildings=111303, facilities=168,
                             water=771, landuse=1706, heightNodes=3401816,
                             airportVertices=334, airportMetres=24772.158615)
# Synthetic triangle centred at the origin. This is not a real building.
data = b"""<CityModel xmlns="http://www.opengis.net/citygml/2.0"
 xmlns:gml="http://www.opengis.net/gml" xmlns:b="http://www.opengis.net/citygml/building/2.0">
 <gml:boundedBy><gml:Envelope srsName="http://www.opengis.net/def/crs/EPSG/0/6697"/></gml:boundedBy>
 <cityObjectMember><b:Building gml:id="test"><b:usage>1000</b:usage><b:lod0FootPrint>
 <gml:MultiSurface><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing>
 <gml:posList>42.92 143.2 40 42.92 143.201 41 42.919 143.2 42 42.92 143.2 40</gml:posList>
 </gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface>
 </b:lod0FootPrint></b:Building></cityObjectMember></CityModel>"""
item, = inspect(io.BytesIO(data),frame)
assert item['rings'][0][0][1][1:3]==[[81.65,0,41],[0,111.094,42]]
assert (item['lod'],item['id'],item['usage'])==([0],'test',['1000'])
for invalid in [data.replace(b'6697',b'9999'),data.replace(b'42.919 143.2',b'143.2 42.919'),
                data.replace(b'40</',b'41</')]:
    try:
        list(inspect(io.BytesIO(invalid),frame))
    except ValueError:
        continue
    raise AssertionError('unsafe coordinate conversion')
print(json.dumps(spec['counts']))
