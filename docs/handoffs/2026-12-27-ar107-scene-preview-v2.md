# AR-107｜第二版真材質與動態場景，待認可（2026-12-27）

熊隊長要求繼續改善第一批。V2 只改善 3-2 summit、4-1 pit、4-2 boss 代表樣。**不設正式，不啟動第二批 15 件，不生成 Tripo 或音訊，實際扣點 0。** 不是已達目標圖的最終品質。

## 預覽入口
- [3-2 雷神塔頂 V2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=3-2&terrain=new&scene=ar107-v2&vista=summit&lang=zh-Hant)
- [4-1 露天礦坑 V2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-1&terrain=new&scene=ar107-v2&vista=pit&lang=zh-Hant)
- [4-2 大坩堝 V2](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=4-2&terrain=new&scene=ar107-v2&vista=boss&lang=zh-Hant)
- 可附加 &gui=ar079。scene=ar107 保留 V1，無 scene 為既有正式。三捷徑仍只限 dev=all 既有評測獨立存檔，不影響玩家進度。沒有改原始鏡頭參數與角色／路線／碰撞，3-2 和 4-2 QA 使用既有 boss-follow 自然鏡位而非上次 snap 鏡位，V1、V2 同鏡位。

## 設計調用紀錄
依 AGENTS、VIS-01、E44/E45/E46、共用 threejs-materials-lighting、EW-TEX-01 原地板與三張 AR107 目標圖。中央、美術、場景與工程協作，原始材質用 native GPT ImageGen（3 張原創貼圖，非場景底圖）保存於 03_endless_war/assets/source/pic/level3-4/AR107-materials-v2/，詳見其 README、原生尺寸與 SHA256 量測 JSON、轉檔程式。現有正式模型、地板材質檔、玩法資料不替換。Three.js V2 真材質以世界座標三面投影、相對色差、粗糙度、金屬感及 view-space 法線微凹凸加入原場景 mesh，3 關只載入自己的一張 1024² lossless WebP（1.57/1.63/1.45 MB）；V1 和正式不載。所有高品質原稿保留 1254² PNG，runtime 對向邊界 RGB 0，解碼逐像素相同。

| 關卡 | V2 實際改善 | 仍需提升 |
|---|---|---|
| 3-2 | 藍石實體微材質、青銅鼓表面、深度測試的兩層動畫雲（低於原地板）、遠景真 3D 銅檐／柱列／欄杆與青光、室外裝飾非碰撞。 | 仍簡於高品質目標的雕紋、雷雲真體積、遠景塔的精細建模。 |
| 4-1 | 原岩面真 strata 紋理與自然亮度、鐵具顆粒、原採掘機／鑽具與車的貼面條帶和鉚飾，壓低過亮反射。 | 目標的遠方黃昏峽谷、大岩切層、精雕機械輪廓仍不足。 |
| 4-2 | 鑄鐵細孔及低反光石板，原位置同 24 段圓盤動態旋轉熔融渦流、熱管內層次流動、原坩堝表面實際 3D 青銅饕餮凸紋與微鉚釘。 | 真實高模鑄紋、管口結構細節、液面蒸氣仍須後續，保留現有管口和熔岩邊界。 |

保留原碰撞、房間走道、柱、固定機具、管線／熔岩位置，只有既有表面、貼面細部、非互動遠景增加裝飾。沒有使用假背景或將目標圖片平面貼到遊戲。動畫使用既有 game clock，無障礙減少動態沿用原時鐘。

## 量測
實際 Chrome/Playwright，390×693、320×568、1280×720；9 組同實際鏡頭、共 18 captures，固定 seed；沿用上輪 VIS-01 取景方法（攔截候選 JS 與新 WebP 及跳過全章預載清單、實際場內載入）。9/9 camera、hero、deck transform、room/wall/edge 全等；0 JS/HTTP 錯誤。V1 0 新貼圖請求，V2 3 關皆載到對應原創 material。三關時間推進畫面均改變。Draws / triangles：3-2 23→26 / 64,951→74,859；4-1 36→37 / 54,603→61,455；4-2 23→23 / 46,753→56,797。未宣稱手機幀率，Windows Chrome software render。
[390px V1/V2/目標](../art-requests/refs/endless-war-3-4/ar107-runtime-preview-v2/AR107_V2_comparison_390.png)｜[9 對 QA](../art-requests/refs/endless-war-3-4/ar107-runtime-preview-v2/AR107_V2_runtime_qa.json)｜[三關直接入口、紅圈與移動](../art-requests/refs/endless-war-3-4/ar107-runtime-preview-v2/AR107_V2_direct_qa.json)。3 個原 fx_telegraph_circle 實際載入及 contrast/rim 完整（測試注入，不改正式預警）；各直接入口 phase=combat，D 鍵實移 1.2/0.7/1.2 單位，0 錯誤。未實測手機硬體、全關卡通關與所有敵人。原 4-2 placeholder boss 未動，角色高模另單。

## 貼到新對話
先 fetch 最新 littlebow11549/games claude/fervent-ride-4h0vjm，不可 force push。AR107 V2 scene=ar107-v2 實際可玩，請看本交接與比較圖徵求熊隊長認可，V1 scene=ar107、正式不帶 scene 都保留。未達最終畫面，下一輪才按核可範圍補高品質精雕、真遠景岩層、機具與鑄鐵高模等；不可自動啟動 AR107 第 2 批 15 件或扣點，不改原位置、路線、鏡頭與碰撞。
