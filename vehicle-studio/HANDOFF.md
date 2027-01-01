# 0.4 引き継ぎ

専用枝 dev/vehicle-studio。基点 a7430ae7734434ccd6319603907742f4c8cc4371。0.4はユーザー受入待ち。0.3の正式承認・標章保留は継続。新しい入口は [Library.html](Library.html)。[試験条件・残課題](transit/REPORT.md)と[接続仕様](transit/INTEGRATION.md)を参照。各モデルの資料・ライセンスは同階層のbus.md、rail.md、air.md。車体生成器からGLBとBlenderを生成する。移行時のMIGRATION.tsvは0.3の照合記録。0.4の配布内容の照合には今回のZIP内のSHA256.txtを用いる。都市側は扉・座席・カメラのローカル座標をワールドへ変換し、行路と時刻を管理する。

# VEHICLE STUDIO 0.3 初回移行
専用枝 dev/vehicle-studio の作業先は vehicle-studio/。承認原本はローカル outputs/VEHICLE-STUDIO-0.3-Approval/original/ に保管。APPROVAL.md と approval-verification.json は提出時の履歴であり、記載のパスは共通作業フォルダー基準。
Hondaウイング・HONDA文字を承認原本から復元したGit用派生版。PCX専用ロゴとGYRO CANOPYデカールは照合保留。docs/licenses.md参照。車体・計器・操作は元の生成器を使用。写真・比較画像・録画・生成済みHTML・ZIPはローカル保管。DURVANは独自意匠。車体と独自描画テクスチャの生成元は本フォルダーのJS。Three.js r160はvendor/LICENSE-three.txt参照。個別出典はdocs/licenses.md。
git lfs pull 後 index.html をオフラインで開く。python tools/portable.py で単一HTMLを再生成。標章を含む承認版そのものを再現する際は原本ZIPを別フォルダーに展開する。docs内の旧試験・配布資料は原本に対応。未解決7項目はBACKLOG.md参照。
