import sys, pathlib, urllib.request as req, math, time, functools, gzip
sys.path.insert(0, str(pathlib.Path(__file__).parent / 'packages'))
from pmtiles.tile import deserialize_header, deserialize_directory, zxy_to_tileid, find_tile
import mapbox_vector_tile as mvt
from pathlib import Path
URL='https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/optimal_bvmap-v1.pmtiles'
cache=Path('cache')
cache.mkdir(exist_ok=True)
@functools.lru_cache(maxsize=512)
def fetch(start,size):
    p = cache / f'{start}-{size}'
    if p.exists() and p.stat().st_size==size: return p.read_bytes()
    for i in range(4):
        try:
            print('Range',start,size,flush=True)
            with req.urlopen(req.Request(URL,headers={'Range':f'bytes={start}-{start+size-1}'}),timeout=20) as r:
                b=r.read(size)
                assert len(b)==size and r.headers['Content-Range'].startswith(f'bytes {start}-')
                p.write_bytes(b)
                return b
        except Exception:
            if i==3: raise
            time.sleep(i+1)
head=fetch(0,16384)
h=deserialize_header(head[:127])
root=deserialize_directory(head[h['root_offset']:h['root_offset']+h['root_length']])
@functools.lru_cache()
def subdir(pos,length):
    return deserialize_directory(fetch(h['leaf_directory_offset']+pos,length))
def locate(z,x,y):
    t=zxy_to_tileid(z,x,y)
    d=root
    for i in range(4):
        e=find_tile(d,t)
        if e is None:return None
        if e.run_length:
            return (h['tile_data_offset']+e.offset,e.length)
        d=subdir(e.offset,e.length)
def project(lon,lat,z=16):
    return int((lon+180)/360*(1<<z)),int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*.5*(1<<z))
def decode(b):
    return mvt.decode(gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b,default_options={'y_coord_down':True})
def gettiles(bounds,z=16):
    positions={}
    for w,s,e,n in bounds:
        x0,y0=project(w,n,z)
        x1,y1=project(e,s,z)
        for x in range(x0,x1+1):
            for y in range(y0,y1+1):
                info=locate(z,x,y)
                if info: positions[x,y]=info
    chunks=[]
    for key,(off,length) in sorted(positions.items(),key=lambda t:t[1][0]):
        if chunks and chunks[-1][1]+8192>=off and off-chunks[-1][0]<1500000:
            chunks[-1][1]=off+length
            chunks[-1][2].append(key)
        else: chunks.append([off,off+length,[key]])
    print('Tiles',len(positions),'Chunks',len(chunks),'Bytes',sum(e-s for s,e,_ in chunks),flush=True)
    for s,e,keys in chunks:
        raw=fetch(s,e-s)
        for key in keys:
            off,length=positions[key]
            yield key,raw[off-s:off-s+length]
city=(143.104,42.864,143.290,42.955)
airport=(143.203,42.725,143.230,42.748)
if __name__=='__main__':
    print(h)
    for i,(key,raw) in enumerate(gettiles([city,airport])):
        if i%160==0:
            print(key)
            for k,d in decode(raw).items():
                if d['features']:
                    f=d['features'][0]
                    print(k,d['extent'],len(d['features']), f['id'], f['geometry']['type'], f['properties'])
