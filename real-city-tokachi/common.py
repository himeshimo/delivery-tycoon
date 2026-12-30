from pathlib import Path
import sys,os,json,math
os.chdir(Path(__file__).resolve().parent)
sys.path.insert(0,'lib')
def xy(lon,lat):return (round((lon-143.2)*81650,2),round((42.92-lat)*111094,2))
def read(where='osm/region.ndjson'):
 with open(where,encoding='utf8') as f:
  for r in f:
   a=json.loads(r)
   yield a.get('id'),a.get('tags',{}),[xy(*p) for p in a['coords']],a
def save(p,r):
 Path(p).write_text(json.dumps(r,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def center(q):
 return tuple(round((min(a)+max(a))/2,1) for a in zip(*q))
def flat(q):
 return [round(x*10) for p in q for x in p]
def near(p,q,d):
 return math.dist(p,q)<d
if __name__=='__main__':
 for i,t,q,a in read():
  x,z=center(q)
  name=t.get('name','')
  if (t.get('railway')=='station' or any(n in name for n in ('フレスポ','柏林台駅','北栄町','空港','札内西','スズラン','帯広駅')) or t.get('aeroway')=='terminal') and len(q)<250:
   print(i,x,z,name,t.get('railway',''),t.get('amenity',''),t.get('aeroway',''),t.get('building',''))
