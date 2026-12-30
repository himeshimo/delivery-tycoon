# 川崎版 0.3 Stations　試遊・受入待ち

正本は dev/kawasaki の real-city-kawasaki/。直前の 0.3 は 5947d86ded8821c034e5300ac3b62d3d43a5c7d8 で保全。[駅設備](docs/stations03.md) と [復元・試験](docs/station-validation03.md) を優先。保全対象は現行44件。前版の試遊物と区別するため配布物名に Stations を付す。

部品は川崎版内の StationKit03 として切り出した。十勝側やルートへの変更なし。第三者への配布と公開は素材台帳に沿って別途判断する。0.3 本体と追加試遊版は正式受入待ち。次の作業は [課題](BACKLOG.md) を参照。

# 川崎版 0.3　試遊・受入待ち

正本は dev/kawasaki の real-city-kawasaki/。0.2.4 の基準 4e9241869015c576db13714c86250f4d19db0d62、直前の0.2.4 SouthLight c6ff506b6b589a646cc9164d744ce4d0a72be074 を履歴と外部成果物で保全。訂正後の指定は南口の文字だけ夜間発光。北口発光は採用しない。0.2.4 と 0.3 は正式承認待ち。

1. [README](README.md) から試遊版をビルド。[記録](docs/validation03.md) の SHA-256、39項目、広域544区画、左ロータリー・右踏切、南口看板、宿河原東端の通過を照合。
2. [移行手順](docs/engine03.md) と [原典](docs/region03.md) を確認。広域ソースの再取得は通常ビルドに不要。生成器を変更したら区画・店舗・除外道路・経路の順に再生成、試験、出典棚卸しを行う。work/ の取得物、evidence/、試遊ZIP、航空写真、映像はGit対象外。
3. [接続仕様](docs/link03.md) は川崎版の参照用。十勝、車両、2D本体、共通ルートは変更しない。[次の課題](BACKLOG.md) は広域経路の通行規制・高低差、実景照合、停止時間、Mac試験。main 統合・承認タグ・公開可否は統合管理室扱い。

以下は旧版の記録。

# 川崎版 0.2.4　試遊・受入待ち

南口への訂正を反映。北口は 7c6eabb の壁面照明と通常の文字に復元。南口の黒いロゴと日中の黒文字はそのまま。旧 NorthLight は履歴保管のみ。単体版 SHA-256 は fc11867fe29865225288bf7d865334c3cac07bb03126c1a1424addd803072186。

南口看板の黒色指定を反映。odYuen の表示材質だけ変更し、生成元 tools/plate-runtime.js と station-art.js を同期。照合表は station-art.js の1行だけ更新。直前の0.2.4は 4e9241869015c576db13714c86250f4d19db0d62。修正版単体HTMLのSHA-256は 9958a964b4fe9b3d107cfa7b47fc3d26043f30e61b4b0e7547a772e7a6439e4a。

正本は [dev/kawasaki](https://github.com/himeshimo/delivery-tycoon/tree/dev/kawasaki/real-city-kawasaki) 内のみ。承認版 0.2.3 Detail 1 は 56b61c842721ef6e3eaf9709a766f7fba3213571。旧版単体SHA-256 は 05420e22f952e0789dc45ed711ea74f3ed87568edaf54e45a57a9a4f8f03761a、旧版 Windows-Mac.zip は d5150c717eb811d5463b90d50506d1be0f3711d2045924817b2a331c53717e0a。旧版は outputs 内で分離保管。今回の単体版ハッシュと試験値は [検証記録](docs/validation24.md)。

1. [ビルド](README.md) と tools/protect24.py を実行する。保護対象を更新する場合は理由を記録し、ユーザーの承認を得る。照合表を無条件に再生成しない。
2. 登戸③から左が広場、右が踏切。吉野家の2方向、スターバックスの2扉、日高屋の小下がりは維持。旧版の確認済み施設は上書きしない。歩行・列車・夜景・車両の回帰と負荷を再確認する。
3. 川崎内の [共通部品案](docs/library24.md) と [権利状態](docs/ASSET-REGISTER.md) を統合管理室と協議してから共通配置へ進む。提案段階。十勝版・他室・ルート変更なし。
4. 町全域への交通展開は [残作業](BACKLOG.md) を参照。現状は専用枝のみ。0.2.4の正式承認、main統合、タグ・公開の判断は分ける。
