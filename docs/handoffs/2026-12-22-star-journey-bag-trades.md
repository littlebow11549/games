# 星之旅途｜13b-5 手動販賣、13b-6 星石擴充

2026-12-22。延續 [13b-4 免費 1,000 格](2026-12-21-star-journey-bag.md)，合計[候選 3／10](2026-12-15-star-journey-tasks.md)。R6.5 正式站仍為 300 格。director 指派與覆核，系統部／裝備背包由中央承辦，介面部／背包交易由 bag_ui 承辦，bag_qa 獨立檢查跨裝置及寫入失敗，中央複驗。無新美術、正式存檔或服務異動。

- 13b-5。隊員裝備 → 背包 → 手動販賣。勾選多種 N～SR 未穿戴裝備，輸入數量或選該種全部。每件 N 10、R 30、SR 80 金幣，核對明細可返回修改或取消。手動可售到零，穿戴及 SSR 以上受保護。原自動與立即販賣保留每種四件備用。
- 13b-6。隊員裝備 → 背包 → 擴充背包。未指定定價，先採每 100 星石增加 100 格，最多 20 次至 3,000 格。確認前顯示餘額、費用與前後容量。未升級存檔免費 1,000 格。擴充或販賣後重算滿包，未達上限解除滿包暫停。
- T07、T08。沿用交易確認、唯讀與存檔成功後更新畫面。[背包邏輯](../../04_idle_party/js/bag.js) 重算售價及庫存，拒絕重複項、超量與重送。[指令](../../04_idle_party/js/model.js) 透過原 session 存入 bagRevision 與 bagCapacity，跟隨帳號同步。介面在 js/app.js、js/arsenal-ui.js 及 css/equipment.css。
- T12。模組 13 自動檢查 4／4，相關 Node 套件測試 8／8，兩者含重複覆蓋。[手機操作](../../04_idle_party/tools/equipment-gui-test.py) 使用 Chromium 320×568、390×844 驗舊檔、取消及確認、數量越界、售價、容量、重載與裝備抽取。[模擬雙裝置](../../04_idle_party/tools/bag-session-test.mjs) 驗證儲存拒絕、離線送出、餘額不足及接手，不涉及正式帳號。未測實體手機及正式網路。
- 發行時統一更新入口、各模組與 equipment.css 的快取版本，跑完整閘門並回讀站點。尚未發布。

## 貼到新對話

接手 littlebow11549/games 的 04_idle_party。先讀預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md，再看 codex/star-journey-17c-starter-roster 的 docs/handoffs/2026-12-22-star-journey-bag-trades.md。13b-4～6 候選 3／10，T07、T08、T12 已驗，保留進度。累積十項或指定插隊再更新快取、跑完整驗收並發版。
