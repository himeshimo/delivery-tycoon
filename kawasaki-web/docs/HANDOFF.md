# 川崎 0.4-DURVAN.1　公開試遊

[川崎市街](https://himeshimo.github.io/delivery-tycoon/kawasaki/) と [専用試験路](https://himeshimo.github.io/delivery-tycoon/kawasaki/course.html) を同じ公開ディレクトリへ配置する。[操作案内](README.md)・[出典](CREDITS.txt)・[変更点](CHANGELOG.md)・[未検証事項](BACKLOG.md)。

- 川崎の開発基準は 11f09318bd506e7156efd5f8305a5abf2bf4c7dc。配信パッケージの前版は a9147f09db2f5ab6c17dd1c8f518bfa895e28ddc。前版に車両差分と変更モジュールのキャッシュ対策を適用し、既存の公開用素材を保持。PCX の登録番号板と標章4組を除いた派生GLBのSHA-256は f9cba222141f3c8e220e5d91892c9064f663fa2d0fd9f24c96e74928922c4ba3。
- publish/kawasaki の kawasaki-web で sha256sum --strict -c docs/SHA256SUMS.txt を実施。目録2,564件と目録自身、.gitattributes のみを許容。配信には .gitattributes を除いた中身を使う。地理データ8片、書体、クレジットを維持。Pythonサーバーは不要。
- gh-pages の既存配信で川崎の参照コミット、照合件数、タイトル、案内を更新。十勝の版・検証値、公開設定、権限は保持。配信成功後に通常URLの起動と試験路、出典を確認。切り戻し時は前版の参照と照合値を新しいコミットで復元。


## 車両の確認

DURVAN.glb の SHA-256 は 864f12f71f9b76da6c1eb4c9c99830e8fc92e6e70172487736f0f33a3359d933。個人用からの一括転記は禁止。登戸駅南側で 5、方向灯、後方確認、走行と制動、車種の往復変更、夜間表示を試験する。試験路の上限は DURVAN 140、PCX 98 km/h。実行速度やメモリはブラウザや GPU に依存する。
