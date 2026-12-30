# VEHICLE STUDIO 0.3　正式承認と保全報告

2026年12月30日、ユーザーがVEHICLE STUDIO 0.3を正式承認。HONDA PCX 125、HONDA GYRO CANOPY、DURVANの3車種をDELIVERY TYCOONとREAL CITYの正式な基準車両に採用。DURVANのステッチ修正と、GYRO CANOPYの外装・運転席・スイング機構・計器類の実装も承認範囲に含む。

## 承認した成果物を復元する

提出時の原本は `VEHICLE-STUDIO-0.3-Approval/original` に保存した。提出時の受入状況は当時の記録として残している。承認後は本報告と[引き継ぎ](../HANDOFF.md)を正とする。試遊用HTML、実行コード、GLB、編集原本、テクスチャ、検証記録は同一。文書更新版では報告書を再生成しても正式承認が表示される。

| 照合対象 | Windowsでの確認結果 |
|---|---|
| 提出時のWindows・Mac共通ZIP | 283件すべてが作業版と一致。内部のSHA-256一覧282件とその一覧自体を照合。ZIPのSHA-256は `d99d9ac54d1767ed6eb15b3a0f2ff50051526e2af15aec327e5d5fce335d3725` |
| 試遊版と別添 | 外部一覧20件すべて一致。画像集85件も一致。単一HTMLのSHA-256は `b5ccf9188cfd5f88f56a04a8c51e7af55bd9e740648e8cb8f76fcc52d2a94589` |
| 車両と関連アセット | GLB 10点をglTF Validatorで再検査しエラー・警告ともに0件。車両3台と配達バッグのBlender原稿4点を再読込し、メッシュ数と格納画像数が一致。諸元JSON 10点とテクスチャPNG 73点も保全 |
| 旧版 | 作業前の341件に変更なし。0.1と0.2の共通ZIPは148件・193件、外部照合表は13件・17件とも一致 |

1. 対象版の `VEHICLE-STUDIO-0.3-Windows-Mac.zip` を空の場所に展開する。原本と文書更新版の照合表は混ぜない。
2. 同じ版の `VEHICLE-STUDIO-0.3-SHA256.txt` を使い、ZIP、試遊版、画像集、動画2本と展開したGLB・Blender原稿を照合する。Windowsでは `Get-FileHash -Algorithm SHA256`、macOSでは `shasum -a 256` を使える。内部一覧は展開した車両フォルダー基準。
3. 展開したコピーの `index.html` を開く。単一HTMLは別の作業用コピーで `python -B -X utf8 tools/portable.py` により再生成し、上のSHA-256と照合できる。GLBとBlenderは再出力で内部識別子が変わり得るため、格納済みの原本を優先する。[編集と再検証の手順](../README.md)を参照。

## 共通運用1.0に基づく開発報告

| 項目 | 2026年12月30日の記録 |
|---|---|
| 1　版 | VEHICLE STUDIO 0.3 GYRO CANOPY。正式承認を文書に反映。車両仕様・機能は変更していない |
| 2　リポジトリ | [himeshimo/delivery-tycoon](https://github.com/himeshimo/delivery-tycoon)　Private |
| 3　ブランチ | 独立したローカルフォルダーで作業。現在枝なし。GitHub連携と `git ls-remote --heads` では main のみ。予定の `dev/vehicle-studio` は未作成。ローカルの車両室フォルダーは文書整理用 |
| 4　コミットID | 車両用ローカルHEAD・リモート先端ともになし。既存mainの参照IDは `10a85414ed9aa8c8ed710914dfad55e53e211dac`。0.3のコミットではない |
| 5　プッシュ | 専用枝・初回移行の整備待ち。送信保留。プッシュ後のID照合とリモート復元は対象なし。初回の配置、枝作成、LFS設定、移行、承認タグとmain統合はGitHub統合管理室が担当。以後は車両開発室が確定した専用枝へ通常送信し、両端の完全なIDを照合する。PRなし |
| 6　検証 | 今回はWindowsでSHA-256とZIP復元、glTF Validator 2.0.0-dev.3.10、Blender 5.2.6 LTSのbpyで読込確認。開発時のWindows 11・Edge・RTX 4060での検証は [検証レポート](report.html) と evidence に保存。tools/verify.cjs、gyro-test.cjs、stitch.cjs、export.cjs、roundtrip.cjs、blend.py、lap.cjs、switch.cjs、city-test.cjs の過去結果を維持。性能の再測定、Mac・別GPU・長時間走行は今回未実施 |
| 7　未解決 | 初回と視点切替の遅延、計器・運転視界を優先。操作連動、ナビとスマートフォン、三輪物理、Mac・長時間試験、都市への本格統合を含む[7項目](backlog.md)を継続 |
| 8　Git管理対象外 | 今回の全成果を上記のローカル保管先で保持。LFS未設定。GLB・Blender・PNGは実体を保全。参考写真・私的比較・標章および権利未確認の派生物・実プレイデータ・個人情報・認証情報は登録対象から除外 |
| 9　ユーザー受入 | 0.3を正式承認済み。冒頭の3車種、ステッチ修正、三輪車の外装・運転席・スイング機構・計器類を含む。Phase 2先行移行対象 |

## 移行前の権利確認

[利用条件](licenses.md)を素材ごとに適用する。私的比較2点は別保管。PCX・GYROの未処理標章の生成元や描画結果は、軽量版・編集原稿・画像・映像・単一HTML・ZIP内部も確認する。正式承認だけで共有・公開・再配布・商用利用の範囲は広がらない。Git LFSの対象選定もこの確認後に行う。
