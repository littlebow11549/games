# EW-AUDIT.5　迷宮材質比對

在瀏覽器開啟本目錄的 index.html。可用網址片段定位單一房間，例如 `#4-1/conveyor` 的輸送帶、`#5-1/observatory` 的觀星台。網頁可離線讀取本目錄的 inventory.js 和 frames/。試玩連結需完整遊戲伺服器。

## 範圍與方法

- 從 11 份 levels/*.dungeon.json 逐一進入 3D 迷宮，讀取建關時的網格、實例及材質槽。城區 GLB 掛入後另收集。材質表列出每個網格所用的每一個槽，附該鏡位實際送往 WebGL 的渲染清單索引。
- 計算不透明的 MeshStandardMaterial 地景，不將角色、限時戰鬥物、漂浮特效、碰撞體或透明面視為缺圖。清單保留辨識出的排除項目。原無底圖表示未掛 map，可能已有顏色、程序紋理或受房間狀態控制的取樣。
- 只在 auditScene=1 啟用。套用既有 AR107 靛青石紋、氧化金屬、礦岩層理及 terrain-v1 的杉木、湖面琺瑯紋。材質庫按關預載與解碼，1024² 紋理依局部座標和實例尺寸作三軸投影，保留原色、UV 和高解析資產，微調亮度、法線與粗糙度。AR107 專屬房間優先使用原有精修層。材質變體由場景擁有，離關還原，讀取失敗沿用原材質。
- 這是材質候選與盤點，並非每個物件獨立重製 PBR 組圖。每房固定一個遊戲鏡位，不含所有角度、動畫、時段、3D 迷宮以外的劇情或巨靈戰。未在手機 GPU 實測幀率。未調整鏡頭設定、正式玩法或玩家存檔。

## 重現

從倉庫根目錄啟動本機 HTTP 服務，在 03_endless_war 目錄執行下列指令。擷取需要可用的 Chromium 與 Playwright，預設使用 SwiftShader。

```sh
node --test tools/tests/{scene-audit,terrain-art,terrain-release,maze-surfaces,ar111}.test.mjs
URL=http://127.0.0.1:8052/03_endless_war/ node review/ew-audit/scene/capture.cjs /tmp/ew-scene-review
```

測試頁關閉預測下載，保留進關資源載入，暫停模擬並直接載入隱藏關。每房先關閉、再開啟細節層，各呼叫一次遊戲渲染器。輸出資料夾中的 WebP 可放入 frames/，inventory.js 放在 HTML 旁。單關重跑可在命令尾端加關卡編號，所有 JSON 齊全後會合併清單。程式檢查每對畫面的繪製呼叫數、渲染清單與瀏覽器錯誤。

inventory.js 每筆 items 依序是物件名稱、幾何類別、底圖或材質名稱、底圖寬高、初始實例數、分類、候選紋理、根節點、網格編號、材質編號。rooms 內的 drawn 是該幀送繪的 items 索引，calls 為前後繪製呼叫次數。編號只在同次擷取內有效。

## 外牆與排除複核

1-1、1-2、2-1、2-2 的 44 組 Facade_* 各自保留 master-district.js 的程序接縫、刮痕、燈光與反射，僅在光照運算前為底色加入地區紋理。清單內歸入實體，配合原 181 筆無 map 的標準表面，共 225 筆原無獨立底圖。鏡淵 12 組 PRISM 牆與 56 組 Overhang_* 有自己的圖像取樣，維持不變。其餘排除資訊見網頁「排除項目」。
