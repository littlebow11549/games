# 星之旅途｜限定角色、武器池與手機介面
- 星宮・賽蕾芙娜移至常駐角色池，仍為 UR、能力與存檔 ID 不變，常駐橫幅移她的立繪並保障臉與名字完整。常駐 UR 總率 1%，三位均分；第 100 抽均分保底。
- 限定角色高稀有度改只出 RAINBOW；現為瑟菲菈，總率 1%。N～SSR 仍為 60/25/10/4%；第 200 抽與跨期累計不重置，舊選星宮的檔案回到目前唯一 RAINBOW 目標，歷史仍保留。新熊族候選未加入遊戲。
- 限定武器兩期回到 SSR，仍 +12 攻、每期當期武器 5%；每個非武器部位 N 裝 5%、R 裝 3.5%，總計每部位 8.5%。既有武器、裝備與銷售規則不變。
- 素材副本三個同組按鈕使用同色深紫字與徽記；以薄荷、淺紫、鎖頭區分狀態。未更動掃蕩限制。
- 驗收：隔離存檔，不操作玩家資料。手機 320/390/430 與桌面 1024 Chromium 模擬；檢測一行標籤、頭像構圖、可觸尺寸、機率、輪替及保底。

## FB 白熊限定角色交接

2026-12-16｜使用者確認新熊族，授權設計造型、技能、套入遊戲及加入限定抽卡，最新指令「先交接」。以下是候選分支的變更，取代上方「新熊族未加入」的舊狀態。**正式站尚未更新**。基準 `ac23181`，工作分支 `feature/star-journey-frostbear`，程式、原圖、遊戲資產及測試提交 `df62d00`。不含購石服務或其他遊戲功能變更，入口相依模組同步更新快取版本。

|工單與主責|範圍和結果|
|---|---|
|FB01 遊戲總監 game_director／戰鬥、編隊|model、formation、hero-skills 新增第 13 人，舊檔、定位、四技能與實際受傷量已驗。|
|FB02 招募 shop|arsenal、arsenal-ui 及抽卡測試。舊預設瑟菲菈，奧洛可選。兩人各 0.5%，總率 1%。非指定虹彩後下一個虹彩必為當時目標。每滿 200 抽指定必得，換人跨期沿用里程。常駐不出奧洛，限定武器不變。|
|FB03 角色美術／戰鬥 archive＋中央|中央以 ImageGen 製作原畫、頭像、技能與雙格，接上守護職裝備和圖鑑。scene.js 由 archive 負責極光盾、打斷、後排保護、兩格切換與缺圖降級。|
|FB04 獨立 QA qa_frostbear／中央|隔離測試存檔，Chromium 模擬 390×844，圖鑑、200 抽、拖曳至前排、重載、行軍、手動出招冷卻均通過，無 404 或 JS 錯誤。手機小卡仍有遮字。|

**霜垣・奧洛**（frostbear）是北境商隊的極光守護者。雪夜裡，最後一輛車看不到燈塔，卻總能跟著他的橘圍巾回家。RAINBOW 前排，生命 152、攻擊 7。極光壁壘冷卻 16 秒，打斷蓄力並全隊 4 秒減傷 40%。冰稜盾擊冷卻 8 秒，造成兩倍普攻。北辰護送冷卻 26 秒，兩名存活後排各在 5 秒內抵減下一擊 50%。護盾取強值。霜地紮根讓他在壁壘內每擊再少受 3 點。

### 素材與測試

原圖在 [sheet](../../04_idle_party/assets/source/pic/sheet/idle_party_charactor13_frostbear.png) 和 [atlas](../../04_idle_party/assets/source/pic/atlas/)，辨識碼 frostbear。工坊未能呼叫，沒有工坊產出。實際 ImageGen 提示詞要點為成年白熊、橘色針織圍巾、金邊深藍絎縫大衣、青綠眼、八芒星扣和冰晶盾、極光雪道。先出正側背、四表情、守護靈與材質，再依同一張設定畫分別構圖。無字圖已在對話展示。設定原稿 1536×1024，尚未排成 3000×2000 繁中典藏頁，未宣稱玩家逐圖驗收。

- heroes 原圖左全身、右獨立近照。runtime/pic/heroes-r2 下 card 470×940、face 360²。skills 原圖左上起依序主動、副技、奧義、被動，runtime/pic/skill-icons 各 128²。combat-r3 透明雙格 512×256，左待機右舉盾。替換請同步更新同名母稿及對應 WebP。沿用雙格，沒有八方向 ART09 圖。
- [限定頁](../../04_idle_party/assets/records/frostbear/frostbear-limited-199.png) · [抽中](../../04_idle_party/assets/records/frostbear/frostbear-limited-200-result.png) · [前排](../../04_idle_party/assets/records/frostbear/390-march.png) · [小卡遮字](../../04_idle_party/assets/records/frostbear/390-roster.png) · [技能](../../04_idle_party/assets/records/frostbear/390-skill-book.png)
- 在 04_idle_party 執行 node tools/{hero-skills,formation,arsenal,recruit-mileage,bag}-test.mjs（逐一跑）、python tools/recruit-pool-gui-test.py、python tools/frostbear-scene-test.py 均通過。招募模擬 320／390，戰鬥 390×700。總監全量 Node 測試 12/18 通過，舊基準同位置失敗的六套為 breakthrough、material-expedition、model、offline-session、recruits、training。未驗真機，尚需重跑 squad-gui-test.py 和 party-drag-test.py。

### 貼到新對話

請接手 littlebow11549/games 的 feature/star-journey-frostbear，先讀 AGENTS.md、docs/HANDOFF.md 及本頁 FB 工單。奧洛已完成造型、四技能、前排和雙目標限定抽卡，勿重做或改機率。先修 390px 隊員小卡右上上陣序號蓋住 RAINBOW 尾字，檢查 320／390／430、舊存檔、200 抽指定、編隊及戰鬥，補典藏頁並回報舊測試。使用者最新要求先交接，尚未正式發布。續作前核對遠端 claude/fervent-ride-4h0vjm 最新提交，勿覆蓋他人變更，依使用者指示再發布與核對 Pages。

## FB03–04 補件與發布準備

- 範圍：只補卡冊上陣標記與奧洛典藏，原造型、技能、兩位各 0.5%（總 1%）、200 抽指定、跨期里程及武器池不改。中央接手，介面／設定集部門在 `feature/star-journey-frostbear` 交件，遊戲總監獨立看稿通過；QA 用隔離 Chromium 檔自檢。已讀 AGENTS、規劃、交接、game-workflow、game-ui／game-qa 參考；原 DOM/CSS 架構不用換引擎。
- 卡冊把上陣序號移至左下、職能維持右下，留完整頂部給 RAINBOW；只改小卡，不動四個編隊席位、拖曳或選中態。
- 角色圖鑑 → 霜垣・奧洛 →「查看角色設定頁」。既有「看大圖」仍開角色卡面。新頁採原設定母圖裁切及繁中排版，不重繪或在原素材內燒字；保留原稿，另交 `assets/runtime/pic/archive/frostbear-archive.webp`（3000 × 2000，無損；Git blob `474de75f445bb073d7205cb69e4dbb5b01d53965`）。以 `tools/build-frostbear-archive.py <原圖> <輸出 WebP>` 重製，可原尺寸放大平移。
- 驗證：`frostbear-archive-gui-test.py` 在 320／390／430 以隔離舊形狀存檔確認 720 星石、6 券、198 限定里程、原隊伍未改、未默送奧洛；測得觸控拖進前排、重開保留、三標記不遮字、典藏可放大及關閉後焦點回原按鈕。雙限定目標 200 抽、常駐獨立及戰鬥四技、護盾與缺圖降級通過。兩支舊廣域 UI 腳本仍有歷史導覽和對調按鈕 selector 待更新；本輪用現役入口與拖曳覆蓋改動。未測實體 iPhone，未使用正式玩家資料。
- 發布：依使用者 2026-12-16 10:47／10:52（台灣）指示協助上線。候選快取鍵 `20261216-frostbear2`。預設分支 `37686d6` 的《無盡之戰》結局更新須保留；發布完成以 Pages 實際 readback 為準。

### 貼到新對話

接手 littlebow11549/games 的 04_idle_party《星之旅途》FB03–04。先讀 AGENTS.md、docs/HANDOFF.md 與本文件。候選 feature/star-journey-frostbear 原為 c8cb8a4，補件鍵 20261216-frostbear2。小卡稀有度遮字已修、繁中典藏可放大、320／390／430 Chromium 舊檔與觸控已驗；真機仍未驗。不要改既有角色與抽卡規則。先查 Games 正式分支與 Pages 同一提交，再核對正式圖鑑和已發布檔，不要重推或覆蓋其他開發。
