# 霧燈鼯｜08 隨隊寵物評測稿

角色部為《星之旅途》原創的隨行角色。霧燈鼯有蓬鬆的彎尾、兩道深色尾紋、灰綠翼膜及披巾上的星形扣。外形用大色塊和深色輪廓，配合現有山路上的平面隊員。用途為行軍陪伴。

| 欄位 | 內容 |
|---|---|
| 原稿 | [兩格可編輯 SVG](../source/pic/companion/idle_party_companion01_mist_glider.svg)。角色部直接繪製，兩格共用身體、披巾與尾巴結構。 |
| 交付圖 | [透明、無損 WebP](../runtime/pic/companion/idle_party_companion01_mist_glider.webp)，512 × 256 px，單列兩格。左格跨步、右格收步，每格 256 × 256 px，格位以左上角對齊，無額外邊界。 |
| 色彩與播放 | 尾毛灰綠、尾尖米黃、紅褐披巾、金星扣；行軍依移動距離切格。減少動態時固定為跨步格。 |
| 使用位置 | [場景渲染](../../js/scene.js)以後排腳影下緣加 6 CSS px 為頂，顯示框 24–35 CSS px。開啟 preview=1 或 dev=all 可看。戰鬥、低於 200 CSS px 的戰場或空間不足時收起。 |
| 狀態 | 可玩評測樣本。等待玩家檢視造型、行軍比例與節奏。 |
| 後續替換 | 沿用兩格與透明邊界，保留程式引用路徑。以 Inkscape 依原稿尺寸輸出 RGBA PNG，再以 WebP 無損編碼；比較整張解碼 RGBA 與 PNG。 |
| SHA-256 | SVG：db4d460c1ae45ed670a8f4587d8775dea699cc9b6db11f50e7b2981af6a80bed。WebP：2602eb1255c5f62652afde75db8e6994af8ecc17998c006aa4c371b1d2cc21a7。 |
