"""Local-only gallery. Never copy captured screens into source control."""
from pathlib import Path
import json,shutil
from acquire import HERE,WORK

out=WORK/'comparison'
out.mkdir(exist_ok=True)
test=WORK/'tests'
raw=json.loads((HERE/'results.json').read_text('utf8'))
poses=json.loads((HERE/'poses.json').read_text('utf8'))
notes={
'grocery':'更新後は建物の一階に立体文字と色帯が付き、ガラスの奥に陳列棚が並びます。',
'post':'旧版の汎用店舗から専用の外観に更新。局名、ゆうちょの袖看板、ポストと店内の窓口を見比べられます。',
'square':'南武の曲線舗装と車止めを採用し、川崎版では切妻の駅名と桜の絵柄を保っています。',
'paving':'舗装の継ぎ目、駅前案内図、街路樹の足元と店先へのつながりを確認できます。',
'bank':'川崎信用金庫とクリーニング店に専用の外装を採用。外壁の継ぎ目と角の植栽を確認できます。',
'shelves':'まいばすけっとの入口から青果売場と陳列棚を見る角度です。室内はガラス越しの表示です。',
'row':'一般店舗との重なりを解消したローソンと銀行。川崎のローソン袖看板は新しい棟の柱に合わせました。',
'counter':'ガラス越しに郵便・貯金の窓口を確認できます。店内を歩き回る機能は含みません。',
'street':'駅前の通りに並ぶ建物の間口、看板と庇、路面との境界を見比べられます。',
'name':'南武の新しい駅名標を採用。日本語の字間、英字の長音、隣駅名の横幅、多言語表示と駅番号を確認できます。',
'line':'踏切へ向かう道路の区切りで途切れていた白線を接続しました。',
'lineHigh':'幅7.4mの道路が連続する境界です。旧版で両側4.5mずつ短縮されていた白線がつながりました。',
'cross':'警報機と遮断かんは既存のものです。車両の位置は各版で異なります。',
'crossHigh':'既存の踏切設備と接続道路を上から確認する対照地点です。今回の原版に踏切の制御変更はありません。',
'stopButton':'ホーム上の赤い箱が、透明キャップ付きのボタン、銘板、縦の表示とケーブルを持つ形状に更新されました。作動試験ではありません。',
'squareDark':'夜間の駅名と入口照明を残し、案内看板と広場の見え方を確認しました。',
'postDark':'郵便局の夜間。外の局名表示、ガラス面と窓口の見え方を比較できます。',
'groceryDark':'まいばすけっとの夜間。商品棚と店先の明るさ、赤い立体文字が見える位置です。'}
order=['grocery','shelves','post','counter','row','bank','street','square','paving','name','stopButton','lineHigh','line','crossHigh','cross','squareDark','groceryDark','postDark']
assert set(order)==set(notes)=={p['key'] for p in poses}
slides=[]
for key in order:
    p=next(p for p in poses if p['key']==key)
    slides.append(dict(key=key,group=p['group'],label=p['label'],night=p['night'],note=notes[key]))
    for tag in (['r','u'] if p['night'] else ['old','up','r','u']):
        f=tag+'-'+key+'.jpg'
        shutil.copy2(test/f,out/f)
routes={'movie':'操作動画','ground':'地上 • 登戸駅前','wide':'広域俯瞰','district':'地区俯瞰','free':'自由カメラ','map':'広域地図と現在地','driver':'運転席','follow':'車両追従','north':'向ヶ丘遊園 北口','south':'向ヶ丘遊園 南口','night':'南口の夜間照明','shuku':'宿河原駅前','arcade':'登戸 高架下店舗','hall':'小田急登戸 階段下','bridge':'登戸陸橋 走行試験'}
for k in routes:
    if k!='movie':shutil.copy2(test/('cross-run.jpg' if k=='bridge' else 'ui-'+k+'.jpg'),out/(k+'.jpg'))
shutil.copy2(test/'controls.mp4',out/'controls.mp4')
assert all(x['passed'] for x in raw['walks'].values())
access='登戸駅では広場からJR改札、ホーム、停車中の車両を経て街に戻る約%d m、宿河原駅では改札とホームを往復する約%d mを確認しました。'%(round(raw['walks']['jr']['distance']),round(raw['walks']['shuku']['distance']))
info=dict(views=slides,routes=list(routes.items()),addresses=raw['controls']['addresses'],access=access,**raw['paired'])
first=raw['initial']
info['limits']='表は宿河原を含めた連続再測定です。先行5場面の試験では起動 %.2f秒 → %.2f秒、走行時の最長フレーム %.1fms → %.1fmsでした。起動順、キャッシュ、GPUの使用状況などで変動します。走行は同じ入力で、移動距離には差があります。'%(first['r']['readyMs']/1000,first['u']['readyMs']/1000,first['r']['ride']['maxMs'],first['u']['ride']['maxMs'])
html=(HERE/'gallery.html').read_text('utf8').replace('/*DATA*/{}',json.dumps(info,ensure_ascii=False).replace('</','<\\/'))
(out/'index.html').write_text(html,encoding='utf8')
print('Private gallery',len(slides),'matched locations',len(routes),'control records')
