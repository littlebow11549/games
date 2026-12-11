# 無盡之戰｜程式端交接（Claude 中央，2026-12-11，持續更新）

接手者（Claude 或 GPT）先讀這份。規則：程式由 Claude 做；GPT 只在使用者要求時接手程式。

## 怎麼跑、怎麼驗
- 試玩：https://littlebow11549.github.io/games/03_endless_war/　評測：同網址加 `?dev=all`
- 單元測試（必須全過才能推）：`node --test 03_endless_war/tools/tests/*.test.mjs tools/tests/i18n-langs.test.mjs`
- 冒煙：`NODE_PATH=$(npm root -g) node 03_endless_war/tools/qa/slice-smoke.cjs`（要 PASS）、`kaiju-smoke.cjs`（errs 為空）
- 實機截圖巡檢：在 `03_endless_war` 執行 `NODE_PATH=$(npm root -g) node tools/qa/screen-tour.cjs <輸出資料夾>`（errors 為空）；截圖交總監審
- 執行用素材：改 `tools/art/build-runtime.py` 後跑 `python3 03_endless_war/tools/art/build-runtime.py`（約 5 分鐘，會重寫 `data/art-catalog.json`）
- 版本：`js/version.js` 的 VERSION 每次改程式都要加；新增 js 檔要加進 MODULES（有測試）
- 推送：先 `git fetch origin claude/fervent-ride-4h0vjm` 合併，再推 `claude/elegant-dijkstra-6d8j30` 與 `claude/fervent-ride-4h0vjm`。部署看 `gh api repos/littlebow11549/games/actions/runs`；GPT 連續推送會把前一次部署取消，要等到有一次 success。

## 已完成並推送（commit）
| 內容 | commit |
|---|---|
| 穿牆修正：牆是實心、走廊不穿房間也不交叉；`tools/tests/walls.test.mjs` 檢查 11 關 | 7cbd052 |
| 10 關選關主視覺、慢網路不閃空白、石破暫用頭像、DEBUG 標籤不影響版面、AR-051 需求單 | 58ecafd 起 |
| V2.3 主框（暫停／設定／結算）、祝福卡插圖與卡框、首領與失控度條、AR-044 HUD 切片、預警 v2 脈動、漫畫衝擊格、7 款 v4 技能符號、1-2 劇情 CG03～06 戰中播放、敵人頭頂血條 | 05dddf9、569d2c5 |

## 進行中（未推送，在工作目錄）
1. **主選單流程**（使用者指示）：開機→主選單（背景放 OP：有 `assets/runtime/video/op.mp4` 就播影片，否則主視覺與 CG 推鏡輪播；音樂 `bgm_op`）→「開始遊戲」→ 世界地圖（AR-040 世界地圖素材；不能進的區鎖住，鏡淵未解鎖不顯示名稱）→ 作戰簡報（只列該區已解鎖關卡）→ 出擊。「設定」從主選單開。移除選單的「即將開放」預告關。
2. **總監實機審核必修（程式）**：
   - 所有彈窗主／次按鈕改 `.jade-btn.primary/.secondary`（AR-044 淺玉箭頭）
   - 直式鏡頭：主角與預警不能落在右下技能鈕群下面（主角約在畫面高度 50～55%）
   - 敵人頭頂血條等比放大（`js/combat/foes.js`，已改，待驗）
   - 祝福卡名、靈獸名、連動說明、房間名做成三語 i18n
   - 確認「朱厭・測試」只在評測模式出現
   - 語言鈕與「共鳴」文字壓到端飾、目標框斷字、全滅紅字改色、橫式暫停與結算
3. 每項做完：測試全過 → screen-tour → 總監審 → 推送 → 確認部署 success → 給使用者截圖驗收。

## 等使用者決定
- 技能鈕在 v4 符號補齊前：(A 建議) v4 符號疊在 v3 青玉盤上統一材質／(B) 全退回 v3／(C) 維持。
- 3-2 雷神塔的雷色：(A 建議) 藍白核心加紫外緣，和沈霆一致／(B) 維持全紫。

## 等美術（GPT）
- AR-051 A、B、C、E、F 段；AR-040 按鈕三態 v3、海瀾與雷火同心符號 v5；AR-050 4-2 獸核紫色改丹紅加鏽綠（總監小修，待開單）
- 3D 模型（AR-036／039）、場景（AR-046）都還沒交，遊戲仍是灰模
- OP 動畫影片（使用者用即夢製作）

## 已知限制與未驗證
- 真機（iPhone Safari／Android）未測；軟體 WebGL 的幀時間不能當效能證據
- 巨獸決戰仍是灰模，只能從評測模式進
