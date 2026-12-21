# 星之旅途｜29d-4 分頁標題與 29d-5 主線精英巡獸

[正式 R6.4](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.4) 未變。分支 codex/star-journey-17c-starter-roster 累積 4／10。前兩項和服務更新順序見[跨裝置交接](2026-12-21-star-journey-takeover.md)。本次不動正式資料，無新素材。

- 29d-4，director08_10 指派介面部／玩家網頁入口，中央承辦。04_idle_party/index.html 固定 title，js/app.js 移除每次更新地圖時的分頁標題寫入。保留遊戲內地名與營運入口標題。快取更新到 20261221-29d5。
- 29d-5，總監指派戰鬥關卡部／精英遭遇，中央承辦。js/main-route.js、model.js、combat-difficulty.js、field-power.js、music.js、scene.js、world-route-ui.js、app.js 每部第 17、34 關沿用該區兩隻巡獸及原有生命、獎勵，精英突襲前排，開始 0.6 秒後蓄力 2.4 秒，可打斷。普通、困難、地獄與夢魘各新增 20 場精英巡獸戰。第 50 關仍是專屬首領。既有戰鬥中存檔不強制換怪。副本不變。
- game-workflow 採隔離資料進場，python tools/world-route-gui-test.py 通過五種視窗，驗證一般入口、暮火陶窯等地名、舊存檔、地圖 17／34 關及標題。Chromium 模擬，未用實機。node --test tools/{model,main-campaign,max-party-clear,monster-roster,field-power,dungeons,roster-expansion-combat,equipment}-test.mjs 通過八組，含滿級隊 2,000 關、蓄力讀檔與打斷、一般掉落、首領與副本。總監複核，local_check 獨立驗收。

## 貼到新對話

接手星之旅途 04_idle_party，分支 codex/star-journey-17c-starter-roster。先讀 docs/HANDOFF.md、29d-4／29d-5 和跨裝置交接。正式版 R6.4，未發候選共 4／10，含一鍵跨機、兩台登入上限、分頁固定星之旅途、每部 17／34 關精英巡獸。連同帳號服務 cca13ae 待發。每十項發版，除非玩家指定插隊。不重置帳號。每次交接附新對話提示詞。
