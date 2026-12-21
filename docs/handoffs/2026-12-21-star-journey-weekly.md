# 星之旅途 R6.2 · 每週主打、抽卡旅冊、每日補給、放大立繪、星石換金幣、素材副本、人物誌與角色圖鑑分組

[正式入口 R6.2](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.2) · [十項任務總表](2026-12-15-star-journey-tasks.md)。從 R6.1 的 b625ae5 升版。開發分支 codex/star-journey-17c-starter-roster，GitHub Pages 來源 claude/fervent-ride-4h0vjm。沿用 R6 帳號與素材，無重置、補發或武器池變動。上線以公開入口 application-version 為 20261221-R6.2 且模組可載入為準。

## 分工及驗收

依遊戲規範及主工作區 .claude/skills/game-workflow/SKILL.md，採既有前端與本機隔離 Chromium，未生成新角色。中央整合，總監 director08_10 先查入口、後審 diff。growth 獨立 QA。

- 12b-1、12b-2 由介面及互動承辦 roster_uiqa 修改 js/summon-journal.js 及對應 CSS。三池單抽、十連、封面、稀有特寫、總覽及詳情都遵守 UI_GUIDELINE.md。略過直返結算，看全部保留旅冊。長文捲動，連按不重扣。已核 320×568、390×844、1366×900。兩種手機的旅冊外框分別為 308×556、378×736。橫向觸控仍依直式限制。非觸控窄橫窗會等比縮小。
- 12c-2 由中央承辦角色招募系統。js/recruit-week.js 以 2026-12-21 台灣零時起算，使用裝置時間及固定 UTC+8。常駐兩人交替為梨栖／霓嵐與星宮／衡空，四週後橫幅順序重複。限定依女王、霜垣、泉冕、蝕律循環，每期主打和下一位同池。js/model.js、session.js、arsenal.js、app.js、arsenal-ui.js 共用週別與權重，角色取得說明同步更新。舊保底目標仍在池內則保留，否則換本週主打。里程與歪後保證保留。單次交易鎖週，舊週次不能再扣款。常駐和限定各自最高階合計 1%，加成數字及保底見遊戲指南。
- Node 全套 33 項通過。tools/gate/gate.mjs --game 04_idle_party --module 06,08 招募 5／5、演出 2／2。另驗 recruit-pool-gui、roster-expansion-ui、recruit-showcase-highlights、equipment-gui。跨週舊的券、石與限定按鈕均拒絕、沒有新增抽數。手機實拍位於 /workspace/shared/downloads/星之旅途-每週招募，獨立紀錄 /workspace/scratch/sj-week-qa。此為本機測試，非實機或線上抽卡。

- 12b-3 介面部由中央承辦，director08_10 核對範圍，growth 獨立 QA。沿用 game-workflow、threejs-game-ui-designer。css/arsenal.css 讓限定池「本池上次結果」單欄滿寬，頭像固定 34px，長文字可換行，「看大圖」用金色靠右。index.html 更新樣式版本。tools/summon-journal-test.py 加入列表對齊及看大圖回焦測試。320、390、1366px 本機 Chromium 十列各為 296、366、436px，測試樣本列高 44px。20 次點擊均正確開圖，關閉後焦點回原列。截圖同上資料夾，量測見 /workspace/scratch/sj-week-qa/history/audit.json。未改抽取與稀有度規則。

- 19e-4 總監 director08_10 核對，介面部中央承辦，growth 獨立 QA。採 game-workflow、既有 UI 指南及本機隔離 Chromium。js/daily-rewards.js 移除紅框內隊員養成捷徑，清理 css/design-system-secondary.css 對應選擇器，更新載入版本。每日補給僅保留「領取 20 金幣」，已領時停用。金額、每日重置、圖片不變。隊伍角色詳情仍可升一級或一鍵升級，素材遠征保留養成入口。tools/daily-rewards-test.mjs、tools/station-services-test.py 通過。320、390、1366px 檢查領取前後、隊伍頁操作和素材遠征。tools/route-level-gui-test.py 改走素材遠征進入養成。獨立測試領取 0→20 金幣，重整無法重領。實拍在 `/workspace/shared/downloads/星之旅途-每日補給/領取前.png`。

- 17d-2 介面部中央承辦，總監 director08_10 審查，growth 獨立 QA。依 game-workflow、threejs-game-ui-designer 與 UI_GUIDELINE 將 17d-1 的放大規則改成等比例裁切填滿。css/card-viewer.css、js/card-viewer.js 及 js/gate-codex.js 共用眼部取景資料，瑟菲菈橫向焦點 91% 保留掌上星，霜垣直幅與其他角色同規。圖鑑的橫式設定板保留完整圖文。更新引用版本，沿用所有原圖。tools/codex-crop-test.py 檢驗三尺寸各 36 人四邊實際像素，320×568、390×844、1366×900 的圖片區依序為 302×482、372×758、442×814。tools/card-viewer-layout-test.py 三尺寸各 10 入口、旋轉、回焦，另通過 roster-expansion-ui-test.py 及 summon-journal-test.py。實拍在 /workspace/shared/downloads/星之旅途-放大立繪，限定兩角 320、390、460 複驗在 /workspace/scratch/sj-week-qa/fullart。

- 19g 系統部商城交易分支，中央承辦、director08_10 總監審查、growth 獨立 QA。依 game-workflow、threejs-gameplay-systems、threejs-game-ui-designer 和 UI_GUIDELINE。js/shop.js 設定 1 星石換 5 金幣（本次設計決定），js/shop-ui.js、css/shop.css 提供自填與三個快選，js/app.js 入口使用共用確認視窗，js/session.js 核對兩種餘額後將扣石及加金合併存檔。評測與正式存檔隔離，沒有新增售石或 GM 派發。沿用既有素材，index.html、js/gm-entry.js 更新引用。
  - 本機 Node 34 項通過。tools/gate.json 收錄 shop-test、coin-exchange-test、r4-session-wallet-test、r4-cloud-save-test。隔離 Chromium 在 320×568、390×844、1366×900 檢驗操作及重讀。正式入口測試帳號 1,500 星石，取消後未動，連點確認 37 石只換一次 185 金。再換 1,000 石後剩 463 石、5,185 金，重載一致。雲端模擬驗證寫入回應遺失重試、第二裝置回讀、唯讀與過期報價拒絕。截圖在 /workspace/shared/downloads/星之旅途-星石換金幣。未接觸正式玩家資料。

- 26c-1 介面部素材副本分支，中央承辦，director08_10 總監複核、growth 獨立 QA。依 game-workflow、threejs-game-ui-designer 和 UI_GUIDELINE 修改 css/design-system-gameplay.css 與 index.html 引用。三關掃蕩啟用時改用淺紫底深字，最暗端對比由 1.28 提升至 10.08。停用手動出戰與掃蕩採共用停用配色、同色鎖頭，分別達 8.65 和 9.20。無新素材，未更改次數、獎勵或玩家進度。
  - tools/material-expedition-gui-test.py 改用隔離評測存檔與現行每關五次，320×568、390×844、1366×900 檢查九顆按鈕文字與圖示對比、44px 高度、鍵盤、實戰、掃蕩單次與批次、雙分頁與存檔失敗重試。material-expedition-test.mjs 與 side-expeditions-test.mjs 通過。截圖在 /workspace/shared/downloads/星之旅途-素材掃蕩，獨立量測在 /workspace/scratch/sj-week-qa/sweep/post-fix。

- 17d-3 介面部人物誌分支，中央承辦、director08_10 總監審查、growth 獨立 QA。依 game-workflow、threejs-game-ui-designer 及 UI_GUIDELINE 修改 js/gate-codex.js、css/gate-codex.css、index.html。人物誌使用角色表副本，按 RAINBOW 4、UR 4、SSR 4、SR 6、R 8、N 10 由高至低分組，同階維持原順序。下拉選單、頭像列、鍵盤同序，調整窄螢幕標籤寬度。保留驛站入口，開場依 review-entry.css 原規格隱藏，無新素材、未更動招募與開局。
  - tools/roster-expansion-ui-test.py 新增分組、鍵盤、重開回到原選擇的驗收，登錄 tools/gate.json 角色與招募第 06 組。tools/codex-crop-test.py 及 320、390、1366 寬度隔離 Chromium 皆通過，包含五個分界的雙向導覽與同名林澈。截圖位於 /workspace/shared/downloads/星之旅途-人物誌稀有度，獨立查驗紀錄 /workspace/scratch/sj-week-qa/rarity/audit.json。

- 17d-4 介面部圖鑑分支，中央承辦、director08_10 複核、growth 獨立驗收。js/guide-roster.js 提供兩個入口共用的稀有度群組，js/archive-ui.js 與 css/archive.css 增加各組標題及人數。tools/roster-expansion-ui-test.py 逐一比對兩個入口的 36 個 ID，檢查林澈 SR 與 N 的詳情與返回焦點。以 R6.1 靜態檔填入瀏覽器快取，從遊戲中心原連結重開，核對 R6.2 與六組人數。獨立驗收資料在 /workspace/scratch/sj-week-qa/archive。
- 下批另列 17d-5 詳情左右滑、13b-2 武器保底及 13b-3 武器池納入五槽裝備。未列入 R6.2。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》。讀 docs/HANDOFF.md、2026-12-21-star-journey-weekly.md 及任務總表。R6.2 本批 10／10，核對 GitHub Pages 入口版本和兩分支。下一批從角色詳情滑動、武器保底與裝備混池接續。除非指定插隊，每十項一版。保留帳號、進度與 GM 紀錄。
