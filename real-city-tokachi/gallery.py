"""Build a single local comparison viewer from the audited, paired captures."""
from pathlib import Path
import base64
import hashlib
import json

# Each caption follows the active camera, in cab, ground, overhead order.
def details(places):
    return {i:[title+'。運転席から路面の傾きと奥行きを確認できます。',title+'。地上から足元の境目や斜面を見比べられます。',title+'。俯瞰で周囲との高低差や位置関係を確認できます。'] for i,title in places.items()}

groups = {
    '堤防と河川敷': details({67:'十勝川の堤防',68:'札内川の堤防',69:'十勝大橋の取付道路',70:'札内橋の取付道路'}),
    '盛土と縦断勾配': details({71:'帯広・広尾自動車道',72:'国道236号との交差部',73:'鉄道盛土',74:'空港連絡道路'}),
    '橋と高架': details({49:'十勝大橋の斜材と橋面',52:'札内橋の欄干と車道',17:'札内の立体交差',58:'帯広駅の高架ホーム'}),
    '市街地と空港': details({0:'帯広駅北口の広場',2:'柏林台の国道38号沿い',1:'札内北栄町の住宅街',4:'空港ターミナルの車寄せ'})
}

def build():
    poses = json.loads(Path('views/poses.json').read_text('utf8'))
    assert poses['versions'] == {'pre':'0.1.7','post':'0.1.7-R'}
    assert not poses['errors'] and not poses['net']
    hints = {i:dict(zip('cda', v, strict=True)) for g in groups.values() for i,v in g.items()}
    assert list(hints) == poses['chosen'] and len(hints) == 16
    entries = {(x['tag'],x['idx'],x['mode']):x for x in poses['list']}
    assert len(entries) == len(poses['list']) == 96
    images = {}
    for idx in hints:
        for mode in 'cda':
            pair = [entries[tag,idx,mode] for tag in ['pre','post']]
            assert pair[0]['eye'][::2] == pair[1]['eye'][::2]
            assert all(abs(a-b)<1e-7 for a,b in zip(pair[0]['target'],pair[1]['target']))
            for field in ['fov','aspect']:
                assert pair[0][field] == pair[1][field], (idx,mode,field)
            for item in pair:
                name = f"{item['tag']}-{idx}{mode}"
                assert item['name'] == name and not item['gl']
                raw = Path('views',name+'.jpg').read_bytes()
                assert hashlib.sha256(raw).hexdigest() == item['sha256'], name
                images[name] = 'data:image/jpeg;base64,'+base64.b64encode(raw).decode('ascii')
    data = dict(buttons=poses['buttons'],chosen=poses['chosen'],hints=hints,
                groups={name:list(g) for name,g in groups.items()},images=images)
    html = Path('compare.html').read_text('utf8')
    assert html.count('__DATA__') == 1
    script = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    Path('景観比較.html').write_text(html.replace('__DATA__',script),'utf8')

if __name__ == '__main__':
    build()
