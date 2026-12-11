# 《無盡之戰》AR-051 敵方頭頂血條與狀態
## 遊戲內審稿

[中央車站敵人頭頂狀態](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&combatUi=foes)會進入可操作的站前廣場。開場透過既有傷害和祝福方法，讓普敵濕潤、精英中毒且被標記。接著可繼續用普攻或技能觸發當前祝福。回修圖在專屬網址啟用，待美術驗收。

使用原交件六張 PNG，三張血條 V2 各 128 × 16，三張狀態 V3 各 48 × 48，遊戲檔保留原始位元組。每隻敵人的頭頂投影決定座標。血條顯示為 64 × 8，血量只裁切中段，保留普通玉扣與精英端飾。狀態顯示為 24 px，讀取祝福剩餘秒數，各自到期時收起。道具沿用原顯示。缺一張狀態圖時顯示該狀態的語系文字，血框或該階級填色缺圖時沿用既有立體血條，再次進關會補載缺圖。[遊戲圖檔](../../03_endless_war/assets/runtime/ui/foe/) · [顯示程式](../../03_endless_war/js/ui/foe-overlays.js)

以 Chromium 觸控模擬驗證 390 × 844 和 844 × 390。檢查普通及精英血量裁切、3／4／6 秒解除、點普攻重上毒、擊倒精英、退出重進、缺圖及無審稿參數的普通入口。遊戲計時會受命中停頓及慢動作影響。[直式截圖](../../03_endless_war/assets/records/ar051_foe_ui_v3/live-portrait.png) · [橫式截圖](../../03_endless_war/assets/records/ar051_foe_ui_v3/live-landscape.png) · [實際戰鬥錄影](../../03_endless_war/assets/records/ar051_foe_ui_v3/live-status-cycle.mp4) · [瀏覽器回歸測試](../../03_endless_war/tools/qa/foe-status.cjs)

## 歷次美術送審：狀態 V3、血條 V2

三種效果在敵人血條上方顯示 24 px 的水滴、骷髏與準星。同時生效時並列，各自到期後收起。血量分層保留固定的普通玉扣或精英獸首。遊戲的 `afterHit` 套用濕潤、中毒與標記，測試器將實例的 `wet`、`poison.t` 和 `marked` 計時帶入預覽並以 `Foe.update` 檢查解除。此批試排鎖定鏡位與兩敵位置。[頭頂效果動圖](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-cycle.gif) · [390×844 畫面](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-390x844.png) · [配置、狀態與秒數](../../03_endless_war/assets/records/ar051_foe_ui_v3/layout.json)

血條寬 84、128、192 px，普通與精英各測 0%、10%、50%、100% 生命。狀態圖以 24 px 網格設計，PNG 為 48×48。六件可編輯原檔與獸首來源均已保存。[總覽](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-overview-v3.png) · [原始素材包](https://raw.githubusercontent.com/littlebow11549/games/925189e90d2f8349759202effe298011316ef0af/03_endless_war/assets/records/ar051_foe_ui_v3/foe-ui-sources.zip) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_v3/manifest.csv)

## V1 首批交件紀錄（已退回）

D 段包含青銅血框、一般丹紅填色、精英金邊填色，以及濕、毒、標記三枚狀態圖。全部為無字通用圖，以下記錄首批交件。[六件總覽](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-overview.png) · [向量原檔](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-vector-sources.zip)

- 血條素材 128×16，示意顯示為 64×8。先畫暗色耗損軌，再按血量從右裁切填色，最後疊上透明框。九宮格四邊依左、上、右、下為 10、5、10、5 px，已測母圖寬 84、128、192 px。狀態圖以 48×48 交付，顯示 24×24。[尺寸與配置](../../03_endless_war/assets/records/ar051_foe_ui_review/layout.json)
- 已開啟本機 Chromium 的 1-1 評測版，在遊戲生成的一般敵人和精英敵人頭頂分別試排 45% 與 72% 血量。濕、毒與標記為示範狀態，素材正式接入與戰鬥狀態同步仍待製作。[390×844 戰鬥試排](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-390x844.png) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_review/manifest.csv)
