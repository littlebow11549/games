# 《無盡之戰》AR-051 敵方頭頂血條與狀態
## 目前送審：狀態 V3、血條 V2

三種效果在敵人血條上方顯示 24 px 的水滴、骷髏與準星。同時生效時並列，各自到期後收起。血量分層保留固定的普通玉扣或精英獸首。遊戲的 `afterHit` 套用濕潤、中毒與標記，測試器將實例的 `wet`、`poison.t` 和 `marked` 計時帶入預覽並以 `Foe.update` 檢查解除。評測版鎖定鏡位與兩敵位置，正式版介面接入待定。[頭頂效果動圖](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-cycle.gif) · [390×844 畫面](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-390x844.png) · [配置、狀態與秒數](../../03_endless_war/assets/records/ar051_foe_ui_v3/layout.json)

血條寬 84、128、192 px，普通與精英各測 0%、10%、50%、100% 生命。狀態圖以 24 px 網格設計，PNG 為 48×48。六件可編輯原檔與獸首來源均已保存。[總覽](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-overview-v3.png) · [原始素材包](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-ui-sources.zip) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_v3/manifest.csv)

## V1 首批交件紀錄（已退回）

D 段包含青銅血框、一般丹紅填色、精英金邊填色，以及濕、毒、標記三枚狀態圖。全部為無字通用圖，以下記錄首批交件。[六件總覽](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-overview.png) · [向量原檔](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-vector-sources.zip)

- 血條素材 128×16，示意顯示為 64×8。先畫暗色耗損軌，再按血量從右裁切填色，最後疊上透明框。九宮格四邊依左、上、右、下為 10、5、10、5 px，已測母圖寬 84、128、192 px。狀態圖以 48×48 交付，顯示 24×24。[尺寸與配置](../../03_endless_war/assets/records/ar051_foe_ui_review/layout.json)
- 已開啟本機 Chromium 的 1-1 評測版，在遊戲生成的一般敵人和精英敵人頭頂分別試排 45% 與 72% 血量。濕、毒與標記為示範狀態，素材正式接入與戰鬥狀態同步仍待製作。[390×844 戰鬥試排](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-390x844.png) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_review/manifest.csv)
