# 0.5 Fleet Expansion 開発開始

ユーザーが0.4-R3を0.5の開発基準として承認した。基点は `e0988bda6bf8bb1562100f3c683b12b2db360d38`。R3原本は同コミットおよび既存配布ZIP。0.5は開発中。今回の追加資料はモニターに関する12ファイル。開発指示書・外装・座席資料を収録した本体資料の受領後、対象車ごとの相違を照合する。[進捗・引継ぎ](transit/FLEET-05.md)

# 0.4-R3　十勝バス客室／ユーザー受入待ち

開発先は dev/vehicle-studio の vehicle-studio/。比較原本はR2コミット `6e6dd0d1ed1bd6f7f65222bce27bb60e5c42e4e6`。配布版は Library.html から起動。床面・座席・乗降経路は transit/bus-layout.js、筐体・表示面・案内は transit/bus-signs.js、乗客・停車状態は transit/bus-ride.js に集約した。REAL CITYにはメートル単位のローカル座標と路線表示入力を渡す。[試遊結果](transit/BUS-R3-REPORT.md) と [車種別の根拠](transit/BUS-R3-REFERENCES.md) を確認して再開する。

# 0.4-R2 引き継ぎ

ユーザー受入待ち。比較元は 0.4-R の `b766debfb7511c0f9d5bf8277121247823b063f3`。[試遊画面](Library.html)の「客室通路」「車体表記」、配布ZIPの review/compare.html、[改修・検証記録](transit/CABIN-REPORT.md) で確認する。提供写真は個人用別冊で照合する。車軸・座席・乗降口と自動運行の入力は0.4-Rを継承した。

# 0.4-R 引き継ぎ

ユーザー受入待ち。0.4の比較基点は `74d027aa3566e580371503702a8a9609fca913d8`。正式承認済み0.3から引き継いだROADと、改修した公共交通3車種を [Library.html](Library.html) で試遊する。開発先は dev/vehicle-studio の vehicle-studio/。受入時は [試験結果](transit/REPORT.md) と配布版の review/compare.html、提供写真を含む個人確認用別冊を併用する。

実車の根拠と推定箇所は車種別資料、塗装番号・GLB・生成と再取得方法は [接続仕様](transit/INTEGRATION.md) を参照。Gitからの復元では `git lfs pull` で実体を取得後に Library.html を開く。配布ZIPでは SHA256.txt に全収録ファイルの照合値がある。正式承認と main への統合は統合管理室で取り扱う。

# 0.4 引き継ぎ

専用枝 dev/vehicle-studio。基点 a7430ae7734434ccd6319603907742f4c8cc4371。0.4はユーザー受入待ち。0.3の正式承認・標章保留は継続。新しい入口は [Library.html](Library.html)。[試験条件・残課題](transit/REPORT.md)と[接続仕様](transit/INTEGRATION.md)を参照。各モデルの資料・ライセンスは同階層のbus.md、rail.md、air.md。車体生成器からGLBとBlenderを生成する。移行時のMIGRATION.tsvは0.3の照合記録。0.4の配布内容の照合には今回のZIP内のSHA256.txtを用いる。都市側は扉・座席・カメラのローカル座標をワールドへ変換し、行路と時刻を管理する。

# VEHICLE STUDIO 0.3 初回移行
専用枝 dev/vehicle-studio の作業先は vehicle-studio/。承認原本はローカル outputs/VEHICLE-STUDIO-0.3-Approval/original/ に保管。APPROVAL.md と approval-verification.json は提出時の履歴であり、記載のパスは共通作業フォルダー基準。
Hondaウイング・HONDA文字を承認原本から復元したGit用派生版。PCX専用ロゴとGYRO CANOPYデカールは照合保留。docs/licenses.md参照。車体・計器・操作は元の生成器を使用。写真・比較画像・録画・生成済みHTML・ZIPはローカル保管。DURVANは独自意匠。車体と独自描画テクスチャの生成元は本フォルダーのJS。Three.js r160はvendor/LICENSE-three.txt参照。個別出典はdocs/licenses.md。
git lfs pull 後 index.html をオフラインで開く。python tools/portable.py で単一HTMLを再生成。標章を含む承認版そのものを再現する際は原本ZIPを別フォルダーに展開する。docs内の旧試験・配布資料は原本に対応。未解決7項目はBACKLOG.md参照。
