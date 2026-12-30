# REAL CITY 十勝版　0.1.2 引き継ぎ

マウス操作の修正版。右ドラッグで回転、左ドラッグで平行移動。src/ui.js が入力を扱い、src/view.js は自動走行の経路を保持したままカメラのずれを反映する。再検査は node mouse.cjs で行う。修正前の0.1.2のZIPは SHA-256 a1d218703d366c090bc382ec6bedbd6c17e512b7c0bee4e75c8ce5e5b49760ec で別保管。

2026年12月30日　Windows向け独立試遊版。ユーザー受入は確認待ち。前版の保管先は TOKACHI-0.1.1、提出版は TOKACHI-0.1.2。実装の正本はdev/tokachi の real-city-tokachi/src と assemble.py。復元は README.md に従う。HTMLの直接編集は次のビルドで失われる。

- 0.1.1の配布ZIPは SHA-256 `329005cee7bdd51fcb57642fd47e513579f4fb029db070fdb48749183e4fd4bf`。旧HTMLは `d966985b0d5f7d6813470660581baf51e182f9ab0565a1d94fc7b29d2199284d`。0.1.2の入力JSONは同じバイト列を使用。道路12,678件、建物111,303件、店舗等168件、空港24,772.16 mを基準とする。
- 重点4地区と根室本線の検査手順は README.md、変更履歴は CHANGELOG.md、残課題は BACKLOG.md、計測条件・結果は開発・検証報告.md を参照。参考画像の画素は収録していない。近景用の材質は surfaces.js、接地陰影は contact.js、樹木と駐車車両は objects.js、運転席は cabin.js にある。
- 北口地下車路は obihiro.js の地表開口と streets.js のシェーダー、world.js の2本の旧路面、view.js の視点高が対になっている。動線変更時は station/validate.cjs も更新する。推定商業棟の通路処理は districts.js と world.js、ui.js の経路候補・地図を同時に確認する。高架は rail011.js と viaduct/audit12.cjs を対にする。
- 管理基盤 313508806a634f15d2ccf408a8536f7a8a1d587b から移行。旧版と対象外原典は ASSETS.md を参照。以前の報告のGit状況は移行前の記録。正式受入は未確認。
