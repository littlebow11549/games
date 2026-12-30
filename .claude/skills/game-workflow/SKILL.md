---
name: game-workflow
description: 在本 games repo 製作、修改、評測或驗收任何遊戲（勇氣超人 02_brave_guy、記憶水晶 01_memory_crash、新遊戲）時使用。涵蓋生產線站點與閘門、功能全開評測模式、本機啟動與 Playwright 進關／截圖／量測方法、版本字串規則、預覽開關、批次驗收與交接。Triggers include：'做遊戲', '新遊戲', '遊戲構想', '製作人', '自我QA', '優化', '開工', '一口氣做完', '階段性規劃', '確認單', '鐵則', '評測', '驗收', '截圖對照', '進關測試', '效能量測', '載入量', '垂直切片', '功能全開', '預覽開關', '?scene=', '上正式', '交接', 'game pipeline', 'playtest', 'QA'.
---

# Game workflow（games repo）

**開新任務第一步：先讀共用技能庫（2026-12-24 使用者指示）**　技能與學習筆記集中在 [skill-library](https://github.com/littlebow11549/skill-library)。每個新任務動手前，先讀它的[守則](https://github.com/littlebow11549/skill-library/blob/main/README.md)與[本專案查表](https://github.com/littlebow11549/skill-library/blob/main/projects/games.md)，選出這次要調用的技能。新設計（角色、場景、特效、介面、關卡、過場、音效、改版）填「設計調用紀錄」，寫明採用、不用的原因與驗證方式，沒有紀錄不得開始製作，總監與 QA 收件時退回；其他任務寫一行查詢結果。新學到的方法、筆記與技能，同一輪歸檔到技能庫，不留在本 repo；逐作採用紀錄、收件原件與遊戲進度仍留在本 repo 的 `game-library/` 與交接。本機沒有時執行 `git clone --depth 1 https://github.com/littlebow11549/skill-library ../skill-library`，已有就先 `git -C ../skill-library pull --ff-only`；讀不到就在紀錄寫明。技能庫不改變本 repo 的規則、鎖定規格與發布授權。

**LIB-01 永久共用遊戲技能庫鐵則（全遊戲、新作、新對話及所有部門）**　查完共用技能庫，再讀本 repo 的 [遊戲收件庫](../../../game-library/README.md) 與 [查閱及歸檔流程](../../../.claude/skills/game-library/SKILL.md)，以遊戲及任務關鍵字執行 `python3 game-library/library.py find "關鍵字"`，再按部門查閱適用原件。每次收到範例、圖片、影片、連結、GitHub 技能或可重用做法，當次就歸檔：做法、筆記與技能進[共用技能庫](https://github.com/littlebow11549/skill-library)並推送，原件封存與逐作採用紀錄留在 `game-library/`，索引、驗證後同步至 littlebow11549/games 預設分支，交接寫明已採用項目、遠端提交與缺件。保留舊版本與來源，禁止在公開倉庫放入私人資料、密鑰或無權公開的檔案。取不到原件須記錄缺口與已知設計重點，不可把摘要當成原檔。

**[LIB-02～10 技能採用鐵則](../../../game-library/ADOPTION.md)**　所有遊戲開工、接手或返工，先查[逐作紀錄](../../../game-library/USAGE.md)與核准範例。適用時主動採用，不等玩家提醒。工單記錄用途或未用原因，新收件逐作評估，交接更新缺口及證據。發版前複驗，未驗不得宣稱已套用。

**順序固定：① 讀 `docs/GAME_DEV_PROCESS.md` §0 遊戲製作鐵則 → ② 寫階段性規劃 `NN_game/PLAN.md` → ③ 才開始設計。** 再讀根目錄 `CLAUDE.md` 指定的 AGENTS／HANDOFF。本檔只寫「怎麼做」。

## 0. 一次下令模式（新遊戲或大改版）

**開局先調用[新遊戲工具箱](https://github.com/littlebow11549/skill-library/blob/main/skills/game-toolbox/SKILL.md)（鐵則第 22 條）**：寫一頁簡報，在 `PLAN.md` 填「工具箱選用」表，通過 `node tools/gate/toolbox-check.mjs --game NN_game` 才開始設計。

1. **確認期（以專業遊戲製作人、高級顧問 AI 身分主導）**：收到構想後，先寫 3～5 行「我的理解」，再依 `templates/producer-questions.md` 問第一輪選擇題（最多 8 題，建議選項放第一個，可用 AskUserQuestion，每次 4 題）。依回答交出確認單（`templates/kickoff-brief.md`）、參考畫面板（3～6 款參考遊戲截圖）、灰模可玩原型、3 張風格示意圖（開需求單請 GPT 畫），再問第二輪（含品質等級，最後一題問「開工？」）。只在這裡來回。
2. **使用者回覆「開工」後**：寫 `NN_game/PLAN.md`，接著一次開完全部需求單（`templates/art-request.md`，登錄到 `docs/art-requests/README.md`），每張都附參考畫面和實機或灰模截圖。關卡母圖需求單例外：要等場景部的副本規劃通過 `tools/gate/dungeon-check.mjs`（鐵則第 19 條），附平面圖、設計說明與房間清單才開。
3. **雙軌並行**：程式軌先做骨架（模組切分、單一 `?v=` 來源、`?dev=all`、載入預算測試、QA 腳本），再給全部用途 ID 放佔位圖，GPT 交付後直接換檔。場景依鐵則第 18、19 條：每關先好好設計（Hollowcore 水準的副本深度：設計說明、依主題定目標與結構、相鄰關卡結構不同；範例圖不照抄），通過 `dungeon-check` 並經中央審過 → 視覺母圖 → Tripo 帶貼圖模型 → 完整可玩地圖 → 逐關自檢；Tripo 相關工作一律交給美術部門 GPT 執行；點數不足屬於「需要付費」，經中央請使用者同意，不改用平面背景或佔位。每個模塊先照生產線 §3.2 的 14 個模塊 skill 串接順序讀 skill。
4. **中央分階段分派**：主對話是中央，依生產線 §3.6 分階段把任務單分派給 `.claude/agents/` 的部門代理：先美術定調，再規劃與需求單，再骨架與切片，再量產。同時執行的代理最多 3 個。每個新設計都先經 `game-director` 審核視覺方向（鐵則第 20 條），通過後才送使用者驗收。`game-qa` 做唯讀複核，最後執行 `node tools/gate/gate.mjs --game <NN_game>`，每個模塊都是 PASS 才交付。
4b. **不中斷**：只有生產線 §3.5 列出的七種情況才停下來問，其他自行決定並寫進交接。
5. **自我 QA 與優化**：全關可玩後，依 `templates/self-qa.md` 從玩家、美術總監、技術總監三個角度重玩，逐項量測評分，自己提出優化：A 類（不改設計）直接做，B 類走預覽開關，C 類轉成選擇題；重測到過門檻，最多三輪。
6. **交付與總驗收**：附自我 QA 報告，在對話中逐張展示總預覽；使用者開一張退回清單，一輪修完，認可後才轉正式預設。

## 1. 開工檢查（每次）

每次進入部門（含中央直做、小修、返工、複核）先查 [製作流程 §3.2](../../../docs/GAME_DEV_PROCESS.md#department-skills)。中央規劃用 `node tools/gate/department-skills.mjs 01`，交付用 `node tools/gate/department-skills.mjs 14`，各部門換成自己的名稱。先讀適用技能、確認依賴和限制、記下採用決定，再開始工作。交件核對實際使用證據。

1. 回報第一段寫明「已讀鐵則」和規劃文件路徑；沒有規劃就不設計。
2. `git status`、目前分支、`git fetch origin <預設分支>`；預設分支即 Pages 發布來源（目前 `claude/fervent-ride-4h0vjm`，以 `gh api repos/littlebow11549/games --jq .default_branch` 確認）。
3. 判斷本次工作在哪一階段；未過前一道閘門（確認期、灰模、切片）就不做下一階段。
4. 新設計一律走預覽開關，不改預設畫面。

## 2. 本機啟動與瀏覽器測試

任何遊戲首次可玩、改畫面或調動態時，依 [VIS-01](../../../tools/scene-review/SKILL.md) 建立代表場景。從根目錄執行 `python tools/scene-review/review.py --game 04 --out /tmp/review-04`，換成對應編號。新作先用 `--game custom` 指定遊戲就緒條件。修改前後用相同入口與視窗比對，僅使用狀態取樣時註明時間差。

- 伺服器：在遊戲資料夾執行 `python3 -m http.server 8765`（以背景工作執行並給長 timeout）；用完停掉。
- 瀏覽器：Playwright 已預裝，`require('playwright')`，`chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})`；以 `NODE_PATH=$(npm root -g) node script.js` 執行，腳本放 session 暫存區。
- 軟體 WebGL 的幀時間**不是**效能證據；只用來看畫面、載入量、錯誤。效能以真機為準。
- 網路模擬：CDP `Network.emulateNetworkConditions`（例如 10 Mbps、70 ms），回報時註明模擬條件。
- 載入量：`requestfinished` + `request.sizes().responseBodySize`（不要用 `response.body()`，快取命中會重複計算）。
- 截圖：給使用者看的用 `deviceScaleFactor:2`；自己檢查用 1。固定寬度：390×844 直式（主要體驗）、844×390 橫式、320 寬抽樣。

### 勇氣超人（02_brave_guy）評測模式與自動 QA

- **自動 QA（優先使用）**：`node 02_brave_guy/tools/qa/smoke.mjs [--stages 1-0,3-2,4-1] [--views 390x844,844x390] [--character brave|angel|nightmare] [--query "&scene=claude"] [--out <dir>]`。自帶靜態伺服器，不需另開；逐組進關、打 6 秒、截圖，檢查 console 錯誤與同模組重複版本，輸出 `report.json`，有問題時結束碼 1。截圖預設寫到系統暫存資料夾，不進 repo。
- **功能全開**：`play.html?dev=all`。所有關卡、招式、可玩角色開放；使用獨立存檔 `braveguy.save.dev`，不動正式進度，不計入紀錄；畫面底部顯示「評測模式」；「跳到魔王」按鈕常駐。
- **`window.__dev`（僅評測模式）**：`stages()`、`start(id, character)`、`skipDialog()`、`fill()`（勇氣與罪惡感填滿，可立即變身／爆氣）、`ambush()`（立刻叫出俊熊，僅限有俊熊的關卡如 1-1）、`jumpToBoss()`、`hero()`（螢幕座標、血量、型態）、`state()`（階段、關卡、場上怪數 `enemies`、已進入戰鬥 `fighting`、遊戲時間 `time`、對話中）。
- 手機／平板橫拿時，選單、劇情對話、過場會被直式閘門攔住（Codex `orientation-gate.js`），只有戰鬥可橫式；腳本要先以直式進關、過完對話再 `setViewportSize` 轉橫式（`smoke.mjs` 已如此處理）。
- 軟體 WebGL 下遊戲時間約為實際時間的 1/3，怪物出場與動畫都會變慢；判斷時看 `state().time`，不要以實際秒數推論。
- 操作鍵：WASD 移動、J 普攻、Q/E/R 小招、F 大招、Space 變身／爆氣、Shift 閃避。
- 預覽開關：`?scene=claude`（1-0 實驗場景），可與 `?dev=all` 同時使用。

## 2b. 素材驗收（3D 模型）

- `node 02_brave_guy/tools/qa/validate-glb.mjs <檔案或資料夾> --max-tris 3000 --size 寬x高x深 [--tolerance 0.25] [--max-texture 1024] [--static|--rigged]`
- 檢查面數、材質數、貼圖尺寸、底部是否在地面、原點是否置中、實際尺寸（公尺）與骨架有無；不合格結束碼 1。規格依 `02_brave_guy/assets/records/brave_guy_record03_models_3d.md`（主角／守關者 ≤15,000 面、小怪 ≤3,000、道具 ≤1,500、貼圖 1024）。
- 已知：現役 `BraveGuy_Toon_Actions_Runtime.glb` 為 19,128 面、4096 貼圖，超出規格，是首關載入量的主要來源；替換需使用者同意。

## 3. 程式規則

- **版本字串**：同一模組只能有一種 `?v=`；改了被引用的檔案，就沿引用鏈往上更新版本（直到 `play.html`、`index.html`）。勇氣超人有 `tools/module-version.test.mjs` 把關。
- 測試：`node --test 02_brave_guy/tools/*.test.mjs`；修 bug 就補測試。
- 新模組若只在網頁載入，至少補一個 Node 能 import 的載入測試，避免語法錯誤讓遊戲無法啟動。
- 減少動態偏好（`prefers-reduced-motion`）要處理；閃爍類效果每秒不超過 3 次。

## 4. 驗收與回報

- 每批改動做一張對照圖（修改前｜修改後），標明關卡、用途、語系、寬度、「待驗收」，用 SendUserFile 給使用者；不建候選網頁。
- 自評與使用者驗收分開寫；未經使用者認可的新設計不得成為預設。
- 交接：每項功能一份 `docs/handoffs/` 文件持續更新；`docs/HANDOFF.md` 加一行連結。
- 上正式：確認預設分支是本分支祖先後快轉推送 `git push origin HEAD:<預設分支>`；再查 `actions/runs` 最新一筆 `pages build and deployment` 為 success。容器連不到 github.io，回報寫「部署 success，線上畫面未親眼確認」。

## 5. 省 token

- 先用本檔的既有入口，不重新摸索。
- 截圖、量測只在閘門與驗收時做；同一結果不重跑。
- 大檔案用 grep／局部讀取；回報只寫結果、證據、待決事項。
