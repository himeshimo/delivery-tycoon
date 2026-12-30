# 川崎版 0.2.4　試遊・受入待ち

南口への訂正を反映。北口は 7c6eabb の壁面照明と通常の文字に復元。南口の黒いロゴと日中の黒文字はそのまま。旧 NorthLight は履歴保管のみ。単体版 SHA-256 は fc11867fe29865225288bf7d865334c3cac07bb03126c1a1424addd803072186。

南口看板の黒色指定を反映。odYuen の表示材質だけ変更し、生成元 tools/plate-runtime.js と station-art.js を同期。照合表は station-art.js の1行だけ更新。直前の0.2.4は 4e9241869015c576db13714c86250f4d19db0d62。修正版単体HTMLのSHA-256は 9958a964b4fe9b3d107cfa7b47fc3d26043f30e61b4b0e7547a772e7a6439e4a。

正本は [dev/kawasaki](https://github.com/himeshimo/delivery-tycoon/tree/dev/kawasaki/real-city-kawasaki) 内のみ。承認版 0.2.3 Detail 1 は 56b61c842721ef6e3eaf9709a766f7fba3213571。旧版単体SHA-256 は 05420e22f952e0789dc45ed711ea74f3ed87568edaf54e45a57a9a4f8f03761a、旧版 Windows-Mac.zip は d5150c717eb811d5463b90d50506d1be0f3711d2045924817b2a331c53717e0a。旧版は outputs 内で分離保管。今回の単体版ハッシュと試験値は [検証記録](docs/validation24.md)。

1. [ビルド](README.md) と tools/protect24.py を実行する。保護対象を更新する場合は理由を記録し、ユーザーの承認を得る。照合表を無条件に再生成しない。
2. 登戸③から左が広場、右が踏切。吉野家の2方向、スターバックスの2扉、日高屋の小下がりは維持。旧版の確認済み施設は上書きしない。歩行・列車・夜景・車両の回帰と負荷を再確認する。
3. 川崎内の [共通部品案](docs/library24.md) と [権利状態](docs/ASSET-REGISTER.md) を統合管理室と協議してから共通配置へ進む。提案段階。十勝版・他室・ルート変更なし。
4. 町全域への交通展開は [残作業](BACKLOG.md) を参照。現状は専用枝のみ。0.2.4の正式承認、main統合、タグ・公開の判断は分ける。
