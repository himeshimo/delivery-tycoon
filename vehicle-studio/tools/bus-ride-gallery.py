"""Build matched R2/R3 bus views and original floor diagrams from each model's metre coordinates."""
import argparse
import base64
import html
import json
import re
import shutil
import subprocess
from pathlib import Path

VIEWS = [
    ("front", "前扉から運賃箱へ", "運転席脇の運賃箱、仕切り、前扉を出入りするための幅。", [8]),
    ("middle", "中扉と整理券発行機", "入口と車いす区画の間にある立ち位置、機器と握り棒の位置。", [3]),
    ("aisle", "前から後ろを見た通路", "低床の空き、最初の段鼻、後部座席までの見通し。", [1,6]),
    ("reverse", "後部から前を見た通路", "後輪上の座席と中央通路の高さの違い、段を降りるときの見え方。", [4,7]),
    ("seat", "客席の近接", "座面の前縁・背面の樹脂・黒い握り・足元の固定部。", [2,5]),
    ("seated", "着座時の視界", "窓や手すりが座位の目線にどう重なり、前方がどこまで見えるか。", []),
    ("side", "中扉脇の行先表示", "近距離から、系統番号と行先の文字の輪郭・点の間隔、中扉上端と表示器の高さを確認。", [9,10]),
    ("boarding", "乗車動線上の同一地点", "中扉を入るときの開口幅と床端、着席までの方向。", []),
]
REF_LABELS = {
    1:"日野車・後部を望む通路",2:"日野車・内装材の説明図",3:"日野KV290N4・低床部の平面図",
    4:"日野車・後部室内高の説明図",5:"日野車・座席の握りと脚",6:"いすゞLV290展示車・折畳席と床金具",
    7:"関東鉄道QKG-LV290N1・後部段床",8:"西武バス・運転席と運賃箱",9:"十勝バス一般色・斜め前",10:"十勝バス一般色・正面"
}
STYLE = """
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#eeefea;color:#203630;font:15px/1.65 'Yu Gothic UI',Meiryo,sans-serif}
main{max-width:1660px;margin:auto;padding:24px clamp(15px,3.2vw,56px) 58px}
header{border-top:5px solid #355c51;padding:17px 0 14px}h1{font-size:clamp(27px,4vw,50px);line-height:1.25;margin:0 0 4px}h2{font-size:clamp(20px,2vw,29px);margin:0 0 4px}
p{margin:4px 0;color:#45584d}nav{display:flex;gap:7px 18px;flex-wrap:wrap;margin:12px 0 18px}a{color:#085e55}
section{padding:18px 0 8px;border-top:1px solid #a2afa4}.pair,.refs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:10px 0}
.refs{background:#e1e4da;padding:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr))}
figure{margin:0;min-width:0}figcaption{font-weight:650;margin:3px 0 5px;color:#355149}
.zoom{border:0;background:#d1d8d3;width:100%;padding:0;cursor:zoom-in}.zoom img{width:100%;aspect-ratio:16/9;object-fit:contain;display:block}
.plan img{display:block;width:100%}.refs img{height:245px}.video{font-weight:650}
dialog{max-width:97vw;border:0;padding:9px;background:#fff}dialog::backdrop{background:#12201ce6}
dialog img{display:block;max-width:94vw;max-height:82vh;object-fit:contain}dialog button{float:right;padding:.5em 1.4em;margin-top:6px}
@media(max-width:720px){.pair{grid-template-columns:1fr}}@media print{nav,dialog{display:none}section{break-inside:avoid}}
"""

def data_uri(p):
    mime={".jpg":"jpeg",".webp":"webp",".png":"png",".svg":"svg+xml"}[p.suffix.lower()]
    return "data:image/"+mime+";base64,"+base64.b64encode(p.read_bytes()).decode("ascii")

def bus_data(base,current):
    old=json.loads((base/"assets/transit/bus.json").read_text(encoding="utf-8-sig"))
    entry=(current/"transit/bus-layout.js").resolve()
    js="globalThis.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.TransitBusLayout()))"
    new=json.loads(subprocess.check_output(["node","-e",js,str(entry)],encoding="utf-8"))
    # R2 has no published floor profile. Its generator's three tread edges carry the heights.
    script=(base/"transit/bus.js").read_text(encoding="utf-8")
    match=re.search(r"for\(const \[y,z\] of (\[\[[-\d.,\[\]]+\]\])\)\{\s*box\(interior,metal,0,y-",script)
    if not match: raise ValueError("R2 tread geometry could not be identified")
    num=lambda v:json.loads(re.sub(r'(?<!\d)\.(\d)',r'0.\1',v))
    tread_edges=num(match.group(1))
    old_profile=[{"z":-5.52,"y":.342}]+[{"z":z,"y":y} for y,z in tread_edges]+[{"z":5.445,"y":tread_edges[-1][0]}]
    old_seats=[{"position":p,"kind":"double","width":.42,"id":f"Seat_{i+1:02}","usable":True} for i,p in enumerate(old["seats"])]
    # Equipment centre/footprint and wheel arch extents from the checked R2 generator.
    r2_equipment={"farebox":{"center":[-.005,.826,-4.39],"size":[.39,.92,.452]},
                  "ticketMachine":{"center":[-.91,.984,-.075],"size":[.248,.326,.245]}}
    r2_arches=[{"center":[side*1.0065,.71,z],"size":[.405,.81,1.13]}
               for side in [-1,1] for z in [-3.18,2.82]]
    return ({"seats":old_seats,"floorProfile":old_profile,"entrance":old["boarding"],"exit":old["alighting"],
             "wheelhouses":r2_arches,"equipment":r2_equipment},new,old)

def draw_plan(layout,body,rev):
    w,l=body["width"],body["length"]
    scale=87; midx,midy=580,184
    sx=lambda z:midx+z*scale
    sy=lambda x:midy-x*scale
    def rect(a,b,c,d,fill,stroke="none",radius=0):
        return f'<rect x="{a:.2f}" y="{b:.2f}" width="{c:.2f}" height="{d:.2f}" rx="{radius}" fill="{fill}" stroke="{stroke}"/>'
    def local(z,x,dz,dx,fill,stroke="none",radius=0):return rect(sx(z),sy(x+dx),dz*scale,dx*scale,fill,stroke,radius)
    def label(x,y,txt,size=14,color="#2b4842",anchor="start"):
        return f'<text x="{x:.2f}" y="{y:.2f}" fill="{color}" text-anchor="{anchor}" font-size="{size}">{html.escape(str(txt))}</text>'
    info=layout['seats'];usable=sum(s['usable'] for s in info);folded=len(info)-usable
    header=f'{usable}着席可　'+(f'折畳収納 {folded}　' if folded else '')+f'車体 {l:g} × {w:g} m'
    x0,y0=sx(-l/2),sy(w/2); bw=l*scale;bh=w*scale
    parts=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1160 545" role="img" aria-labelledby="t desc">',
           f'<title id="t">0.4-{rev} バス客室平面図</title><desc id="desc">前は左。車両モデルの座席アンカー、乗降口、床高変化を共通縮尺で表示。</desc>',
           '<defs><pattern id="bay" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M-2 2L2 -2M0 7L7 0M5 9L9 5" stroke="#9bc8c0" stroke-width="2"/></pattern></defs>',
           '<rect width="1160" height="545" fill="#f7f6ef"/><g font-family="Yu Gothic,Meiryo,sans-serif">',
           label(36,37,f'0.4-{rev}　客室平面',23),label(1123,37,header,16,anchor='end'),
           rect(x0,y0,bw,bh,'#edf0ea','#405c54',18)]
    profile=layout["floorProfile"]
    for i,(row,nextrow) in enumerate(zip(profile,profile[1:])):
        z=row["z"]; dz=nextrow["z"]-z
        if i:
            colour=('#dce4dd','#cfded6','#bcd0c3','#b4c8bc','#a9beb0')[min(i-1,4)]
            parts.append(local(z,-w/2+.034,dz,w-.068,colour))
            parts.append(f'<path d="M{sx(z):.2f} {y0+4:.2f}v{bh-8:.2f}" stroke="#9c8556" stroke-width="2" stroke-dasharray="4 4"/>')
    if 'wheelhouses' in layout:
        for ww in layout['wheelhouses']:
            x,_,z=ww['center']; dx,_,dz=ww['size'];parts.append(local(z-dz/2,x-dx/2,dz,dx,'#c1c4ba','#a6ad9e',4))
    zone=layout.get('zones',{}).get('wheelchair')
    if zone:
        a,b=zone['min'],zone['max'];parts.append(local(a[2],a[0],b[2]-a[2],b[0]-a[0],'url(#bay)','#498b79'))
    for s in info:
        x,_,z=s['position'];fold=s.get('folded',False);wid=.16 if fold else s["width"]*.88
        col='#d77e40' if fold else '#367a88' if s['kind']=='prioritySingle' else '#345b78'
        parts.append(f'<g><title>{html.escape(s["id"])}　{x:.2f}, {z:.2f} m</title>')
        parts.append(local(z-.215,x-wid/2,.43,wid,col,'none',3))
        if not fold:parts.append(local(z+.123,x-wid/2,.060,wid,'#adc2ce'))
        parts.append('</g>')
    # The driver seat is excluded from the published passenger anchor count.
    parts += [local(-4.38-.22,.67-.22,.44,.44,'#77847f','#5b6760',4),
              f'<ellipse cx="{sx(-4.76):.2f}" cy="{sy(.68):.2f}" rx="8" ry="17" fill="none" stroke="#3a4843" stroke-width="3"/>']
    for name,desc in [('farebox','運賃'),('ticketMachine','券')]:
        e=layout.get('equipment',{}).get(name)
        if e:
            x,_,z=e['center'];dx,_,dz=e['size'];parts.append(local(z-dz/2,x-dx/2,dz,dx,'#9f613a','#724930',3))
            parts.append(label(sx(z),sy(x)+4,desc,11,'white','middle'))
    if layout.get('boardPath'):
        points=[(sx(z),sy(x)) for x,y,z in layout['boardPath'] if x>=-1.25]
        parts.append('<polyline points="'+' '.join(f'{a:.2f},{b:.2f}' for a,b in points)+'" fill="none" stroke="#136952" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 4"/>')
    for key,txt in [('exit','前扉／降車'),('entrance','中扉／乗車')]:
        x,_,z=layout[key];cx=sx(z);cy=sy(x);parts+=[rect(cx-28,cy-3,56,6,'#d08445'),label(cx,cy+28,txt,14,anchor='middle')]
    parts += [label(42,189,'前',17),label(1105,189,'後',17),label(34,347,'青　着席位置　　　薄緑　後部段床　　　破線　床高が変わる位置',15)]
    legend='斜線　車いす区画　　　橙　折畳収納／乗降口　　　緑破線　乗車動線' if zone else '乗降口は橙で表示。座席はR2の書き出し済みアンカーを参照。'
    parts += [label(34,376,legend,14),label(1125,376,'車輪上の区画は灰色、運転席は灰緑色',13,anchor='end')]
    parts.append('<path d="M34 393H1125" stroke="#bcc7bd"/>')
    parts.append(label(34,419,'通路中央の床高',16))
    base_y=521
    py=lambda metres:base_y-67*metres
    stair=[(sx(profile[0]['z']),base_y),(sx(profile[0]['z']),py(profile[0]['y']))]
    for prev,cur in zip(profile,profile[1:]):
        stair.extend([(sx(cur['z']),py(prev['y'])),(sx(cur['z']),py(cur['y']))])
    stair.append((sx(profile[-1]['z']),base_y))
    parts.append('<polygon points="'+' '.join(f'{x:.2f},{y:.2f}' for x,y in stair)+'" fill="#cad9cf" stroke="#57816e"/>')
    parts.append(label(sx(profile[0]['z'])+8,py(profile[0]['y'])-8,f"{profile[0]['y']:.3f} m",13))
    parts.append(label(sx(profile[-1]['z'])-4,py(profile[-1]['y'])-8,f"{profile[-1]['y']:.3f} m",13,anchor='end'))
    parts.append(label(1125,419,'高さは路面からのモデル値　・　実車は未実測',13,anchor='end'))
    parts.append('</g></svg>')
    return ''.join(parts)

def card(p,title,cls=''):
    return f'<figure><figcaption>{html.escape(title)}</figcaption><button class="zoom {cls}"><img src="{data_uri(p)}" alt="{html.escape(title)}"></button></figure>'

def gallery(shots,out,plans,refs=None):
    scope="private" if refs else "public"
    out.parent.mkdir(parents=True,exist_ok=True)
    for name,svg in plans.items():(out.parent/name).write_text(svg,encoding="utf-8")
    fragments=['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
               f'<meta name="vehicle-studio-review" content="{scope}"><title>十勝バスの客室と乗降動線</title><style>{STYLE}</style><main><header><h1>十勝バスの客室と乗降動線</h1>',
               '<p>0.4-R2 と 0.4-R3 を、車体に対して同じ位置・向き・画角から撮影しました。写真を選ぶと拡大できます。</p>']
    if refs:fragments.append('<p>個人確認用。添付資料10点を併記しています。メーカー例・他社車・一般塗装車を含みます。</p>')
    fragments+=['</header><nav><a href="#plans">平面図</a><a href="#front">客室比較</a><a href="#ride">乗降動画</a></nav><section id="plans"><h2>同じ縮尺の客室平面図</h2><p>左が車体前方。各版のモデル配置を上から比較できます。</p>']
    for name in plans:fragments.append(f'<a class="plan" href="{name}"><img src="{name}" alt="{name.split(".")[0]} 客室平面図"></a>')
    fragments.append('</section>')
    refmap={int(p.name[:2]):p for p in refs.iterdir() if p.name[:2].isdigit() and p.suffix in ['.jpg','.webp','.png']} if refs else {}
    if refs and set(refmap)!=set(REF_LABELS): raise ValueError("Expected ten numbered source photos in the private reference directory")
    for key,title,observations,ids in VIEWS:
        fragments.append(f'<section id="{key}"><h2>{title}</h2><p>{observations}</p><div class="pair">')
        for sub,version in [('previous','0.4-R2'),('current','0.4-R3')]:fragments.append(card(shots/sub/(key+'.jpg'),version+'　'+title))
        fragments.append('</div>')
        if refs and ids:
            fragments.append('<div class="refs">')
            for idx in ids:fragments.append(card(refmap[idx],f'資料 {idx:02}　'+REF_LABELS[idx],"ref"))
            if 6 in ids:fragments.append('<p>資料06原作 Comyu、提供された切り抜き。<a href="https://commons.wikimedia.org/wiki/File:Isuzu_Motors_ERGA_Non_Step_LV290_Cabin.jpg">原典</a> ／ <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>')
            fragments.append('</div>')
        fragments.append('</section>')
    fragments.append("""<section id="ride"><h2>乗車から降車まで</h2><p><a class="video" href="boarding.webm">試遊版の乗降動画を再生</a></p>
    <p>実際の乗車を確認する資料　<a href="https://www.youtube.com/watch?v=BTO5NKMoRKw">帯広市公式・路線バスの乗り方</a> ／ <a href="https://www.youtube.com/watch?v=XQiGb84r-M0">十勝バス・帯広駅BTから池田駅の車窓</a></p></section>
    <dialog><img alt=""><button type="button">閉じる</button></dialog></main><script>
    const d=document.querySelector('dialog');document.querySelectorAll('button.zoom').forEach(b=>b.onclick=()=>{const i=b.firstElementChild,p=d.querySelector('img');p.src=i.src;p.alt=i.alt;d.showModal()});
    d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};</script></html>""")
    out.write_text('\n'.join(fragments),encoding='utf-8')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('shots','baseline','current','public'):parser.add_argument(arg,type=Path)
    parser.add_argument('--private',type=Path);parser.add_argument('--references',type=Path)
    parser.add_argument('--video',type=Path);parser.add_argument('--plans-only',action='store_true')
    a=parser.parse_args()
    if bool(a.private)!=bool(a.references):parser.error("Pass both --private and --references")
    if a.private and a.private.resolve()==a.public.resolve():parser.error("Use separate gallery destinations")
    old,new,body=bus_data(a.baseline,a.current)
    plans={f'floor-plan-{r.lower()}.svg':draw_plan(layout,body,r) for r,layout in [('R2',old),('R3',new)]}
    for out,refs in [(a.public,None)]+([(a.private,a.references)] if a.private else []):
        out.parent.mkdir(parents=True,exist_ok=True)
        if a.plans_only:
            for name,svg in plans.items():(out.parent/name).write_text(svg,encoding='utf-8')
        else:gallery(a.shots,out,plans,refs)
        if a.video and a.video.resolve()!=(out.parent/'boarding.webm').resolve():shutil.copyfile(a.video,out.parent/'boarding.webm')
    print(f"R2 {len(old['seats'])} / R3 {len(new['seats'])} passenger anchors, {sum(s['usable'] for s in new['seats'])} available.")

if __name__=='__main__':main()
