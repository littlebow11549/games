---
name: game-workflow
description: 在本 games repo 製作、修改、評測或驗收任何遊戲（勇氣超人 02_brave_guy、記憶水晶 01_memory_crash、新遊戲）時使用。涵蓋生產線站點與閘門、功能全開評測模式、本機啟動與 Playwright 進關／截圖／量測方法、版本字串規則、預覽開關、批次驗收與交接。Triggers include：'做遊戲', '新遊戲', '評測', '驗收', '截圖對照', '進關測試', '效能量測', '載入量', '垂直切片', '功能全開', '預覽開關', '?scene=', '上正式', '交接', 'game pipeline', 'playtest', 'QA'.
---

# Game workflow（games repo）

先讀 `docs/GAME_DEV_PROCESS.md`（站點、閘門、功能全開規則），再讀根目錄 `CLAUDE.md` 指定的 AGENTS／HANDOFF。本檔只寫「怎麼做」。

## 1. 開工檢查（每次）

1. `git status`、目前分支、`git fetch origin <預設分支>`；預設分支即 Pages 發布來源（目前 `claude/fervent-ride-4h0vjm`，以 `gh api repos/littlebow11549/games --jq .default_branch` 確認）。
2. 判斷本次工作在哪一站；未過前一站閘門（例如垂直切片未認可）就不做量產。
3. 新設計一律走預覽開關，不改預設畫面。

## 2. 本機啟動與瀏覽器測試

- 伺服器：在遊戲資料夾執行 `python3 -m http.server 8765`（以背景工作執行並給長 timeout）；用完停掉。
- 瀏覽器：Playwright 已預裝，`require('playwright')`，`chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})`；以 `NODE_PATH=$(npm root -g) node script.js` 執行，腳本放 session 暫存區。
- 軟體 WebGL 的幀時間**不是**效能證據；只用來看畫面、載入量、錯誤。效能以真機為準。
- 網路模擬：CDP `Network.emulateNetworkConditions`（例如 10 Mbps、70 ms），回報時註明模擬條件。
- 載入量：`requestfinished` + `request.sizes().responseBodySize`（不要用 `response.body()`，快取命中會重複計算）。
- 截圖：給使用者看的用 `deviceScaleFactor:2`；自己檢查用 1。固定寬度：390×844 直式（主要體驗）、844×390 橫式、320 寬抽樣。

### 勇氣超人（02_brave_guy）進關方式

- 正式入口 `index.html` 以 9:16 外框載入 `play.html`（iframe）；測試可直接開 `play.html`。
- 存檔鍵 `braveguy.save.v1`；`addInitScript` 寫入 `{seenOpening:true,seenTransform:true,cleared:[],secretCharacters:['angel','nightmare']}` 可跳過開場並開放換角。
- `?unlock=all` 只開放選關（不給招式）；等 `window.__booted===true` → 點文字「選關」→ `button.stage` 內 `<i>` 文字等於關卡 ID（如 `1-0`）。
- 有秘密角色時會跳換角視窗：`button.roster-card[data-character=angel|nightmare|brave]`。
- 進戰鬥判定：`#hud` 顯示且 `#dialog` 隱藏；期間點畫面下方或按 Enter 跳過對話。
- 操作：WASD 移動、J 普攻、Q/E/R 小招、F 大招、Space 變身／爆氣、Shift 閃避。
- 需要讀內部狀態（主角座標、填滿計量）時，目前只能用 `page.route` 在 `js/main.js` 尾端附加測試函式（不改 repo）；功能全開模式完成後改用其正式入口。
- 預覽開關：`?scene=claude`（1-0 實驗場景）。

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
