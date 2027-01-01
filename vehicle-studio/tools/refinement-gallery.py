"""Build an offline comparison from reviewed screenshots. Python 3.9+, standard library.

Each photo remains in the user's private comparison. The public HTML accepts only the
named screenshots of our models. The input ZIP is read by exact member name.
"""
import argparse
import base64
import html
import mimetypes
from pathlib import Path
import zipfile

REFERENCES = {
    "bus-front": "BUS/TOKACHI-BUS-front.webp",
    "bus-side": "BUS/TOKACHI-BUS-side.webp",
    "rail": "RAIL/KIHA261-1000-new-livery.webp",
    "air": "AIR/AIRDO-aircraft.webp",
}

# group, render basename, review title, comparison note, optional supplied photo, photo caption
SCENES = [
    ("BUS", "bus", "斜め前", "1601号の黄地・青い帯、前扉と中扉、前灯と行先表示の奥行きを見る。", "bus-side", "外観参考・帯広1309"),
    ("BUS", "bus-front", "正面", "提供写真の314とは窓・灯具の世代が異なる可能性がある。前窓とワイパー・灯体の取り付け方を見比べる。", "bus-front", "正面参考・帯広314"),
    ("BUS", "bus-side", "側面", "1309号の黒い窓帯と扉、屋上冷房を参照。主対象のQPG-KV290Q1・1601号は黄色と青の復刻塗装。", "bus-side", "側面参考・帯広1309"),
    ("BUS", "bus-passenger", "乗客席", "座席、手すり、降車ボタン、通路、窓下の内張りと車窓を比べる。", "", ""),
    ("RAIL", "rail", "先頭車・新塗装", "白い高運転台、黄色い貫通扉、側面で立ち上がる紫帯、銀の側板と客窓を比べる。", "rail", "新塗装実車・提供写真"),
    ("RAIL", "rail-old", "旧塗装", "旧塗装の前面と側面帯を確認する。提供写真は新塗装のため、この行には掲載していない。", "", ""),
    ("RAIL", "rail-passenger", "客席", "客室の座席と窓、照明、通路の幅とピッチを比較する。", "", ""),
    ("RAIL", "rail-night", "夜間", "車内灯・灯具と暗い車体外板の陰影、窓越しの客室を見比べる。", "", ""),
    ("AIR", "air", "斜め前", "短胴、低い双発ナセル、主翼端の立ち上がり、主脚と前脚の高さ、垂直尾翼の塗り分けを比べる。", "air", "AIRDO実機・提供写真"),
    ("AIR", "air-side", "側面", "Boeing 737-700の胴体長に対する主翼・水平尾翼の位置、窓列、乗降扉を確認する。", "", ""),
]

INTRO = {
    "BUS": "十勝バス　日野ブルーリボン QPG-KV290Q1",
    "RAIL": "JR北海道　キハ261系1000番台",
    "AIR": "AIRDO　Boeing 737-700",
}

STYLE = """
:root{color-scheme:dark;--bg:#11181d;--paper:#1b252c;--ink:#f2f5f6;--sub:#afc1c7;--accent:#a8edef;font:16px/1.6 system-ui,'Yu Gothic',sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink)}main{width:min(1740px,94%);margin:0 auto 5rem}
header{border-bottom:1px solid #384650;padding:2.8rem 0 1.6rem}h1{font-size:clamp(1.7rem,4vw,3.15rem);letter-spacing:-.04em;line-height:1.15;margin:0}header p,.note{color:var(--sub);margin:.7rem 0 0}
nav{position:sticky;top:0;display:flex;gap:.45rem;background:var(--bg);padding:.65rem 0;z-index:2;border-bottom:1px solid #384650}nav a{color:var(--accent);font-weight:650;text-decoration:none;padding:.35rem .9rem;background:#203239;border:1px solid #344b53;border-radius:4px}nav a:hover,nav a:focus-visible{color:white;border-color:var(--accent)}
section{scroll-margin-top:4.4rem;margin:2.5rem 0}h2{font-size:clamp(1.3rem,3vw,1.9rem);margin:0 0 .8rem}article{background:var(--paper);border:1px solid #34434b;border-radius:6px;padding:1rem;margin:1rem 0}h3{font-size:1.15rem;margin:.05rem 0 .25rem}article>p{margin:0 0 .75rem;color:var(--sub);font-size:.92rem}
.images{display:grid;gap:.55rem;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr))}figure{margin:0;min-width:0}button.photo{display:block;width:100%;padding:0;border:1px solid #384751;border-radius:3px;background:#10171b;cursor:zoom-in;overflow:hidden}button.photo:focus-visible{outline:3px solid var(--accent)}img{display:block;width:100%;aspect-ratio:16/10;object-fit:contain}figcaption{font-size:.83rem;color:#c7d4d9;margin:.35rem .1rem 0}
dialog{max-width:96vw;max-height:96vh;margin:auto;padding:.7rem;border:1px solid #53616c;background:#11181d;color:white}dialog::backdrop{background:#080b0eee}dialog img{height:auto;max-height:80vh;width:auto;max-width:92vw;aspect-ratio:auto}dialog div{display:flex;align-items:center;justify-content:space-between;padding:.3rem 0}dialog button{background:#31434d;border:0;color:white;padding:.5rem 1rem;border-radius:3px;cursor:pointer}footer{color:var(--sub);border-top:1px solid #34434b;padding-top:1rem}footer a{color:var(--accent)}
@media(max-width:880px){.images{grid-template-columns:repeat(2,minmax(0,1fr))}main{width:95%}}@media(max-width:570px){.images{grid-template-columns:1fr}header{padding:1.6rem 0 1rem}article{padding:.65rem}}
"""


def png_or_jpeg(data):
    return data.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n"))


def webp(data):
    return data[:4] == b"RIFF" and data[8:12] == b"WEBP"


def photo(key, label, src, data):
    media = mimetypes.guess_type(str(src))[0]
    if not (png_or_jpeg(data) or webp(data)) or media not in {"image/jpeg", "image/png", "image/webp"}:
        raise ValueError(f"Unexpected comparison format for {key}")
    return key, label, "data:"+media+";base64,"+base64.b64encode(data).decode("ascii")


def render(path, current, baseline, private_photos=None, e233=None, rail_studio=None, aircraft_studio=None):
    private = private_photos is not None
    mode = "個人確認用" if private else "モデル比較"
    notice = ("提供写真4点と参照用E233系の描画を含みます。ローカルの個人確認用です。" if private else
              "Windows版Edgeで撮影した車両モデルの比較です。")
    output = ['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
              f'<meta name="vehicle-studio-review" content="{"private" if private else "public"}">',
              f"<title>VEHICLE STUDIO 0.4-R｜{mode}</title><style>{STYLE}</style><main>",
              f"<header><h1>VEHICLE STUDIO 0.4-R<span>　{mode}</span></h1><p>{notice} 各画像を選ぶと原寸で拡大できます。</p></header>",
              '<nav aria-label="車両の比較へ移動">'+''.join(f'<a href="#{k}">{k}</a>' for k in INTRO)+'</nav>']
    # Each image is stored exactly once, even when more than one row uses it.
    images = {}
    def row(title, body, cards):
        tag = ['<article><h3>'+html.escape(title)+'</h3><p>'+html.escape(body)+'</p><div class="images">']
        for key, label, uri in cards:
            images[key] = uri
            cap = html.escape(label, quote=True)
            tag.append(f'<figure><button class="photo" type="button" aria-label="{cap}を拡大"><img alt="{cap}" data-img="{key}"></button><figcaption>{cap}</figcaption></figure>')
        tag.append('</div></article>')
        return ''.join(tag)
    for group, title in INTRO.items():
        output.append(f'<section id="{group}"><h2>{group}　{title}</h2>')
        for name,key,view,body,ref,refcap in SCENES:
            if name != group:
                continue
            cards = []
            if private and ref:
                cards.append(photo('ref-'+ref, refcap, REFERENCES[ref], private_photos[ref]))
            for version, folder in [('0.4', baseline),('0.4-R', current)]:
                f = folder/(key+'.jpg')
                if version == '0.4' and key == 'rail-old':
                    new_paint = current/'rail.jpg'
                    cards.append(photo('0.4-R-rail', '0.4-R　新塗装', new_paint, new_paint.read_bytes()))
                    body += "　0.4-Rの新旧2塗装を並べて表示。"
                    continue
                cards.append(photo(version+'-'+key, version+'　'+view, f, f.read_bytes()))
            output.append(row(view, body, cards))
        if private and group=='AIR':
            output.append(row("右舷前方・提供写真との外形比較",
                "機首の丸み、右エンジンと地面の間隔、脚、垂直尾翼の面積と主翼端を比べる。原写真の撮影距離・焦点距離を推定した比較。",
                [photo('ref-air', '右舷前方・提供写真', REFERENCES['air'], private_photos['air']),
                 photo('air-studio','0.4-R　右舷前方・スタジオ',aircraft_studio,aircraft_studio.read_bytes())]))
        if private and group=='RAIL':
            output.append(row("先頭部・提供写真との形状比較",
                "貫通扉の黄色い前面から高運転台のガラス、屋根、側面帯へ続く輪郭を確認する。",
                [photo('ref-rail','キハ261系・提供写真',REFERENCES['rail'],private_photos['rail']),
                 photo('rail-studio','0.4-R　新塗装・スタジオ',rail_studio,rail_studio.read_bytes())]))
            output.append(row("南武線シミュレーターの参照車両",
                "E233系の実モデルを描画し、客窓の暗部、外板と帯の反射、側扉の縁、台車足回りの見え方を比較。車種・路線・車体寸法は異なる。",
                [photo('e233','E233系8000番台　Car1／参照モデル',e233,e233.read_bytes()),
                 photo('rail-studio','キハ261系1000番台　0.4-R／同一カメラ・照明',rail_studio,rail_studio.read_bytes())]))
            output.append('<p class="note">参照元　<a style="color:var(--accent)" href="https://github.com/Himeyama/nambu-simulator/tree/af340cc3f68aa757d06a76080041c7ba3a898880">Himeyama / nambu-simulator</a>。6両GLBのCar1を表示。撮影時の照明・露出と36度の画角をそろえた。</p>')
        output.append('</section>')
    output.append('<footer>画角・レンズ・照明・撮影場所の違いがあるため、写真からの寸法採取には使用しません。</footer></main>')
    import json
    output.append('<dialog aria-labelledby="enlarged-caption"><div><span id="enlarged-caption"></span><button type="button">閉じる</button></div><img alt=""></dialog>')
    output.append('<script id="media" type="application/json">'+json.dumps(images,separators=(',',':'))+'</script>')
    output.append("""<script>
const media=JSON.parse(document.getElementById('media').textContent);
const dialog=document.querySelector('dialog'),full=dialog.querySelector('img');
for(const image of document.querySelectorAll('img[data-img]')){
  image.src=media[image.dataset.img];
  image.parentElement.addEventListener('click',()=>{
    full.src=image.src;full.alt=image.alt;
    document.getElementById('enlarged-caption').textContent=image.alt;
    dialog.showModal();
  });
}
dialog.querySelector('button').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
</script></html>""")
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix(".tmp")
    tmp.write_text('\n'.join(output),encoding='utf8')
    tmp.replace(path)
    print(f"{path.name}: {mode} / {len(images)} unique images / {path.stat().st_size} bytes")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',type=Path,required=True)
    parser.add_argument('--current',type=Path,required=True)
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--references',type=Path,help='Private ZIP of the supplied references')
    parser.add_argument('--nambu',type=Path,help='Private capture of the actual upstream E233 GLB')
    parser.add_argument('--rail-studio',type=Path,help='KiHa model photographed with the E233 camera and lighting')
    parser.add_argument('--aircraft-studio',type=Path,help='Our airplane model photographed from the supplied reference angle')
    parser.add_argument('--private-output',type=Path)
    args=parser.parse_args()
    if args.private_output and not (args.references and args.nambu and args.rail_studio and args.aircraft_studio):
        parser.error('--private-output requires --references, --nambu, --rail-studio and --aircraft-studio')
    if args.private_output and args.output.resolve()==args.private_output.resolve():
        parser.error('Specify separate files for the two galleries')
    render(args.output,args.current,args.base)
    if args.private_output:
        with zipfile.ZipFile(args.references) as z:
            refs={key:z.read(name) for key,name in REFERENCES.items()}
        render(args.private_output,args.current,args.base,refs,args.nambu,args.rail_studio,args.aircraft_studio)

if __name__=='__main__':
    main()
