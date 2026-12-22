# 星之旅途 R6.6｜13b-4～6 免費升至 1,000 格、手動販賣與星石擴充

2026-12-22。延續 [13b-4 免費 1,000 格](2026-12-21-star-journey-bag.md)，玩家指定[三項提前發行](2026-12-15-star-journey-tasks.md)。R6.5 容量為 300 格。director 指派與覆核，系統部／裝備背包由中央承辦，介面部／背包交易由 bag_ui 承辦，bag_qa 獨立檢查跨裝置及寫入失敗，中央複驗。無新美術、正式存檔或服務異動。

- 13b-5。隊員裝備 → 背包 → 手動販賣。勾選多種 N～SR 未穿戴裝備，輸入數量或選該種全部。每件 N 10、R 30、SR 80 金幣，核對明細可返回修改或取消。手動可售到零，穿戴及 SSR 以上受保護。原自動與立即販賣保留每種四件備用。
- 13b-6。隊員裝備 → 背包 → 擴充背包。未指定定價，先採每 100 星石增加 100 格，最多 20 次至 3,000 格。確認前顯示餘額、費用與前後容量。未升級存檔免費 1,000 格。擴充或販賣後重算滿包，未達上限解除滿包暫停。
- T07、T08。沿用交易確認、唯讀與存檔成功後更新畫面。[背包邏輯](../../04_idle_party/js/bag.js) 重算售價及庫存，拒絕重複項、超量與重送。[指令](../../04_idle_party/js/model.js) 透過原 session 存入 bagRevision 與 bagCapacity，跟隨帳號同步。介面在 js/app.js、js/arsenal-ui.js 及 css/equipment.css。
- T12。模組 13 自動檢查 4／4，相關 Node 套件測試 8／8，兩者含重複覆蓋。[手機操作](../../04_idle_party/tools/equipment-gui-test.py) 使用 Chromium 320×568、390×844 驗舊檔、取消及確認、數量越界、售價、容量、重載與裝備抽取。[模擬雙裝置](../../04_idle_party/tools/bag-session-test.mjs) 驗證儲存拒絕、離線送出、餘額不足及接手，不涉及正式帳號。未測實體手機及正式網路。

## R6.6 發行

[正式入口](https://littlebow11549.github.io/games/04_idle_party/?v=20261222-R6.6)。13b-4、13b-5、13b-6 由研發分支 a1f2eed2 發行。入口、裝備樣式與背包相關模組共用 20261222-R6.6 快取。沿用 R6 進度，未重置帳號、存檔、星石或 GM 紀錄，未更動帳號服務。

中央發行驗收通過 14 個模組共 49 項自動檢查。bag_qa 獨立複核指出星門人物誌仍引用舊版快取，已修正並納入發行檢查。

## 貼到新對話

接手 littlebow11549/games 的 04_idle_party。先讀預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-22-star-journey-bag-trades.md。從 codex/star-journey-17c-starter-roster 接續。核對 R6.6 正式入口及 13b-4～6 背包交易，沿用 T07、T08、T12 的實作及驗收紀錄。保留帳號進度，下一批從 0／10 起算。
