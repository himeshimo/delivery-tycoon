from pathlib import Path
import json,sys
sys.path.insert(0,'lib')
import osmium
data=json.loads(Path('../src/osm.json').read_text(encoding='utf8'))
tour=data['tour']; W=set(tour['ways'])
count=0
matched=[]
for obj in osmium.FileProcessor('hokkaido.osm.pbf',osmium.osm.RELATION):
    if obj.tags.get('type','')!='restriction':continue
    count+=1
    refs=[(n.type,n.role,n.ref) for n in obj.members]
    if any(typ=='w' and r in W and role=='from' for typ,role,r in refs):matched.append([obj.id,refs,dict(obj.tags)])
print(count,'restriction relations in Hokkaido, of which', len(matched),'include route ways as from',matched[:30])
Path('restrictions.json').write_text(json.dumps(matched,ensure_ascii=False,indent=2),encoding='utf8')
