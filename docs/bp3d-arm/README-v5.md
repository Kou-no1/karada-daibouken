# 右腕屈伸 独立試作 v5 — 丸い力こぶと明るい比較輪郭

起点 v4 b58c1fa、独立ブランチ prototype/bp3d-right-arm。本体統合・push・merge・公開なし。

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International
https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html

## 変更点

- 二頭筋のみ。v3の滑らかな筋腹を土台に、変形後の高さに従う幅広いベル型のふくらみを追加。v4の局所的に強い縦・前方向変位を弱め、頂点間の変位をなだらかにした。二頭筋の収縮は維持したが、最大屈曲時に丸みが出るよう強調量を調整。筋肉の形状は模式的で医学的な筋体積や実際の収縮量を表さない。
- 伸ばしたときの輪郭を、固定0°の筋肉5部品の投影マスクの外縁に沿う明るい水色の太線へ置換。薄い内部色を残し、太線の基準幅はデスクトップで外側4.2＋内側2.1 CSS px、スマホで3.0＋1.5 CSS px。倍率・視点が変わっても画面上の線幅を維持。0°の参照形状は変更しない。
- 骨、三頭筋の全座標と全フレーム、関節軸、回転式、カメラ初期値、角度操作、説明文、二頭筋の腱端と付着位置、0°の形状はv4と同一。

## 厚さの計測

側面投影に対応する前後（Z）方向の最大厚さ。上腕共通範囲y=70〜210 mmの水平断面を1 mm刻みで切り、複数筋頭の断面を合わせたZ座標の最大・最小差の最大を計測。実際の人体寸法でなく教材の模型座標値。

|二頭筋の角度|v4 mm|v5 mm|v5の0°比|
|---:|---:|---:|---:|
|0°|33.13|33.13|1.00倍|
|90°|55.74|50.64|1.53倍|
|130°|66.37|58.31|1.76倍|

三頭筋の厚さは全角度でv4と同一（0°48.29、90°33.30、130°31.22 mm）。二頭筋の同一外側表面目印の縦方向距離はv5で0°124.04、90°99.73、130°88.95mm、短縮を維持。詳細はwidth-v5.csv。旧診断欄の筋腹寸法は過去版の参考値。

## 検査

- 0〜130°全131整数角度のBVH検査結果（verification.json）はv4と完全一致。骨同士の交差0、0.5mm超の筋骨内側標本0、代表付着点の最大距離0.0234mm、浅い交差候補面ペア最大183。v3以来の既存の浅い接触・交差候補および腱端の角張りは残る。
- 通常表示は47,018三角形・36描画。輪郭ONは0°筋肉16,304三角形のマスクと合成用2三角形を加え、63,324三角形・42描画（v4の輪郭ONから1描画追加）。輪郭マスク用の描画先を追加した。
- Chromiumで通常・動き軽減、390×844・1440×1050、輪郭のON/OFF・固定形状・視点・ズーム・コマ送り・骨のみの切替、輪郭の明るい画素の増減とページエラーを検査。
- 実機や教室後方からの見え方、連続角度間の衝突・自己交差・筋同士の干渉、医学監修は未確認。筋肉の元の表面形状や腱への自然な細まりは残しており、完全な球体にしたわけではない。

## 比較画像

- arm-v5-side.jpg：横 0°・90°・130°、左v4／右v5。
- arm-v5-front.jpg：正面側 0°・90°・130°、左v4／右v5。
- arm-v5-outline.jpg：横130°、輪郭ONの比較。
- arm-v5-reference.png：v5の輪郭ON画面全体。

全部実際のWebGL画面で、通常倍率1.0、共通720×706pxのモデル表示領域。モデルに画像加工は加えていない。

## 再生成

```sh
git show b58c1fa:data.json > data.json
blender -b -noaudio --python source/round_biceps.py
python source/measure_v5.py
blender -b -noaudio --python source/verify.py
python source/make_html.py
CHROMIUM=/path/to/chromium python source/test_v3.py
CHROMIUM=/path/to/chromium python source/test_v5.py
CHROMIUM=/path/to/chromium python source/capture_v5.py
```
