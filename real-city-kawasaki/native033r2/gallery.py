"""Offline local-only acceptance record. Never include imagery in the source archive."""
from base import W as WORK,HERE,read
T=WORK/'tests'
def load(k,folder=T):return json.loads(read(folder/(k+'.json')))
import json,shutil,subprocess
out=WORK/'comparison'
out.mkdir(exist_ok=True)
results=load('performance',HERE)

points={p['key']:p for p in load('points')}
assert len(points)==19
before,after=load('r'),load('u')
assert not before['errors'] and not after['errors']
for k in points:
    a,b=before['views'][k],after['views'][k]
    for field in ['eye','axis']:assert max(abs(q-v) for q,v in zip(a[field],b[field]))<1e-6,(k,field)
    for field in ['fov','grade','night','shadow']:assert a[field]==b[field],(k,field)
shots=[]
def group(name,notes):
    for k,v in notes.items():
        shot=points[k]
        for letter in ['r','u']:
            fn=letter+'-'+k+'.jpg'
            shutil.copy2(T/fn,out/fn)
        shots.append(dict(key=k,label=shot['label'],group=name,note=v,night=shot.get('night',False)))
group('登戸',{
 'corridor':'左下が登戸交差点。右上の側道からは地上の合流部へ入り、その先で本線が上ります。',
 'main':'横断歩道と停止線を各流入部の幅に合わせ、左折・直進・右折の流れを描き分けました。',
 'turn':'交差点に向けて車道が広がる部分です。車線の境界と矢印の位置をご覧ください。',
 'spur':'橋の始点を側道の先に移しました。上空から分岐の位置と合流角度を確認できます。',
 'join':'一時停止位置から津久井道を見ます。道路高さを合わせ、舗装と歩道を切り分けました。',
 'span':'陸橋から地上に降りる部分です。導流帯と路肩の線が地表の舗装に続きます。',
 'deck':'線路の上です。地上の側道と橋上の道路は別の高さで通過します。',
 'night':'同じ塗装を夜間照明の下で確認できます。'})
group('堰',{
 'seki':'交差点内の線を整理し、四つの停止線と横断歩道を舗装面に合わせました。',
 'east':'西へ進みます。矢印や停止線が先行車で隠れる場合があります。',
 'west':'陸橋からの下りです。道路の境界線と路肩の斜線をご覧ください。'})
group('多摩水道橋',{
 'tama':'堤防道路と橋が交わる位置です。車道の中央部と左右輪が通る高さを調整しました。',
 'slope':'旧版で盛り上がっていた路面と、地形が舗装を突き抜けていた部分を確認できます。',
 'bank':'堤防道路からの走行方向です。道路の下の地形と舗装面の分割を揃えました。'})
group('既存景観',{k:'対象道路の外側で、既存の景観や看板に変化がないかを比較する視点です。' for k in ['pov','plaza','arcade','north','square']})
assert len(shots)==len(points)
addr={}
films=[('bridge','登戸陸橋 ｜ 南西へ下る'),('nobo','登戸交差点 ｜ 津久井道を直進'),('side','登戸 ｜ 側道から本線へ'),('seki','堰交差点 ｜ 東から西へ'),('tama','多摩水道橋 ｜ 北西から南東へ')]
routes=[]
for k,label in films:
    v=load(k)
    assert v['ok'] and not v['errors']
    shutil.copy2(T/(k+'.mp4'),out/(k+'.mp4'))
    routes.append((k+'.mp4',label))
    addr[k+'.mp4']='%.1f m　／　%.1f 秒'%(v['metres'],v['seconds'])
listing=''.join("file '"+k+".mp4'\n" for k,_ in films)
# Reread each local recording via the concat demuxer without changing frame times.
(WORK/'clips.txt').write_text(listing.replace("file '","file 'comparison/"),encoding='ascii',newline='\n')
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','1','-i','clips.txt','-c','copy','-movflags','+faststart','comparison/drive.mp4'],cwd=WORK,check=True)

def trial(d):
    times=[d['launches'][k]['meanMs']/1000 for k in 'ab']
    gpu=[d['launches'][k]['gpu']['busyP50'] for k in 'ab']
    msg='各版3回起動し、毎回3本走行。操作開始までの平均は %.2f秒 → %.2f秒。PC全体のGPU使用率の中央値は %g%% → %g%% です。'%tuple(times+gpu)
    return dict(pairs=d['pairs'],cases=d['cases'],start=msg)
info=dict(views=shots,final=trial(results),
 long='各進入路の車両経路と路面高さを数値で検査し、動画では代表区間を実走しました。全方向の実走記録ではありません。',
 release='航空写真と既存の交通データを照合しました。斜線、矢印、勾配や通行規制には推定が残ります。実際の交通案内には使えません。',
 routes=routes,addresses=addr,access='メニューで各地点を選べます。運転席の高さから路面と合流の見通しを確認できます。',
 limits='他のアプリによるGPU負荷を固定していないため、描画速度の差には測定中の負荷変動も含まれます。')
html=(HERE/'gallery.html').read_text('utf8').replace('/*DATA*/{}',json.dumps(info,ensure_ascii=False).replace('</','<\\/'))
(out/'index.html').write_text(html,encoding='utf8')
print('Offline images',len(shots)*2,'movies',len(routes),'runs',sum(len(x['runs']) for t in ('final',) for x in info[t]['cases'].values()))
