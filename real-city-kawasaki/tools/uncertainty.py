"""Export the per-road assumptions and read-only source checks without web access."""
from pathlib import Path
from collections import Counter
import csv,json,hashlib
root=Path(__file__).resolve().parents[1]
def read(name):return json.loads((root/name).read_text(encoding='utf-8-sig'))
d=read('data/network.json')
osm=read('data/osm.json')
ex=read('data/streets-extra.json')
p=read('evidence/profile.json')['after']
suspect={x[0] for x in p['worst']}
atlas=json.loads((root/'road-atlas.js').read_text(encoding='utf8').split('const RoadAtlas=')[1].strip()[:-1])
e=root/'evidence'
by={r['i']:r for r in d['ways']}
with (e/'estimates.csv').open('w',encoding='utf-8-sig',newline='') as f:
 c=csv.writer(f);c.writerow(['way','道路名','種別','採用','基準幅m','幅根拠','車線数タグ','車線配分','一方通行タグ','アクセス','車両制限','面との中心線一致率','中心線未被覆m','要確認','高さ'])
 for i,q in enumerate(osm['roads']):
  r=by.get(i,{})
  unknown='橋の縦断推定' if q['bridge'] else '地中は描画省略' if q['tunnel'] else '補間・補正'
  note=[]
  if r.get('reviewBeforeRouting'):note.append('通行判定保留')
  if q['id'] in suspect:note.append('4m区間の急変')
  if r.get('tranFraction',1)<.5:note.append('面と不一致')
  flag=r.get('method','bridge' if q['bridge'] else 'tunnel' if q['tunnel'] else 'supplement')
  c.writerow([q['id'],q.get('name'),q.get('kind'),flag,r.get('nominal',q.get('width')),r.get('widthSource','OSM' if q.get('width') else 'estimate'),q.get('lanes'),r.get('laneSplit'),q.get('oneway'),q.get('access'),q.get('motor_vehicle'),r.get('tranFraction'),r.get('axisMissing'),' '.join(note),unknown])
t={a[0]:a[3] for a in ex['nodes']}
with (e/'markings.csv').open('w',encoding='utf-8-sig',newline='') as f:
 c=csv.writer(f);c.writerow(['OSMノード','X東m','Y北m','角度推定rad','幅m','停止線方向推定','一方通行','点字タグ','横断種別','標示原典'])
 for x,y,a,b,sg,one,tac,id in atlas['zebra']:
  c.writerow([id,x,y,a,b,sg,one,tac,t[id].get('crossing'),t[id].get('crossing:markings') or '推定'])
edges={tuple(d['edges'][i][:2]) for i in d['usableEdges']}
for k in 'FGJK':
 v=d[k]['vertices']
 assert all((a,b) in edges for a,b in zip(v,v[1:]))
same={}
for name in ('osm','plateau','dem'):
 f=root/'data'/(name+'.json')
 same[name]=hashlib.sha256(f.read_bytes()).hexdigest()
 if name=='plateau':assert read('data/plateau.json')['buildings'][:8325]==read('sources/base/plateau.json')['buildings']
print('usable edges',len(d['usableEdges']),'F G J K checked',Counter(q['laneSplit'] for q in by.values()))
(e/'source-check.json').write_text(json.dumps(dict(sha256=same,usableEdges=len(d['usableEdges']),travelEdgesVerified={k:len(d[k]['vertices'])-1 for k in 'FGJK'},laneSource=Counter(q['laneSplit'] for q in by.values())),indent=2),encoding='utf8')
