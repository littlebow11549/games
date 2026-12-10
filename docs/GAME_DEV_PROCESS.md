# 遊戲開發生產線 v2：一次下令

依勇氣超人（2026-11-09～12-09）收尾檢討改寫，[完整檢討](handoffs/2026-12-09-brave-guy-closeout.md)。適用本 repo 所有遊戲。素材細則仍以 [AGENTS.md](../AGENTS.md#asset-design-rules) 為準；操作指令、測試入口和範本見 `.claude/skills/game-workflow/`。

## 0. 遊戲製作鐵則（每次進入製作必讀）

**啟動順序固定為三步：① 讀完本節鐵則 → ② 寫階段性規劃 → ③ 才開始設計。** 不論是新遊戲、新關卡、新角色還是大改版，未完成前一步就不做下一步。每次開工回報的第一段要寫明「已讀鐵則」，以及規劃文件的路徑。

1. **只有確認期可以來回。** 遊戲走向、核心玩法、平台與直橫式、呈現方式（2D／2.5D／3D）、美術風格、參考遊戲畫面、範圍，都在確認期定案。使用者說「開工」後這些內容就凍結，製作期不再推翻。勇氣超人的場景方向轉了約 6 次，是最大的成本。
2. **先寫階段性規劃，再設計。** 開工後的第一個產出是 `NN_game/PLAN.md`（格式見 §1）。各階段、雙軌工作、需求單清單、閘門和完成標準都寫在裡面。沒有規劃就不開需求單、不寫正式程式。
3. **先用參考畫面和灰模鎖定方向，再精繪。** 每個畫面類型都附參考遊戲截圖；場景先用實際遊戲鏡頭套灰模，鎖定透視、尺度、落腳點和遮擋。灰模沒過就不開始畫。
4. **美術與程式同時開工。** Claude 第一天就定好固定用途 ID、檔名、尺寸和佔位圖，GPT 依需求單平行製作。美術交付時直接換檔，程式不等美術，美術也不等程式。
5. **分工固定。** 複雜運算由 Claude 負責：程式、碰撞、導航、拼接比對、數值、效能、自動測試和接入。2D 美術由 GPT 依 `docs/art-requests/` 的需求單製作，3D 由 Tripo 製作，使用者負責定案和驗收。Claude 不自己畫正式美術來代替 GPT 交付。
6. **需求單一次開完。** 進入製作時，把整個遊戲的美術需求單一次開齊並登錄，每張附參考畫面、實機截圖、尺寸、檔名和禁止事項。不要做一張開一張。
7. **製作期一口氣做到底。** 只有 §3.5 列出的七種阻擋情況才停下來問；其他由 Claude 依規劃和 skill 決定，並寫進交接。
8. **骨架第一天就做對。** 從原型開始就分模組，不讓單一檔案超過約 800 行；`?v=` 只有單一來源；首屏與每關都設載入預算測試；`?dev=all` 評測模式從第一版就要有。勇氣超人的 `main.js` 長到 3,771 行、曾有 36 種版本字串，開打前要下載 63–69 MB。
9. **大量參考既有 skill。** 每個模塊先照 §3.2 的 skill 串接順序讀 skill 並照著做，不重新摸索。
10. **音樂、玩法大改先試做小樣。** 音樂先給 30 秒試聽，玩法先給可玩灰模，確認後才完整製作。勇氣超人的音樂改了三次風格。
11. **一次總驗收。** 自我 QA 通過後集中一次預覽，使用者只開一張退回清單，Claude 一輪修完。未經使用者認可的新設計不得成為正式預設。
12. **證據要分級。** 測試、截圖、console 只能證明能跑。真機、真人試玩、實際聽過的證據缺哪一項，就照實寫「未驗證」，不得給分數或宣稱完成。
13. **一個功能一份交接。** 持續更新同一份文件，不為小修另開新檔；`docs/HANDOFF.md` 只列現況和連結。
14. **Claude 以專業遊戲製作人（高級顧問 AI）身分主導確認期。** 需求方提出構想後，Claude 先把能推斷的部分填成「提案」，再把缺口轉成簡單的選擇題請需求方確認，依[製作人提問標準](../.claude/skills/game-workflow/templates/producer-questions.md)：每題一句話、2～4 個選項，第一個是建議並附理由；一輪最多 8 題，兩輪內定案；需求方可以回「全部照建議」。不把專業判斷丟回給需求方做開放式填空。
15. **開工前訂好品質門檻。** 確認期要確認品質等級，對應的[品質門檻](../.claude/skills/game-workflow/templates/self-qa.md)寫進 `PLAN.md`。門檻是交付的最低標準，包含效能、載入、穩定、上手、美術、介面、音訊和無障礙。
16. **交付前一定要經過自我 QA 與優化期。** 製作後期，Claude 主動從玩家、美術總監、技術總監三個角度重新檢視整個遊戲，逐項附證據評分，自己提出優化建議並執行，重測到過門檻（§4）。不改設計的優化直接做；改外觀或手感的走預覽開關；會改變鎖定事項的轉成選擇題。
17. **交付就是最佳化完成的成品。** 交給需求方時，所有環節都已通過門檻，包括效能，並附自我 QA 報告（優化前後數字、截圖、優化清單）。需要真機、真人或實聽才能驗證的項目照實列為「未驗證」，不用模擬數字冒充。

18. **適合 3D 的遊戲，預設採用「視覺母圖 → Tripo 帶貼圖模型 → 完整可玩場景」。** 這是全專案的預設流程，不是《勇氣超人》專用。只有遊戲類型或核心玩法本身不適合時才例外（例如定案為純 2D 像素遊戲）；在確認期說明理由與替代做法，寫進 `PLAN.md`。不能因為趕工、工具卡住或點數不足，就自行改用平面背景、程序佔位或零散模型冒充整關。

    1. **先做每關視覺母圖。** 先定實際遊戲鏡頭、角色尺度、關卡動線和既有美術參考，再按灰模的取景出完整關卡視覺圖。用母圖鎖定地標、材質、色調與光影；有過場的場景要對齊定案過場的地點與氛圍，不擅自改過場或音效。可先做灰模驗證尺度和路線，但正式 3D 美術不得跳過母圖。
    2. **從母圖用 Tripo 做場景資產，再搭完整地圖。** 按母圖拆出地標、建築和關鍵道具，用 Tripo 生成帶貼圖模型，再依規格減面、整理材質並匯入引擎。把地形、地坪、牆體、入口、高低差、光影及適用的動態環境整合成整關。可以模組化，但單件 GLB、幾件樣品、灰模與概念圖都不是交付。有水流或風的地方要在遊戲中真的動，不用靜圖假裝。
    3. **讓路線和場景一起進遊戲。** 依玩法設計可走的主路、支線／回環與出口，迷宮不是畫在地上的線。拆開美術網格與碰撞，逐關檢查門洞、邊界、落點、遮擋、穿模與不合理重疊；需要指路時，讓提示指向實際可通行的路。保留已定案的控制與平台格式（例如 H5）。
    4. **逐關自檢，再一次交付。** 從真實遊戲入口載入，按實際鏡頭對照母圖，走主路及支線、查材質與動態、測載入及效能，未過門檻先修再測。區分技術可跑、美術驗收和真機實測，不能互相替代。按既有路徑歸檔母圖、提示詞、Tripo 生成與點數紀錄、模型／貼圖、關卡引用及測試結果，更新同一份交接與 `docs/HANDOFF.md`，提供可直接開啟的試玩入口。正式版本仍依本節發布規定。

## 1. 階段性規劃 `NN_game/PLAN.md`

開工後立即撰寫，內容來自已確認的[開工確認單](../.claude/skills/game-workflow/templates/kickoff-brief.md)。在使用者驗收之前，規劃只能補充細節，不可以改變確認單的決定。

| 欄位 | 寫什麼 |
|---|---|
| 鎖定事項 | 從確認單照抄：走向、玩法、平台、呈現方式、風格、參考畫面、範圍、不做什麼；依 §0 第 18 條列明場景流程，不適用時記錄事由和替代做法 |
| 階段表 | 骨架 → 垂直切片 → 量產 → 整合 → 自我 QA 與優化 → 交付總驗收，每階段寫輸出和完成標準 |
| 雙軌工作 | 程式軌（Claude）與美術軌（GPT／Tripo）逐項列出，標明依賴、用途 ID 和佔位方式 |
| 需求單清單 | 預計的 AR 編號、內容、尺寸、交付資料夾、可平行製作的分組 |
| skill 串接 | 每個模塊採用的 skill 與順序（依 §3.2，引擎分支已定） |
| 預算 | 首屏與每關載入上限、模型面數、貼圖尺寸、目標幀率 |
| 品質門檻 | 依確認期選定的等級，從 `self-qa.md` 抄入，並寫明各項怎麼量 |
| 自我 QA 計畫 | 何時開始、三個角度各檢查什麼、需要的量測腳本 |
| 閘門 | 灰模、切片、自我 QA、總驗收的檢查方式 |
| 風險 | 需要付費、金鑰、使用者電腦或無法驗證的項目 |

## 2. A 確認期：唯一需要來回的階段

Claude 以專業遊戲製作人（高級顧問 AI）身分主導。目標是兩輪選擇題內定案，需求方不必寫規格。

1. **收到構想，第一輪提問（方向）。** 依[製作人提問標準](../.claude/skills/game-workflow/templates/producer-questions.md)第一輪，最多 8 題。題目前先附一段「我對這個構想的理解」，3～5 行，讓需求方確認 Claude 沒有聽錯。
2. **依回答做出四樣東西：**
   - **開工確認單**：依[範本](../.claude/skills/game-workflow/templates/kickoff-brief.md)填寫，需求方給的標「設定」，Claude 推想的標「提案」。
   - **參考畫面板**：3～6 款參考遊戲的實際畫面，每張註明學什麼、不學什麼，存到 `NN_game/assets/source/pic/reference/`。
   - **灰模可玩原型**：用程式拼出的佔位畫面，完整走一遍核心迴圈，需求方可以實際操作。
   - **3 張風格示意圖**：由 GPT 依參考畫面製作，例如主選單、戰鬥、首領，只用來鎖定方向。
3. **第二輪提問（確認）。** 針對四樣成果，加上手感、難度、音樂、品質等級、不做什麼，最多 8 題，最後一題是「可以開工了嗎？」。
4. **需求方回「開工」，確認期就結束。** 之後要調整方向，需求方得明確說「改方向」；Claude 會先說明重做的範圍，經同意才動手。

## 3. B 製作期：一口氣完成

### 3.1 雙軌並行

| 順序 | 程式軌（Claude） | 美術軌（GPT／Tripo） |
|---|---|---|
| 1 | 寫 `PLAN.md`；骨架：模組切分、單一版本來源、`?dev=all`、`window.__dev`、載入預算測試、QA 腳本 | 等需求單 |
| 2 | 一次開完所有需求單並登錄，附參考畫面與實機截圖；全部用途 ID 先放佔位圖 | 依需求單平行製作，可任意順序交付 |
| 3 | 系統、關卡、數值、碰撞與導航運算、特效程式 | 繼續交付；Claude 收檔後自動檢查尺寸、透明、命名、接縫 |
| 4 | 垂直切片：先把一關做到最終品質，Claude 自檢後列入總驗收 | 切片用圖優先交付 |
| 5 | 素材到一批接一批，套回實機截圖，對照參考畫面 | 不合規格就開 `_v2`，原因寫進需求單 |
| 6 | 全關回歸：測試、自動進關截圖、載入量、console | — |

切片在製作期內由 Claude 依參考畫面自檢；使用者在總驗收時一起看。

### 3.2 製作模塊與 skill 串接

製作依序分成 14 個模塊。每個模塊照「使用順序」讀 skill，產出「交接物」給下一個模塊。預設引擎是 Three.js（鐵則第 18 條的 3D 流程）；確認期定案為 2D 時，改用「Phaser 分支」欄。skill 都在 `.claude/skills/`；`character-motion-rabbit` 在 cms_system repo。

| # | 模塊 | 使用順序（Three.js 預設） | Phaser 分支 | 交接物 → 下一模塊 |
|---|---|---|---|---|
| ① | 企劃確認 | `game-workflow`（提問與確認單範本）→ `threejs-game-director`（範圍與 skill 路由）→ `web-games`（選引擎與執行環境）→ `level-design`（關卡數與節奏草案） | 同左 | 確認單、`PLAN.md` → ② |
| ② | 參考與風格方向 | `game-art`（風格選擇）→ `create-game-assets`（風格指南、色票、授權紀錄）→ `threejs-gameplay-systems`（灰模可玩原型）→ `camera-systems`（鏡頭與尺度） | `phaser-game-setup-and-config`、`phaser-scenes` 做灰模 | 參考畫面板、風格示意、灰模 → ③④ |
| ③ | 程式骨架 | `web-games` → `threejs-scene-setup`（renderer、迴圈、resize）→ `threejs-gameplay-systems`（架構）→ `game-engine`（迴圈、輸入、碰撞基礎）→ `threejs-qa-release`（QA 腳本與除錯開關）→ `game-workflow`（`?dev=all`、單一版本字串、載入預算測試） | `phaser-game-setup-and-config` → `phaser-scenes` → `phaser-scale-and-responsive` → `phaser-loading-assets` | 可執行骨架、QA 腳本 → ⑤～⑫ |
| ④ | 美術需求單與收檔 | `create-game-assets`（規格、收檔驗收、假透明檢查）→ `game-art`（素材流程）→ `game-workflow`（需求單範本）；像素風加 `pixel-art-sprites`；`sprite-forge` 只用對齊、圖集清單等確定性工具 | 同左 | 需求單、驗收過的素材 → ⑤⑥⑧⑨⑩ |
| ⑤ | 場景（鐵則第 18 條） | `level-design`（主路、支線、出口、防卡死）→ `camera-systems`（取景、灰模）→ `threejs-3d-generator`（Tripo 帶貼圖模型、減面）→ `threejs-gltf-loading`（載入與壓縮解碼）→ `threejs-materials-lighting`（材質、光影）→ `threejs-aaa-graphics-builder`（場景密度與視覺評分）→ `performance-optimization`（instancing、繪製次數） | `phaser-tilemaps` → `phaser-cameras` | 每關母圖、模型、`scene.json`、可走地圖 → ⑦ |
| ⑥ | 角色與動作 | `create-game-assets`（設定圖規格）→ `threejs-3d-generator`（Tripo 建模、綁骨、套動作）→ `threejs-gltf-loading`（AnimationMixer、骨架複製）→ `game-feel`（擠壓伸展、受擊反應）；2D 連續動畫改用 `character-motion-rabbit` | `phaser-animations` → `phaser-sprites-and-images` | 綁骨模型、動作清單 → ⑦⑧ |
| ⑦ | 戰鬥、數值與進度 | `threejs-gameplay-systems`（核心迴圈、實體、碰撞、計分、目標）→ `game-engine`（碰撞判定）→ `level-design`（遭遇戰配置與難度節奏）→ `camera-systems`（戰鬥跟拍） | `phaser-physics-arcade`／`phaser-physics-matter` → `phaser-input-keyboard-mouse-touch` → `phaser-data-manager` → `phaser-events-system` → `phaser-time-and-timers` | 可玩戰鬥與進度 → ⑧⑨ |
| ⑧ | 遊戲特效 | `threejs-aaa-vfx-builder`（招式、命中、預警、爆炸、拖尾）→ `game-feel`（震動、命中停頓、擊退）→ `threejs-materials-lighting`（發光與 HDR）→ `performance-optimization`（粒子池化與預算） | `phaser-particles` → `phaser-filters-and-postfx` → `phaser-tweens` → `phaser-cameras` | 特效清單與接入的特效 → ⑨⑫ |
| ⑨ | 過場與劇情 | `game-art`（分鏡風格）→ `create-game-assets`（分鏡圖需求）→ `camera-systems`（鏡頭運動）→ `threejs-game-ui-designer`（對話框與字卡） | `phaser-cameras` → `phaser-tweens` → `phaser-text-and-bitmaptext` | 過場與對話 → ⑩ |
| ⑩ | 介面、HUD 與多語 | `threejs-game-ui-designer`（HUD、選單、觸控、文字適配、安全區）→ `game-art`（介面美術）→ `design:ux-copy`（按鈕與提示文案）→ `design:accessibility-review`（觸控區、對比、鍵盤） | `phaser-text-and-bitmaptext` → `phaser-scale-and-responsive` → `phaser-input-keyboard-mouse-touch` | 完整介面 → ⑪⑫ |
| ⑪ | 音訊 | `threejs-audio-generator`（音效、音樂、配音清單與 Web Audio 接入）→ `web-games`（自動播放解鎖） | `phaser-audio-and-sound` | 音訊與對應表 → ⑫ |
| ⑫ | 效能與載入 | `performance-optimization`（量測、找瓶頸）→ `threejs-debug-profiler`（繪製次數、貼圖、記憶體、檔案大小）→ `threejs-gltf-loading`（壓縮格式）→ `web-games`（WebGPU、最佳化） | `phaser-loading-assets` → `phaser-render-textures` | 量測數字、優化紀錄 → ⑬ |
| ⑬ | 自我 QA 與優化 | `threejs-qa-release`（自動試玩、畫布量測、視覺回歸）→ `threejs-aaa-graphics-builder`（視覺評分表）→ `threejs-debug-profiler` → `game-feel`（打擊感檢查）→ `design:design-critique` → `design:accessibility-review` → `game-workflow`（`self-qa.md`） | 同左（視覺評分改用 2D 對應類別） | 自我 QA 報告 → ⑭ |
| ⑭ | 交付、發布與交接 | `threejs-qa-release`（發布檢查、路徑、除錯開關關閉）→ `game-workflow`（總預覽、推上正式版、Pages 部署、交接） | 同左 | 正式版與交接文件 |

使用限制：
- `threejs-3d-generator`、`threejs-image-generator`、`threejs-audio-generator`、`sprite-forge` 的生成功能需要金鑰。目前 Tripo API 餘額為 0，沒有 Gemini、ElevenLabs、fal 金鑰。在取得前只借用這些 skill 的規格、prompt 結構和接入方法；2D 美術照分工交給 GPT，Tripo 點數不足時依 §3.5 停下來詢問。
- 其他 Phaser skill（`phaser-actions-and-utilities`、`phaser-curves-and-paths`、`phaser-geometry-and-math`、`phaser-graphics-and-shapes`、`phaser-groups-and-containers`、`phaser-game-object-components`）在 Phaser 分支依需要取用；`phaser-v3-to-v4-migration`、`phaser-v4-new-features` 只在升級版本時使用。
- skill 與 AGENTS.md 衝突時以 AGENTS.md 為準，例如 `sprite-forge` 的影片轉圖集不得採用。

### 3.3 參考遊戲畫面的用法

- 每張需求單都要附參考畫面，並寫明「學什麼、不學什麼」。
- 場景與構圖需求附實機截圖或灰模截圖，讓 GPT 直接在上面疊畫（[疊畫流程](references/2026-12-08-ai-3d-scene-pipelines.md)）。
- Claude 接入後，用與參考畫面相同的鏡頭和尺寸拍一張對照圖，用來自檢。

### 3.4 借鏡的製作做法

參考 [Ossuary 學習筆記](references/2026-12-09-claude-fal-tripo-pipeline.md)，只採用與本流程相容的部分；分工與門檻仍以本文件為準。

- **生成紀錄寫成清單。** 3D、音效等生成工作，把 prompt、設定、點數和產出檔名記在 `NN_game/assets/records/` 的生成清單，可重跑、可追溯。2D 美術仍走需求單，交給 GPT。
- **3D 模型上線前一律減面。** 先依素材規格減面、壓縮，再用 `validate-glb.mjs` 驗收；不把原始生成網格直接放進遊戲。
- **動作接入固定修正根骨位移。** 套用 Tripo 或重定向的動作後，減去根骨的平均水平位移，確認角色不會跑離自己的位置，再檢查腳底滑動。
- **沒有肢體的敵人不綁骨。** 水母、心臟、浮游物這類生物，用 shader 或頂點動畫做動態，省下綁骨與動作成本。
- **每區先有一張概念畫。** 環境概念畫先於模型和地圖製作，用來鎖定該區的氛圍和色調。

### 3.5 製作期只在這些情況停下來問

1. 確認單上的決定之間互相衝突，或實際做不出來。
2. 需要付費、儲值或新的 API 金鑰。
3. 需要使用者電腦上的工具或登入工作階段。
4. 會改變正式預設畫面，或要發布未驗收的新設計。
5. 要刪除使用者的定案素材，或要替換已驗收的素材。
6. GPT 交付的圖與需求單不符，而且 `_v2` 重做仍然不符。
7. 預算達不到（例如載入量超過上限 30% 以上），需要取捨內容。

其他事項都由 Claude 依規劃決定，把決定和理由寫進交接，繼續做下去。

### 3.6 中央與部門代理

使用者 2026-12-10 指示：每個模塊做成一個代理（部門），各自有自檢與 QA 能力；中央是思考核心，盡量把工作分派出去，並把關所有機制是否全數通過。製作期依本節分派代理，不需另外徵詢。

**分工**

| 角色 | 由誰擔任 | 負責 |
|---|---|---|
| 中央（思考核心） | 主對話的 Claude | ① 企劃確認（唯一對使用者提問）、拆工作與分派、整合與 commit、執行總閘門、⑬ 優化決策、⑭ 交付發布與交接 |
| 製作部門 | `.claude/agents/` 的 11 個代理：`game-style`②、`game-engineering`③、`game-art-intake`④、`game-scene`⑤、`game-character`⑥、`game-combat`⑦、`game-vfx`⑧、`game-cinematic`⑨、`game-ui`⑩、`game-audio`⑪、`game-performance`⑫ | 依 §3.2 的 skill 串接製作自己的模塊，自檢後以固定格式回報 |
| 品質複核部 | `game-qa`（唯讀） | 獨立複核各部門的證據與實際畫面，回報阻擋項與優化建議 |

**中央的工作循環**
1. **拆單**：依 `PLAN.md` 的依賴關係，把工作拆成任務單。每張任務單寫明：任務、輸入檔、鎖定事項、品質門檻、完成條件、負責路徑。
2. **分派**：沒有依賴關係的部門同時分派；同時改動檔案的部門用 worktree 隔離，回報後由中央合併。中央盡量不親自做部門的工作。
3. **收件**：部門回報 PASS 後，中央檢查修改是否只在該部門的負責路徑內，再整合進分支。
4. **三層把關**：
   - 部門自檢：各部門依自己的自檢清單檢查，並執行 `node tools/gate/gate.mjs --game <NN_game> --module <編號>`。
   - 獨立複核：`game-qa` 重拍畫面、重跑證據，部門自稱的 PASS 必須能重現。
   - 總閘門：中央執行 `node tools/gate/gate.mjs --game <NN_game>`。
5. **退回**：FAIL 或阻擋項退回原部門，附證據；同一問題最多三輪，仍未過就寫進交付報告。
6. **判定全數通過**：同時滿足以下三點，才進入 ⑭ 交付：
   - 總閘門每個模塊都是 PASS，沒有 FAIL，也沒有 NO-CHECK。
   - `game-qa` 沒有阻擋項。
   - 需要真機、真人或實聽的項目，都已標為「未驗證」並告知使用者。

**總閘門登錄**：每款遊戲在 `NN_game/tools/gate.json` 依模塊編號登錄自動檢查。沒有任何檢查的模塊顯示 NO-CHECK，不算通過；部門新增測試時，要登錄到自己的模塊。

**成本**：多個代理會增加 token 用量。中央一次分派一整批，不為小修單獨開代理；小於一個任務單的修改由中央直接處理。

### 3.7 對外需求、收件與歸檔（各部門）

使用者 2026-12-10 指示：每個代理用各自的方式向外發需求、收回成果並歸檔；需要儲值時向中央申請，中央再請使用者同意。

**流程**
1. **發需求**：部門依自己的通道寫需求單（下表）。需求單編號由中央在任務單預先分配，避免同時分派時撞號；需求清單（`docs/art-requests/README.md`）由中央整合時登錄。
2. **等待期間不停工**：外部交付是非同步的，部門先用固定用途 ID 加佔位物繼續做，回報時把狀態寫成「等待外部交付」。中央追蹤所有未收件的需求。
3. **收件**：使用者通知已交付，或中央檢查到 repo 有新檔時，中央再分派該部門收件。部門依需求單逐項檢查，結果寫進需求單的交付紀錄。狀態依序為：待製作 → 已交付待檢查 → 檢查完成待驗收 → 已驗收或退回重做。不符就開 `_v2` 重做，不自行修圖頂替。
4. **歸檔**：原稿與提示詞放 `source/`，遊戲載入的壓縮版放 `runtime/`，生成紀錄（prompt、設定、點數、產出檔名）與素材索引放 `assets/records/`。未採用但有價值的放 `_alternate/`。不覆蓋舊檔；歸檔時同步更新素材索引與交接文件。

**各部門的對外通道**

| 部門 | 向誰發需求 | 需求單 | 歸檔位置（`NN_game/assets/` 下） |
|---|---|---|---|
| ② 風格方向 | GPT：風格示意圖 | `docs/art-requests/` | `source/pic/reference/` |
| ③ 程式骨架 | 外部套件：由中央決定 | 任務回報 | `vendor/`（附授權） |
| ④ 美術收發 | 維護需求單範本與收檔規格；負責其他部門以外的通用 2D 美術（品牌、Logo） | `docs/art-requests/` | `source/pic/branding/` 等，並更新 `records/` 素材索引 |
| ⑤ 場景 | GPT：每關母圖；Tripo：場景模型（GPT 網頁操作，或在儲值後由 API 生成） | `docs/art-requests/` | 母圖 `source/pic/scene/map_<關卡>/`；模型與 `scene.json` 放 `runtime/stage-art/`；Tripo 紀錄放 `records/` |
| ⑥ 角色動作 | GPT：角色設定圖；Tripo：建模、綁骨、動作 | `docs/art-requests/` | 設定圖 `source/pic/sheet/`、`source/pic/concept/`；模型放 `runtime/` 模型資料夾；Tripo 紀錄放 `records/` |
| ⑦ 戰鬥數值 | 無外部素材；玩法與數值的決定交回中央 | 任務回報 | 數值表放 `records/` |
| ⑧ 遊戲特效 | GPT：特效圖集與參考 | `docs/art-requests/` | `source/pic/fx/`；特效清單放 `records/` |
| ⑨ 過場劇情 | GPT：分鏡與插畫；文案三語交中央確認 | `docs/art-requests/` | `source/pic/cinematics/` |
| ⑩ 介面多語 | GPT：介面美術、圖示、字藝；文案交中央確認 | `docs/art-requests/` | `source/pic/ui/`、`source/pic/icons/`、`source/pic/titles/` |
| ⑪ 音訊 | 使用者：音樂、配音與授權；音效 API（需儲值） | `docs/art-requests/`（標明需求對象為使用者） | 母帶與授權 `source/music/`、`source/sfx/`；音訊對應表 `audio-catalog.json` |
| ⑫ 效能載入 | 真機量測：經中央請使用者錄影 | 任務回報 | 量測紀錄寫進交接 |
| ⑬ 品質複核 | 真人試玩、真機、實聽：經中央請使用者 | 任務回報 | QA 報告寫進交接 |

**付費與儲值**
- 部門需要付費額度時（Tripo、fal、ElevenLabs 等），向中央申請，寫明用途、數量、單價、估算總額，以及不付費的替代做法。
- 中央彙整後請使用者同意；使用者同意前，任何部門都不得使用付費額度。
- 同意後依核准金額執行，實際花費與剩餘額度寫進 `records/` 的生成紀錄；超出核准金額要重新申請。
- 未獲同意的項目照 §3.5 處理：停下該項，不改用平面圖或佔位物冒充完成。

## 4. C 自我 QA 與優化期

全部內容接入、全關可玩之後，交付之前執行。依[品質門檻與自我 QA](../.claude/skills/game-workflow/templates/self-qa.md)。

1. **三個角度重新玩一遍**：
   - 玩家：用真實輸入從首頁玩到首領，記下卡關、看不懂和無聊的地方。
   - 美術總監：用實際遊玩截圖給視覺評分 10 類打分，檢查一致性、文字、裁切和手機辨識度。
   - 技術總監：量載入、渲染、長任務、記憶體、console，檢查程式結構。
2. **逐項量測評分**：每項附證據，沒有證據就是 0 分或「未驗證」。
3. **自己提出優化建議並執行**：
   - A 類，不改設計（效能、bug、文字、載入、一致性）：直接做。
   - B 類，改外觀或手感、但在鎖定範圍內：走預覽開關做，交付時附對照。
   - C 類，會改變鎖定事項：轉成選擇題，交付時一起問。
4. **重測**：用同樣的條件再量一次，記錄前後數字。最多三輪；全部過門檻才進入交付。
5. **建議的 skill**：`threejs-qa-release`（自動試玩、畫布量測）、`threejs-debug-profiler`、`performance-optimization`、`threejs-aaa-graphics-builder` 的視覺評分表、`game-feel`、`design:accessibility-review`、`design:design-critique`。

## 5. D 交付與總驗收

1. Claude 把全部成果集中成一份總預覽：每關、每個角色、每張美術各一張實機截圖，標明用途、語系、寬度和「待驗收」。在對話中逐張展示，不建候選網頁。
2. 附上自我 QA 報告：門檻對照、優化前後數字、優化清單、視覺評分、未驗證項目（真機、真人、實聽），以及 C 類待決定的選擇題。
3. 使用者開一張退回清單；Claude 一輪修完，再交一次對照圖（修改前｜修改後）。
4. 使用者認可後轉為正式預設，推上預設分支並確認 Pages 部署 success。
5. 收尾：寫收尾總結，把新教訓補進 §0 鐵則、測試或腳本，不只寫「以後注意」。

## 6. 閘門規則

1. **確認期閘門**：沒有使用者的「開工」，不開需求單、不寫正式程式。
2. **自我 QA 閘門**：沒過品質門檻、沒有自我 QA 報告，不交付給需求方。
3. **灰模閘門**：新地圖或大幅重構，先用實際遊戲鏡頭套地面網格、角色與建物灰模，鎖定投影、尺度、落地點及前景遮擋。門洞、路口及高物件前後都要能走、能看；沒過就改輪廓或構圖。[勇氣超人檢查方法](references/2026-12-04-brave-guy-seamless-stage-maps.md#開畫前鎖定鏡頭與透視)
4. **預覽開關**：新設計一律用網址參數（例如 `?scene=xxx`）或旗標切換，預設畫面不變；使用者認可後才轉為預設。
5. **證據分級**：評分只採計看過或量過的證據；桌面模擬不能抵銷真機缺口。

## 7. 評測用「功能全開」模式（每款遊戲必備）

- **入口**：網址參數（例如 `?dev=all`），只在帶參數時生效，不寫入正式存檔、不計入紀錄或排行。
- **內容**：所有關卡可選、所有招式／變身／可玩角色解鎖、計量條可一鍵填滿、可跳過開場與過場、可直接跳到首領、可指定難度與畫質。
- **可測性**：同時提供給自動 QA 腳本呼叫的穩定入口（例如 `window.__dev`），測試不需注入或修改遊戲程式。
- **隔離**：正式入口不帶參數時完全看不到；新增功能時同步加進全開模式，否則該功能視為未完成。
- **實例**：勇氣超人 `play.html?dev=all` 與 `window.__dev`；自動 QA `02_brave_guy/tools/qa/smoke.mjs`。

## 8. 自動化、預算與交接

| 項目 | 規則 |
|---|---|
| 版本字串 | 同一模組只能有一種 `?v=`，由單一來源產生（勇氣超人：`tools/module-version.test.mjs`） |
| 載入預算 | 首屏與每關載入量設上限，超過就讓測試失敗 |
| 素材規格 | GLB 面數、方向、尺寸、貼圖大小由腳本驗收（`02_brave_guy/tools/qa/validate-glb.mjs`） |
| 視覺抽樣 | 固定寬度（320／390 直式、844×390 橫式）× 三語截圖 |
| 效能 | 同裝置、同設定、同路徑量測；軟體 WebGL 的幀時間不能當效能證據 |
| 交接 | 一個功能一份 `docs/handoffs/` 文件持續更新；每個「已完成」附 commit；只在分支上的寫明「未上正式」 |
| 對照圖 | 存 session 暫存區，不進 repo |
| 成本 | 開工先讀本文件與 skill；截圖只在閘門與驗收時拍；回報只寫結果、證據和需要使用者決定的事 |

## 9. 量測

每款遊戲收尾時記錄：各階段耗時、確認期提問輪數與題數、自我 QA 輪數與優化項數、製作期停下來詢問的次數、退回次數、晚期才發現的缺陷數。勇氣超人的基準：178 份交接、至少 21 份更正或重做、場景方向約 6 次轉向、音樂 3 次改風格。
