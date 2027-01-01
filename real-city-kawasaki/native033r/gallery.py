"""Offline local-only acceptance record. Never include imagery in the source archive."""
from build import W as WORK,HERE,read
T=WORK/'tests'
def load(k,folder=T):return json.loads(read(folder/(k+'.json')))
import json,shutil,subprocess
out=WORK/'comparison'
out.mkdir(exist_ok=True)
results=load('final',HERE)
initial=load('metrics',HERE)
points={p['key']:p for p in load('points')}
assert len(points)==30
shots=[]
def group(name,notes):
    for k,v in notes.items():
        shot=points[k]
        for letter in ['r','u']:
            fn=letter+'-'+k+'.jpg'
            shutil.copy2(T/fn,out/fn)
        shots.append(dict(key=k,label=shot['label'],group=name,note=v,night=shot['night']))
group('堰交差点',{
 'seki':'橋の縁石と防護柵が交差点に入り込んでいた範囲を地上の舗装に統合。4方向の横断歩道、停止線、信号柱を配置し直しました。',
 'east':'東側から陸橋へ向かいます。交差点の先で一般道と橋の舗装がつながります。標示の幅や坂の始まりは推定です。',
 'west':'西側の橋から交差点へ下ります。新しい取付部の縦断勾配は最大約8.1%です。',
 'nw':'北西側から交差点を見ています。車道に突き出していた橋の端を移し、直進する車線を確保しました。',
 'se':'南東側から交差点へ。停止線の位置と交通の動きはモデル上の推定を含みます。',
 'afterDark':'東側の昼間と同じ画角です。信号灯や横断歩道の見え方を比較できます。'})
for label,keys in [('橋と坂道','landing deckSide deck deckLight ramp hill'),('一般道と踏切','zebra pov junction lineHigh crossHigh'),('登戸・遊園','plaza over ground arcade north south night'),('宿河原駅前','square grocery post row name stopButton')]:
    notes={'landing':'前版で延長した小田急線上の取付部を維持。','deck':'登戸陸橋の舗装の方向と防護柵を比較できます。','hill':'橋の近くは勾配補正を抑え、橋の高さを保護しました。','pov':'3版を比較した登戸駅南側の160 m走行の始点。','arcade':'高架下の照明と店舗の配置を比較できます。','north':'北口の黒い駅名と壁面灯。','south':'南口の駅名は昼間は黒く、夜間は発光します。','night':'南口の昼間と同じ撮影位置です。','name':'ホームの駅名標を比較できます。','stopButton':'非常停止ボタンの確認は表示のみです。'}
    group(label,{key:notes.get(key,points[key]['label']+'の新旧比較。元の照明、マテリアルと詳細設定を使用しています。') for key in keys.split()})
assert set(points)=={s['key'] for s in shots}
labels=['地上・登戸駅前','地区俯瞰','自由カメラ','広域俯瞰','運転席','車両追従','地図','北口','南口','夜間','宿河原','高架下','階段下']
checks=load('checks',HERE)
addr=checks['controls']['addresses']
long=checks['longJoined']
first=checks['long']
supp=load('release',HERE)['pairs']['all']
films=[('nw-se','北西から南東へ'),('e-w','東から西の陸橋へ'),('se-e','南東から東へ'),('w-nw','西の陸橋から北西へ')]
routes=[]
for k,label in films:
    v=load(k)
    assert v['ok'] and not v['errors']
    shutil.copy2(T/(k+'.mp4'),out/(k+'.mp4'))
    routes.append((k+'.mp4','堰 ｜ '+label))
    addr[k+'.mp4']='%.1f m　／　%.1f 秒'%(v['metres'],v['seconds'])
listing=''.join("file '"+k+".mp4'\n" for k,_ in films)
# Reread each local recording via the concat demuxer without changing frame times.
(WORK/'clips.txt').write_text(listing.replace("file '","file 'comparison/"),encoding='ascii',newline='\n')
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','1','-i','clips.txt','-c','copy','-movflags','+faststart','comparison/seki-drive.mp4'],cwd=WORK,check=True)
for k,label in [*zip(addr,labels),('bridge','登戸陸橋・列車との立体交差')]:
    routes.append((k,label))
    shutil.copy2(T/('cross-run.jpg' if k=='bridge' else 'ui-'+k+'.jpg'),out/(k+'.jpg'))

def trial(d):
    times=[d['launches'][k]['meanMs']/1000 for k in 'uvr']
    gpu=[d['launches'][k]['gpu']['busyP50'] for k in 'uvr']
    msg='各版3回起動し、毎回3本走行。操作可能になるまでの平均は %.2f秒 → %.2f秒 → %.2f秒。PC全体のGPU使用率の中央値は %g%% → %g%% → %g%% です。'%tuple(times+gpu)
    return dict(pairs=d['pairs'],cases=d['cases'],start=msg)
info=dict(views=shots,final=trial(results),initial=trial(initial),
 long=f"発光材質の事前準備前は最長{first['maxMs']:.1f} msでした。準備と路面の補正後は約{long['seconds']:.0f}秒、平均{long['fps']:.2f} FPS、1% Low {long['low']:.2f} FPS。100 ms超は{long['over100']}回、最長{long['maxMs']:.1f} ms。車道の高さが得られなかったのは{long['off']}フレームです。登戸とは別の経路です。",
 release='看板の描画準備を追加する前の配布候補を使い、同じ160 mを各3走しました。平均は旧版から順に '+' → '.join(f"{v['fps']:.2f}" for v in supp)+' FPS。測定時のGPU負荷が異なるため、上の27走とは別に集計しています。',routes=routes,addresses=addr,
 access='下のメニューで4方向の走行と、駅・地図・各視点の確認画像を切り替えられます。',

 limits='安定60 FPSは未達です。交互試験後の変更は、別の経路にあった路面の隙間5か所の補正です。前回の旧版では最大1,533.4 msの停止がありました。今回測定した旧版の結果も含め、同時に動作するアプリやGPU使用率の影響を受けます。')
html=(HERE/'gallery.html').read_text('utf8').replace('/*DATA*/{}',json.dumps(info,ensure_ascii=False).replace('</','<\\/'))
(out/'index.html').write_text(html,encoding='utf8')
print('Offline images',len(shots)*2,'controls',len(routes)-4,'runs',sum(len(x['runs']) for t in ('initial','final') for x in info[t]['cases'].values()))
