# AR-107 V2 材質原稿（0 點）

3 張 GPT 原生 ImageGen 原創 base-color 紋理；原稿是實際輸出 **1254×1254 RGB PNG**，請勿覆蓋或冒稱 1024 原生。無外部遊戲、影視、貼圖來源，不含人像、文字或成品畫面。

## 提示詞與用途（生成時需求紀錄）
共通：strict edge-to-edge periodic 1024² orthographic flat base-color, no text, props, borders, shadows, reflections, lighting or perspective.
- AR107_tower_indigo_stone_original.png：A dark blue-grey/indigo oxidized stone + fine hammered pits + muted ochre; 塔頂現有石板與遠景銅石造型的世界座標材質微細節。
- AR107_mine_basalt_original.png：B orange/brown charcoal basalt narrow irregular strata + grey/mauve rock; 礦坑現有岩層、挖掘設備微材質。
- AR107_forge_castiron_original.png：C soot-dark cast iron hammered pores/scratches dark ochre oxidation; 坩堝、原管線與鑄鐵表面微材質。

## 轉檔
保留原 PNG 逐 byte SHA256。1024×1024 Lanczos3 縮小後，於兩軸各 74px 邊緣以 smoothstep 羽化對向像素，對向邊界 RGB max 0；lossless WebP，解碼像素與製作結果完全一致。詳見 AR107_material_tile_qa.json。runtime 在 assets/runtime/pic/terrain-ar107-v2/。現有 EW-TEX-01 地板圖與紋路沒有覆蓋，新材質由世界座標混合進現有 albedo、粗糙度與微凹凸；只在 scene=ar107-v2 載入該關一張。原有正式與 V1 不載入 V2 材質。轉檔器 build-tiles.cjs 使用 sharp；提供輸入／輸出資料夾，請勿覆蓋原始 PNG。

高品質概念圖仍有落差；這不是新 3D 母模、不是第二批景物設定，只有第一批現有 3D 的 V2 美化候選。
