# 星之旅途｜13b-4 共用背包

[正式 R6.5](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.5) 仍為 300 件。遊戲分支 codex/star-journey-17c-starter-roster，R6.5 後候選 1／10，尚未發布。總監 director08_10 指派系統部／裝備背包，中央承辦，local_check 獨立重跑背包測試及複核通過。無新素材或正式帳號異動。

- js/bag.js 統一門檻為 1,000 件。未穿戴的武器和五槽裝備合計。原自動販賣設定、售價、每種保留四件及高稀有度保護不變。整批獎勵跨線仍入帳，處理後若仍達上限則暫停行軍。
- js/session.js 在本機讀檔和雲端接手時重新判斷滿包，讀取本身不出售物品。js/app.js 滿包提示讀取同一門檻，舊販賣回執只列件數、金額與明細。隊員裝備頁的容量與進度條沿用同一常數。
- game-workflow 使用隔離存檔。tools/bag-test.mjs 已納入 tools/gate.json 模組 13，檢查舊檔、999 到 1,000、十連跨線、販賣及已穿戴保護。tools/equipment-gui-test.py 檢查 320×568、390×844 的舊檔顯示 999 / 1000，繼續穿戴、單抽、十連及重載。模組 13 三項通過，相關 Node 測試 14 項通過。Chromium 模擬，未驗證實體手機。實拍 /workspace/shared/downloads/star-journey-13b4-bag.png。
- 發版時將入口與所涉模組快取從 R6.5 更新至下一版本，再跑完整閘門。無須變更帳號服務或清空存檔。

## 貼到新對話

接手星之旅途 04_idle_party，先讀 docs/HANDOFF.md 和 2026-12-21-star-journey-bag.md。分支 codex/star-journey-17c-starter-roster，正式 R6.5，13b-4 背包 1,000 件已接入候選，未發，累計 1／10。除玩家指定插隊外，累積十項再上版。保留正式帳號與進度，交接附新對話提示詞。
