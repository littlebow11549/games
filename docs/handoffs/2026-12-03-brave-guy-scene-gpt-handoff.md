# 交接給 GPT：勇氣超人新場景（2026-12-03）

> **2026-12-03 更新：使用者要求改回舊地圖。正式預設已恢復舊地圖，新場景只在 `?scene=claude` 預覽；下文「已是正式預設」「`?scene=old`」的描述已過時，以此為準。main.js 快取鍵現為 `20261203oldmaps`。**

> 給接手者（GPT／Codex）：先讀 `AGENTS.md`、`docs/HANDOFF.md`、`docs/GAME_DEV_PROCESS.md`、`docs/references/2026-12-02-ai-game-art-4-steps.md`。本文件只講新場景這條線。完整歷程見 [2026-12-03-brave-guy-scene-upgrade.md](2026-12-03-brave-guy-scene-upgrade.md)。

## 1. 現況（commit 3359780）

| 項目 | 狀態 |
|---|---|
| 概念圖 16 張（1-0～4-1） | 使用者已全部通過。路徑：`02_brave_guy/assets/source/pic/scene/` |
| 新 3D 場景 | **已是正式預設**（使用者原話「先把新地圖版本上正式」） |
| 舊場景 | 保留，網址加 `?scene=old` 才會出現 |
| 迷宮設計 | 1-1～4-1 已改 13×13 輕迷宮；1-0 未加，待使用者決定 |
| 逐關驗收 | **未做**。已上線只代表可供檢視，不代表美術定案 |
| 平衡 | 迷宮改變了怪物出生點與流動，**未逐關試玩** |

- 正式站：<https://littlebow11549.github.io/games/02_brave_guy/>
- 正式分支：`claude/fervent-ride-4h0vjm`（GitHub Pages 由此發布）
- 工作分支：`claude/sleepy-euler-4tka6l`

## 2. 檔案

| 檔案 | 作用 |
|---|---|
| `02_brave_guy/js/stage-art/concept-stages.js` | 1-1～4-1 共用場景引擎與 15 關設定 `CONCEPT_STAGES` |
| `02_brave_guy/js/stage-art/dream-dorm.js` | 1-0 宿舍專屬場景（11×11 `DREAM_ROWS`、`FURNITURE`） |
| `02_brave_guy/js/main.js` 第 8～10 行 | `SCENE_VARIANT`：預設 `claude`，`?scene=old` 回舊版；動態載入上面兩個模組 |
| `02_brave_guy/js/main.js` 約 609～625 行 | 建關時：以 `conceptRows(id)` 建碰撞迷宮，再呼叫 `dressConceptStage` 佈景 |
| `02_brave_guy/js/stage-art.js` | `makeStoryMaze(THREE, rows)`：把格子字串轉成碰撞與地圖雷達 |
| `02_brave_guy/tools/concept-layouts.test.mjs` | 迷宮檢查：每格可達、含 S／E／B |
| `02_brave_guy/assets/records/brave_guy_record57_scene_upgrade_brief.md` | 15 關的配色比例、材質、禁用色、主光源（美術規格依據） |

## 3. 引擎怎麼運作（concept-stages.js）

- 格子：`CELL = 4.6`。字元：`#` 牆、`.` 地板、`S` 出生點、`E` 出口（固定在上方正中）、`B` Boss 點。
- 迷宮版型 `CONCEPT_LAYOUTS`：`ring`、`pillars`、`hedges`，都是 13×13、左右對稱。每關以 `layout` 選版型。
- 每關設定 `CONCEPT_STAGES[id]` 的欄位：
  - `layout`、`island`（內部牆塊畫成哪種主題島，如 hedge、bleacher）
  - `floor`（地板材質）、`floor1/floor2/wall/rail/post/accent`（顏色）
  - `sky/key/fill/ground`（光與天色）
  - `north`（北牆焦點：doors、gate、torii、elevator、vault、rift…共 13 種）
  - `facade`（窗、壁燈、屋瓦、藤蔓）
  - `decals`（地面光斑、落葉、花瓣、地毯、裂縫光）
  - `props`：`[種類, x, z, 旋轉]`
- 道具座標以 11×11 版設計，程式依比例 `F = ((C-2)*CELL)/13.8` 放大到 13×13。落在牆塊上的道具會自動略過，不必手動刪除。
- 佈景順序：地板 → 外牆與柱子（北牆加高）→ 北牆焦點 → 主題島 → 立面、地面層、邊緣道具 → 接觸陰影、牆腳暗部、出口暖光（開陰影時加點光源）→ 星空。

## 4. 待辦（依優先順序）

1. **逐關對照概念圖優化物件**：每關把遊戲截圖和概念圖並排比較，補齊缺少的地標與道具。重點是直式手機開場就要入鏡的北側。
2. **1-0 是否加迷宮**：先問使用者，不要自行決定。
3. **逐關試玩平衡**：檢查怪物出生點會不會卡牆或擠在死角，以及 Boss 戰空間是否足夠。
4. **之前檢查留下的三處色彩疑慮**：2-2 火焰偏熒光紫、4-1 焦點是紫閃電而不是暖金裂縫光、1-4 紫色比例偏高。3D 版是否跟著修，要問使用者。
5. 每關給使用者看預覽並取得驗收，結果寫回交接文件。

## 5. 怎麼跑、怎麼驗

```bash
cd games && python3 -m http.server 8765
```

- 開 `http://localhost:8765/02_brave_guy/?dev=all`，這是功能全開評測模式，存檔與正式版分開。
- 主控台 `window.__dev`：
  - `start('2-1','brave')`：直接進指定關卡。
  - `skipDialog()`：跳過對話。
  - `jumpToBoss()`：跳到 Boss。
  - `state()`：查看目前狀態。
  - `stages()`：列出所有關卡。
- 舊場景對照：網址加 `&scene=old`。
- 截圖：Playwright，手機直式 390×844，參數 `--use-gl=swiftshader --enable-unsafe-swiftshader`。軟體算圖的幀時間不能當效能證據。
- 測試：

```bash
node --test 02_brave_guy/tools/*.test.mjs
```

目前 81 項全過。

## 6. 鐵則（不照做會壞）

- **快取鍵 `?v=`**：改了任何模組，要把它的 `?v=` 換新，並沿著匯入鏈一路換到 `play.html`（兩處）和 `index.html`（一處）。同一模組在各處的版本號必須一致，`module-version.test.mjs` 會檢查。
  - 目前版本：`main.js` 為 `20261203newdefault`，`concept-stages.js` 為 `20261203maze`，`dream-dorm.js` 為 `20261203dreamref2`。
- **改迷宮後**：一定要跑 `concept-layouts.test.mjs`，確保每格可達、出口在上方正中。
- **手機方向**：選單與對話只能直式。橫式由 Codex 另行處理，不要動 orientation-gate。
- **美術驗收**：新圖或新場景必須在對話中逐關展示截圖並標明「待驗收」。使用者沒點頭，就不能寫成已驗收（見 `CLAUDE.md` 強制驗收門檻）。
- **交接**：每次做完都要更新本文件或 `2026-12-03-brave-guy-scene-upgrade.md`，加上 `docs/HANDOFF.md`。寫清楚已實作、已驗證、未完成，並附 commit hash。
- **上正式**：使用者說「上正式」才推到 `claude/fervent-ride-4h0vjm`。推完要確認正式站的檔案已經是新版本號。
