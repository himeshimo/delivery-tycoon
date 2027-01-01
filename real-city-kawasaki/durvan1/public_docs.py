from pathlib import Path
import sys
sys.path.insert(0,'durvan1')
import build
site=Path(sys.argv[1])
docs=site/'docs'
def doc(name,fn):
    f=docs/name
    s=build.read(f)
    assert '0.4-DURVAN.1' not in s
    build.save(f,fn(s))
def update(s):
    return s.replace('0.4-PCX.2-R','0.4-DURVAN.1').replace('a407e0180062e517adbcc5c3e9a0bd1627c2387d','11f09318bd506e7156efd5f8305a5abf2bf4c7dc')
doc('README.md',lambda s:update(s).split('## 川崎を走る')[0]+'## おすすめの試し方\n'+build.read(Path('durvan1/PLAY.md')).split('## おすすめの試し方')[1].split('素材の区分')[0]+'\n\n[専用試験路](../course.html) ／ [素材の区分と出典](CREDITS.txt)')
doc('HANDOFF.md',lambda s:update(s.split('## 公開用ビルド')[0]).replace('2,557','2,564').replace('1626419f142c97beabaebab47bebe296a5f79648',build.webbase).replace('登録番号板と標章4組を除いた派生GLB','PCX の登録番号板と標章4組を除いた派生GLB')+'\n## 車両の確認\n\nDURVAN.glb の SHA-256 は '+build.glbhash+'。個人用からの一括転記は禁止。登戸駅南側で 5、方向灯、後方確認、走行と制動、車種の往復変更、夜間表示を試験する。試験路の上限は DURVAN 140、PCX 98 km/h。実行速度やメモリはブラウザや GPU に依存する。\n')
doc('BACKLOG.md',lambda s:update(s).replace('DURVANとGYRO CANOPYの乗車','GYRO CANOPYの乗車')+'\n- 全車種統合後に、簡易／詳細モード、始動・レンジ、加速・制動・後退を横断的に整理する。\n- 雨滴・雨天視界、空調、ナビ、配達端末、狭い車庫、夕暮れ、長時間の動作と商標図案の公開範囲を再検証する。')
doc('CHANGELOG.md',lambda s:'# 0.4-DURVAN.1　公開試遊・受入待ち\n\n- 右ハンドルの DURVAN、AT、3面ミラー、合成音、中央地図と車両選択を追加。PCX のバンク設定を維持。\n- 店名・駅名板、鉄道、バスと PCX に公開用識別表記。個人版の標章・写真は未収録。\n\n'+s)
doc('CREDITS.txt',lambda s:update(s).replace('公開用車体は','PCX 公開用車体は').replace('車両と走行','''DURVAN と表記
VEHICLE STUDIO のプロジェクト自作車両、銘板、内装、架空の登録番号を使用。川崎版で四輪、計器、3面ミラーと独自合成音を統合。実車録音は未使用。
店舗・駅の自作文字と配色、鉄道車両の JR・odakyu、バスの川崎市バス、PCX・HONDA は対象を識別する非公式の表記です。素材別の許諾が未確認の公式図案や個人版のナンバーは含みません。
事業者参照　川崎市交通局 https://www.city.kawasaki.jp/820/page/0000169537.html
神奈川県バス協会 https://www.kanagawabus.or.jp/app/routebusstop/busstop/14-14430

PCX の車両と走行''',1))
build.manifest(site)
