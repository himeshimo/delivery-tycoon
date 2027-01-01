"""Offline local-only acceptance record. Never include imagery in the source archive."""
from results import load,WORK,T,HERE
import json,shutil
out=WORK/'comparison'
out.mkdir(exist_ok=True)
results=load('results',HERE)
points={p['key']:p for p in load('points')}
assert len(points)==24
shots=[]
def group(name,notes):
    for k,v in notes.items():
        shot=points[k]
        for letter in ['r','u']:
            fn=letter+'-'+k+'.jpg'
            shutil.copy2(T/fn,out/fn)
        shots.append(dict(key=k,label=shot['label'],group=name,note=v,night=shot['night']))
group('橋と坂道',{
 'landing':'谷底へ落ち込む区間を、交差点から延びる約68 mの取付部に修正しました。勾配の最大値はモデル上で60.91%から10.37%になりました。',
 'deckSide':'橋と取付部の下にある道路を残し、桁と盛土の区間を分けました。実測図のない部分は推定です。',
 'deck':'一般道と同じ南武のアスファルトを橋面に使用。中央線と路肩の向き、骨材やタイヤの通り跡を確認できます。',
 'deckLight':'同じ位置で夜間照明を確認します。橋の高さと防護柵は0.3.2-Uを維持しています。',
 'ramp':'登戸陸橋の取付部です。路面材の切り替わりと白線、縁石のつながりを比較できます。',
 'hill':'高架脇に残る坂道です。計算上の道路横断方向の傾斜を補正し、線路近くの標高は保護しています。'})
group('道路と交差点',{
 'zebra':'同じ高さの道路が交わる場所を一つの面に分割。横断歩道や停止線は元の位置を維持しました。',
 'pov':'登戸駅南側の走行開始位置です。旧版も左車線に合わせて撮影しました。走行動画は「操作・回帰試験」で確認できます。',
 'junction':'交差部で車道を歩道より優先し、隣り合う道路の外縁をつなぎました。',
 'lineHigh':'宿河原駅近くの道路。旧版でつながった長い側線を維持し、生活道路との合流部を比較しています。',
 'crossHigh':'宿河原の地上踏切と周辺の接続です。遮断機と踏切の制御は南武版を維持しました。'})
group('登戸・遊園',{
 'plaza':'交通島、植栽、上屋、車道と駅前商業ビル。広場の専用舗装と経路は従来の川崎版を継承しています。',
 'over':'駅側からロータリーの対岸を確認できます。走行中のバスや自動車の位置は撮影ごとに変わります。',
 'ground':'駅前広場とJRへの上り口。別途、エスカレーター、改札、ホーム、停車中の車両への乗降を確認しました。',
 'arcade':'吉野家とスターバックスの並び、高架下の照明と舗装を確認する構図です。',
 'north':'向ヶ丘遊園駅北口。黒いロゴと壁面灯、既存の広場と上屋を維持しています。',
 'south':'南口の黒い駅名と切妻の外観。夜間と同じ構図です。',
 'night':'夜間は南口の文字を点灯。北口とは異なる設定を維持しました。'})
group('宿河原駅前',{
 'square':'南武の駅前舗装と川崎版の駅名・桜の図柄の組み合わせを保っています。',
 'grocery':'まいばすけっとの立体文字・色帯・陳列棚。室内形状の生成を事前処理に移しました。',
 'post':'郵便局の袖看板、曲面のガラス、窓口を確認する構図です。',
 'row':'ローソン、銀行、2階店舗。看板の位置関係を維持しています。',
 'name':'駅ナンバリング、日英の駅名、多言語の表示は0.3.2-Uを継承しています。',
 'stopButton':'ホーム上の非常停止ボタンです。今回の確認は表示に限ります。'})
assert set(points)=={s['key'] for s in shots}
labels=['地上・登戸駅前','地区俯瞰','自由カメラ','広域俯瞰','運転席','車両追従','地図','北口','南口','夜間','宿河原','高架下','階段下']
addr=results['controls']['addresses']
routes=[('movie','運転席 ｜ 160 m 連続走行'),*zip(addr,labels),('bridge','登戸陸橋・列車との立体交差')]
for k,label in routes[1:]:
    shutil.copy2(T/('cross-run.jpg' if k=='bridge' else 'ui-'+k+'.jpg'),out/(k+'.jpg'))
shutil.copy2(T/'drive.mp4',out/'drive.mp4')
cases=results['cases']
times=[sum(v['readyMs'] for k,v in cases.items() if k.startswith(letter))/3000 for letter in ['u','v']]
info=dict(views=shots,routes=routes,addresses=addr,pairs=results['pairs'],cases=cases,
 access='登戸駅南側の運転席から2か所の交差点を通過。登戸約204 mと宿河原約46 mの駅構内往復は別に確認しました。',
 start='ブラウザーを各版3回起動し、毎回3本の走行を比較。操作可能になるまでの平均は %.2f秒 → %.2f秒です。'%tuple(times),
 limits='安定60 FPSは未達です。新版で108 m付近に最長1,533.4 msの停止があり、直前に描画処理が1,223 msを占めました。特定の原因には絞り込めていません。')
html=(HERE/'gallery.html').read_text('utf8').replace('/*DATA*/{}',json.dumps(info,ensure_ascii=False).replace('</','<\\/'))
(out/'index.html').write_text(html,encoding='utf8')
print('Offline images',len(shots)*2,'controls',len(routes)-1,'starts',times)
