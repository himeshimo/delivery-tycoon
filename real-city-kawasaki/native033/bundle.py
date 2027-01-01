"""Personal offline installation with inherited notices and a byte-for-byte extraction check."""
import hashlib,zipfile,re,shutil,json
from importlib.util import module_from_spec,spec_from_file_location
from build import HERE,D,WORK,U
LABEL='REAL-CITY-0.3.3'
def verify(folder):
    archive=folder/(LABEL+'-personal.zip')
    root=folder/LABEL
    sha=hashlib.sha256(archive.read_bytes()).hexdigest()
    assert sha==(folder/(archive.name+'.sha256')).read_text('ascii').split()[0]
    with zipfile.ZipFile(archive) as z:
        rows=(root/'SHA256SUMS.txt').read_text('utf8').splitlines()
        assert len(z.namelist())==len(rows)+1
        for s in rows:
            h,n=s.split('  ',1)
            data=z.read(LABEL+'/'+n)
            assert data==(root/n).read_bytes() and hashlib.sha256(data).hexdigest()==h,n
            if n.startswith('city/'):assert data==(D/n[5:]).read_bytes(),n
        assert z.read(LABEL+'/SHA256SUMS.txt')==(root/'SHA256SUMS.txt').read_bytes()
        assert z.getinfo(LABEL+'/Start-Mac.command').external_attr>>16&0o111
    print(archive.name,len(rows),archive.stat().st_size,sha)
    return dict(files=len(rows),bytes=archive.stat().st_size,sha256=sha)
def check():
    delta=[]
    for f in U.rglob('*'):
        if not f.is_file():continue
        rel=f.relative_to(U)
        if (D/rel).read_bytes()!=f.read_bytes():delta.append(rel.as_posix())
    assert set(delta)=={'app/'+n for n in ['main.js','ground.js','overpasses.js','route.js','cars.js','rooms.js','shops.js','scenery.js','forest.js','data/overpasses.json','data/roads.json']}|{'index.html'},delta
    extra={f.relative_to(D).as_posix() for f in D.rglob('*') if f.is_file() and not (U/f.relative_to(D)).exists()}
    assert len(extra)==17 and sum(f.startswith('app/data/rooms/rc-') for f in extra)==12,extra
    assert not (D/'app/logos/mybasket.png').exists()
    print('U compared',len(delta),len(extra))
def make():
    check()
    spec=spec_from_file_location('pkg',HERE.parent/'native031/package.py')
    p=module_from_spec(spec)
    spec.loader.exec_module(p)
    p.BASE=WORK/'kit';p.FUSED=D;p.LABEL=LABEL;p.ZIP_NAME=LABEL+'-personal.zip'
    p.BASE.mkdir(exist_ok=True)
    for name in ('serve.py',p.WIN,p.MAC,'README.txt','SOURCES.md','CREDITS.txt'):
        s=(U.parent/'kit'/name).read_text('utf-8-sig')
        if name=='SOURCES.md':
            notes=(HERE/name).read_text('utf8')
            s=re.sub(r'\[([^\]]+)\]\(((?!https?://)[^)]+)\)',lambda m:m[1]+'（開発ツリー '+(HERE/m[2]).resolve().relative_to(HERE.parent).as_posix()+'）',notes)+'\n---\n\n'+s
        else:s=s.replace('0.3.2-U','0.3.3')
        if name=='README.txt':
            s=s.replace('■ 0.3.3 の試遊地点','''■ 0.3.3 の試遊地点
  「登戸駅南側の車道」から5で運転席、Wで進みます。開始地点を左車線に移しました。
  「津久井道・登戸陸橋（登戸方面）」では舗装と車線、橋と一般道の接続を確認できます。
  坂の補正と橋の勾配に推定値があります。一部の交差や建物の張り出しは調査中です。
  詳細設定は走行時に一時停止が出る場合があります。正式承認前の個人試遊版です。

■ 宿河原の試遊地点''')
        if name=='CREDITS.txt':s+='\n0.3.3　既存の都市データを加工して道路面・勾配・橋梁を調整。室内形状の事前生成と先読みを追加。詳細はSOURCES.md。\n'
        (p.BASE/name).write_text(s,encoding='utf8',newline='\n')
    p.package(WORK)
    (WORK/'package.json').with_name('package-check.json').write_text(json.dumps(verify(WORK),indent=2)+'\n')
if __name__=='__main__':make()
