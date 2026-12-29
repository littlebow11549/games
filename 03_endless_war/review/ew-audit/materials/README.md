# AR-118 材質近看

- 六張 1254 × 1254 原稿在 assets/source/pic/terrain/ar118，發布版 1024 × 1024 WebP 位於本目錄，供場景候選及試樣共用。三軸投影從物件局部座標取樣，套用實際縮放，保留移動機關原圖與定位。載入失敗保留原版。
- 材質比較使用同一個 WebGL 畫布以剪裁區同步顯示左右兩側，展台光與模型大小獨立。戰利品、補給、碎片使用遊戲同一函式，保留原圖加表面凹凸及自發光。漁船、巢核以遊戲 GLB 呈現，投石用與原機制相同的幾何。表面試樣是材質球。可選的城市是未啟用的 3D 原型，僅用於檢查結構，不替換正式巨靈戰分層插畫。
- js/world/scene-trim.js 只裝飾夔腰帶、守衛金屬框及邊條。眼瞼、口內、透明盾和高亮弱點不覆上地景紋理。模型資料夾的舊版 half-sunken-fishing-boat.glb 未使用，候選取用目前生效的 boathouse-fishing-boat-tripo-v2.glb。
- 重驗方式為在 03_endless_war 目錄啟動 HTTP 服務後開啟 review/ew-audit/materials/，再從同目錄執行 node --import ./tools/tests/register.mjs --test tools/tests/scene-trim.test.mjs 及 node review/ew-audit/scene/verify.cjs。
