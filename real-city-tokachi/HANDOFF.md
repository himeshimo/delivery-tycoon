# REAL CITY 十勝版　0.2.1 引き継ぎ

## 0.2.1　試遊・公開の手順

更新前の十勝は 2c867353446adce90670ae86d9731c7221d1c47f。旧 HTML の SHA-256 は 7c25c94a3c932f7a2ad76219a1b7ae6f428310e74c4435b9fdcf16b60cdc35a5。別フォルダでこのコミットから復元する。0.2.1 は dev/tokachi の real-city-tokachi で python -B assemble.py final → python verify.py → python -B vehicle20/verify.py。新規配布先へ python -B vehicle20/release.py <空の出力先>。旧 ZIP は上書きしない。

[再試験と観察結果](experience21/REPORT.md) を参照。航空・鉄道の共通部品は vehicle20/studio、地域の経路・停車・乗降判定は src/v20/air.js と rail.js。空港と鉄道は各1組の試験運行。機体と列車は利用地点で生成し、乗り物メニューから切り替える。道路系は川崎先行のまま。空港内装・市街地・道路データ・駅構内動線は既存版を維持した。

公開は既存の gh-pages 手順で十勝のコミット・HTML の名前と検証値を揃える。arrival.html と川崎の固定参照を維持。公開後 node connect18/check.cjs --live を実行。タグ、main 統合、正式承認は今回の範囲外。

## 0.2.0　Pages 接続

基準 891db16。十勝側の [出発処理](src/air18/link.js) が公開時だけ同階層の [到着画面](connect18/arrival.html) に遷移する。公開は gh-pages の既存ワークフローで十勝 HTML と到着画面を一緒に配置。川崎の固定参照・ファイルを変更しない。川崎公開版の入れ替え時は [接続試験](connect18/README.md) を実行し、京急川崎駅中央口の座標・視点と徒歩入力を再確認する。

## 今後の車両開発の引き継ぎ

[開発分担](AGENTS.md) を更新。0.2.0 速度・川崎接続更新版（2e118f060e61ac1be0319e504bf5b18bb6b57390）を保全し、今回は方針のみ変更した。以下の移植は未着手。

自動車・二輪車・バスは川崎版で検証済みの物理・操作・視点・音・乗降・描画最適化を直接移植する。次回は川崎版の対象コミットと試験条件を確認し、十勝の道路・路線・運行データを分けて接続する。モデルは VEHICLE STUDIO の管理原本を使用する。航空機・空港機能は十勝版が先行し、鉄道は南武の技術を両版の共通基盤とする。[次の検証](BACKLOG.md) を参照。

## 0.2.0　速度・川崎接続 更新版

[初版 5cd5aa96](https://github.com/himeshimo/delivery-tycoon/commit/5cd5aa96fb102eeb0be448b64f5f46ee68d938ca) と outputs/TOKACHI-0.2.0 を保全。更新版も正式受入前。十勝だけなら単体 HTML、接続試遊は [起動ファイル](connect18/Start-Kawasaki.cmd)。Windows で `connect18\Start-Kawasaki.cmd --check` を実行すると、ブラウザを開かずに両都市のファイルを検査できる。[検証報告](vehicle20/REPORT.md) の更新版の節から再試験する。

## 正本　0.2.0　正式受入前

[初版の親 d513a8f8](https://github.com/himeshimo/delivery-tycoon/commit/d513a8f89fd5d899b61ffaabea531c522369bb3d) は0.1.9-R3。親と以前の試遊版は別保存。今回の正本は dev/tokachi の real-city-tokachi/。他室と共通ルートは変更していない。生成HTML・配布ZIPは作業場所の outputs/TOKACHI-0.2.0-Drive に保管。試遊入口は vehicle20/index.html。

1. Python 3.11以降で `python -B assemble.py final`、`python -B verify.py`、`python -B vehicle20/verify.py`。マップ・静的マテリアル・車両の組立にStudioの別チェックアウトやサーバーは不要。
2. [車両の出典と試験手順](vehicle20/README.md) を確認。車両の原本は通常版14スクリプトを保持。取り込みを更新する場合は原本・正規化・交換GLBのハッシュを別管理。専用モデルは制作室で直す。
3. 同梱テストの実行方法と段階別の条件は [試験報告](vehicle20/REPORT.md) を参照。試験結果の収集前に当該ビルドのSHAを確認。配布はステージ済みのモジュールで `python -B vehicle20/release.py <新規の配布先>`。旧版の配布先に重ねない。
4. 車両の目視確認、駅前の試験運行、長時間の停止、川崎移動の待ち時間を次の受入で確認。川崎版の実体・私用素材・計測の生ログは登録しない。

以下は過去版の記録。

## 正本　0.1.9-R3 材質・照明試作　正式受入前

- 作業範囲は dev/tokachi の real-city-tokachi/。親は [R2 Gate3](https://github.com/himeshimo/delivery-tycoon/commit/e3475d531be57390cfb865d63ba6741e77016ca0)。下の旧手順はそれぞれのコミットを別作業先に復元して使う。
- OUTを指定せず `python -B assemble.py final` → `python -B verify.py` → `python -B engine17/verify.py` → `python -B bake19r3/verify.py`。Python 3.13標準ライブラリで再組立できる。成果は REAL-CITY-TOKACHI-0.1.9-R3.html、SHA-256 は ee6e5d63e444d2ee07d13c72f5bc24b7c22b1d79056d0533d70a2affaed206ff。
- [共通制作ガイド](bake19r3/README.md) と [測定・復元手順](bake19r3/REPORT.md) を参照。編集原本3点と比較画像36枚は試遊ZIPに別途保管。Gitにはその検証値、再生成手順、確定PNG・GLB・配布用WebPパケット、実測値を保持する。旧 gate3/verify.py はR2の証跡検査専用。
- 既定は軽量。空港内の時計・認証・左右の通行制御、座席、徒歩判定はR2を継承。両画質の試遊リンクは配布版のベイク比較.htmlにある。川崎版は別途 [接続手順](connect18/README.md) に従う。

## 旧版　0.1.9-R2 搭乗口3詳細版・正式受入前

- 担当は dev/tokachi の real-city-tokachi/ のみ。従来の0.1.9-R2は 4474f79b449efce076453557d47f7de6469bee29 に保存。下記の旧記録は各版のコミットで使用する。
- OUTを指定せずに `python -B assemble.py final`、`python -B verify.py`、`python -B engine17/verify.py`、`python -B gate3/verify.py` を実行する。生成先は REAL-CITY-TOKACHI-0.1.9-R2-Gate3.html。SHA-256 は 4209826ab087765e45faf0edd5e4ce9c14843436b69dcb82ef45dcd129016995。
- [再現手順](gate3/README.md)と[川崎の接続](connect18/README.md)を参照。今回の画像と台帳は gate3 を使う。試遊画面は8枚に限定。比較用の提供写真は手元専用で、配布やGitへ含めない。
- 合否は移動確認に加えて、別レーンの閉鎖、立ち止まり、引き返し、誤読取、音、キャンセルからの再接近を確認する。ゲートで移動させない。計測は搭乗口と市街地走行を区別する。

## 以下は旧版ごとの保全記録

## 0.1.9-R2　正式受入前

- 正本は [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の real-city-tokachi/。0.1.9-R は 753958d959f4a4a9c8ddd3d0fe182dcc12ea791f。今回の採用範囲は同版の空港内装のみ。旧版および他室の開発コピーは上書きしない。
- 新しい専用コピーで十勝のルートへ移り、環境変数 OUT を設定せず Python 3.11 以上で `python -B assemble.py final`、`python -B verify.py`、`python -B engine17/verify.py`、`python -B seats19r2/verify.py`、`python -B urban19/audit.py`。試遊HTMLのSHA-256は b8471178b05216c36896a4cdf157ff68ea2b494de470126e61fcfaee803c5043。組立は標準ライブラリだけで行える。
- `node seats19r2/unit.cjs`、`node perfengine19r2/check.cjs` で姿勢と描画を単体検査。実機試験には Playwright、sharp、Edge が必要。手順は [検証記録](検証0.1.9-R2.md)。連携は [接続手順](connect18/README.md) に従い別に保管された川崎0.3.2-Rを参照。最適化の移植元は0.3.3-R。両者の版を混同しない。
- 画面の変更後は別の試験先に再撮影して計測記録も入れ替える。全席検査の survey.json も同じ試験先に置く。検査が通った状態で `python -B seats19r2/verify.py 試験先`。必要ファイルを個別にステージし、`python -B seats19r2/release.py 新しい出力先 試験先` で配布版とZIPを作成する。ガイドの画像は実行時に試験先から15枚だけ取り込み、旧版のギャラリーや個人資料は持ち込まない。
- ZIPの全ファイル検査・再組立と、GitHubからの別取得の結果は区別する。実際の送信先、復元ID、照合結果は配布先の「復元記録.md」に残す。正式統合、タグ作成、公開設定は統合管理室が担当。

## 0.1.9-R　試遊版の正本

- [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の real-city-tokachi/ だけを使用。旧版は 0.1.9 の 0a1dd69645469a4b9cf2dd366b47d130dabc3477、0.1.8-R の 92ba028e1192d225867c8439c39758bfe52d0a5a と当時の出力を保全。いずれも現行出力に上書きしない。正式な統合・タグ・公開は統合管理室の担当。
- 復元は空の作業先へ専用枝を取得し、十勝直下で `python -B assemble.py final`、`python -B verify.py`、`python -B engine17/verify.py`、`python -B air19r/audit.py` を実行。HTML SHA-256 は ea026d16f449ac162e3155c237c84120694c51ec000a7056620faddc76748eb2。通常ビルドではBlenderも外部サーバーも不要。
- 仕上げや形状は [受け入れ手順](air19r/README.md) と [編集原本の作り方](air19r/studio/説明.md) を参照。手作業の変更が必要なら先に再生成元に反映し、GLBの同一性を検証。撮り直す場合は16地点両版と8点の単体画像、歩行記録を新しい場所に出力する。編集原本、撮影画像、ZIP、照合用の手元資料は配布フォルダ側で管理する。
- [性能グラフ](perf19r/index.html) ／ [配布版の数値](perf19r/FINAL.md) ／ [描画と街区生成](perfengine19r/README.md) ／ [回帰と試験手順](検証0.1.9-R.md) ／ [次の検証](BACKLOG.md)。計測時のPC全体の負荷・画質・表示周期を確認し、過去の数字をそのまま改善率に換算しない。
- 全変更の確認とステージ後に `python -B air19r/release.py 新しい出力先 検査済み原本.blend`。生成済み画像類も要る。ZIP展開と再組立はそのコマンド内で確認。Gitの独立復元結果と実際の送信IDは配布先の「復元記録.md」で別に記録する。

## 0.1.9　街路改修の引き継ぎ

- [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の real-city-tokachi/ が正本。0.1.8-R は 92ba028e1192d225867c8439c39758bfe52d0a5a の同モジュールと当時の別出力に保持。0.1.9は正式受入前。旧版の出力先を上書きしない。
- [起動と街路巡り](README.md) ／ [試験と再現手順](検証0.1.9.md) ／ [流用台帳](ASSETS.md) ／ [共用候補と受入案](urban19/README.md)。接続試験は旧版の8018を占有しないよう8019等を指定する。川崎側は別途正規の配布物を使い、同梱しない。
- 灯器は junction.js と traffic14.js、信号時計は mobility17/motion.js。現地写真で読める表記だけをサイト表に入れる。既存の124地点は並べ替えない。撮影用の配列インデックス104〜123とUIの番号には1の差がある。
- src/engine17/roads.js の投影UV、src/geometry.js の Batch.face、world.js の路端退避、src/edge19.js の側溝断面をまとめて試験する。立体道路・専用橋詰・鉄道の構造を平面クリップに巻き込まない。空港の事前生成は通常PCで、軽量・タブレットではオンデマンドの経路も維持。
- 5分間は47.9 FPS、50 ms超49回で目標未達。起動前からPC全体のGPU負荷がある状態。旧版と条件を揃えた比較を優先し、空港の事前生成による起動と常駐のコストも比較する。
- 調査写真、ローカルの認証情報、実プレイ状態、個別住戸の詳細を登録しない。一般公開・再配布範囲を再確認し、通常の開発プッシュと正式承認を区別する。以下は旧版時点の記録。

## 受入試験の改修版

- 正本は [himeshimo/delivery-tycoon の dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi)。作業範囲は real-city-tokachi/ のみ。[0.1.8 の保全コミット](https://github.com/himeshimo/delivery-tycoon/commit/daec34f9871732c6cc24b9e3e4a5d6775990bbe8) と旧HTML・旧ZIPを別置きで維持。公南弥生トンネル、弥生通り・札内のアンダーパスは0.1.8で部分合格。今回の0.1.8-R全体は正式受入前。main、PR、タグ、公開設定は変更しない。
- [操作方法](README.md)、[再現手順と検証](検証0.1.8-R.md)、[出典と公開範囲](ASSETS.md)、[残課題](BACKLOG.md)を確認。ビルドは十勝のモジュール直下から `python assemble.py final` と `python verify.py`。従来の地点番号を保ち末尾に8地点を追加。機能試験は checks18/run.py のテスト名で個別再実行できる。
- [堤体と取付道路](land18r/README.md)は標高の元格子と表示用の地面を分離。南武の帯の分割間隔は登路近傍のみ1.2 m。[橋詰](land18/舗装.md)は Pavement18R で元の枝を置き換え、描画と接地を同じ面から取得する。新しい道路区間を加えたら静的モデル、元の道路帯、歩道、自動走行、橋上・橋下の判別をまとめて検査する。共通化は設計候補に留めた。
- [帯広駅](station18r/README.md)の階段室、開口と歩行高さは StationWalk18R と concourse15.js で対応。駅4機と空港2機の踏段・手すりと搬送は Lift18R に共通化。改札の自動往復と「ホームへ歩く」後の歩行を別々に試す。[国内線](air18/README.md)の階別メッシュは一度作って再訪時に使う。動線を変える場合は機体側の床、壁、固定通路との継ぎ目を確認。
- [移動試験](connect18/README.md)は搭乗口3、固定通路、機体ドアの順序が条件。展望ホールと搭乗口の旧ボタンは廃止。川崎版0.3.2-Rは別途必要で、十勝の配布物に同梱しない。単体HTMLの場合はドアで案内を表示し、移動しない。
- 測定中は他の描画試験を重ねない。通常走行、再走、駅と空港の反復、メモリの回収試験を区別する。0.1.8 の単発停止を再現できなかった場合も解決確定としない。以下は各版の作業時点の記録。

## 0.1.8　当時の記録

- 等速時の7.426秒停止は未解決。配布HTMLでの測定・同一区間再走・橋詰修正前の試験を分離して確認する。
- 正本は himeshimo/delivery-tycoon の dev/tokachi、real-city-tokachi/。[0.1.7-Rの保全コミット](https://github.com/himeshimo/delivery-tycoon/commit/3db0d8332bc3a0a8e14c59f9f1144aa4552b7e42) と旧配布物を保持。試遊提出と正式承認は別。統合・タグ・公開変更を行わない。
- [試遊と組立](README.md)、[計測・検証の再現](検証0.1.8.md)、[権利台帳](ASSETS.md)、[次の検証](BACKLOG.md)を確認。変更範囲を十勝モジュールに限定し、他室の作業フォルダで切り替えない。
- 新しいジオメトリも南武描画ループを通す。地表は datum18 と Levees18.surface、道路は roadElevation、鉄道は railElevation を使う。橋下と橋上の区別には進行方向・way IDも渡す。地形・車線・静的メッシュ・歩行・自動走行を同時に試験する。道路の元データと29件の差分を二重登録しない。
- 空港は階段と室内判定を Air18 に集約。階高変更は屋内モデルと移動判定を併せて修正。川崎版は別管理。受入口を更新する場合は [ローカル接続契約](connect18/README.md) と川崎側の版・公開APIを再確認する。
- 生成物は担当フォルダ外の outputs/TOKACHI-0.1.8 に保管。Gitには再生成入力・検証コード・集計を保全。撮影には旧HTMLが必要。試遊版の再構築だけなら不要。

## 0.1.7-R　試遊・正式受入前

- 正本は himeshimo/delivery-tycoon の dev/tokachi、real-city-tokachi/。0.1.7 の [a04133ae62c2daf771afa87c1717b65fab4cbf6e](https://github.com/himeshimo/delivery-tycoon/commit/a04133ae62c2daf771afa87c1717b65fab4cbf6e) と配布物は保全。直近の正式承認版は0.1.6-open。main・公開・タグは統合管理室が担当する。
- [試遊手順](README.md) ／ [回帰検証と計測](検証0.1.7-R.md) ／ [移植内容](stability17r/README.md) ／ [地形](relief17r/README.md) ／ [地図](address17r/README.md)。[素材管理](ASSETS.md)と[課題](BACKLOG.md)も読む。
- `assemble.py` の r160 パッチは標準の色・深度転送とインスタンス選別の両方を検査する。ライブラリを変更する際は、影・色の各描画、描画されない物体の衝突判定、GPU属性の復帰を確認する。地物の追加・削除はワールドの add/remove 経由で行う。
- 基準となる原データの差し替えや、全域への再平滑化を避ける。道路・鉄道・建物の高さは `node relief17r/check.cjs` で照合する。町字判定は Address17.lookup を共用する。
- 配布フォルダは outputs/TOKACHI-0.1.7-R。試遊HTML・ZIP・比較画像、入力DEMの加工前の格子、川崎と南武の原本はGit外。検査証跡と実行用差分はGitに保全。以下は旧版当時の記録。

## 0.1.7　試遊・受入前

- 担当は himeshimo/delivery-tycoon の dev/tokachi、real-city-tokachi/ のみ。正式承認済み 0.1.6-open は 13c15eff9e55d64eccf490184b0639589e6a0615 から独立復元できる。旧配布 HTML と ZIP は outputs/TOKACHI-0.1.6-open に保持。main・承認タグ・公開範囲の扱いは統合管理室に委ねる。
- [0.1.7の起動経路](src/engine17/entry.js)と[移行台帳](engine17/README.md)を読む。南武由来のホストに地図を渡す。旧版の起動経路を二重登録しない。原本から直接取り込んだ処理と十勝固有の適合を分けて記録する。
- [試遊と再構成](README.md)、[回帰試験](検証0.1.7.md)、[出典と利用条件](ASSETS.md)、[残確認](BACKLOG.md)。比較には旧版の正しい HTML を使う。住所・線路・水面・交通の資料は各サブディレクトリにある。
- Git への通常プッシュは共通手順で保全する。0.1.7 の受入・次期開発は今回の保全に含まない。以下は該当コミット時点の旧手順。

## 0.1.6 帯広駅・改札開放版　正式承認済み（当時の記録）

- 正本は dev/tokachi の real-city-tokachi/。`python assemble.py final` と `python verify.py` で `REAL-CITY-TOKACHI-0.1.6-open.html` を再現する。配布先は `outputs/TOKACHI-0.1.6-open`。[直前の案内表示修正版](https://github.com/himeshimo/delivery-tycoon/tree/725be144dadbbb3c7e1c5293b0078f25c0fcf2ec/real-city-tokachi) のHTMLとZIPは `-signs` として別保管。
- 北改札と南改札の直上は開放。案内所・番線誘導・自由通路の発車標は残した。開口の検査は `station/interior15.cjs`、時計とLEDの見通しおよび通過試験は `station/gates16.cjs`。`src/station16/platform.js` がホーム端の帯を一括生成する。旧黄色線を重ねない。
- [実景と検証](駅構内16.md) ／ [出典](ASSETS.md) ／ [残確認](BACKLOG.md)。正式承認済み。次期版、main統合、タグ、PRは対象外。

## 0.1.6 案内表示修正版　保全した旧版

- 当時の試遊版は `REAL-CITY-TOKACHI-0.1.6-signs.html`。[直前の駅設備版](https://github.com/himeshimo/delivery-tycoon/tree/42580bf740c9c3315256bc15f2cb2e7585ec0972/real-city-tokachi) と同じ版番号。配布先は `outputs/TOKACHI-0.1.6-signs`。以前の `-station` 版のHTMLとZIPを上書きしない。再構築は[README](README.md)参照。
- G → F で東通りへ。`src/station16/east.js` の板の座標を `hall.js` の表示面と共有する。東から西を向くと3・4番線は左、1・2番線は右。通路の両側にある改札の向き・通過判定は維持。[11組の比較手順と検証記録](案内表示16.md)。
- 橋は地点65〜67で確認。`src/bridges15.js` の標識の高さは道路IDを明示する。空港経路の先読み時に汎用の地表高を使うと橋名板が沈むため、`bridges/test.cjs` の自動走行条件を残す。
- [未確認項目](BACKLOG.md)はユーザーの実景比較を受けて判断する。ここで作業を止める。main、タグ、PR、次期版は対象外。

## 南武の流用条件

制作者の許諾範囲で原本を直接移植する。割合の上限はない。原実装の改変箇所、参考利用、独自制作を分けて記録する。[必須条件](AGENTS.md)と[照合例](ASSETS.md)を引き継ぐ。

## 0.1.6 駅設備版　改修前の記録

- [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の real-city-tokachi/ だけを更新。保全版は [7ed3d915474d1c5a43544018be766d6959213f0b](https://github.com/himeshimo/delivery-tycoon/tree/7ed3d915474d1c5a43544018be766d6959213f0b/real-city-tokachi)。従来版のHTMLは SHA-256 `eb66dbe7d0fa8faa3be0d2f1e731d43a60979c314b2b2d8a7ff22061d716f0ca`、ZIP は `c3cab53bf5341e76cdb90638a35889ee34c2e8cc5eaed49fcba95eeeab6ee463`。outputs 内の TOKACHI-0.1.6 と TOKACHI-0.1.6-station を分離。
- [ビルド](README.md)後、G で改札に入る。駅の組立は src/station16/hall.js。src/concourse15.js に静止した改札を戻すと機器が重なる。[流用履歴・試験方法](station/設備16.md)、[検証記録](evidence/station16.json)、[未確認事項](BACKLOG.md)を参照。
- 配布HTML、比較2種、画像、配布ZIPはGit管理外。駅比較は保全版0.1.6を使い、景観比較は従来通り0.1.5を before.html として使う。駅設備版の正式受入は未実施。次期版への着手、main統合、タグ作成は行わない。

## 既存の0.1.6本体

正本は [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の `real-city-tokachi/`。0.1.6の技術検証までで作業を停止。正式受入待ち。通常開発のルールは [AGENTS.md](AGENTS.md)。main統合、タグ、PR、公開設定の変更は行わない。

- 0.1.5 の起点 `50fcb2760f6755bdb7f315af70265e3bb0c236c9`。旧配布ZIPのSHA-256は `3b35936712a870c87f5d043c2f3f6bc3d84c7d5de049f28a173d5530b4e43c8f`、旧単体HTMLは `8337c606142afc4ca7a774af9fba269d1332427213dd1965d7baabf9d24d61ee`。両版をローカルの outputs 以下で版ごとに分離。旧コミットのアーカイブも検証用に保管。
- [ビルド](README.md)と `verify.py` で編集原本・単体HTMLを照合する。地理の再処理は不要。比較HTMLは保全HTMLと新規ビルドから再撮影する。ZIP、HTML、比較写真は生成物としてGit管理外。証跡は [検証結果](検証0.1.6.md) と evidence 配下。
- [移行記録](engine16/README.md)の入口は `src/engine16/main.js`。描画材質の追加時は既存 onBeforeCompile とプログラムキーを保持し、影の登録と二重照明を検査する。植栽は区画間で共有する形状を個別解放しない。ジャンプ先の最終配置は `node engine16/check.cjs` で同期生成と比較する。
- [台帳](ASSETS.md)と[未解決項目](BACKLOG.md)を参照。過去の報告で参照される evidence の各版の値は当該コミットを使う。

# REAL CITY 十勝版　0.1.5 引き継ぎ

正本は [dev/tokachi](https://github.com/himeshimo/delivery-tycoon/tree/dev/tokachi/real-city-tokachi) の `real-city-tokachi/`。ユーザー受入待ち。通常開発は [AGENTS.md](AGENTS.md) に従い、他室・main・承認タグ・公開設定には触れない。

- 前版0.1.4は `adc743b7285c7c1d54587c0457d5cafde48a42ac`。ローカルの版別ZIPと単体HTMLを維持。比較の `before.html` は旧HTMLと同一。SHA-256 は順に `953ee3189b0020593605625b7b8815d0843bb436c452df25914ef4ed7745bd33`、`586565d1d2957f48ee97c3914bfd6bef4be4b09d44f33d347a6f6725f1a2db51`。
- [ビルド](README.md)・[実測と回帰](検証0.1.5.md)・[素材台帳](ASSETS.md)。従来ID 0〜48に続き、49〜53が橋、54〜58が駅、59〜61が住宅と商業、62・63が国道。画面の番号はID＋1。駅のホーム高さは `view.js` の近接カメラと同時に確認する。
- 測地入力は旧版のまま。`sites15.js` の既存道路の表示補正と店舗名照合、`bridges15.js` の専用桁と高さ、`concourse15.js` の駅軸と開口、`avenue15.js` の道路端・札内の駐車列を個別に管理。素材番号11と12のコンクリート、24の砕石が追加画像を使う。`geometry.js` の作業バッファは確定時に専用配列へコピーし、以後同じバッチを編集しない。
- 旧版の試験値は当時のコミットを参照。画像・動画・個人ファイル・検証用ブラウザは登録しない。[次の確認](BACKLOG.md) を参照。

# REAL CITY 十勝版　0.1.4 引き継ぎ

正本は `dev/tokachi` の `real-city-tokachi/`。受入確認待ち。共通管理手順は [AGENTS.md](AGENTS.md)。0.1.3は `24bb424e95d53be219c50f2d93c0fc389a38851b`、版別ZIPと単体HTMLを保全。未承認版をmainに統合しない。

- [再ビルド](README.md) と [検証記録](検証0.1.4.md) を参照。比較用 `before.html` は0.1.3 の単体HTML。`quality14.cjs` は一時ブラウザ内で看板を増やす。比較・性能測定とは別に実行する。
- 地点ID 0〜43は旧版のまま。44〜48は順に柏林台案内板、西17条北、駅前通り西側、光林坊、札内案内板。画面では1を足した番号で表示。
- [出典台帳](ASSETS.md) と [各部の記録](buildings14.md) を参照。窓用の材質番号は32〜47。`surfaces.js`、`contact.js`、`facades14.js` の順で材質処理を追加する。外形の変更時は反射用の地図も確認する。`geometry.js` で看板ページを割り当てる。信号灯の面は庇の影で暗転させない。
- 外部動画は参照のみ。資料画像と公式看板データの無断収録は行わない。南武線からの改変分と第三者の素材は別に条件を確認する。旧版の試験記録はその版のコミットに残る。

---

# REAL CITY 十勝版　0.1.3 引き継ぎ

dev/tokachi の real-city-tokachi が正本。0.1.2 は fa5fe8c51f9ba59b576b4892b94eec4662c38b86 とマウス修正版ZIPで保全。0.1.3はユーザー正式受入待ち。復元と検査は README.md、公開前の確認は ASSETS.md と BACKLOG.md を読む。

- 既存の地点ID 0〜38を維持。39・40は空港、41は国道交差点、42・43は駅北の待機場と地下車路。駅北側の地表開口、車路、カメラ高を一緒に検証する。stationRetired13 は地理データの配列番号を用いるため、差替え前に4外形を再照合する。
- 車両は src/fleet の4ファイルと fleet.js を使い、位置と車種をタイルごとに保持して画面全体でインスタンスを共有。信号は junction.js と world.js を併読。テスト時はインスタンスを通常メッシュと分けて検査する。
- 地理データ・店舗検索・空港経路・左右ドラッグは0.1.2を継承。比較の before.html は旧版の単体試遊HTML。試遊版に参考画像を組み込まない。

## 旧版の記録

# REAL CITY 十勝版　0.1.2 引き継ぎ

マウス操作の修正版。右ドラッグで回転、左ドラッグで平行移動。src/ui.js が入力を扱い、src/view.js は自動走行の経路を保持したままカメラのずれを反映する。再検査は node mouse.cjs で行う。修正前の0.1.2のZIPは SHA-256 a1d218703d366c090bc382ec6bedbd6c17e512b7c0bee4e75c8ce5e5b49760ec で別保管。

2026年12月30日　Windows向け独立試遊版。ユーザー受入は確認待ち。前版の保管先は TOKACHI-0.1.1、提出版は TOKACHI-0.1.2。実装の正本はdev/tokachi の real-city-tokachi/src と assemble.py。復元は README.md に従う。HTMLの直接編集は次のビルドで失われる。

- 0.1.1の配布ZIPは SHA-256 `329005cee7bdd51fcb57642fd47e513579f4fb029db070fdb48749183e4fd4bf`。旧HTMLは `d966985b0d5f7d6813470660581baf51e182f9ab0565a1d94fc7b29d2199284d`。0.1.2の入力JSONは同じバイト列を使用。道路12,678件、建物111,303件、店舗等168件、空港24,772.16 mを基準とする。
- 重点4地区と根室本線の検査手順は README.md、変更履歴は CHANGELOG.md、残課題は BACKLOG.md、計測条件・結果は開発・検証報告.md を参照。参考画像の画素は収録していない。近景用の材質は surfaces.js、接地陰影は contact.js、樹木と駐車車両は objects.js、運転席は cabin.js にある。
- 北口地下車路は obihiro.js の地表開口と streets.js のシェーダー、world.js の2本の旧路面、view.js の視点高が対になっている。動線変更時は station/validate.cjs も更新する。推定商業棟の通路処理は districts.js と world.js、ui.js の経路候補・地図を同時に確認する。高架は rail011.js と viaduct/audit12.cjs を対にする。
- 管理基盤 313508806a634f15d2ccf408a8536f7a8a1d587b から移行。旧版と対象外原典は ASSETS.md を参照。以前の報告のGit状況は移行前の記録。正式受入は未確認。
