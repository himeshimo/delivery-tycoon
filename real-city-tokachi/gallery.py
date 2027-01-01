"""Build a single local comparison viewer from the audited, paired captures."""
from pathlib import Path
import base64
import hashlib
import json

groups = {
    '交差点の灯器と地名板': [104, 105, 106, 107],
    '国道38号・柏林台と札内': [108, 109, 110, 111],
    '駅前・白樺通・弥生通': [112, 113, 114, 115],
    '稲田と北栄町の店先': [116, 117, 118, 119],
    '住宅地と道道109号': [120, 121, 122, 123],
}
details = {
    104: '深緑の支柱と横型灯器、速度・駐車規制の組み合わせ',
    105: '縦型の灯器、交差点名板と一体型街灯',
    106: '駅への見通しと横断歩道の切り下げ',
    107: '高架下へ続く道と交差点の灯器',
    108: '赤い庇と縦の外壁材',
    109: '柏林台駅前のガラス面と橙色の帯',
    110: '国道38号沿いの正面と進入路',
    111: '札内中央の軒下と色帯',
    112: '駅前の豚丼店の木格子と暖簾',
    113: '本店の店頭・歩道境界',
    114: '白樺通の平屋店舗と駐車場',
    115: '弥生通りの赤いファサードと入口',
    116: '通路側のガラスと軒下',
    117: '木調のルーバーと外構',
    118: '稲田の大型店の連続窓と電飾帯',
    119: '北栄町の併用住宅と美容室のガラス扉',
    120: '住宅の外装と屋外タンク（配置は推定）',
    121: '側庭と外装の違い（個別宅は推定）',
    122: '電線・側溝と家ごとの屋根の違い',
    123: '積雪時に路肩を示す固定式視線誘導柱（位置は推定）',
}
refs = {
    104: ['駅南の交差点写真', 'https://obihiro.goguynet.jp/2024/04/24/obihiro_news_shingou/'],
    105: ['北海道新聞', 'https://www.hokkaido-np.co.jp/article/1197005/'],
    106: ['帯広市街の街路写真', 'https://geo.skygrass.net/townscape/01/obihiro/obihiro.html'],
    107: ['ホテル公式の道順写真', 'https://www.jrhotels.co.jp/obihiro/access/car.html'],
    108: ['店舗・所在地資料', 'https://tabelog.com/hokkaido/A0111/A011101/1009477/'],
    109: ['店舗・所在地資料', 'https://store.seicomart.co.jp/detail.php?nbr=21198'],
    110: ['店舗・所在地資料', 'https://tabelog.com/hokkaido/A0111/A011103/1025758/'],
    111: ['店舗・所在地資料', 'https://map.yahoo.co.jp/v3/place/F6tuG3b4Vao'],
    112: ['店舗・所在地資料', 'https://www.ekiten.jp/shop_1829834/'],
    113: ['店舗・所在地資料', 'https://tabelog.com/hokkaido/A0111/A011101/1000012/dtlphotolst/4/smp2/'],
    114: ['店舗・所在地資料', 'https://obihiro.goguynet.jp/2022/08/28/mcdonalds_obihiro_newopen/'],
    115: ['店舗・所在地資料', 'https://store.kitamura.jp/kitamura/detail/4085/'],
    116: ['店舗・所在地資料', 'https://tabelog.com/hokkaido/A0111/A011101/1073339/'],
    117: ['店舗・所在地資料', 'https://tabelog.com/hokkaido/A0111/A011101/1049359/'],
    118: ['店舗・所在地資料', 'https://search.edion.com/e_store/spot/detail?code=0000020142'],
    119: ['店舗・所在地資料', 'https://tiaretreeco.com/'],
    120: ['タンクの形状資料', 'https://www.sundia.co.jp/model/model_490/'],
    121: ['地域の屋根・外装事例', 'https://www.cryptn.net/2025/11/7267/'],
    122: ['北海道の屋根形式', 'https://cubecise.com/archives/2840'],
    123: ['北海道開発局・設計要領', 'https://www.hkd.mlit.go.jp/ky/kn/dou_ken/ud49g70000001riu-att/splaat0000003vgr.pdf#page=57'],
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
    assert poses['versions'] == {'pre':'0.1.8-R','post':'0.1.9'}
    assert not poses['errors'] and not poses['net']
    hints = captions(poses)
    assert list(hints) == poses['chosen'] == sum(groups.values(),[]) and len(hints)==20
    assert poses['exterior']=={}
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
