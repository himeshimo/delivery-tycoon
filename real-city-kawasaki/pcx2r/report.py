"""Local test report. embeds the user's own screen captures, not for Git/Pages."""
import base64, html, json, re
from pathlib import Path

tests=Path('work/pcx2r/tests')
target=Path('../../../../outputs')
src=Path(__file__).resolve().parent

def read(name):
    return json.loads((tests/(name+'.json')).read_text(encoding='utf8'))

def capture(name):
    data=base64.b64encode((tests/(name+'.jpg')).read_bytes()).decode()
    return 'data:image/jpeg;base64,'+data

def text(s):
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'\1',html.escape(s))

def markdown(doc):
    table=False
    for s in doc.splitlines():
        if table and not s.startswith('|'):
            yield '</table></div>'
            table=False
        if s.startswith('|'):
            if s.startswith('|---'):continue
            tag='td' if table else 'th'
            if not table: yield '<div class="tbl"><table>'
            yield '<tr>'+''.join('<'+tag+'>'+text(c)+'</'+tag+'>' for c in s.strip('|').split('|'))+'</tr>'
            table=True
        elif s.startswith('## '):yield '<h2>'+text(s[3:])+'</h2>'
        elif s.startswith('# '):continue
        elif s:yield '<p>'+text(s)+'</p>'
    if table:yield '</table></div>'

def series(version):
    return [x for x in read(version+'-normal')['tests'] if x['variant']!='warm']

out=['''<!doctype html><html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PCX 125｜川崎 0.4-PCX.2-R　性能試験</title>
<style>
*{box-sizing:border-box}body{margin:auto;background:#eff3f4;font:15px/1.82 system-ui;color:#1b3440;max-width:1160px;padding:36px 22px 90px}
h1{font-size:clamp(29px,5vw,56px);line-height:1.25;margin:6px 0 24px;color:#132f39;letter-spacing:-.02em}
small{font-weight:750;color:#007261;letter-spacing:.13em}
nav{display:flex;gap:9px;flex-wrap:wrap;margin:15px 0}a{color:white;background:#173640;border-radius:7px;font-weight:bold;text-decoration:none;padding:9px 17px}
a:hover,a:first-child{background:#007462}img{width:100%;display:block;border-radius:9px}figure{margin:0}figcaption{padding:5px 0 10px;font-weight:bold}
.duo{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}
.chart{background:white;border:1px solid #d7e1e2;border-radius:12px;padding:18px 24px}
h2{font-size:23px;line-height:1.4;margin:40px 0 14px;border-top:1px solid #bdccd0;padding-top:20px}
h3{margin:7px 0 16px;font-size:17px}.row{display:grid;grid-template-columns:74px 1fr 52px;align-items:center;gap:8px;margin:4px 0;font-size:13px}
.row span{background:linear-gradient(to right,#eef3f5 59.7%,#60727a 59.7%,#60727a 60.3%,#eef3f5 60.3%)}.row i{display:block;height:14px}
.row b{text-align:right;font-variant-numeric:tabular-nums}.row:nth-child(even){margin-top:10px}
.tbl{overflow:auto}table{width:100%;border-collapse:collapse;background:white;white-space:nowrap;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:7px 10px;border-bottom:1px solid #dbe6e9;text-align:right}th{color:white;background:#193745}th:first-child,td:first-child{text-align:left}
@media(max-width:790px){.duo{grid-template-columns:1fr}.chart{padding:12px}}
</style><small>REAL CITY　 /　 KAWASAKI　　 0.4-PCX.2-R</small><h1>PCX 125　走行性能試験</h1>
<nav><a href="http://127.0.0.1:9103/">川崎で試遊</a><a href="http://127.0.0.1:9103/course.html">専用試験路</a>
<a href="REAL-CITY-0.4-PCX.2-R-Ride.mp4">昼の走行動画</a><a href="REAL-CITY-0.4-PCX.2-R-Night-Mirrors.mp4">夜の走行動画</a></nav>
<p>個人試遊用。試遊先はこのPCでサーバー起動中のみ利用できます。動画は同じフォルダに置いてください。5で運転席、Wで加速、A・Dで操舵、Spaceで制動。</p><div class="duo">''']
for name,label in [('dayframe','登戸陸橋　昼'),('nightframe','登戸駅南側　夜')]:
    out.append(f'<figure><img src="{capture(name)}" alt="{label}"><figcaption>{label}</figcaption></figure>')
out.append('</div><h2>登戸駅南側での平均FPS</h2><p>各条件の上段は1回目、下段は2回目。目盛りは30 FPS。夜は標準ミラーで測定しました。</p><div class="duo">')
for version,title,color in [('two','PCX.2　基準版','#617c91'),('r','PCX.2-R　改修版','#057b6b')]:
    out.append(f'<section class="chart"><h3>{title}</h3>')
    for variant,label in [('off','OFF'),('standard','標準'),('high','高品質'),('night','夜間')]:
        for i,row in enumerate(t for t in series(version) if t['variant']==variant):
            v=row['fps']
            out.append(f'<div class="row"><div>{label if not i else "　"}</div><span><i style="background:{color};width:{min(100,v*2):.2f}%"></i></span><b>{v:.2f}</b></div>')
    out.append('</section>')
out.append('</div>')
out.extend(markdown((src/'REPORT.md').read_text(encoding='utf8')))
out.append('</html>')
(target/'REAL-CITY-0.4-PCX.2-R-Report.html').write_text(''.join(out),encoding='utf8')
