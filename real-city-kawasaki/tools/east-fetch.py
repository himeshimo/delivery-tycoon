"""Fetch and validate the 0.2.2 eastern candidate area. Offline unless --online."""
from pathlib import Path
import argparse, datetime, hashlib, json, math, subprocess
from urllib import parse,request
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'work'/'east-cache'
DATA=ROOT/'data'
BASE=ROOT/'sources'/'base'
OX,OY,SX,SY=139.5685,35.616,90596,110950
def lon(x):return OX+x/SX
def lat(y):return OY+y/SY
def box(x0,y0,x1,y1):return ','.join(format(a,'.7f') for a in (lat(y0),lon(x0),lat(y1),lon(x1)))
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def digest(b):return hashlib.sha256(b).hexdigest()
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def read(p):return json.loads(p.read_bytes())
def fetch(url,body=None):
    req=request.Request(url,body,headers={'User-Agent':'REALCITY/0.2.2 Kawasaki local study'})
    with request.urlopen(req,timeout=120) as r:return r.read()
def acquire(name,url,body=None):
    file=CACHE/name
    if not file.exists() and ARGS.online:
        b=fetch(url,body)
        write(CACHE/(name+'.meta'),dict(url=url,retrieved=now(),bytes=len(b),sha256=digest(b)))
        file.write_bytes(b)
    b=file.read_bytes()
    meta=read(CACHE/(name+'.meta'))
    assert meta['url']==url and meta['sha256']==digest(b)
    return b,meta
def osmget():
    query='[out:json][timeout:80][bbox:'+box(720,-1270,2280,1270)+'''];
(way[highway];
way[railway~"^(rail|light_rail|tram|narrow_gauge|platform)$"];
way[waterway~"^(river|stream|canal|drain|ditch|riverbank)$"];
wr[natural~"^(water|wood|grassland|scrub)$"];
wr[landuse~"^(forest|grass|meadow|recreation_ground|village_green)$"];
wr[leisure~"^(park|garden|nature_reserve)$"];
nw[railway~"^(station|halt|level_crossing|crossing|subway_entrance)$"];
nw[public_transport~"^(platform|station)$"];
node[highway~"^(traffic_signals|crossing|stop|give_way|traffic_mirror|street_lamp|bus_stop)$"];
node[place~"^(neighbourhood|suburb|quarter|locality|city_block|village)$"];
nw[amenity~"^(restaurant|fast_food|cafe|food_court|ice_cream|pharmacy|bank|post_office|parking)$"];
nw[shop];way[building][building!=no];relation[type=restriction];);out body geom;'''
    target=CACHE/'osm.json'
    if not target.exists() and ARGS.online:
        for host in ['https://maps.vk.com/osm/tools/overpass/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter']:
            try:
                b=fetch(host,parse.urlencode({'data':query}).encode())
                d=json.loads(b)
                if not d.get('elements') or d.get('remark'):raise ValueError(d.get('remark'))
                write(CACHE/'osm.meta',dict(source=host,query=query,acquired=now(),bytes=len(b),rawSHA256=digest(b)))
                target.write_bytes(b)
                print('OSM',host,len(b),d['osm3s']['timestamp_osm_base'],len(d['elements']),flush=True)
                break
            except (ValueError,OSError) as e:print(host,e,flush=True)
    meta=read(CACHE/'osm.meta')
    assert meta['query']==query and digest(target.read_bytes())==meta['rawSHA256']
def catalog(k):
    url='https://api.plateauview.mlit.go.jp/datacatalog/citygml/r:'+','.join(format(v,'.7f') for v in (lon(785),lat(-1140),lon(2140),lat(1140)))+'?types='+k
    c=json.loads(acquire(k+'.json',url)[0])
    city,=[a for a in c['cities'] if a['cityCode']=='14130' and a['year']==2022]
    fs=sorted(city['files'][k],key=lambda p:p['code'])
    assert [r['code'] for r in fs]=='53393426 53393427 53393436 53393437 53393446 53393447'.split()
    print(k,city['year'],city['spec'],len(fs),[a['code'] for a in fs],flush=True)
    return url,city,fs
def getgml(k):
    _,_,fs=catalog(k)
    for r in fs:
        assert r['url'].startswith('https://assets.cms.plateau.reearth.io/assets/')
        data,_=acquire(k+'-'+r['code']+'.gml',r['url'])
        print(k,r['code'],len(data),flush=True)
def pngheight(data):
    import struct,zlib
    assert data.startswith(b'\x89PNG\r\n\x1a\n')
    width,height,bits,mode,_,_,interlaced=struct.unpack('>IIBBBBB',data[16:29])
    assert (width,height,bits,interlaced)==(256,256,8,0) and mode in [2,6],(width,height,bits,mode,interlaced)
    ch=3 if mode==2 else 4
    k=8;idat=[]
    while k<len(data):
        n=struct.unpack('>I',data[k:k+4])[0]
        if data[k+4:k+8]==b'IDAT':idat.append(data[k+8:k+8+n])
        k+=12+n
    raw=zlib.decompress(b''.join(idat))
    stride=ch*width;last=bytearray(stride);out=[]
    for y in range(height):
        k=y*(stride+1);flag=raw[k];line=bytearray(raw[k+1:k+1+stride])
        assert flag<=4
        for x in range(stride):
            a=line[x-ch] if x>=ch else 0
            b=last[x];c=last[x-ch] if x>=ch else 0
            if flag==4:
                p=a+b-c;d,e,f=abs(p-a),abs(p-b),abs(p-c)
                offset=a if d<=e and d<=f else b if e<=f else c
            else:offset=(0,a,b,(a+b)//2)[flag]
            line[x]=(line[x]+offset)&255
        for i in range(0,stride,ch):
            v=(line[i]<<16)+(line[i+1]<<8)+line[i+2]
            out.append(None if v==8388608 or (ch==4 and line[i+3]==0) else (v-16777216 if v>8388608 else v)/100)
        last=line
    return out
def dem():
    def uv(x,y,z):
        n=256*2**z
        return (lon(x)+180)/360*n-.5,(1-math.asinh(math.tan(math.radians(lat(y))))/math.pi)*n/2-.5
    x0,y0,step,cols,rows=768,-1024,8,161,257
    out=[None]*(cols*rows)
    records=[];used={}
    for name,z in [('dem5a_png',15),('dem_png',14)]:
        tiles={};used[name]=0
        def pixel(i,j):
            key=f'{name}-{z}-{i//256}-{j//256}.png'
            if key not in tiles:
                url=f'https://cyberjapandata.gsi.go.jp/xyz/{name}/{z}/{i//256}/{j//256}.png'
                try:
                    b,meta=acquire(key,url)
                    vals=pngheight(b)
                    assert len(vals)==65536
                    records.append(meta);tiles[key]=vals
                except OSError as e:
                    print(url,e)
                    if name!='dem5a_png':raise
                    tiles[key]=[None]*65536
            return tiles[key][j%256*256+i%256]
        for k,v in enumerate(out):
            if v is not None:continue
            x=x0+(k%cols)*step;y=y0+(k//cols)*step
            u,v=uv(x,y,z);i,j=math.floor(u),math.floor(v)
            a=u-i;b=v-j
            r,s,t,d=pixel(i,j),pixel(i+1,j),pixel(i,j+1),pixel(i+1,j+1)
            if None in (r,s,t,d):continue
            h=(r*(1-a)+s*a)*(1-b)+(t*(1-a)+d*a)*b
            out[k]=math.floor(h*100+.5)/100
            used[name]+=1
        if None not in out:break
    assert None not in out
    ref=read(BASE/'dem.json');old=ref['heights']
    comp=[abs(old[j*ref['n']+224+i]-out[j*cols+i]) for j in range(257) for i in range(33)]
    stats=dict(overlap=len(comp),nonZero=sum(v>0 for v in comp),maxDelta=max(comp),min=min(out),max=max(out))
    print('DEM',stats,used,len(records))
    d=dict(origin=[OX,OY],scale=[SX,SY],step=step,rows=rows,cols=cols,x0=x0,y0=y0,heights=out,used=used,records=records,date=max(m['retrieved'] for m in records),stats=stats,source='国土地理院 地理院タイル（標高タイル）を加工して作成 https://maps.gsi.go.jp/development/ichiran.html')
    write(DATA/'east-dem.json',d)
def citygml(k):
    import xml.etree.ElementTree as ET
    from collections import Counter
    import shapely as sh
    from shapely.geometry import mapping
    url,city,fs=catalog(k)
    clip=[840,-1024,2100,1024]
    window=sh.box(*clip)
    files=[];scanned=set();features=[];buildings=[];heights=[];creation=Counter()
    def xyz(r):
        v=list(map(float,r.findtext('.//{*}posList').split()))
        if len(v)%3:raise ValueError('Not XYZ')
        return [((X-OX)*SX,(Y-OY)*SY,Z) for Y,X,Z in zip(v[::3],v[1::3],v[2::3])]
    def jsround(x,n):
        f=math.floor(x*n+.5)
        return f//n if f%n==0 else f/n
    def bldg(b,counts):
        parts=[]
        for r in b.findall('.//{*}lod1Solid//{*}LinearRing'):
            seq=xyz(r)
            lo=min(p[2] for p in seq);hi=max(p[2] for p in seq)
            p=[]
            for x,y,z in seq:
                pt=(jsround(x,10),jsround(y,10))
                if not p or pt!=p[-1]:p.append(pt)
            if p[0]==p[-1]:p.pop()
            if len(p)>=3 and hi-lo<.25 and sh.Polygon(p).area>.2:parts.append((lo,p))
        assert parts
        p=min(parts,key=lambda a:a[0])[1]
        x,y=[sum(v)/len(v) for v in zip(*p)]
        if not clip[0]<=x<=clip[2] or not clip[1]<=y<=clip[3]:return
        usage=b.findtext('.//{*}usage');h=float(b.findtext('.//{*}measuredHeight') or 0)
        if 0<h<500:counts['measured']+=1
        else:
            Z=[q[2] for r in b.findall('.//{*}lod1Solid//{*}LinearRing') for q in xyz(r)]
            h=max(Z)-min(Z);counts['lod1Delta']+=1
        assert .1<h<500 and usage
        poly=sh.Polygon(p)
        if not poly.is_valid:counts['invalid']+=1
        heights.append(h)
        buildings.append([jsround(h,100),[c for v in p for c in v],usage])
        counts['lod1']+=1
    def tran(r,counts):
        def project(r):
            v=xyz(r)
            assert all(z==0 for x,y,z in v)
            return [(x,y) for x,y,z in v]
        q,=r.findall('.//{*}lod1MultiSurface//{*}Polygon')
        p=sh.Polygon(project(q.find('{*}exterior')),[project(m) for m in q.findall('{*}interior')])
        if not p.intersects(window):return
        if not p.is_valid:
            p=sh.make_valid(p)
            counts['invalid']+=1
        g=sh.intersection(sh.set_precision(p,.01),window,grid_size=.01)
        for i,part in enumerate(sh.get_parts(g)):
            if part.geom_type!='Polygon' or part.is_empty:continue
            geo=mapping(part)
            geo['coordinates']=[[[round(x,2),round(y,2)] for x,y in s] for s in geo['coordinates']]
            features.append(dict(type='Feature',id=uid+(':'+str(i) if i else ''),geometry=geo,
                properties=dict(sectionType=r.findtext('.//{*}sectionType'),function=r.findtext('.//{*}function'),mesh=f['code'])))
    for f in fs:
        assert f['url'].startswith('https://assets.cms.plateau.reearth.io/assets/')
        attr=f['code'];data,meta=acquire(k+'-'+attr+'.gml',f['url'])
        model=ET.fromstring(data)
        envelope=model.find('.//{*}Envelope')
        assert envelope.get('srsName').endswith('EPSG/0/6697') and envelope.get('srsDimension')=='3'
        counts=Counter();base=len(features)+len(buildings)
        for e in model.findall('.//{*}Building' if k=='bldg' else './/{*}Road'):
            uid=e.attrib['{http://www.opengis.net/gml}id']
            assert uid not in scanned
            scanned.add(uid)
            counts['scanned']+=1;creation[e.findtext('.//{*}creationDate')]+=1
            (bldg if k=='bldg' else tran)(e,counts)
        files.append({**meta,'code':attr,'year':city['year'],'spec':city['spec'],'cityCode':'14130','kept':len(features)+len(buildings)-base,'counts':counts})
        print(k,attr,counts,flush=True)
    m=dict(catalog=url,files=files,origin=[OX,OY],scale=[SX,SY],extent=clip,failed=0,creationDate=creation,source='3D都市モデル（Project PLATEAU）川崎市2022年度（川崎市・国土交通省）を加工して作成。対象範囲の切り出しと座標・属性変換。',
        sourceURL='https://www.geospatial.jp/ckan/dataset/plateau-14130-kawasaki-shi-2022',license='CC BY 4.0 https://creativecommons.org/licenses/by/4.0/')
    if k=='bldg':
        prev=read(BASE/'plateau.json')
        old={tuple(p) for h,p,u in prev['buildings'][:8325]}
        m['usageCodes']=prev['metadata']['usageCodes']
        m['buildingSHA256']=digest(json.dumps(buildings,separators=(',',':')).encode())
        m['stats']=dict(scanned=len(scanned),kept=len(buildings),exactOverlap=sum(tuple(p) in old for h,p,u in buildings),minHeight=min(heights),maxHeight=max(heights))
        print(k,m['stats'])
        write(DATA/'east-plateau.json',dict(buildings=buildings,metadata=m))
    else:
        m['stats']=dict(scanned=len(scanned),kept=len(features),sectionType=Counter(f['properties']['sectionType'] for f in features))
        print(k,m['stats'])
        write(DATA/'east-roadsource.json',dict(type='FeatureCollection',features=features,metadata=m))
def verify():
    import shapely as sh
    from shapely.geometry import shape,LineString,Point
    from collections import defaultdict
    d=read(DATA/'east-dem.json')
    assert d['step']==8 and d['x0']==768 and d['y0']==-1024 and d['cols']==161 and d['rows']==257
    assert sum(d['used'].values())==len(d['heights'])==161*257
    ref=read(BASE/'dem.json')
    delta=[abs(ref['heights'][j*257+224+i]-d['heights'][j*161+i]) for j in range(257) for i in range(33)]
    print('Elevation overlap',len(delta),'max delta',max(delta))
    assert max(delta)==0
    pl=read(DATA/'east-plateau.json')
    old=read(BASE/'plateau.json')
    oldByRing={tuple(p):(h,u) for h,p,u in old['buildings']}
    matching=0
    for h,p,u in pl['buildings']:
        assert h and u and sh.Polygon(list(zip(p[::2],p[1::2]))).is_valid
        if tuple(p) in oldByRing:
            assert oldByRing[tuple(p)]==(h,u)
            matching+=1
    print('All equivalent buildings share exact coordinates, height and usage',matching)
    assert matching==pl['metadata']['stats']['exactOverlap']
    tran=read(DATA/'east-roadsource.json')
    assert all(shape(f['geometry']).is_valid for f in tran['features'])
    print('Valid tran shapes',len(tran['features']))
    osm=read(DATA/'east-osm.json');co=read(BASE/'osm.json')
    assert osm['meta']['missingGeometry']==0
    for layer in ('roads','rails','waterlines'):
        src=defaultdict(list)
        for r in osm[layer]:
            p=r['p'];src[r['id']].append(LineString(list(zip(p[::2],p[1::2]))))
        checks=[];missing=[]
        for r in co[layer]:
            p=r['p']
            for x,y in (p[:2],p[-2:]):
                if x!=1024:continue
                gap=min((line.distance(Point(x,y)) for line in src[r['id']]),default=math.inf)
                checks.append(gap)
                if gap>.01:missing.append((r['id'],gap))
        print(layer,'prior boundary endpoints',len(checks),'max gap m',max(checks),'over 1cm',missing)
        assert not missing,'Review source changes before merging the east region'
    assert len([p for p in osm['platforms'] if p.get('railway')=='platform' and abs(p['x']-1024)<200])==2
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--online',action='store_true')
    parser.add_argument('tasks',nargs='*')
    ARGS=parser.parse_args()
    CACHE.mkdir(parents=True,exist_ok=True)
    def osm():
        osmget()
        subprocess.run(['node',str(ROOT/'tools/east-fetch-osm.cjs')],check=True)
    jobs={'osm':osm,'tran':lambda:citygml('tran'),'bldg':lambda:citygml('bldg'),'dem':dem,'verify':verify}
    if set(ARGS.tasks)-set(jobs):parser.error('Unknown task')
    for phase in (('osm','bldg','tran','dem'),('verify',)):
        with ThreadPoolExecutor(max_workers=3) as pool:
            for result in pool.map(lambda k:jobs[k](),[k for k in phase if k in (ARGS.tasks or ['verify'])]):pass
