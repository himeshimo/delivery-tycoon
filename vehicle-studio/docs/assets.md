# 0.5-R2 運転席アセット

[座標・UV・LOD・テクスチャ・再生成と保全](../transit/CAB-R2.md)。運転席の材質はベイク元の高さ関数と両LODのPNGを併せて管理する。

# 車両アセット共通仕様 0.3

## 利用ファイルと原点

glTF 2.0の単一バイナリGLB。右手系でメートル、上向きが +Y、運転者から見て右が +X、前進が −Z。軸間中央を路面に下ろした点を原点とし、GYROだけは軸間中央が原点より10 mm後ろにある。BlenderへはZ軸上向きに変換される。寸法はミラーとバッグを除いた外形。

| 車名 | 全長・全幅・全高 m | 軸距 m | トレッド m | 前・後タイヤ半径 m | 運転席の目 XYZ | 追従 XYZ |
|---|---|---:|---:|---|---|---|
| HONDA PCX 125 | 1.935 / 0.740 / 1.125 | 1.315 | 0 | 0.2548 / 0.2561 | 0, 1.432, 0.287 | 0, 1.34, 3.65 |
| DURVAN | 3.390 / 1.475 / 1.880 | 2.420 | 1.280 | 0.300 / 0.300 | 0.341, 1.382, −0.157 | 0, 2.35, 6.14 |
| HONDA GYRO CANOPY | 1.895 / 0.660 / 1.690 | 1.410 | 0.520（試作） | 0.2524 / 0.1926 | 0, 1.375, 0.198 | 0, 1.62, 4.26 |

| ファイル | 三角形 | 用途 |
|---|---:|---|
| [PCX-125.glb](../assets/PCX-125.glb) | 152,962 | 詳細外装、独立銘板、ライダー視点。ラック・バッグを除く |
| [PCX-125-game.glb](../assets/PCX-125-game.glb) | 30,972 | 回転部と計器を維持した軽量版 |
| [DURVAN.glb](../assets/DURVAN.glb) | 321,091 | 右ハンドルAT車。独立した前席・荷室・ドア・計器 |
| [DURVAN-game.glb](../assets/DURVAN-game.glb) | 104,686 | 印象に関わる窓・灯体と室内を維持。大量の交通車両向けにはさらに軽量化が必要 |
| [GYRO-CANOPY.glb](../assets/GYRO-CANOPY.glb) | 344,746 | 4スト・白、荷箱とミニカー想定の水色標識付き |
| [GYRO-CANOPY-game.glb](../assets/GYRO-CANOPY-game.glb) | 60,144 | 軽量モデルでも前後の独立動作と6つのドラムを維持 |
| [Plate-GYRO.glb](../assets/Plate-GYRO.glb) | 1,438 | 川崎市 み 8316、後部取付 |
| [DeliveryBag.glb](../assets/DeliveryBag.glb) | 8,522 | PCX専用ラックとバッグ |
| [Plate-PCX.glb](../assets/Plate-PCX.glb) | 1,438 | 川崎市・桃色。取付板、縁、固定具を含む |
| [Plate-DURVAN.glb](../assets/Plate-DURVAN.glb) | 1,042 | 川崎・黒地。前後に同型を取付 |

寸法の順序に注意。各JSONの size はミラー等を含む全頂点の外接箱 XYZ、data.dimensions は車長・車幅・車高。各GLBには必要な画像を格納。PNG原版も assets/textures に出力し、同名JSONの materials に材質・配色・画像の対応を記録した。glTFで無効になる面を除いたため、三角形の数は画面描画時と異なる。

## 形状・接続・識別

- Vehicle は取付親。extras に車種、版、単位、向き、当たり判定の一次近似を保存。Lean に二輪の傾きと操舵時の接地補正を与える。CockpitEye / CockpitTarget と ChaseEye / ChaseTarget にカメラ基準を格納。
- PCX は Steer、WheelF、WheelR、PhoneMount、BagSocket を使用。配達バッグの装着点 BagMount は (0, 0.880, 0.770)。DURVANの BagMount は (0, 0.632, 1.04)、マット上に置くなら +8 mm。相互の荷物は自動変換しない。
- DURVAN は SteerFL / SteerFR、WheelFL / WheelFR / WheelRL / WheelRR、SteeringWheel、WiperL / WiperR が動く。SlideDoorL / SlideDoorR と FrontSeats は室内確認で状態を切り替えられるよう独立した親に保った。ローカル回転軸は両車とも車輪X、操舵Y、ステアリング・ワイパーZ。初期回転に対して加算する。
- 前後のプレート取付点は PlateMountF / PlateMountR。車体に付いた状態で出力し、別添の3ファイルを交換部品としても用意した。プレートを交換するコードは[接続仕様書](real-city.md)参照。
- PCX の BadgePCXLeft / BadgePCXRight、BadgePCXInstrument、BadgeHondaWing、BadgeHondaNose、BadgeHondaTail、BadgeHondaDrive が銘板の親。DURVAN は BadgeFront / BadgeRear / BadgeMark。書き出しと固定メッシュ結合でも削除せず、親ごと差し替えや非表示ができる。手続き生成版の原図は badges-pcx.js、van.js の emblem、plates.js に分けている。

- GYRO は Swing の子に SwingFrame を置き、前輪と操舵系、屋根、座席、積載台、荷箱を支える。後部の PowerUnit は Swing と並列。車輪は WheelF / WheelRL / WheelRR。運転者の目と注視点が SwingFrame に追従する。速度計・燃料計・操作部は[計器の部品台帳](gyro-cockpit.md)、寸法と荷箱は[車体設計](gyro.md)を参照。
- 交換式デカールは BadgeGyroLeft / BadgeGyroRight。プレートは PlateMountR の子を交換する。テクスチャは同名JSONの materials から assets/textures 内のファイルへ対応する。素材の公開可否は[利用条件](licenses.md)を確認すること。

## マテリアル・表示

BodyPaint / RoofPaint はPBRクリアコート。DURVANではガンメタリックと黒い別塗装を初期色にした。金属、ガラス、ゴム、布、樹脂を分け、革や座席の微細法線、室内の金属調パネル、液晶とナビの表示はコードで生成。GLBは材質に応じ KHR_materials_clearcoat、KHR_materials_unlit、KHR_materials_emissive_strength、KHR_texture_transform を使用。ビューアーによって反射・透明度の見え方に差がある。

灯体の extras.role に head、drl、tail、brake、left、right、display、cabin のうち当該車で使うものを設定。DigitalCluster は取込後に動的な速度計へ置換する。単独GLBではメーターは停止表示。光源、ミラーの映像、接地影、入力応答はランタイムで処理。GLBには時系列クリップやサスペンションの物理機構は付けていない。

## 再編集

[GYRO本体](../assets/GYRO-CANOPY.blend)、[PCX本体](../assets/PCX-125.blend)、[DURVAN本体](../assets/DURVAN.blend)、[配達バッグ](../assets/DeliveryBag.blend) はBlender 5.2.6 LTSでGLBを読み込んで画像を梱包した三角形メッシュ。各車には標識やエンブレムが付属する。Blenderで編集しても自動で生成器には戻らない。断面表、支点、カメラ、分割数を変更する場合はJSソースを編集し、[再現手順](../README.md)に沿って書き出す。

