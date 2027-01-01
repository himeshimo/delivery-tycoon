# 川崎 0.4-PCX.2-R　公開試遊

[川崎市街](https://himeshimo.github.io/delivery-tycoon/kawasaki/) と [専用試験路](https://himeshimo.github.io/delivery-tycoon/kawasaki/course.html) を同じ公開ディレクトリへ配置する。[操作案内](README.md)・[出典](CREDITS.txt)・[変更点](CHANGELOG.md)・[未検証事項](BACKLOG.md)。

- 川崎の開発基準は a407e0180062e517adbcc5c3e9a0bd1627c2387d。配信パッケージの前版は 1626419f142c97beabaebab47bebe296a5f79648。前版に車両差分と変更モジュールのキャッシュ対策を適用し、既存の公開用素材を保持。登録番号板と標章4組を除いた派生GLBのSHA-256は f9cba222141f3c8e220e5d91892c9064f663fa2d0fd9f24c96e74928922c4ba3。
- publish/kawasaki の kawasaki-web で sha256sum --strict -c docs/SHA256SUMS.txt を実施。目録2,557件と目録自身、.gitattributes のみを許容。配信には .gitattributes を除いた中身を使う。地理データ8片、書体、クレジットを維持。Pythonサーバーは不要。
- gh-pages の既存配信で川崎の参照コミット、照合件数、タイトル、案内を更新。十勝の版・検証値、公開設定、権限は保持。配信成功後に通常URLの起動と試験路、出典を確認。切り戻し時は前版の参照と照合値を新しいコミットで復元。

## 公開用ビルドのローカル検証

Windows、Edge 159、1440×900、/delivery-tycoon/kawasaki/ の静的配信で検証。試験路で発進、制動、98 km/h、終端停止を確認。市街地で地図・住所、運転席、音声出力、登戸陸橋の走行、ウインカー、上向き灯、左右の標準ミラー、OFF、高品質、夜間、追従と徒歩へ切替。初回の更新操作では旧画面の陰影1件が中断。転送の安定を待った再検査で初回31.72秒、再読込46.43秒、HTTPエラー・ページ例外・コンソールエラー・通信中断なし。既知のシェーダー警告 X3595 あり。本番配信の速度は回線やキャッシュによって変わる。

## 旧版の記録　川崎 0.3.3-R2 Public Preview（以下は前版の条件）

[登録先](https://github.com/himeshimo/delivery-tycoon/tree/publish/kawasaki/kawasaki-web) の publish/kawasaki、kawasaki-web/index.html が入口。基準コミット 5f959aac1978151e55f3b1d4ff73b72c7daf0ab7。公開パッケージの引渡し段階。開発版・個人版から作り直す必要はない。

## 配置

1. 報告された公開用コミットを固定して kawasaki-web/ のみ取得する。フォルダ内で SHA256SUMS.txt（docs 内）の全行を照合する。Linux なら kawasaki-web 内で `sha256sum -c docs/SHA256SUMS.txt`。LFS ポインタ、テスト用サーバー、機密情報、開発用フォルダは不要。
2. 配信ルート配下の kawasaki/ へ **kawasaki-web の中身** をコピーする。.gitattributes は Git 用なので除外可。ZIP の場合は既に kawasaki/ の階層になっている。出典・ライセンス・ハッシュを含める。リポジトリ全体やブランチ全体を公開対象にしない。
3. [予定URL](https://himeshimo.github.io/delivery-tycoon/kawasaki/) の直下に index.html、app/、vendor/、photos/、models/、fonts/、docs/、CSS、GLB、アイコンが並ぶようにする。静的成果をそのまま配信し、Jekyll 等による変換や全体の SPA フォールバックを適用しない。各ファイル名の大文字小文字・クエリ・バイナリを保持。JavaScript、CSS、SVG、WOFF2 は正しい MIME で配信し、.bin はバイト列として渡す。とくに field-0.bin 〜 field-7.bin はひと続きの gzip を分割したもの。各片に Content-Encoding gzip を付けない。別リリースの断片を混在させない。
4. 他室を含むサイト合計で容量上限 1 GB と月間帯域の目安 100 GB を確認する。[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。川崎単体で約 298 MB、最大単一ファイルは約 20.7 MB。個々の訪問で全ファイルを取得するわけではないが、初回転送は大きい。
5. 本番の HTTPS でルート・直接 index.html・再読み込み、開発者ツールの 404、MIME、コンソール、キャッシュ、出典表示、特に Web Worker と陰影タイルを確認する。次の試験を再実行。既存の他プロジェクトの配信先を変えない。

## ローカルでの試験記録

Windows、NVIDIA RTX 4060、Microsoft Edge 159.0.4402.78 のヘッドレス実行。公開予定の /delivery-tycoon/kawasaki/ をループバックで再現した。GET と HEAD、ファイル名の完全一致のみを受け付け、存在しないパスは 404。初回・更新は通常URLで実施。

| 確認 | 結果 |
|---|---|
| 初回起動・再読み込み | 1440×900。読み込みが落ち着いてからの再試験では、地上操作可能になるまで初回30.72秒、更新20.51秒。初回の準備完了時点の Resource Timing 転送量合計は約102 MB。404、外部読込、失敗リクエスト、ページ例外、コンソールエラーなし。出典ダイアログと CREDITS.txt の応答 200 を確認。本番の速度保証値ではない。 |
| 読み込み途中の更新 | 初期検査で検証画面への遷移中、前画面の陰影2件が中断され fetch エラーを検出。通信切断時の再試行を追加。再試験であえて更新すると前画面の2件が ERR_ABORTED、更新後は正常描画。HTTP 404、ページ例外、コンソールエラーなし。シェーダー警告 X3595 あり。 |
| 操作 | 地上・広域・地区・自由・運転席・追従、広域地図での地点選択と移動、登戸・宿河原三丁目・堰二丁目などの住所、スクーター前進、向ヶ丘遊園の両口と南口昼夜、登戸高架下と中央口、宿河原駅前を確認。 |
| JR登戸 | 駅試験のみ ?test=1 と既存の歩行テストを使用。1280×721で起点設定後、約203.5 mを連続歩行。屋外上り、入場改札開閉、構内下り、ホーム、4号車乗車・降車、構内上り、出場改札開閉、階段から駅前復帰を確認。上下エスカレーターの搬送を計測。全駅・全列車の運行試験は対象外。 |
| R2の道路 | 登戸交差点、側方道路、津久井道・登戸陸橋、堰、多摩水道橋の地点切替と描画を確認。道路、立体交差、交通、勾配、白線データおよび連結後の field が個人版とバイト一致。各方向の走行再試験は未実施。 |

変更範囲と除外物は [CHANGELOG](CHANGELOG.md)、権利情報は [CREDITS](CREDITS.txt)、残りの実環境確認は [BACKLOG](BACKLOG.md) を参照。開発環境の原本、個人用素材、ブラウザ自動試験、画像・ログ、配布用 ZIP はこの公開フォルダに含めない。
