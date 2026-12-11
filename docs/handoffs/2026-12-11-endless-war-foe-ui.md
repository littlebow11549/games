# 《無盡之戰》AR-051 敵方頭頂血條與狀態

D 段包含青銅血框、一般丹紅填色、精英金邊填色，以及濕、毒、標記三枚狀態圖。全部為無字通用圖，六件待驗收。[六件總覽](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-overview.png) · [向量原檔](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-vector-sources.zip)

- 血條素材 128×16，示意顯示為 64×8。先畫暗色耗損軌，再按血量從右裁切填色，最後疊上透明框。九宮格四邊依左、上、右、下為 10、5、10、5 px，已測母圖寬 84、128、192 px。狀態圖以 48×48 交付，顯示 24×24。[尺寸與配置](../../03_endless_war/assets/records/ar051_foe_ui_review/layout.json)
- 已開啟本機 Chromium 的 1-1 評測版，在遊戲生成的一般敵人和精英敵人頭頂分別試排 45% 與 72% 血量。濕、毒與標記為示範狀態，素材正式接入與戰鬥狀態同步仍待製作。[390×844 戰鬥試排](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-390x844.png) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_review/manifest.csv)
