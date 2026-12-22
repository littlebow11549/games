# SSR 旅冊星芒修正｜20261222-SSR-01

- 玩家 12/22 指示：修正抽中 SSR 時星圖旅冊右下星芒，直接正式發布。
- 主責：招募介面／視覺；中央限定只修正星芒。沿用 DS-01、旅冊原框與共用場景複測方法。
- 基準 R6.6：外部 SVG double-ring 內巢狀 use 與漸層在玩家 iOS 畫面呈暗色，且星尖侵入內環。以明確實色、金色切面、置中且留內環間隙的星芒修正。
- star-seals.svg 只改 double-ring；ssr-seal.svg 為相同圖案獨立檔，避免外部 SVG 參照與漸層失效。summon-journal.css 僅 SSR 封面及 SSR 詳情使用獨立圖。封面書本、位置、尺寸、動畫、UR／RAINBOW、抽卡與存檔邏輯均未改。
- index.html CSS 快取更新至 20261222-ssr1，版本 R6.6.1-ssr。
- 驗證：隔離 Chromium 實際旅冊模組，注入十連含 SSR 的測試資料，不呼叫抽卡、未碰玩家存檔，封面正確採用獨立星芒；隔離 CSS 實畫確認 SSR 封面／詳情顯示、UR 不受影響。尚未用實體 iPhone 測試，非完整真實抽卡驗收。
- 依玩家指令直接提交正式分支，部署結果以 Pages 工作流程與線上檔案比對為準。

## 貼到新對話
請接手 R6.6.1-ssr 的旅冊 SSR 星芒熱修。在不改抽卡機率、資源、其他稀有度或旅冊版面的前提下，使用實機 iOS 確認金色立體星芒置中且完整位於雙環內。復核 04_idle_party/css/summon-journal.css 與 assets/runtime/pic/journal/ssr-seal.svg；版本必須與正式站一致。
