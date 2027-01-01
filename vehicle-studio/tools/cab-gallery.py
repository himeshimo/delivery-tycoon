"""Build the shareable render-only booklet; optional personal evidence is a separate booklet."""
import argparse
import html
import shutil
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("captures",type=Path)
p.add_argument("output",type=Path)
p.add_argument("--private",action="store_true")
args=p.parse_args()
review=args.output
review.mkdir(exist_ok=True,parents=True)
names={"tokachi":"十勝バス 1601","kawasaki":"川崎市 S-3469","tokyu":"東急 AO1622","odakyu":"小田急 16-F9377","takushoku":"北海道拓殖 60"}
title="個人確認用　実車資料とJAL修正" if args.private else "運転席と機体表記　0.5-R / 0.5-R2"
page=['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+title+'</title><style>body{font:16px system-ui,sans-serif;background:#f4f5f3;color:#172c34;margin:2vw auto;max-width:1440px;padding:0 2vw}nav a{display:inline-block;margin:5px;color:#15546a}section{margin:3em 0}figure{margin:0}img{display:block;width:100%}figcaption{padding:.45em 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:1em}details{padding:1em 0;border-top:1px solid #a2b0ab}summary{cursor:pointer;font-weight:600}a{color:#165a68}@media(max-width:680px){.pair{grid-template-columns:1fr}}</style><h1>'+title+'</h1>']
def figure(file,group,label):
    target=review/group/file.name
    target.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(file,target)
    src=group+'/'+file.name
    return f'<figure><a href="{src}"><img loading="lazy" src="{src}" alt="{html.escape(label)}"></a><figcaption>{html.escape(label)}</figcaption></figure>'
def pair(label,a,b,opened=False):
    page.extend(['<details'+(' open' if opened else '')+'><summary>'+label+'</summary><div class="pair">',figure(*a),figure(*b),'</div></details>'])
work=args.captures
if args.private:
    page.append('<h2>同系統の実車資料と十勝モデル</h2><p>右ハンドル、膝元の空間、計器の上庇、仕切りの位置を比較。写真は対象5台の個体記録ではありません。</p>')
    pair('いすゞの運転席と乗降口側の見え方',(work/'isuzu.jpg','reference','いすゞ自動車・バス大図鑑'),(work/'after/tokachi-high-passenger-on.jpg','after','十勝モデル・乗降口側'),True)
    pair('日野の計器構成と本作の世代別近似',(work/'hino.jpg','reference','日野現行仕様・中央ディスプレイと左右の指針'),(work/'after/tokachi-high-driver-on.jpg','after','十勝モデル・推定配置'),True)
else:
    page.append('<p>両版を同じ眼点・注視点・画角で描画。画像を選ぶと原寸で開きます。</p><nav>'+''.join(f'<a href="#{k}">{n}</a>' for k,n in names.items())+'<a href="#jal">JAL</a></nav>')
    for id,name in names.items():
        page.append(f'<section id="{id}"><h2>{name}</h2>')
        for suffix,label in [('high-driver-on','運転席'),('high-passenger-on','乗降口から見た仕切りと運賃箱'),('high-footwell-on','足元'),('high-bake-on','座面・背もたれ'),('lite-driver-on','軽量版'),('night','夜間の運転席')]:
            f=id+'-'+suffix+'.jpg'
            pair(label,(work/'before'/f,'before','0.5-R'),(work/'after'/f,'after','0.5-R2'),suffix=='high-driver-on')
        f=id+'-high-bake-'
        pair('同一形状で比較する内装ベイク',(work/'after'/(f+'off.jpg'),'after','基本色のみ'),(work/'after'/(f+'on.jpg'),'after','基本色＋AO・法線・粗さ'))
        page.append('</section>')
page.append('<section id="jal"><h2>JAL 737-800</h2><p>'+('旧個人版の黒帯と修正後の透過文字。' if args.private else '配布版は両版とも独立輪郭で表示。黒帯の再現比較は個人用比較帳に収録。')+'</p>')
for lod in ('high','lite'):
    for time in ('day','night'):
        for side in ('left','right'):
            name='jal-'+lod+'-'+time+'-'+side+'.jpg'
            a,b=('private-before','private-after') if args.private else ('before','after')
            pair(('高精細' if lod=='high' else '軽量')+'・'+('昼' if time=='day' else '夜')+'・'+('左' if side=='left' else '右'),(work/a/name,'jal-before','0.5-R'),(work/b/name,'jal-after','0.5-R2'),lod=='high' and time=='day')
page.append('</section></html>')
(review/'index.html').write_text(''.join(page),encoding='utf8')
