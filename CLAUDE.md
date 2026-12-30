# Claude 接手入口

**開新任務第一步：先讀共用技能庫（2026-12-24 使用者指示）**　技能與學習筆記集中在 [skill-library](https://github.com/littlebow11549/skill-library)。每個新任務動手前，先讀它的[守則](https://github.com/littlebow11549/skill-library/blob/main/README.md)與[本專案查表](https://github.com/littlebow11549/skill-library/blob/main/projects/games.md)，選出這次要調用的技能。新設計（角色、場景、特效、介面、關卡、過場、音效、改版）填「設計調用紀錄」，寫明採用、不用的原因與驗證方式，沒有紀錄不得開始製作，總監與 QA 收件時退回；其他任務寫一行查詢結果。新學到的方法、筆記與技能，同一輪歸檔到技能庫，不留在本 repo；逐作採用紀錄、收件原件與遊戲進度仍留在本 repo 的 `game-library/` 與交接。本機沒有時執行 `git clone --depth 1 https://github.com/littlebow11549/skill-library ../skill-library`，已有就先 `git -C ../skill-library pull --ff-only`；讀不到就在紀錄寫明。技能庫不改變本 repo 的規則、鎖定規格與發布授權。

**LIB-01 永久共用遊戲技能庫鐵則（全遊戲、新作、新對話及所有部門）**　查完共用技能庫，再讀本 repo 的 [遊戲收件庫](game-library/README.md) 與 [查閱及歸檔流程](.claude/skills/game-library/SKILL.md)，以遊戲及任務關鍵字執行 `python3 game-library/library.py find "關鍵字"`，再按部門查閱適用原件。每次收到範例、圖片、影片、連結、GitHub 技能或可重用做法，當次就歸檔：做法、筆記與技能進[共用技能庫](https://github.com/littlebow11549/skill-library)並推送，原件封存與逐作採用紀錄留在 `game-library/`，索引、驗證後同步至 littlebow11549/games 預設分支，交接寫明已採用項目、遠端提交與缺件。保留舊版本與來源，禁止在公開倉庫放入私人資料、密鑰或無權公開的檔案。取不到原件須記錄缺口與已知設計重點，不可把摘要當成原檔。

**[LIB-02～10 技能採用鐵則](game-library/ADOPTION.md)**　所有遊戲開工、接手或返工，先查[逐作紀錄](game-library/USAGE.md)與核准範例。適用時主動採用，不等玩家提醒。工單記錄用途或未用原因，新收件逐作評估，交接更新缺口及證據。發版前複驗，未驗不得宣稱已套用。

**新遊戲工具箱鐵則（全 repo 遊戲，使用者 2026-12-30 指示）**　每次做新遊戲或大改版，先調用 [game-toolbox](https://github.com/littlebow11549/skill-library/blob/main/skills/game-toolbox/SKILL.md)：寫一頁簡報，在 `NN_game/PLAN.md` 逐項填五款工具的決定與原因，通過 `node tools/gate/toolbox-check.mjs --game NN_game` 才開始設計。細則見 [鐵則第 22 條](docs/GAME_DEV_PROCESS.md#0-遊戲製作鐵則每次進入製作必讀)。

## 模塊式開發方式（全 repo 共用，使用者 2026-12-14 指示）

**每次接單先讀**　[共用分工、技能前查與本案對照](MODULAR_WORKFLOW.md#skill-check) · [最新交接](docs/HANDOFF.md)。進入部門先查技能並記錄選用決定，再製作或複核。小修和返工同樣適用。

**派工鐵則（2026-12-14）**　中央核心 → 總監 → 既有主責部門 → 部門內工作分支 → 承辦代理。新增需求與臨時代理一律歸入既有部門。依 [共同工單](MODULAR_WORKFLOW.md#skill-check) 記錄總監指派、部門、工作分支及承辦，缺項退回。交件須經部門自檢、總監審核、獨立 QA、中央驗收。每次向使用者回報，逐項列出任務名稱、十格進度條、百分比、已完成數／總數與目前工作或卡點。未通過全項驗收不得報 100%。舊文件派工順序與此牴觸時，以本條為準。

**2026-12-14 起，使用者委託 GPT／Codex 統籌後續遊戲製作。** 先讀 [接手指南](docs/GPT_TAKEOVER.md) 和最新交接。每次接單、跨部門、返工或小修，都先依 [製作流程 §3.2](docs/GAME_DEV_PROCESS.md#department-skills) 查本部門技能，讀適用的 SKILL.md，確認依賴與限制，記下採用決定後才動工。中央自行處理也遵守。交接附實際使用證據，總監與 QA 分別複核。

開始任何整理、製作或程式修改前，依序閱讀：

1. [AGENTS.md：素材設計與替換鐵則](AGENTS.md#asset-design-rules)——全專案唯一的設計準則主文，Claude、Codex及人工接手均適用。
2. [docs/HANDOFF.md](docs/HANDOFF.md)——最新實作、驗證、待辦及發布狀態。
3. [docs/GAME_DEV_PROCESS.md §0 遊戲製作鐵則](docs/GAME_DEV_PROCESS.md#0-遊戲製作鐵則每次進入製作必讀)——**每次進入製作先讀鐵則，再寫階段性規劃 `NN_game/PLAN.md`，才開始設計。** 中央以專業遊戲製作人（高級顧問 AI）身分，用標準化選擇題主導確認期（唯一需要來回）；接著是製作期（程式與美術並行，一口氣完成）、自我 QA 與優化期（自己檢視、提出優化並執行，含效能，過門檻才交付）、交付與總驗收；操作與範本見 `.claude/skills/game-workflow`。製作期由中央交總監**分階段**分派 `.claude/agents/` 的部門代理執行（先美術；通用上限 3 個，**《無盡之戰》依 [PLAN](03_endless_war/PLAN.md#分階段派工使用者-2026-12-10-改策略) 一次一個 Sonnet 代理，等 GPT 或使用者新交付才派下一張**），並以 `tools/gate/gate.mjs` 總閘門把關。每個新設計送使用者驗收前，先由**遊戲總監** `game-director` 審核是否符合 `NN_game/VISUAL_DIRECTION.md` 的視覺方向。以上依使用者 2026-12-10 指示，見生產線鐵則第 20 條與 §3.6。
4. [docs/references/](docs/references/README.md)——外部文章與經驗分享的學習筆記，美術、場景、3D 製作前查閱。
5. 目標專案的 `assets/records/*_asset-index.md`、`*_asset-inventory.json`、`*_asset-renames.json`，以及相關製作報告。

核心要求：按角色／用途整合圖集、固定用途ID與取圖規格、能直接換圖並沿用角色參考製作新風格、區分定案／現役／備選、原檔與版本可追溯。整理規則不依賴聊天記憶；若與舊規格衝突，以AGENTS最新鐵則及使用者後續明確指示為準。

不得把未直接載入的正式母檔當垃圾。已確認淘汰的半成品、錯Logo稿與QA依最新清理指示刪除並記錄；有價值的未使用備選才收 `_alternate/`。不要重建預覽頁或散放交付文件。

每次製作必須更新 `docs/handoffs/` 報告及 `docs/HANDOFF.md`，與成果共同提交。明確區分需求、規格、已實作、已驗證及未完成；不得把仍待重繪的圖集說成已接入。

## 給 GPT 的美術需求（使用者 2026-12-03 指示）
要請 GPT 製作的美術需求一律寫成需求單放在 [docs/art-requests/](docs/art-requests/README.md) 並登錄清單；由中央交總監分派，交付後經部門自檢、總監審核及獨立複核。不要只在聊天裡貼需求。

## 全repo專案地圖與最新系列規格

| 專案 | 素材索引 |
|---|---|
| 遊戲中心 | [game_center](assets/records/game_center_asset-index.md) |
| 記憶水晶 | [memory_crash](01_memory_crash/assets/records/memory_crash_asset-index.md) |
| 勇氣超人 | [brave_guy](02_brave_guy/assets/records/brave_guy_asset-index.md) |

同角色同系列集中成一張，放不下依01、02、03續頁。正式、交付、備案、紀錄四類分開；不得把有價值未採用稿直接丟掉。最新完成與待辦讀[漫畫系列交接](docs/handoffs/2026-11-20-comic-series.md)。技能三角色9格已接入；對話招式三角色系列01已接入指定場景，其他面板與敵人系列未全部重製。

## 新圖交付的強制驗收門檻（2026-11-20 使用者再次要求）
每次新增或重做美術，必須先自行檢查文字正確性、語系、構圖、裁切、系列一致性及手機辨識度，並在該次聊天直接逐張展示預覽，標明角色、用途、語系及待驗收狀態。只提供檔案路徑、說「已完成」或要求使用者自行開遊戲，不算交付預覽。未經使用者認可的新設計不得替換正式預設或宣稱驗收完成。待驗收稿、正式版與備案分開記錄；交接需列預覽是否展示、驗收結果、正式接入是否完成。不得以「之後會貼」取代當次預覽。若有錯字、漏字、文字擠出框，先修正再請使用者驗收。
