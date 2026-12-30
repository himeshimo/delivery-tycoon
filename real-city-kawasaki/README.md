# REAL CITY 川崎版　0.2.4　Photoreal Urban Fusion

南口発光版（SouthLight）。起動直後に L で南口、Shift + L で北口。夜景では南口の和文・英文のみ暖白色に点灯する。北口は従来の壁面照明に戻した。

南口看板修正版（SouthBlack）。起動直後に L キーを押すと向ヶ丘遊園駅南口の黒い駅名看板に移動する。Shift + L は北口。

[技術比較・採否](docs/fusion24.md) ｜ [検証結果](docs/validation24.md) ｜ [共通部品の利用](docs/library24.md) ｜ [素材台帳](docs/ASSET-REGISTER.md) ｜ [引き継ぎ](HANDOFF.md)

Windows / Mac 共通の試遊 ZIP を展開し、REAL-CITY-0.2.4-Play.html を WebGL 2 対応の Edge または Chrome で開く。サーバー、ダウンロード、ログインは不要。Windows 実機で検証。Mac は未検証。

|操作|動作|
|---|---|
|T、レイヤー|昼、夕暮れ、夜、朝。歩行者と車、詳細・軽量の切替|
|N、Shift + N|登戸の見どころを順に移動。画面下から直接指定も可能|
|M、WASD、マウスドラッグ|高架下の自動歩行、手動歩行、見回し|
|P、Esc|パネルの表示切替、通常画面に戻る|
|1・2・3・9|登戸・向ヶ丘遊園・坂道・宿河原|
|0、V、スペース|運転席で出発、追従との切替、停止・再開|
|L|駅看板を順に表示|

## 復元

dev/kawasaki の real-city-kawasaki/ で Python 3.9 以降の標準ライブラリを使う。Mac は python3 に読み替える。

```
python -B tools/protect24.py
python -B tools/portable.py
python -B serve.py --check
```

単体 HTML はここ、試遊 ZIP は work/dist/、検証用の展開先は work/portable-check/ に生成。地理データは同梱。開発用の HTTP 起動は Windows で Start-REAL-CITY.bat、Mac で python3 -B serve.py。共通部品だけ試すには [urban/sample.html](urban/sample.html) を直接開く。十勝の街区は配置規則を示す仮想例。

## 管理範囲

承認基準は 0.2.3 Detail 1。0.2.4 は正式受入待ち。個人試遊と非公開開発に限定し、改変元・商標の外部公開条件は別途確認。Gitには原本と数値記録を収録。実景資料、映像、比較 HTML と試遊版は版別にローカル保管。過去の資料の版名・evidence/ へのリンクは当時の配布物を指す。
