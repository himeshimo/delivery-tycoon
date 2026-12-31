"""Publish local-only comparison evidence. No map or railway artwork in Git."""
from pathlib import Path
import json,shutil
here=Path(__file__).resolve().parent
work=here.parent/'work/native032r'
tests=work/'tests'
out=work/'comparison'
out.mkdir(exist_ok=True)
views=[
 ('bridge','登戸陸橋','交差点上空','道路がJR南武線を上から越えます。橋の下の線路と側道は地表の高さを維持しています。'),
 ('approach','登戸陸橋','多摩水道橋側から','地表に途切れていた道路を、両端の勾配とともに高架へ接続しました。'),
 ('under','登戸陸橋','線路から見た桁','桁下の空間と架線を確認できます。桁下面からレール面まではモデル内で約6.72mです。'),
 ('north','向ヶ丘遊園','北口全景','切妻、庇、壁面灯を保ち、ロゴと文字を黒に統一しました。'),
 ('close','向ヶ丘遊園','北口ロゴ','同じ位置・輪郭で、文字正面の色と側面の色を調整しました。'),
 ('northDark','向ヶ丘遊園','北口の夜間','文字は黒のままで、壁面の照明を残しました。'),
 ('south','向ヶ丘遊園','南口の昼間','比較用の保全対象です。昼間の黒い文字と時計を維持しています。'),
 ('southDark','向ヶ丘遊園','南口の夜間','南口の夜間発光を維持しました。見る角度によっては光がにじみます。'),
 ('jr','登戸駅','JR改札','JRロゴ、JN14、南武線のりば、川崎・立川方面を既設看板へまとめました。'),
 ('transfer','登戸駅','JR改札から出口へ','生田緑地口と多摩川口を黄色、小田急の乗り換えを青で区分しました。'),
 ('od','登戸駅','小田急中央口','登戸の既存素材を使い、OH18、中央口改札、方面を青い既設面に表示しています。'),
 ('jrDark','登戸駅','JR改札の夜間','駅ごとの照明と案内板のコントラストを確認する視点です。'),
 ('market','店舗','宿河原駅前','ファミリーマートの正面を南武の図柄と色帯に戻し、横材を調整して青い2本線を見せています。'),
 ('marketDark','店舗','宿河原の夜間','正面と自立看板に同じ図柄を使いました。車両位置は両版で異なります。'),
 ('retail','店舗','遊園の店舗街','ガストとファミリーマートの正面を1階と2階に分けて調整。隣の独自店舗の配置を保っています。'),
 ('retailDark','店舗','遊園の夜間','看板の明るさ、窓面、自立・袖看板との見え方を確認できます。'),
 ('life','店舗','遊園の交差点','独自の店舗や道路を保全しているかを確認するための対照地点です。')]
for name,*_ in views:
    for tag in ['old','new']:
        image=tests/(tag+'-'+name+'.jpg')
        shutil.copy2(image,out/image.name)
shutil.copy2(tests/'drive.mp4',out/'drive.mp4')
result=json.loads((here/'results.json').read_text('utf8'))
html=(here/'compare.html').read_text('utf8').replace('/*VIEWS*/[]',json.dumps(views,ensure_ascii=False)).replace('/*METRICS*/{}',json.dumps(result,ensure_ascii=False))
(out/'index.html').write_text(html,encoding='utf8')
print('Comparison ready',len(views),'views',out)
