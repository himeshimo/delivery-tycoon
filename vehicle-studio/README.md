# VEHICLE STUDIO 0.5-R2　試遊版

0.5-R2の展開先では、個人確認版生成時に `--link-local-jal` を指定すると、いつもの Library.html からJALの鶴丸と胴体文字を表示できる。標章画像は個人用フォルダーに保存する。同じ展開先の Library-public.html は元の配布ページ。配布表示に戻すにはこれを Library.html にコピーする。再展開時は必要に応じて同じオプションで再設定する。

ZIPの展開後、Windowsは Start-VEHICLE-STUDIO-0.5-R2.bat、Macは Library.html を開く。BUSで5台を選び「運転席」と「客室を詳しく見る → 前方・運賃箱」を確認できる。0.5-Rとの同一画角比較帳は配布版の review/cab/index.html。 [改修内容](transit/CAB-R2.md) ／ [性能](transit/CAB-R2-TESTS.md)

# VEHICLE STUDIO 0.5-R　外装改修試遊版

共通ZIPを展開し、Windowsは Start-VEHICLE-STUDIO-0.5-R.bat、Macは Library.html を開く。試遊画面の BUS / AIR で車両を選択する。配布ZIP内の review/exterior/index.html に0.5との同一画角比較、同フォルダーに動作動画がある。

[外装と個人用ロゴの復元](transit/EXTERIOR-R.md) ／ [性能測定](transit/EXTERIOR-PERFORMANCE.md)

# VEHICLE STUDIO 0.5　Fleet Expansion 試遊版

Windows・Macとも共通ZIPを展開し、[Library.html](Library.html) をブラウザで開く。Windowsでは Start-VEHICLE-STUDIO-0.5.bat でも起動できる。ネット接続やサーバーは不要。

- **BUS** の「車両」で十勝、川崎市、東急、小田急、北海道拓殖を選ぶ。乗車ボタンで歩道から乗り、着席して「自動運行」「降車ボタン」「降車」を試す。事業者ごとの案内表示をさらに個別に比較できる。
- **RAIL** の「とかち 基本4両」で先頭車・中間車2両・反対向きのグリーン先頭車を組む。「塗装」で編成全体の年代を替える。「客席・車窓」は普通先頭車内。
- **AIR** でAIRDO 737-700、JAL・ANA 737-800を選ぶ。「自動運行」を開始すると搭乗橋が前方左ドアに付き、出発前に離れる。「次の運行区間」で飛行や進入も確認できる。
- **ROAD** でPCX 125・GYRO CANOPY・DURVANの展示とテストコースを開く。

[0.5の検証と制約](transit/FLEET-05-REPORT.md) ／ [車両の接続仕様](transit/FLEET-05-API.md) ／ [資料台帳](transit/FLEET-05-SOURCES.md)。ユーザー受入待ち。

# VEHICLE STUDIO 0.4-R3　十勝バスの客室と乗降

**ユーザー受入待ち。** 共通ZIPを展開し、Windowsでは Start-VEHICLE-STUDIO-0.4-R3.bat、Macでは [Library.html](Library.html) を開く。サーバーは不要。

1. BUSで「中扉から乗車」を押す。整理券機の横を通り、前方の優先席に着く。
2. 「自動運行」で発車する。「降車ボタン」または車内の押しボタンをクリックし、赤い表示と次停留所を確認する。
3. 次の停留所で「前扉から降車」を押す。運賃箱の横を抜けて歩道に降りる。「停車位置へ」で初期状態に戻る。
4. 「客室を詳しく見る」で前輪付近、段床、優先席、車椅子スペース、側面表示を確認できる。「照明」「行先」「モデル」で昼夜・方面・LODを切り替える。「音声・ドア音」は任意。日本語の端末内音声がある場合に停留所名を読み上げる。

[今回の検証と再現範囲](transit/BUS-R3-REPORT.md) ／ [資料・車両差](transit/BUS-R3-REFERENCES.md) ／ [接続仕様](transit/INTEGRATION.md)。配布版の review/compare.html に同一画角の比較、平面図、乗降動画を収録。

## 0.4-R2の記録

# VEHICLE STUDIO 0.4-R2　車体表記と客室の改修版

**ユーザー受入待ち。** Windows・Mac共通ZIPをすべて展開し、[Library.html](Library.html)をWebGL 2対応ブラウザで開く。Windowsでは同じ場所の Start-VEHICLE-STUDIO-0.4-R2.bat からも起動できる。ROADでPCX・DURVAN・GYRO CANOPY、BUS・RAIL・AIRで公共交通の3車種を選ぶ。

ブルーリボンは「客室通路」で前から後部段床へ、「車体表記」で十勝バスの側面文字へ移動する。キハ261系の「客室通路」は青い座席の正面と車端扉を見通せる位置。AIRの「車体表記」では胴体の文字と窓列を近くで見られる。ドラッグで周囲を見回せる。

RAILを選び、停車した状態で「塗装」を切り替えると、同じ視点から旧「スーパーとかち」と新塗装の前頭部・側扉・帯を比較できる。客室は「乗車実演」で入る。「照明」で昼夜、「モデル」で高精細・軽量を切り替える。AIRでは「展望デッキ」から連続運行を観察できる。

[乗降・自動運行・接続仕様](transit/INTEGRATION.md) ／ [BUS](transit/bus.md) ／ [RAIL](transit/rail.md) ／ [AIR](transit/air.md) ／ [今回の検証](transit/CABIN-REPORT.md)。配布ZIPの review/compare.html に0.4-Rとの同一視点比較を収録。写真とモデルの対照は個人確認用別冊に収録した。3Dデータは assets/transit/、実行時の生成器は transit/ にある。

## 以下は0.3提出時の記録

# VEHICLE STUDIO 0.3

Git用派生版の復元・承認原本との差分は [初回移行記録](HANDOFF.md) を参照。以下は提出時の説明。

**正式承認済み**　2026年12月30日、ユーザーがVEHICLE STUDIO 0.3を正式承認。HONDA PCX 125、HONDA GYRO CANOPY、DURVANの3車種をDELIVERY TYCOONとREAL CITYの正式な基準車両に採用。DURVANのステッチ修正と、GYRO CANOPYの外装・運転席・スイング機構・計器類の実装も承認範囲に含む。

[開発報告と復元手順](docs/preservation.html)　[Phase 2 の引き継ぎ](HANDOFF.md)

GYRO CANOPY、PCX 125、オリジナル軽ワゴン DURVAN の外観・運転席・可動部を比べる、独立した試遊版です。既存の都市と2Dゲームのファイルは必要ありません。

[試遊画面](index.html)　[写真と試験結果](docs/report.html)　[操作早見表](README-Play.txt)　[未解決事項](docs/backlog.md)

## 起動と操作

1. Windows 11 はZIPをすべて展開し、試遊用なら VEHICLE-STUDIO-0.3-Play.html、ソース版ならこのフォルダーの index.html を Edge または Chrome で開きます。ソース版の Start-VEHICLE-STUDIO.bat でも既定ブラウザーを開けます。
2. macOS は Finder で展開し、同じ HTML を WebGL 2 対応の Chrome などで開きます。Apple Silicon 実機および Safari は未検証です。試遊にはサーバー、Python、Node.js、外部通信が不要です。白紙や起動エラーならブラウザーのグラフィックアクセラレーションを確認してください。
3. GYRO CANOPYで起動します。車両を選び、ドラッグで回転、右ドラッグで高さ、ホイールでズームします。画面下の定点を切り替え、運転席ではドラッグで周りを見ます。寸法表示から諸元を開けます。右側の設定は下にスクロールできます。Mで計器を拡大し、メーター設定から数値を指定できます。DURVANの運転席では画面左上から車内全景・前席・荷室も選べます。ジャイロは「操作部」「後輪機構」も選べます。
4. スタジオで速度・操舵を変え、PCXは傾斜と配達バッグ、DURVANはツートンとワイパーを試します。夜間はヘッドライトが自動点灯します。ランプ類は個別に操作できます。
5. テストコースでは車両が自動発進します。交差点での停止・再発進を観察し、上り坂で追従から運転席へ切り替えてください。下の位置バーを動かすと停止します。Spaceで再開します。設定速度を下げるかブレーキで減速できます。ジャイロは展示時の「スイング実演」で後方から後輪の接地を比較できます。手動の傾斜または操舵で終了します。自由運転や交差点での進路選択はありません。

| キー | 操作 |
|---|---|
| 1 / 2 / 3 | PCX / DURVAN / GYRO CANOPY |
| M | スタジオで計器の拡大と復帰 |
| V / R | 運転席と外観の切替 / 視点を戻す |
| Space | スタジオの自動回転 / 試験路の一時停止・再開 |
| H / Esc | 表示を切替 / 表示を復帰 |
| P / ? | UIなしのPNG保存 / ヘルプ |

## 0.3の確認箇所

- [GYROの外装](docs/gyro.md)、[コックピット](docs/gyro-cockpit.md)と[縫い目の修正](docs/stitch.md)。三輪の外装は gyro.js、操作部は gyro-cockpit.js、左右のロゴの輪郭は gyro-decal.js、スイングと計器の駆動は vehicles.js を参照。
- [版ごとの変更](CHANGELOG.md)、[引き継ぎとGitHub保全状況](HANDOFF.md)、[今後の開発](BACKLOG.md)。**正式承認済み**。公開・再配布の許諾は未確認です。原資料と個人用の比較画像はZIP外で管理します。

## 編集する場所

- [車体・座標・材質](docs/assets.md) と [REAL CITY 接続](docs/real-city.md)。assets の GLB は再利用用、.blend は編集用、同名 JSON は諸元・材質の一覧です。スタジオは JS の生成データを直接使います。GLB や .blend への編集は試遊画面に自動反映されません。
- [PCX 実車調査](docs/pcx.md) と [DURVAN 外装](docs/van.md)。形状は pcx.js と van.js、内装は cabin.js、PCXの銘板は badges-pcx.js、標識は plates.js、表示用の名称・色・性能は vehicles.js、共通の図形は kit.js、計器は instruments.js にあります。
- [走行路と検査](docs/course.md)。コースは course.js、画面と走行制御は studio.js、反射用環境と影は stage.js、後方カメラは mirrors.js です。
- [技術研究](docs/research.md)　[都市との同時描画](docs/city-test.md)　[出典・ライセンス](docs/licenses.md)。evidence には実行時の画像と検査ログを保存しました。

## 作り直すときだけ必要な環境

Windows版Edge、Node.js 22以降、Python 3.9以降を使用します。以下はソースのルートで実行します。開発用依存の導入にはネット接続が必要です。検査や出力を再実行すると該当する成果物・記録を更新します。手編集したモデルは別名で保存してから実行してください。

```powershell
npm.cmd install --prefix tools
python -X utf8 tools/portable.py
node tools/export.cjs
node tools/roundtrip.cjs
node tools/verify.cjs ../VEHICLE-STUDIO-0.3-Play.html screens
node tools/verify.cjs ../VEHICLE-STUDIO-0.3-Play.html bench
node tools/lap.cjs
node tools/gyro-test.cjs
node tools/switch.cjs
node tools/stitch.cjs --glb
```

- portable.py は JS、CSS、ライセンスを1枚の HTML に埋め込み、親フォルダーに試遊ファイルとZIPを出力します。
- export.cjs は10モデルを出力し、GLTFLoader と glTF Validator で検査します。roundtrip.cjs は実際に GLB から可動部を復元して再描画します。試験用 Node スクリプトは Edge を指定しています。
- Blender 5.2.6 LTS 相当で `blender -b --factory-startup -P tools/blend.py`、または bpy 5.2.6 のある Python で `python tools/blend.py` を実行します。4つの .blend へ画像を格納し、開き直して確認します。
- 任意で `node tools/city-test.cjs ../REAL-CITY-0.2.2-Signs-Play.html` を実行できます。別作品の配布版は本パッケージには含みません。
- 録画は FFmpeg の libx264 と Edge を用い、`node tools/video.cjs ../VEHICLE-STUDIO-0.3-Swing.mp4` で新しいパスに保存します。動画は別添です。全ログを揃えた後で `python -X utf8 tools/report.py` を実行すると比較レポートを更新できます。さらに `node tools/contacts.cjs` で一覧画像を作成します。
- 市街地運転席の映像は `node tools/city-test.cjs ../REAL-CITY-0.2.2-Signs-Play.html --film`。別途同版の都市が必要です。FFmpeg がPATH上にあるWindowsを想定しています。
- 縫い目の旧版比較は `node tools/stitch.cjs ../VEHICLE-STUDIO-0.2` で更新します。旧版と提供写真は同梱していません。個人確認用の比較は `node tools/compare.cjs 写真フォルダー` で作り直せます。cockpit.png と decal.png を参照します。第2引数を与えた場合だけ、Hondaカタログ表紙の該当箇所を参照する私的比較を生成します。
- `python -X utf8 tools/package.py` は全測定や別添の2本の動画、再読込、照合結果を確認してからZIPを作ります。動作検査に同梱ログをそのまま使用する前に、入力スクリプトと測定対象の一致を確認します。各開発コマンドは専用の作業コピーで行ってください。


