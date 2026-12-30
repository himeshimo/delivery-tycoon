# VEHICLE STUDIO 0.3 — Phase 2 初回移行管理
日付: 2026-12-30

## 管理状態

- GitHub: himeshimo/delivery-tycoon（Private、確認済み）
- 既存 main 基点: 10a85414ed9aa8c8ed710914dfad55e53e211dac
- 管理準備ブランチ: integration/management
- 車両専用開発ブランチ: dev/vehicle-studio
- 正式承認タグ予定: vehicle-studio/v0.3（初回移行・復元・実機検証合格後に作成）
- main 統合: 未実施。管理準備・車両受入の検証後に統合管理室のみ実施。PR不要、履歴改変・force push禁止。
- 開発室の正式承認: 3車種と0.3の成果について完了（引き継ぎ報告による）。
- 認証情報、実プレイデータ、許諾不明素材は登録しない。

## ディレクトリ

既存ゲーム本体のルート構成は動かさない。車両の担当ルートは vehicle-studio/ とする。
内部配置は次を基準に、実ファイルの相対パス・ビルド依存関係を確認して最終確定する。

- src/、tools/、tests/: 実行・ビルド・検証ソース
- assets/models/ : 車両のゲーム用GLB、高精細GLB
- assets/editables/ : 編集用Blender原本
- assets/textures/ : 権利確認済みテクスチャのみ
- docs/ : 仕様、ライセンス、出典、承認、移行台帳、検証結果
- README.md、AGENTS.md、HANDOFF.md、CHANGELOG.md、BACKLOG.md : 担当管理文書（既存固有記述を保持）
- outputs/、dist/、reference-private/、preservation/ : Git管理外。配布版・原本ZIP・参考資料・スクリーンショット・動画の保管場所は別途台帳に記録する。

## 受け入れ原本（開発室報告値、統合管理室では未取得・未照合）

- outputs/VEHICLE-STUDIO-0.3-Approved.zip
  - 147097993 bytes
  - SHA-256: 7ab868d796efa16e6da37bcbe9d91f279e1d0549460f523eaddbbf582a25dfbe
- outputs/VEHICLE-STUDIO-0.3-Windows-Mac.zip
  - SHA-256: ee541cc2631dbf81eff6067926a5bcee7161a605be0b1f27297466c079c2358f
- outputs/VEHICLE-STUDIO-0.3-Approval/ の APPROVAL.md、original/、inventory.csv、verification.json
- outputs/VEHICLE-STUDIO-0.3/docs/ の preservation.md、licenses.md
- vehicle-studio/HANDOFF.md および過去版0.1・0.2の保全成果

未取得のため旧版保全、290件・341件・283件の照合結果、GLB10点、Blender4点、テクスチャ73点、Edge動作、試遊版再生成・復元は開発室報告として扱い、統合管理室による再検証とは区別する。

## 移行判定

1. 承認ZIPを独立作業先にコピーし、サイズ・SHA-256を照合した後に安全に展開する。原本は変更しない。inventory.csvの各ファイルのハッシュ・所在を確認する。
2. 対象ファイルごとに移行先、SHA-256、容量、出典、権利根拠、保管形式、派生物との関係を記録。通常Git / LFS / 再生成 / 外部保全 / 要確認を区別する。
3. 自作・許諾済み素材のみ登録する。Hondaロゴ・PCXロゴ・GYRO CANOPYデカール、実車写真、DURVAN参考画像、標章埋め込みモデル・テクスチャ・HTML・動画を個別に確認する。Private/LFSも例外としない。Three.js MIT等のクレジットとライセンスを維持。
4. 権利不明素材を除外するための変更は原本と別の派生コピーで行い、変更・復元方法を記録する。未許諾原本はローカル保全を優先し、Gitへ送信しない。0.1/0.2固有成果も別保管と台帳で復元可能にする。
5. 車両担当の .gitattributes を使う。GLB・BLEND・外部バイナリと選別済みテクスチャはLFS候補。実容量と利用枠、送受信、独立再取得を確認する。その他は権利と規模に応じ通常Git/再生成/外部保管を選ぶ。LFS設定だけで保全完了としない。
6. 既存main・担当ブランチのリモートとの差分を確認し、権利確認済みの明示パスだけをステージし、コミット・通常プッシュ。リモートSHAとローカルHEADを照合する。
7. 独立clone/worktreeでGit LFS実体を取得し、移行台帳に照らしハッシュ・ビルド・3車種のオフライン動作・GLB/Blender復元・他モジュール無変更を検証。正式基準版のタグとmain統合はその後。
8. 通常開発引き渡し: 専用ブランチ追跡、独立フォルダー、Git LFS install/pull、既存HANDOFFと管理ルール照合、再ビルド。検証完了までは正本切替不可。

## 未解決バックログ（追加開発は今回対象外）

- 初回読込と視点切替の遅延
- ボタン・レバー・ペダルと入力の連動
- メーター、運転者視点、内装
- 車載ナビ・スマートフォン連携
- ジャイロの物理とサスペンション
- Mac実機・長時間検証
- REAL CITY本格統合

## 現在の阻害要因

承認版の実ファイルがこの管理作業先にないため、車両移行・権利検証・LFS実体アップロード・再ビルド・正式タグ・main統合は保留。
