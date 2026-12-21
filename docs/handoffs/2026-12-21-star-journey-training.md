# 星之旅途 R6.3｜指定升級與隊伍平均升級

[遊戲入口](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.3) · [九項工作與狀態](2026-12-15-star-journey-tasks.md) · [介面準則](../../04_idle_party/UI_GUIDELINE.md)

## 版本與分工

使用者指示本批完成後直接上版，九項合併發行。R6.2 基準 eb4b125，延續 r6 存檔、帳號、GM 紀錄和前十組 500 萬星石配額。沒有資料重置。沿用 game-workflow、threejs-game-ui-designer、threejs-gameplay-systems、threejs-qa-release。director08_10 統籌與覆核，中央整合互動、商城及發行，growth 處理養成交易，local_check 獨立驗證。

1. 1eefb20 包含 17d-5 角色詳情左右滑動、13b-2 武器 200 抽保底、13b-3 另外五槽加入同一池。詳見 [R6.2 後續](2026-12-21-star-journey-weekly.md)。
2. 1912c19 [25-5 十區地景與路面](2026-12-21-star-journey-fields.md)，f6ef115 [25-6 三十種怪物及主副本對應](2026-12-21-star-journey-monsters.md)。原圖與切圖索引見 assets/records 的 idle_party_expedition-25e.json 及 idle_party_monsters-art10.json。
3. 10a-3 指定等級。角色詳情與隊員養成可手輸、微調或快選等級。既有 XP 先抵費用，單人可選候補，目標上限 300。原一鍵最大仍在。
4. 10a-4 隊伍平均升級。四人逐級分配，只用金幣，依當前等級、下一級成本、席位順序。清楚列出費用及前後差異，預算不足即停。已高於目標的隊員維持原狀。
5. 10a-3a、19g-1 指定升級缺錢時另問是否兌換。商城和養成都讀 js/shop.js 的 COINS_PER_STONE，從 5 調到 10。星石用量為差額除以 10 後無條件進位，超出部分保留。只有按「兌換並升級」才授權扣星石。報價驗證在 js/model.js，經 js/session.js 單次存檔，失敗或過期不扣款。js/training-plan-ui.js 與 js/transaction-confirm.js 共用原生對話框。畫面維持直式，橫向手機亦依直式框縮放。

## 驗證

- tools/training-plans-test.mjs 覆核等級、經驗、戰鬥、唯讀、封頂、餘額變動、重送、寫入失敗及重開。tools/training-plans-ui-test.py 使用本機隔離帳號。41 金幣、10 星石、6 XP 指定 Lv.4，花 54 金幣，先換 2 星石，完成後 7 金幣、8 星石。106 金幣、四人等級 4/1/1/1，分配 105 金幣後為 4/3/3/3。
- 獨立 QA 以另一套逐級計算比對 320 種狀態、兩種手機尺寸十組隊伍實測。商城三尺寸及取消重開。667×375 橫握曾超出遊戲框，改用 --frame-width、--frame-height 後覆測通過。
- 完整檢查入口為 repo 根目錄的 node tools/gate/gate.mjs --game 04_idle_party。新增企劃、原圖、音軌解碼、場景資源大小及版本鏈檢查。手機畫面由 Chromium 模擬。正式站只讀核對部署，不建立真實帳號或消耗玩家資源。

### 編隊回歸

原有拖曳以外的換人入口在詳情改版後缺漏。本批一併恢復，先選席位、開啟同排角色詳情，在裝備列下按「換入」或「對調」。沿用 canPlaceMember 與 swap，驗證滑鼠、觸控與 Enter。歸入隊伍操作複驗。測試帳號採隔離的 R6 暫存資料。只在預覽錢包做商城自行領取的流程，正式帳號仍需核發。未修改正式服務。

- 測試工具已跟上現行登入、雲端分帳、帳號確認和橫向擋板。舊 R3 專用的封存驗證更新為 R6 流程。模擬 Pages、測試 SQLite 及隔離的 Worker + D1 分別驗過。兩組雲端餘額測試依新匯率核算。
- 設定集工具已能讀到歷史基準 e55679b。舊索引跨多版，仍需另行核對圖版與頁碼。此版未重新輸出整本設定集。

### 自動檢查紀錄

- Node 全套 36 項通過。指定與隊伍測試含 320×568、390×844、667×375、1366×900。另驗商城、跨裝置餘額、驛站路徑、角色詳情和主線實戰。桌面舊交戰測試曾受執行速度影響提早結算，單獨重跑通過，包含第 2000 關。
- tools/gate.json 共登錄 47 項。第一輪讀到部分舊測試，當時企劃、風格、音訊、效能、交付尚缺項。補登並分組重驗 01、02、03、11、12、14，18 項全數通過。其餘沿用 04 至 10、13 的通過結果，另逐項複跑 world-route-gui、portrait、squad-gui、party-drag、offline-return。驗收證據為分批執行。

## 發布

本次交付以 R6.3 版本的 Pages 部署為準。正式分支 claude/fervent-ride-4h0vjm，開發分支 codex/star-journey-17c-starter-roster。版本標記 20261221-R6.3。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》。先讀 AGENTS.md、docs/HANDOFF.md、docs/handoffs/2026-12-21-star-journey-training.md 及任務總表。核對 R6.3 正式分支、Pages 部署與兩入口。保留九項調整、單人指定等級、純金幣平均升級、1 星石換 10 金幣及二次確認。延續 R6 帳號與存檔，不重置。除使用者明確插隊，新需求累積十項再排版。進度以編號、十格、百分比和實際完成數回報，交接附可直接貼進新對話的提示詞。
