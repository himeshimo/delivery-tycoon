# 川崎版　Git初回移行
正式な作業先は dev/kawasaki の real-city-kawasaki/。管理基点 313508806a634f15d2ccf408a8536f7a8a1d587b。初回移行対象は0.2.3 Detail 1。既存資料の送信保留は移行前の記録。Layout 3 の配置は確認済み。外観再試遊・0.2.3正式承認は保留中。機能追加なし。
ローカル原本 REAL-CITY-0.2.3-Detail1-Windows-Mac.zip の SHA-256 は d5150c717eb811d5463b90d50506d1be0f3711d2045924817b2a331c53717e0a。旧版・差分・画像・配布物は outputs の版別保存。復元後の単体HTMLの期待SHA-256は 05420e22f952e0789dc45ed711ea74f3ed87568edaf54e45a57a9a4f8f03761a。
テストは README のビルド後、Node.js で tools/passage-geometry.cjs、tools/offline.cjs、tools/exit-walk.cjs の順。後二者は Playwright と Edge が必要。移行元の検証記録は verification、再試験は evidence に分離。公開制限は docs/ASSET-REGISTER.md を優先。
