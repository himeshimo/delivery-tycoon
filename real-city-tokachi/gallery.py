"""Build a single local comparison viewer from the audited, paired captures."""
from pathlib import Path
import base64
import hashlib
import json

groups = {
    '堤防と既存の橋': [75,76,69,70],
    '札内清柳大橋と立体道路': [79,80,82,83,84],
    '空港への道路': [85,87,88],
    '空港とターミナル': [89,90,92,95],
    '重点4地区': [0,1,2,3]
}

details = {
    75:'草地の斜面と堤防上の道',76:'堤防に沿う道の断面',
    69:'音更側の橋詰と車道',70:'帯広側から札内橋へ上がる勾配',
    79:'清柳大橋へ続く道と歩道',80:'橋面の高さと両岸の堤防',
    82:'公園下のトンネルと中央壁',83:'鉄道の下を抜ける4車線の掘割',84:'対面2車線と歩道の高低差',
    85:'本線と合流車線',87:'空港方面の分岐と取付道路',88:'旧広尾道路と自動車道の上下関係',
    89:'駐車場から玄関までの歩行動線',90:'1階の搭乗手続きカウンター',
    92:'出発ロビーと検査場の位置関係',95:'屋内展望ホールから見える駐機場',
    0:'帯広駅の北口広場',1:'札内北栄町の宅地の並び',2:'柏林台の幹線道路と沿道店舗',3:'稲田の店舗と駐車場'
}
video='https://www.youtube.com/watch?v='
road='https://www.hkd.mlit.go.jp/ky/kn/dou_kei/hokkaido-02-'
airport='https://www.hokkaido-airports.com/ja/obihiro/floormap'
refs = {
    69:['十勝大橋の参考映像',video+'pP6vBgr5qEE'],
    **{i:['札内橋・弥生通沿線の参考映像',video+'qi5WLHfxRSI'] for i in (70,79,80)},
    79:['清柳大橋の走行映像',video+'GOnKXC9WaX4'],80:['清柳大橋の走行映像',video+'GOnKXC9WaX4'],
    82:['宮坂建設工業の施工写真','https://www.miyasaka-cc.co.jp/post_result/post_result-4012/'],
    83:['北海道開発局の現地写真（PDF）',road+'023.pdf'],
    84:['北海道開発局の現地写真（PDF）',road+'022.pdf'],
    **{i:['広尾道の参考映像',video+'U5_v0B6GzAg'] for i in (85,87,88)},
    89:['空港駐車場の参考映像',video+'YrC9fGKeSE0'],
    90:['空港公式 1F',airport+'/'],92:['空港公式 2F',airport+'2f/'],95:['空港公式 3F',airport+'3f/'],
    0:['帯広駅の参考映像',video+'VIbFIbCSXIQ']
}

def captions(poses):
    hints={}
    for i,caption in details.items():
        hints[i] = dict(d='徒歩の目線で見る'+caption+'。',a='上空から見る'+poses['buttons'][i][0]+'と周辺の配置。',
                        c='運転席の高さで見る'+caption+'。')
    for i,stop in poses['exterior'].items():
        hints[int(i)]['c']='館内の運転席比較は屋外の「'+poses['buttons'][stop][0]+'」で撮影しています。'
    return hints

def build():
    poses = json.loads(Path('views/poses.json').read_text('utf8'))
    assert poses['versions'] == {'pre':'0.1.7-R','post':'0.1.8'}
    assert not poses['errors'] and not poses['net']
    hints = captions(poses)
    assert list(hints) == poses['chosen'] == sum(groups.values(),[]) and len(hints)==20
    assert poses['exterior']=={'90':20,'92':4,'95':39}
    entries = {(x['tag'],x['idx'],x['mode']):x for x in poses['list']}
    assert len(entries) == len(poses['list']) == 120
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
                assert item['stop']==(poses['exterior'].get(str(idx),idx) if mode=='c' else idx)
                assert item['name'] == name and not item['gl']
                raw = Path('views',name+'.jpg').read_bytes()
                assert hashlib.sha256(raw).hexdigest() == item['sha256'], name
                images[name] = 'data:image/jpeg;base64,'+base64.b64encode(raw).decode('ascii')
    data = dict(buttons=poses['buttons'],chosen=poses['chosen'],hints=hints,
                groups=groups,refs=refs,exterior=poses["exterior"],images=images)
    model = [[i,poses['buttons'][i][0],details[i],refs.get(i),
              poses['buttons'][i][2][3],poses['buttons'][i][2][5]] for i in hints]
    ref = Path('checks18/reference.html').read_text('utf8')
    assert ref.count('__REFERENCE__')==1
    Path('実景照合.html').write_bytes(ref.replace('__REFERENCE__', json.dumps(model,ensure_ascii=False)).encode())
    html = Path('compare.html').read_text('utf8')
    assert html.count('__DATA__') == 1
    script = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    Path('景観比較.html').write_text(html.replace('__DATA__',script),'utf8')

if __name__ == '__main__':
    build()
