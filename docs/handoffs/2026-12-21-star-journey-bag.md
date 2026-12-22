# 星之旅途｜13b-4 共用背包

R6.5 原上限 300 件。隨 [R6.6 背包更新](2026-12-22-star-journey-bag-trades.md) 提前發行，分支 codex/star-journey-17c-starter-roster。總監 director08_10 指派系統部／裝備背包，中央承辦，local_check 獨立重跑背包測試及複核通過。無新素材或正式帳號異動。

- js/bag.js 統一門檻為 1,000 件。未穿戴的武器和五槽裝備合計。原自動販賣設定、售價、每種保留四件及高稀有度保護不變。整批獎勵跨線仍入帳，處理後若仍達上限則暫停行軍。
- js/session.js 在本機讀檔和雲端接手時重新判斷滿包，讀取本身不出售物品。js/app.js 滿包提示讀取同一門檻，舊販賣回執只列件數、金額與明細。隊員裝備頁的容量與進度條沿用同一常數。
- game-workflow 使用隔離存檔。tools/bag-test.mjs 已納入 tools/gate.json 模組 13，檢查舊檔、999 到 1,000、十連跨線、販賣及已穿戴保護。tools/equipment-gui-test.py 檢查 320×568、390×844 的舊檔顯示 999 / 1000，繼續穿戴、單抽、十連及重載。模組 13 三項通過，相關 Node 測試 14 項通過。Chromium 模擬，未驗證實體手機。實拍 /workspace/shared/downloads/star-journey-13b4-bag.png。
- R6.6 將入口、裝備樣式與所涉模組快取更新至 20261222-R6.6。無須變更帳號服務或清空存檔。

## 貼到新對話

接手 littlebow11549/games 的 04_idle_party。先讀預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-22-star-journey-bag-trades.md。從 codex/star-journey-17c-starter-roster 接續。核對 R6.6 正式入口及 13b-4～6 背包交易，沿用 T07、T08、T12 的實作及驗收紀錄。保留帳號進度，下一批從 0／10 起算。
