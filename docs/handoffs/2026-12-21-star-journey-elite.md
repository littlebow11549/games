# 星之旅途｜29d-4 至 29d-6 分頁、精英與副本交戰

[前版 R6.4](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.4) 為候選階段基準。分支 codex/star-journey-17c-starter-roster 累積 6／10。前兩項和服務更新順序見[跨裝置交接](2026-12-21-star-journey-takeover.md)。本次不動正式資料，無新素材。

- 29d-4，director08_10 指派介面部／玩家網頁入口，中央承辦。04_idle_party/index.html 固定 title，js/app.js 移除每次更新地圖時的分頁標題寫入。保留遊戲內地名與營運入口標題。快取更新到 20261221-29d5。
- 29d-5，總監指派戰鬥關卡部／精英遭遇，中央承辦。js/main-route.js、model.js、combat-difficulty.js、field-power.js、music.js、scene.js、world-route-ui.js、app.js 每部第 17、34 關沿用該區兩隻巡獸及原有生命，掉落依下列 29d-5-1 調整，精英突襲前排，開始 0.6 秒後蓄力 2.4 秒，可打斷。普通、困難、地獄與夢魘各新增 20 場精英巡獸戰。第 50 關仍是專屬首領。既有戰鬥中存檔不強制換怪。副本不變。
- game-workflow 採隔離資料進場，python tools/world-route-gui-test.py 通過五種視窗，驗證一般入口、暮火陶窯等地名、舊存檔、地圖 17／34 關及標題。Chromium 模擬，未用實機。node --test tools/{model,main-campaign,max-party-clear,monster-roster,field-power,dungeons,roster-expansion-combat,equipment}-test.mjs 通過八組，含滿級隊 2,000 關、蓄力讀檔與打斷、一般掉落、首領與副本。總監複核，local_check 獨立驗收。

## 29d-5-1、29d-6 追加

總監 director08_10 指派戰鬥關卡部，中央承辦與實裝，總監複核、local_check 獨立驗收。遊戲入口與共用模組快取更新至 20261221-29d6。沿用既有場景、怪物與隊員圖，未新增美術。未部署，未接觸正式帳號。

- 29d-5-1 戰利品。js/arsenal.js、model.js、arsenal-ui.js、world-route-ui.js 將主線第 17、34 關武器掉率從 20% 提至 30%，掉落後 R 占比從 20% 提至 30%，每場 R 機率從 4% 提至 9%。第 50 關保留必掉武器及行裝。一般小關、金幣、經驗及副本結算規則沿用。
- 29d-6 副本演出。js/dungeon-stage.js、dungeon-impact.js、scene.js、side-expedition-ui.js、material-expedition-ui.js 依 game-feel 在手動戰鬥加入隊伍進場、前排踏步、遠攻、敵方突進、實際扣血數字與擊倒收尾。兩次取樣間的同目標傷害合併顯示。勝敗已結算才顯示收尾 760 毫秒，減少動態時 300 毫秒。護送連戰共用畫布並預載下隻怪物。掃蕩沒有演出。
- game-workflow 隔離驗收。node --test tools/{arsenal,equipment,monster-roster,max-party-clear,side-expeditions,material-expedition,dungeon-impact,model,main-campaign,field-power,dungeons,roster-expansion-combat}-test.mjs 共 13 項，含掉落邊界、2,000 關、傷害與減少動態。python tools/dungeon-stage-test.py 在 390×844 和 320×568 減少動態模式分別檢查首領、礦車兩室、探索寶庫及素材。python tools/material-expedition-gui-test.py 檢查 320、390、1366、重載、雙分頁、掃蕩與獎勵。使用 Chromium 模擬與隔離存檔，未測實機。首領錄影 /workspace/shared/downloads/star-journey-29d6-boss.mp4。

## R6.5 發行

玩家指定這六項提前發行。[R6.5 遊戲入口](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.5)。前端模組快取統一為 20261221-R6.5，遊戲由 2052e942 更新，含 8362ec1b、7e6f89c9、088d6de8。帳號服務第 13 版由 c2932e5 更新至 cca13ae，僅增量套用 0011_device_limit。舊表的多裝置排序例外見跨裝置交接。前文保留候選階段驗收紀錄。沿用原帳號、進度、星石與派發紀錄。

## 貼到新對話

接手星之旅途 04_idle_party，分支 codex/star-journey-17c-starter-roster。先讀 docs/HANDOFF.md、29d-4 至 29d-6 和跨裝置交接。本次 R6.5 依指示提前發行六項，含一鍵跨機、兩台登入上限、分頁標題、每部 17／34 關精英巡獸、精英掉落及副本交戰。核對帳號服務 cca13ae 與正式入口。完成後下批從 0／10 計算。每十項發版，除非玩家指定插隊。不重置帳號。每次交接附新對話提示詞。
