"""Build matched-camera public galleries and, optionally, a separate local photo reference book."""
import argparse
import html
import os
import shutil
from pathlib import Path
from urllib.parse import quote

p=argparse.ArgumentParser()
p.add_argument("captures", type=Path, help="Folders before and after from exterior-review.cjs")
p.add_argument("output", type=Path)
p.add_argument("--references",type=Path)
p.add_argument("--personal-captures",type=Path)
args=p.parse_args()
out=args.output
out.mkdir(parents=True,exist_ok=True)
names={"kawasaki":"川崎市バス S-3469","tokyu":"東急バス AO1622","odakyu":"小田急バス 16-F9377","takushoku":"北海道拓殖バス 60号車","jal":"JAL 737-800","ana":"ANA 737-800"}
views={"front-quarter":"前方斜め","rear-quarter":"後方斜め","front":"正面","rear":"後面","left":"左側面","right":"右側面","open-side":"乗降側・扉全開","destination":"前面行先表示"}
for place,label in [("title","胴体文字"),("tail","垂直尾翼"),("tip","翼端")]:
    for side,side_label in [("left","左"),("right","右")]:views[place+"-"+side]=side_label+label
shared={"kawasaki":"対象車は前方・乗降側。S-3470は同型車。後面未確認。","tokyu":"対象車の前後斜め。五輪特別仕様プレートの図柄は省略。","odakyu":"F9377は2024年の前面、2026年のラッピング車は形状のみ。通常塗装の側面は別車C9370による推定。","takushoku":"左右とも対象車。背面中央と旧社紋の細部は未確認。","jal":"左右写真はJA322J。モデルの登録はJA327J。配布版の尾翼は代替表示。","ana":"右はJA75AN、左は別機JA89AN。尾翼・翼端の文字角度と細線幅は写真から推定。"}
private=args.references is not None
title=("個人確認用 実車・0.5・0.5-R" if private else "外装比較 0.5 / 0.5-R")
page=['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+title+'</title><style>body{font:16px system-ui,sans-serif;background:#f4f5f3;color:#172c34;margin:2vw auto;max-width:1440px;padding:0 2vw}nav a{display:inline-block;margin:5px;color:#125469}section{margin:4rem 0}figure{margin:0}img{display:block;width:100%;height:auto}figcaption{padding:.5em 0}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1em}details{padding:1em 0;border-top:1px solid #a2b0ab}summary{cursor:pointer;font-weight:600}h1{font-size:clamp(20px,4vw,48px)}a{color:#165a68}@media(max-width:650px){.grid{grid-template-columns:1fr}}</style><h1>'+title+'</h1>']
page.append('<p>同じカメラと照明で撮影。画像を選ぶと原寸で開きます。</p><nav>'+''.join(f'<a href="#{k}">{v}</a>' for k,v in names.items())+'</nav>')
def figure(src,label,copy_to=None):
    if copy_to:
        target=out/copy_to
        target.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(src,target)
    else:
        target=src
    link=quote(Path(os.path.relpath(target.resolve(),out.resolve())).as_posix(),safe="/.")
    return f'<figure><a href="{link}"><img loading="lazy" src="{link}" alt="{html.escape(label)}"></a><figcaption>{html.escape(label)}</figcaption></figure>'
for i,(vehicle,name) in enumerate(names.items(),1):
    page.append(f'<section id="{vehicle}"><h2>{name}</h2><p>{shared[vehicle]}</p>')
    if private:
        folder,=list(args.references.glob(f'{i:02}-*'))
        page.append('<div class="grid">')
        for photo in sorted(folder.glob('*')):
            if photo.suffix.lower() in ['.jpg','.png'] and 'reference' not in photo.stem:
                page.append(figure(photo,photo.stem))
        page.append('</div>')
    for v,view in views.items():
        file=f'{vehicle}-{v}.jpg'
        if not (args.captures/'before'/file).is_file():continue
        before=args.captures/'before'/file
        after=(args.personal_captures if private else args.captures/'after')/file
        page.append('<details'+(' open' if v=='front-quarter' else '')+'><summary>'+view+'</summary><div class="grid">')
        page.append(figure(before,'0.5　'+view,Path('before')/file))
        page.append(figure(after,('0.5-R 個人確認版　' if private else '0.5-R 配布版　')+view,Path('after')/file))
        page.append('</div></details>')
    page.append('</section>')
(out/'index.html').write_text(''.join(page)+'</html>',encoding='utf8')
