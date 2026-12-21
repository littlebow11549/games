# 星之旅途 R6.1

[正式入口](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.1) · [工單](2026-12-15-star-journey-tasks.md) · [設計準則](../../04_idle_party/UI_GUIDELINE.md)

玩家指定完成本批後立即發行。開發分支 codex/star-journey-17c-starter-roster，發行分支 claude/fervent-ride-4h0vjm。沿用 R6 的裝置、配對、進度、GM 派發、星石和獎勵名額，沒有重置或重發。版本號 20261221-R6.1。

| 工單 | 承辦與交付 | 本機驗證 |
|---|---|---|
| 12c-1 | 介面 roster_uiqa，arsenal-ui.js、app.js 統一角色池。 | 常駐雙看板、100 抽隨機 UR，限定 200 抽指定目標，兩池分開。 |
| 13b-1 | 介面 roster_uiqa，arsenal.css，四象星儀改用既有 vault.webp 全幅殿堂，單一武器池。 | 320、390、1366 寬度，原彩框保留。 |
| 17d-1 | 介面 local_check，gate-codex.js 與同名 CSS，每張取臉部焦點。 | codex-crop-test.py 實測三尺寸 108 張，放大視窗另驗 10 處入口。 |
| 19e-1 | 中央與 QA growth，design-system 系列四份 CSS，單色遮罩採 currentColor，彩色地圖獨立。 | 32 狀態、548 次觀察、43 個單色圖示驗色，保留 47 次稀有度徽章圖樣。 |
| ART-09a | 角色美術由中央以幻想角色提示詞工坊搭配 image_gen 按 17d 立繪製作，director08_10 覆核。 | 新增 23 人共 46 姿，連原 13 人於普通與減少動態下驗收 36 人行軍與出招。延遲載入期間顯示腳下影。 |
| 19e-2 | 中央以文件與 PDF 工具整理本版圖例、角色與規範。 | 下載版隨正式驗收交付，無管理員私密資料。 |
| 19e-3 | 中央移除驛站三個重複入口，local_check 測試。 | 320、390、1366 像素寬均兩欄三列，從每日補給進入養成、從副本進入素材實戰。 |

六張原稿位於 assets/source/pic/combat-r61。tools/pack-field-art.mjs 按角色切分，底部定位後輸出 assets/runtime/pic/combat-r3，各 512×256、透明無損 WebP。assets/records/idle_party_combat-r3.json 記錄各角色來源、位置及雜湊。scene.js 預讀隊員，tools/field-roster-test.py 可重測。動作沿用現行行軍與施招二姿，八方向連續動作另案。舊 squad-gui-test.py 全流程依賴本工作樹沒有的遊戲中心動態卡片，未列作通過。改由獨立隊伍、招募、武器及場景情境驗證。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》，讀 docs/HANDOFF.md、2026-12-21-star-journey-r61.md、任務總表，核對正式入口版本。R6.1 是玩家指定優先整批發布，勿重置進度或重算首十名獎勵。新增需求回到十項一批，除非玩家指定提前。保留 36 人預覽取景與原畫、同色圖示、兩個角色池和唯一武器池。新角色須按幻想角色提示詞工坊與本版設定集交件。
