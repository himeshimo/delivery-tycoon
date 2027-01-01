"""Generate an offline model gallery and an optional private, side-by-side reference sheet."""
import argparse
import base64
import html
import mimetypes
import zipfile
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("shots", type=Path)
parser.add_argument("--private-pack", type=Path)
parser.add_argument("--private-output", type=Path)
args = parser.parse_args()
vehicles = {
    "kawasaki": ("川崎市バス S-3469", "BUS/01-Kawasaki-W1905", "近縁の短尺エルガ W-1905。窓割りと車長は比較対象外"),
    "tokyu": ("東急バス AO1622", "BUS/04-Tokyu-AO1622", "対象車の外装"),
    "odakyu": ("小田急バス 16-F9377", "BUS/07-Odakyu-F9377", "対象の短尺エルガ"),
    "takushoku": ("北海道拓殖バス 60号車", "BUS/09-Takushoku-60", "対象車の復刻塗装"),
    "jal": ("JAL Boeing 737-800", "AIR/03-JAL-JA327J", "JA327J の地上姿勢"),
    "ana": ("ANA Boeing 737-800", "AIR/04-ANA-JA75AN", "JA75AN の機体・塗り分け"),
    "formation": ("特急とかち 基本4両", "RAIL/02-KIHA261-four", "先頭車と中間車の並び"),
}
views = {"outside":"外観","aisle":"前方から見る通路","reverse":"後方から見る通路","front":"前方設備","seat":"座席","seated":"着席視点","side":"側面行先表示","sidebody":"真横の車体","monitor":"車内案内表示の原寸描画","aft":"後方から見る機体","gear":"主脚","bridge":"搭乗橋を接続した前方ドア","coupling":"連結部","deck":"展望デッキ","marking":"機体表記","old":"旧塗装","saloon":"客室"}
style = """<!doctype html><html lang=ja><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>VEHICLE STUDIO 0.5 | 比較資料</title><style>*{box-sizing:border-box}body{background:#f6f6f2;color:#182f38;font:16px/1.55 system-ui,sans-serif;margin:2.5vw}section{margin-bottom:32px}article{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:12px}figure{margin:0}img,video{width:100%;display:block}figcaption{font-size:.88em;padding:4px 0}video{max-width:900px}h2{margin-bottom:8px}</style>"""
def figure(src,label):
    return '<figure><img loading="lazy" src="'+src+'"><figcaption>'+html.escape(label)+'</figcaption></figure>'
def picture(data,name):
    mime=mimetypes.guess_type(name)[0] or "image/jpeg"
    return "data:"+mime+";base64,"+base64.b64encode(data).decode()
def section(title,figs):
    return "<section><h2>"+html.escape(title)+"</h2><article>"+''.join(figs)+"</article></section>"
public=[style,"<h1>VEHICLE STUDIO 0.5　試遊記録</h1>",'<video src="fleet.webm" controls preload="metadata"></video>']
private=[style,"<h1>実車と試遊モデルの比較（個人確認用）</h1>"]
for key,(title,reference,comment) in vehicles.items():
    frames=[(args.shots/(key+"-"+v+".jpg"),label) for v,label in views.items()]
    public.append(section(title,[figure(f.name,label) for f,label in frames if f.exists()]))
    if args.private_pack:
        with zipfile.ZipFile(args.private_pack) as archive:
            name=next(n for n in archive.namelist() if n.startswith("01-Fleet-Exterior/") and reference in n)
            model=frames[0][0]
            private.append(section(title,[figure(picture(archive.read(name),name),comment),figure(picture(model.read_bytes(),model.name),"0.5 高精細モデル")]))
            if key in ("kawasaki","tokyu","odakyu","takushoku"):
                prefix={"kawasaki":"02-BUS-Interior/KAWASAKI/01","tokyu":"02-BUS-Interior/TOKYU/01","odakyu":"02-BUS-Interior/ODAKYU/01","takushoku":"02-BUS-Interior/COMMON/04"}[key]
                n=next(n for n in archive.namelist() if n.startswith(prefix))
                s=args.shots/(key+"-aisle.jpg")
                private.append(section(title+"　客室",[figure(picture(archive.read(n),n),"同事業者または近縁車の客室。対象個体の座席表は推定"),figure(picture(s.read_bytes(),s.name),"0.5 通路視点")]))
(args.shots/"index.html").write_text("".join(public)+"</html>",encoding="utf8")
if args.private_output and args.private_pack:
    args.private_output.parent.mkdir(parents=True,exist_ok=True)
    args.private_output.write_text("".join(private)+"</html>",encoding="utf8")
