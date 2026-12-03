# 交接給 GPT：勇氣超人新場景（2026-12-03）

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

## 7. 1-0 Atelier 視覺預覽

- 基準：正式分支 `f3de06e`；1-0 概念圖使用已認可的 `brave_guy_scene01_1-0_dorm_concept.webp`。新舞台由 `js/stage-art/dream-dorm-atelier.js` 真實幾何與程式繪製紋理產生，不直接貼整張概念圖。
- 僅在 `?scene=atelier` 的 1-0 啟用。新增連續房間外框、木紋、縫線月亮地毯、拼布床與雲朵枕、圓窗與垂簾、衣櫃眼睛、布偶書架、月亮燈書桌、局部暖光和柔雲。為了在手機構圖看清場景，預覽戰鬥相機拉遠約 23% 的基準相機偏移。沒有更動格線、碰撞、出生點、出口、怪物、角色或存檔；其他關不採用此美術。
- 本機使用原遊戲入口：`python3 -m http.server 8765`，開 `http://localhost:8765/02_brave_guy/?scene=atelier`。省略參數是現行版。需要快進時，可在獨立瀏覽器 profile 測試 `&dev=all`，不要在有正式存檔的 profile 測試清除進度。
- 自檢：390×844 模擬手機 Chromium，從正式入口 iframe 分別進入 1-0，格線／初始角色座標／出口完全相同；新版移動與進戰後時間推進、23 隻怪出場；兩個情境無 JS 錯誤。一張同視角全景比較和一張真實遊玩鏡頭已在對話交付；全景為同一引擎以 QA 相機取景，不是遊玩預設鏡頭。真機效能未量測。
- 狀態：1-0 待使用者驗收；參考圖裡的家具比例比正常戰鬥鏡頭顯得更大，下一輪可針對家具近看細節。沒有部署或變更正式預設。

## 8. Atelier 校園 1-1～1-4

- 使用者看過 1-0 後同意繼續，並要求保留迷宮元素、加上關卡濾鏡、光影、流水與氛圍。既有正式預設不變；`?scene=atelier` 的 1-1～1-4 使用同一份 13×13 碰撞格線，佈景以 `maze.rows` 對準其可走邊界。
- 四關的新增地標及材質位於 `js/stage-art/campus-atelier.js`。1-1 是米蜜磁磚、鼠尾草置物櫃、融化時鐘與實際流動的瀑布和水面波紋；1-2 是薄霧夜球場、暖色泛光燈、籃框球網與空白計分板；1-3 是灰紫集合廣場、暗紅旗、三層司令台與木製教官桌；1-4 是琥珀夕景、鐵校門、守衛亭、長影和飄葉。
- 原本的樹籬、看台、花台與分岔仍是迷宮內的實體阻隔，新增地標主要位於邊場及非走道側；沒有新增移動規則。暖光是地面漸層，不是危險提示。氛圍、波紋與水流由場景更新驅動，尊重減少動態設定。
- 驗證：Node 82/82；390×844 Chromium 由原生 iframe 進關，四關新版與目前版的碰撞格線、初始角色座標、出口與波次相同。1-1～1-3 進戰有怪出場；1-4 確認進入關卡，這一輪未打完 Boss。未量測真機效能。
- 僅候選預覽，等待使用者看圖。整批沒有換掉正式預設；2-1 之後不在此批範圍。

## 9. Atelier 黑森林與夜晚村落

- 延續 `codex/brave-atelier-preview` 的 `?scene=atelier` 預覽；預設版與先前 1-0～1-4 不更動。本批依已通過的 2-1 與 2-2 概念圖重做可玩的 3D 場景，未替換正式場景、不改技能、版面或存檔。
- 2-1：森林岔路用成簇苔石與低矮草丘辨認，樹根與兩側樹叢拉出廊道，出口是雙古樹間的暖光隙。手繪草地去除規律點陣；冷綠月霧低位漂移，琥珀蘑菇與螢光只做局部點亮。
- 2-2：藍灰舊木板、木屋暖窗、石井、神社門和熏紫火盆；遠山與月色做冷底，燈下局部琥珀色。屋頂煙霧慢升，火焰使用低頻搖動，不用霓虹紫或攻擊警示式閃爍。
- 路徑：仍由原 13×13 的 `ring`／`pillars` 控制碰撞、出生點、出口及波次；改的是邊緣地景和既有障礙的外觀。效果沿用場景更新迴圈，減少動態模式停在初始狀態。
- 程式位置：新景物、動態和地板繪製在 `02_brave_guy/js/stage-art/wilds-atelier.js`；`concept-stages.js` 只依預覽設定呼叫；確認匯入及遊戲入口版本 `20261203wildsatelier`。
- 自檢：83 項 Node 測試通過；390×844 Chromium 由原生 iframe 進入兩關，對比現行與預覽的格線、起點、出口及波次。2-1 進戰、2-2 進場。不是整場 Boss 或手機效能驗收。全景、直式與氛圍畫面均從遊戲擷取，原概念圖未拿來充當可玩畫面。

## 10. Atelier 1-2 球場中央淨空

- 依使用者實機截圖修正。球場中央不再使用共用 ring 的內圈阻隔；45 格球場主區保留完整中線、中圈、禁區和三分線。四組看台移到邊線外，外側仍有分岔可繞；停用舊的重複佈置。籃框、計分板、暖泛光及夜色保留。
- `js/stage-art/concept-stages.js` 的 `ATELIER_COURT_ROWS` 同時供視覺與碰撞使用；只限 `?scene=atelier` 的 1-2，正式預設與其餘關卡格線不變。版本 `20261203clearcourt`。
- 自檢：Node 84/84；原 H5 入口 390×844 Chromium，主場橫向三線及縱向三線實際碰撞檢查全通過、四處看台仍阻擋；用鍵盤讓角色從中央向出口方向實際移動，第一波 64 隻仍會出場。入口初始位置、出口、波次數與原版相同；鄰近 1-1、2-1 格線相同。附引擎全景供驗收。未部署正式版。
