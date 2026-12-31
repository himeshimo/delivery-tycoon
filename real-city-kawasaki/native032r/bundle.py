"""Reuse the verified 031 ZIP packer and 032 instructions, preserving originals."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys

module=Path(__file__).resolve().parents[1]
work=module/'work/native032r'
source=module/'work/native032/kit'
if not (source/'README.txt').is_file():
    sys.exit("Prepare 0.3.2 locally first, including native032/bundle.py")
spec=spec_from_file_location("kit",module/'native031/package.py')
p=module_from_spec(spec)
spec.loader.exec_module(p)
p.BASE=work/'kit'
p.FUSED=work/'fused'
p.LABEL='REAL-CITY-0.3.2-R'
p.ZIP_NAME=p.LABEL+'-personal.zip'
p.BASE.mkdir(exist_ok=True,parents=True)
html=(p.FUSED/'index.html').read_text(encoding='utf8')
p.require('REAL CITY 0.3.2-R' in html and 'id="rc-atlas"' in html,'Build native032r first')
for name in ['serve.py',p.WIN,p.MAC,'README.txt','CREDITS.txt','SOURCES.md']:
    text=(source/name).read_text(encoding='utf-8-sig').replace('0.3.2','0.3.2-R')
    if name=='README.txt':
        text=text.replace('■ 駅前から JR','''■ 0.3.2-R の試遊地点
  地点選択から「津久井道・登戸陸橋（登戸方面）」を選ぶと南武線の手前の
  橋面から始まります。5で運転席に切り替え、Wで進みます。交通に注意。
  向ヶ丘遊園北口では駅名が昼夜とも黒、南口は夜に文字が光ります。
  JR登戸・小田急登戸で改札上の案内、宿河原では駅前店舗をご確認ください。
  橋の高さ・幅と一部の案内は推定です。走行・列車運行は試作段階です。

■ 駅前から JR''')
    if name=='SOURCES.md':
        text+='\n0.3.2-R の差分は native032r/README.md、CROSSING.md、RAIL.md、SHOPS.md。登戸陸橋の地理は既存の OpenStreetMap 由来データを加工。実景の写真や映像は同梱しない。\n'
    (p.BASE/name).write_text(text,encoding='utf8',newline='\n')
p.package(work)
