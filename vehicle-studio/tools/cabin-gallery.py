"""Create the 0.4-R2 comparison book from cabin-review.cjs captures."""
import argparse
import base64
import html
import json
from pathlib import Path

# Reference paths in the optional JSON are local inputs and never emitted.
CAPTIONS = {
    "bus-front": ("バスの前面と窓割り", "前窓の縁から扉の上までの黒帯、ワイパー、ホイールまわりを見比べる。", ["bus-exterior"]),
    "bus-nose": ("フロントガラスと灯体", "斜め前からガラスの傾き、ミラーの取付部と黒い灯具ハウジングを比べる。", []),
    "bus-wheel": ("前輪とホイールハウス", "銀色のリム、ボルト、タイヤと外板の開口を近くで確認。", []),
    "bus-rear": ("後面の組み立て", "後窓、表示器、灯体、点検口とバンパーの段差。参考写真は名鉄バスの車両。", ["bus-rear"]),
    "bus-title": ("事業者表記と乗降口", "車体に沿う文字の輪郭、字間、乗客が読む位置からの大きさ。", []),
    "bus-display": ("行先表示器・昼", "正面近くから系統番号、行先、LEDの点間隔を確認。", []),
    "bus-display-night": ("行先表示器・夜", "もう一方の行先を表示。暗いガラス越しに点灯部分が読めるかを確認。", []),
    "bus-cabin": ("ブルーリボンの通路", "前から後部段床へ。座席の織り、握り棒、つり革、天井と床の明度差を比較。", ["bus-cabin-1", "bus-cabin-2"]),
    "bus-cabin-lite": ("同じ車内を軽量モデルで確認", "高精細版と共通の目線・画角。", []),
    "rail-cabin": ("キハ261系の普通車", "通路から座席正面へ。青い背、白いカバー、荷棚、照明、車端扉が奥へ続く見え方。", ["rail-cabin"]),
    "rail-night": ("キハ261系の普通車・夜", "車窓が暗くなったときの頭部カバー、荷棚下面、通路端の見え方。", []),
    "air-title": ("AIRDO機の胴体表記", "文字の輪郭と字間、客窓との間隔、丸い肌に沿う貼り込み。", []),
    "air-livery": ("737-700の全景", "展望デッキ相当の距離で胴体の文字と尾翼を確認。", ["air-reference"]),
}
STYLE = """
*{box-sizing:border-box}body{margin:0;background:#f1f0eb;color:#192c32;font:15px/1.6 'Yu Gothic UI',Meiryo,sans-serif}
main{max-width:1680px;margin:auto;padding:28px clamp(12px,3vw,55px) 70px}
header{padding:15px 0 22px;border-bottom:3px solid #263d40}h1{font-size:clamp(23px,3vw,42px);line-height:1.24;margin:0 0 8px}
h2{font-size:21px;margin:0 0 3px}p{margin:0;color:#415258}nav{display:flex;gap:8px 16px;flex-wrap:wrap;padding:12px 0}
a{color:#075750}section{border-top:1px solid #aab5ae;padding:22px 0 12px}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:12px;margin:12px 0}
figure{margin:0;min-width:0}figcaption{font-weight:650;color:#314748;margin-bottom:4px}
.photo{display:block;padding:0;background:#d8dddd;border:0;cursor:zoom-in;width:100%}
.photo img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain}
.ref{background:#e4e4df}.ref img{object-fit:contain}
dialog{padding:10px;border:0;border-radius:7px;max-width:96vw;background:#f6f5f1}dialog::backdrop{background:#122529db}
dialog img{display:block;max-width:92vw;max-height:84vh;object-fit:contain;margin:auto}
dialog button{display:block;margin:8px 0 0 auto;padding:7px 23px}
"""
def uri(p):
    m={"jpg":"jpeg","png":"png","webp":"webp"}[p.suffix.lstrip(".").lower()]
    return f"data:image/{m};base64,"+base64.b64encode(p.read_bytes()).decode("ascii")

def generate(shots, destination, references=None):
    scope="private" if references else "public"
    groups=[("bus-front","バス外装・表記"),("bus-cabin","バス客室"),("rail-cabin","鉄道客室"),("air-title","航空機表記")]
    parts=['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
           f'<meta name="vehicle-studio-review" content="{scope}"><title>0.4-R2 車体表記・客室比較</title><style>{STYLE}</style><main>',
           '<header><h1>車体表記と客室の比較</h1><p>VEHICLE STUDIO 0.4-R → 0.4-R2　｜　Windows版Edge。同じ位置・画角で撮影した画像をクリックして拡大できます。</p>']
    if references:
        parts.append('<p>個人確認用。追加参考写真の5点と、前回提供されたAIRDO機の参考写真を含みます。</p>')
    parts.append('</header><nav>'+''.join(f'<a href="#{k}">{v}</a>' for k,v in groups)+'</nav>')
    captions={"bus-exterior":"日野ブルーリボン・外観参考","bus-rear":"名鉄バス・後面参考","bus-cabin-1":"ブルーリボン・内装色とシート参考","bus-cabin-2":"ブルーリボン・通路と段床参考","rail-cabin":"キハ261系・普通車参考","air-reference":"AIRDO・機体参考"}
    def card(p,label,reference=False):
        css="photo ref" if reference else "photo"
        return f'<figure><figcaption>{html.escape(label)}</figcaption><button class="{css}"><img alt="{html.escape(label)}" src="{uri(p)}"></button></figure>'
    for key,(title,descr,refs) in CAPTIONS.items():
        parts.append(f'<section id="{key}"><h2>{title}</h2><p>{descr}</p><div class="row">')
        for folder,label in [('previous','0.4-R'),('current','0.4-R2')]:
            parts.append(card(shots/folder/(key+'.jpg'),label+'　'+title))
        parts.append('</div>')
        if references and refs:
            parts.append('<div class="row">')
            parts.extend(card(Path(references[r]),captions[r],True) for r in refs)
            parts.append('</div>')
        parts.append('</section>')
    parts.append("""<dialog><img alt=""><button type="button">閉じる</button></dialog></main>
<script>const d=document.querySelector('dialog');document.querySelectorAll('button.photo').forEach(b=>b.onclick=()=>{
 const i=b.firstElementChild,f=d.querySelector('img');f.src=i.src;f.alt=i.alt;d.showModal()});
d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};</script></html>""")
    destination.parent.mkdir(parents=True,exist_ok=True)
    destination.write_text('\n'.join(parts),encoding='utf-8')

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("shots",type=Path);cli.add_argument("public",type=Path)
    cli.add_argument("--private",type=Path);cli.add_argument("--references",type=Path)
    args=cli.parse_args()
    if bool(args.private)!=bool(args.references):cli.error("Specify both private output and reference map")
    if args.private and args.public.resolve()==args.private.resolve():cli.error("Use separate destinations")
    generate(args.shots,args.public)
    if args.private:generate(args.shots,args.private,json.loads(args.references.read_text(encoding='utf-8-sig')))
