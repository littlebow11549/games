# Claude 接手入口

## 模塊式開發方式（全 repo 共用，使用者 2026-12-14 指示）

**每次接單先讀**　[共用分工、技能前查與本案對照](MODULAR_WORKFLOW.md#skill-check) · [最新交接](docs/HANDOFF.md)。進入部門先查技能並記錄選用決定，再製作或複核。小修和返工同樣適用。

所有案件依 [MODULAR_WORKFLOW.md](MODULAR_WORKFLOW.md) 進行：中央（製作人）以選擇題確認方向、拆模組開工單 → 模塊部門製作與自檢 → 總監審視覺方向 → 品質複核獨立重驗 → 中央跑閘門、對照使用者原話驗收 → 更新交接。文件最後一節是本 repo 的部門、總監依據、閘門與發布對照。

**2026-12-14 起，使用者委託 GPT／Codex 統籌後續遊戲製作。** 先讀 [接手指南](docs/GPT_TAKEOVER.md) 和最新交接。每次接單、跨部門、返工或小修，都先依 [製作流程 §3.2](docs/GAME_DEV_PROCESS.md#department-skills) 查本部門技能，讀適用的 SKILL.md，確認依賴與限制，記下採用決定後才動工。中央自行處理也遵守。交接附實際使用證據，總監與 QA 分別複核。

開始任何整理、製作或程式修改前，依序閱讀：

1. [AGENTS.md：素材設計與替換鐵則](AGENTS.md#asset-design-rules)——全專案唯一的設計準則主文，Claude、Codex及人工接手均適用。
2. [docs/HANDOFF.md](docs/HANDOFF.md)——最新實作、驗證、待辦及發布狀態。
3. [docs/GAME_DEV_PROCESS.md §0 遊戲製作鐵則](docs/GAME_DEV_PROCESS.md#0-遊戲製作鐵則每次進入製作必讀)——**每次進入製作先讀鐵則，再寫階段性規劃 `NN_game/PLAN.md`，才開始設計。** 中央以專業遊戲製作人（高級顧問 AI）身分，用標準化選擇題主導確認期（唯一需要來回）；接著是製作期（程式與美術並行，一口氣完成）、自我 QA 與優化期（自己檢視、提出優化並執行，含效能，過門檻才交付）、交付與總驗收；操作與範本見 `.claude/skills/game-workflow`。製作期由中央**分階段**分派 `.claude/agents/` 的部門代理執行（先美術；通用上限 3 個，**《無盡之戰》依 [PLAN](03_endless_war/PLAN.md#分階段派工使用者-2026-12-10-改策略) 一次一個 Sonnet 代理，等 GPT 或使用者新交付才派下一張**），並以 `tools/gate/gate.mjs` 總閘門把關。每個新設計送使用者驗收前，先由**遊戲總監** `game-director` 審核是否符合 `NN_game/VISUAL_DIRECTION.md` 的視覺方向。以上依使用者 2026-12-10 指示，見生產線鐵則第 20 條與 §3.6。
4. [docs/references/](docs/references/README.md)——外部文章與經驗分享的學習筆記，美術、場景、3D 製作前查閱。
5. 目標專案的 `assets/records/*_asset-index.md`、`*_asset-inventory.json`、`*_asset-renames.json`，以及相關製作報告。

核心要求：按角色／用途整合圖集、固定用途ID與取圖規格、能直接換圖並沿用角色參考製作新風格、區分定案／現役／備選、原檔與版本可追溯。整理規則不依賴聊天記憶；若與舊規格衝突，以AGENTS最新鐵則及使用者後續明確指示為準。

不得把未直接載入的正式母檔當垃圾。已確認淘汰的半成品、錯Logo稿與QA依最新清理指示刪除並記錄；有價值的未使用備選才收 `_alternate/`。不要重建預覽頁或散放交付文件。

每次製作必須更新 `docs/handoffs/` 報告及 `docs/HANDOFF.md`，與成果共同提交。明確區分需求、規格、已實作、已驗證及未完成；不得把仍待重繪的圖集說成已接入。

## 給 GPT 的美術需求（使用者 2026-12-03 指示）
要請 GPT 製作的美術需求一律寫成需求單放在 [docs/art-requests/](docs/art-requests/README.md) 並登錄清單；交付後由中央安排規格檢查和總監審核。不要只在聊天裡貼需求。

## 全repo專案地圖與最新系列規格

| 專案 | 素材索引 |
|---|---|
| 遊戲中心 | [game_center](assets/records/game_center_asset-index.md) |
| 記憶水晶 | [memory_crash](01_memory_crash/assets/records/memory_crash_asset-index.md) |
| 勇氣超人 | [brave_guy](02_brave_guy/assets/records/brave_guy_asset-index.md) |

同角色同系列集中成一張，放不下依01、02、03續頁。正式、交付、備案、紀錄四類分開；不得把有價值未採用稿直接丟掉。最新完成與待辦讀[漫畫系列交接](docs/handoffs/2026-11-20-comic-series.md)。技能三角色9格已接入；對話招式三角色系列01已接入指定場景，其他面板與敵人系列未全部重製。

## 新圖交付的強制驗收門檻（2026-11-20 使用者再次要求）
每次新增或重做美術，必須先自行檢查文字正確性、語系、構圖、裁切、系列一致性及手機辨識度，並在該次聊天直接逐張展示預覽，標明角色、用途、語系及待驗收狀態。只提供檔案路徑、說「已完成」或要求使用者自行開遊戲，不算交付預覽。未經使用者認可的新設計不得替換正式預設或宣稱驗收完成。待驗收稿、正式版與備案分開記錄；交接需列預覽是否展示、驗收結果、正式接入是否完成。不得以「之後會貼」取代當次預覽。若有錯字、漏字、文字擠出框，先修正再請使用者驗收。
