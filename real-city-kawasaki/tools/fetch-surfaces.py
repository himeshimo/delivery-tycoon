"""Fetch or replay Kawasaki's tran_6697_op.gml and clip to the REAL CITY grid.

Python 3.10+ and Shapely 2.2. Run with --online and a cache directory.
By default replays the cache and checks the distribution without replacing it.
"""
import argparse, json, hashlib, pathlib, urllib.request, xml.etree.ElementTree as ET
from collections import Counter
from io import BytesIO
from zipfile import ZipFile
from datetime import datetime, timezone
from shapely import Polygon, LineString, Point, box, intersection, make_valid, set_precision, union_all
from shapely.geometry import mapping, shape

ROOT=pathlib.Path(__file__).resolve().parents[1]
CATALOG='https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:139.5571,35.6067,139.5799,35.6253?types=tran'
CODES='https://assets.cms.plateau.reearth.io/assets/9b/60be03-b866-47d6-a77a-1abe289b8af3/14130_kawasaki-shi_city_2022_citygml_4_op_codelists.zip'
MESHES='53393424 53393425 53393426 53393434 53393435 53393436 53393444 53393445 53393446 53393454 53393455'.split()
CLIP=box(-1024,-1024,1024,1024)
TAGS=['creationDate','geometrySrcDescLod1','thematicSrcDesc','srcScaleLod1','publicSurveySrcDescLod1']

def polygons(g):
    if g.is_empty: return
    if g.geom_type=='Polygon': yield g
    elif hasattr(g,'geoms'):
        for part in g.geoms: yield from polygons(part)

def convert(args):
    args.cache.mkdir(parents=True,exist_ok=True)
    def read(name,url):
        p=args.cache/name
        if not p.is_file() and args.online:
            if url!=CATALOG and not url.startswith('https://assets.cms.plateau.reearth.io/assets/'):
                raise ValueError(url)
            with urllib.request.urlopen(url,timeout=120) as r: data=r.read()
            p.write_bytes(data)
        return p.read_bytes()
    region=json.loads(read('tran.json',CATALOG))
    codes=read('codes.zip',CODES)
    if hashlib.sha256(codes).hexdigest()!='aa88a3fd47bcdaa7453b39ef53cd135addda84462a7c032b95696412d205f591':
        raise ValueError('The PLATEAU code tables have changed. Review the definitions before reuse.')
    with ZipFile(BytesIO(codes)) as z:
        for xml,keys in [('Road_function',['3','9020']),('RoadStructureAttribute_sectionType',['1','6','7','9']),
                         ('PublicSurveyDataQualityAttribute_srcScale',['1']),
                         ('PublicSurveyDataQualityAttribute_publicSurveySrcDesc',['023'])]:
            tree=ET.fromstring(z.read('codelists/'+xml+'.xml'))
            lookup={entry.findtext('{*}name'):entry.findtext('{*}description') for entry in tree.findall('.//{*}Definition')}
            print(xml, {k:lookup[k] for k in keys})
    city,=[c for c in region['cities'] if c['cityCode']=='14130' and c['year']==2022]
    files=sorted(city['files']['tran'],key=lambda f:f['code'])
    assert [f['code'] for f in files]==MESHES
    features=[]; sources=[]; seen=set(); positions=0; repairs=0; trimmed=0; common=None
    def ring(member):
        nonlocal positions
        seq=list(map(float,member.findtext('.//{*}posList').split()))
        assert not len(seq)%3 and not any(seq[2::3])
        positions+=len(seq)//3
        return [((lon-139.5685)*90596,(lat-35.616)*110950) for lat,lon in zip(seq[::3],seq[1::3])]
    for f in files:
        code=f['code']; name=code+'.gml'
        data=read(name,f['url'])
        model=ET.fromstring(data)
        envelope=model.find('.//{*}Envelope')
        assert envelope.get('srsName').endswith('EPSG/0/6697') and envelope.get('srsDimension')=='3'
        roads=model.findall('.//{*}Road')
        start=len(features)
        for r in roads:
            uid=r.attrib['{http://www.opengis.net/gml}id']
            assert uid not in seen
            seen.add(uid)
            props={k:r.findtext('.//{*}'+k) for k in TAGS}
            if common is None: common=props
            assert common==props
            p,=r.findall('.//{*}lod1MultiSurface//{*}Polygon')
            raw=Polygon(ring(p.find('{*}exterior')),[ring(q) for q in p.findall('{*}interior')])
            if not CLIP.intersects(raw):continue
            if not raw.is_valid:
                repairs+=1; raw=make_valid(raw)
            if not CLIP.covers(raw):trimmed+=1
            fixed=intersection(set_precision(raw,0.01),CLIP,grid_size=0.01)
            for idx,geom in enumerate(polygons(fixed)):
                assert geom.is_valid and geom.area>0
                v=mapping(geom)
                v['coordinates']=[[[round(x,2),round(y,2)] for x,y in line] for line in v['coordinates']]
                features.append(dict(type='Feature',id=uid+(':'+str(idx) if idx else ''),geometry=v,
                    properties=dict(sectionType=r.findtext('.//{*}sectionType'),function=r.findtext('.//{*}function'),mesh=code)))
        sources.append(dict(code=code,url=f['url'],bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
            retrieved=datetime.fromtimestamp((args.cache/name).stat().st_mtime,timezone.utc).isoformat(),
            scanned=len(roads),kept=len(features)-start))
    stats=dict(scanned=len(seen),sourcePositions=positions,invalidRepaired=repairs,clipped=trimmed,
        polygons=len(features),holes=sum(len(f['geometry']['coordinates'])-1 for f in features),
        sectionType=Counter(f['properties']['sectionType'] for f in features),
        function=Counter(f['properties']['function'] for f in features))
    meta=dict(source='国土交通省 Project PLATEAU・川崎市 3D都市モデル（2022年度）を加工。道路LOD1道路面の局所座標変換と切り出し。',
        sourceURL='https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022',
        license='https://creativecommons.org/licenses/by/4.0/', catalog=CATALOG,codeList=CODES,
        crs='LOCAL_XY_METRES_FROM_EPSG_6697',origin=[139.5685,35.616],scale=[90596,110950],extent=1024,
        year=city['year'],spec=city['spec'],lidar=False,sourceAttributes=common,files=sources,stats=stats)
    print(json.dumps(stats,ensure_ascii=False))
    return dict(type='FeatureCollection',metadata=meta,features=features)

def audit(result):
    """Compare independent PLATEAU road extents with OSM centreline positions, not road accuracy."""
    from integrity import drivable, xy, old_width
    roads=json.loads((ROOT/'data'/'osm.json').read_bytes())['roads']
    lines=[r for r in roads if drivable(r)]
    edits=json.loads((ROOT/'tools'/'integrity-report.json').read_bytes())['widths']
    source=[shape(f['geometry']) for f in result['features'] if f['properties']['sectionType'] in ('1','9')]
    area=union_all(source,grid_size=.01)
    assert area.is_valid
    print('Source bytes',sum(f['bytes'] for f in result['metadata']['files']))
    print('Ground and unknown polygons',len(source),'Union area m²',round(area.area,2))
    print('Way ID / count, length m, length inside PLATEAU m, fraction %, buffer area m², overlap m²')
    track={r['id']:LineString(xy(r['p'])) for r in lines}
    assert len(track)==len(lines)
    bands={r['id']:track[r['id']].buffer(.5*edits.get(r['id'],{}).get('new',old_width(r)),quad_segs=16) for r in lines}
    def check(key,ids,mask=CLIP):
        length=sum(track[i].intersection(mask).length for i in ids)
        cut=mask.intersection(area)
        inside=sum(track[i].intersection(cut).length for i in ids)
        buf=union_all([bands[i] for i in ids]).intersection(mask)
        print(key,len(ids),round(length,2),round(inside,2),round(100*inside/length,2),
              round(buf.area,2),round(buf.intersection(cut).area,2))
    check('All',list(track))
    for name,x,y in [('Noborito',136.44,534.7),('Yuen',-358.11,134.05),('Funashima',435,271),
                     ('Underpass',148.678,564.476),('Hill',516.22,-671.08),('Approach',32.45,423.29)]:
        circle=Point(x,y).buffer(100,quad_segs=64)
        check(name,[k for k,v in track.items() if circle.intersects(v)],circle)
    for id in ['w666405983','w46149284','w462278497']:
        if id in track:check(id,[id])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=pathlib.Path,default=ROOT/'work'/'tran')
    parser.add_argument('--online',action='store_true')
    parser.add_argument('--output',type=pathlib.Path)
    parser.add_argument('--audit',action='store_true',help='Read distributed geometry offline and compare to 0.2 drivable OSM ways')
    args=parser.parse_args()
    if args.audit:
        audit(json.loads((ROOT/'data'/'roadsource.json').read_bytes()))
        return
    result=convert(args)
    if args.output:
        with args.output.open('x',encoding='utf8') as f: json.dump(result,f,ensure_ascii=False,separators=(',',':'))
    else:
        ref=json.loads((ROOT/'data'/'roadsource.json').read_text(encoding='utf8'))
        for val in [ref,result]:
            for f in val['metadata']['files']:f.pop('retrieved',None)
        assert json.loads(json.dumps(result))==ref
        print('Verified tran input hashes, metadata and every polygon.')
if __name__=='__main__':main()
