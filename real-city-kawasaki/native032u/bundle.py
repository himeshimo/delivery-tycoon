"""Personal, offline edition. Retain the R kit and its credit history."""
from importlib.util import spec_from_file_location,module_from_spec
from pathlib import Path
import hashlib, json,re
from acquire import HERE,WORK,PIN,BASE

def main():
    prev=HERE.parent/'work/native032r/kit'
    spec=spec_from_file_location('kit',HERE.parent/'native031/package.py')
    p=module_from_spec(spec)
    spec.loader.exec_module(p)
    p.FUSED=WORK/'fused'
    p.BASE=WORK/'kit'
    p.LABEL='REAL-CITY-0.3.2-U'
    p.ZIP_NAME=p.LABEL+'-personal.zip'
    p.BASE.mkdir(exist_ok=True)
    assert '0.3.2-U' in (p.FUSED/'index.html').read_text('utf8')
    assert not (p.FUSED/'app/logos/mybasket.png').exists()
    assert len(list((p.FUSED/'app/signs').glob('*.webp')))==74
    for name,(_,digest) in json.loads((HERE/'fonts.json').read_text('utf8')).items():
        assert hashlib.sha256((p.FUSED/'fonts'/name).read_bytes()).hexdigest()==digest
    for name in ['serve.py',p.WIN,p.MAC,'README.txt','CREDITS.txt','SOURCES.md']:
        s=(prev/name).read_text(encoding='utf-8-sig')
        if name=='SOURCES.md':
            notes=(HERE/name).read_text('utf8')
            notes=re.sub(r'\[([^\]]+)\]\(((?!https?://)[^)]+)\)',lambda m:m[1]+'（開発ツリー '+(HERE/m[2]).resolve().relative_to(HERE.parent).as_posix()+'）',notes)
            s=notes+'\n\n---\n\n以下は旧版から引き継いだ素材台帳。今回の差分は上記を優先する。\n\n'+s
        else:
            s=s.replace('0.3.2-R','0.3.2-U')
        if name=='CREDITS.txt':
            s=s.replace(BASE,PIN)+'''
宿河原の追加素材
  宿河原駅前の専用店舗、室内、駅名標、看板等は南武線シミュレーターの更新から移植。
  ロゴ、掲示物、案内図を含む加工物は個人試遊に限定。公開・再配布は不可。
  Red Brick 03 / Rob Tuytel、Oak Veneer 01 / Jenelle van Heerden — Poly Haven CC0
  Noto Sans JP / SC / KR — Copyright 2014–2021 Adobe, SIL Open Font License 1.1
  全文は city/fonts/jp-OFL.txt、sc-OFL.txt、kr-OFL.txt に収録。
'''
        if name=='README.txt':
            s=s.replace('■ 0.3.2-U の試遊地点','''■ 0.3.2-U の試遊地点
  地点選択の「宿河原駅前」から駅前広場、郵便局、まいばすけっとへ。
  店内は窓越しにご覧ください。ホームでは駅名標と非常停止ボタンを確認できます。
  素材の初回読み込みに時間がかかることがあります。手元での試遊専用です。

■ これまでの試遊地点''')
        (p.BASE/name).write_text(s,encoding='utf8',newline='\n')
    p.package(WORK)
if __name__=='__main__':main()
