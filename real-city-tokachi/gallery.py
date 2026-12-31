"""Build a single local comparison viewer from the audited, paired captures."""
from pathlib import Path
import base64
import hashlib
import json

groups = {
    '堤防の断面と天端': [75,76,77,78],
    '橋詰と方向別案内': [96,97,98,99,100],
    '立体道路の回帰': [82,83,84],
    '空港ターミナル': [90,92,93,94],
    '帯広駅とホーム': [55,101,102,103]
}
details = {
    75:'十勝川の草地から見上げる天端',76:'札内川の法面と階段',
    77:'十勝川の天端と両側の法面',78:'札内川の堤防に沿う高低差',
    96:'十勝大橋手前の斜め交差と停止線',97:'札内橋西詰の丁字路と床版の取付',
    98:'札内橋東詰の横断歩道と右岸への取付',99:'札内清柳大橋の西詰と中央分離帯',
    100:'鋼製トラスに並ぶ青い方向案内と中央線標示',
    82:'中央壁と坑口',83:'鉄道の下を抜ける4車線の掘割',84:'対面2車線の車道と歩道',
    90:'1階のチェックインカウンターと床',92:'出発ロビーと検査場の吊り案内',
    93:'搭乗口の緑のラインと表示',94:'搭乗橋から見たターミナル',
    55:'改札と開放された通路',101:'階段の踏面と踊り場',
    102:'ホームに向かう乗り口',103:'ホームから改札へ戻る降り口'
}
video='https://www.youtube.com/watch?v='
road='https://www.hkd.mlit.go.jp/ky/kn/dou_kei/hokkaido-02-'
airport='https://www.hokkaido-airports.com/ja/obihiro/floormap'
refs = {
    **{i:['十勝大橋の車載映像',video+'pP6vBgr5qEE'] for i in (75,77,96)},
    **{i:['札内橋・弥生通沿線の車載映像',video+'qi5WLHfxRSI'] for i in (76,78,97,98)},
    **{i:['清柳大橋の走行映像',video+'GOnKXC9WaX4'] for i in (99,100)},
    82:['宮坂建設工業の施工写真','https://www.miyasaka-cc.co.jp/post_result/post_result-4012/'],
    83:['北海道開発局の現地写真（PDF）',road+'023.pdf'],
    84:['北海道開発局の現地写真（PDF）',road+'022.pdf'],
    90:['空港公式 1F',airport+'/'],92:['空港公式 2F',airport+'2f/'],
    **{i:['搭乗時の参考映像',video+'5whBlHX8JP0'] for i in (93,94)},
    **{i:['帯広駅の参考映像',video+'VIbFIbCSXIQ'] for i in (55,101,102,103)}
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
    assert poses['versions'] == {'pre':'0.1.8','post':'0.1.8-R'}
    assert not poses['errors'] and not poses['net']
    hints = captions(poses)
    assert list(hints) == poses['chosen'] == sum(groups.values(),[]) and len(hints)==20
    assert poses['exterior']=={'90':20,'92':4,'93':39,'94':89,'55':0,'101':42,'102':0,'103':42}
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
