# 天際行者｜SR-20.1 密技、SR-20.7 十招與道具、SR-20.8 金色流星

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r55-flight) · [遊戲中心 R56 試玩](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&art=celestial&v=r56-art) · [台北 R56](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r56-art&art=celestial&lang=zh-Hant) · [原版發布與八支影片](2026-12-30-skybound-flight.md) · [工單](../../05_skybound_riders/PLAN.md) · [美術單](../art-requests/2026-12-30_skybound-riders_speed.md) · [素材表](../../05_skybound_riders/assets/ASSETS.md)

## 玩家可以如何確認

- 2026-12-30。SR-20.1 已在遊戲中心 0.5.5 公開。進入遊戲主畫面，等橘色「開始遊戲」出現，用一根手指按住《天際行者》標誌 5 秒，出現確認窗時放手，再點「開啟密技」。版本旁及能量條顯示 ∞。按住右下衝刺推進，放開即收。再長按標誌或飛行空白處 5 秒，或重新載入可關閉。密技不會消除冷卻及碰撞，本局保留密技標誌，不進一般排行。
- SR-20.7／20.8 的試玩網址多了 `art=celestial`，畫面下方為 `v0.5.5 · R56`。沿用遊戲中心卡片、主視覺、人物插畫、語音和模型。沒有追加 Tripo 點數。密技和畫面選項互不依賴。普通入口預設仍是 `r55-flight`。新美術須玩家認可後再改預設。
- 在「自由飛行」選角色試兩招，從說明看五種道具。追上金色流星是隨機挑戰，選台北也不保證第一個就出現。為作比對，影片指定下一個挑戰和初始條件，沿用飛行、獎勵和碰撞判定。普通入口不帶測試控制。
- 工作分支 `codex/skybound-icons-r56`。遊戲基準 [df456da](https://github.com/littlebow11549/games/commit/df456da832236e079d731e21bd56a02f0ae7de60)，整合前已快轉至 [5f1e6d1](https://github.com/littlebow11549/games/commit/5f1e6d1563d490a87256439802c5f69fa0f12ea2)。本版沿用既有遊戲頁，主入口、收藏卡、遊戲內返回中心及舊 flight 轉向皆查詢同一參數。`js/emblem-mode.js` 僅接受精確的 `celestial`，不寫入設定。新模組與載入路徑的版本鍵 `r56-art`，未改動的依賴沿用原版本。

## 收件與複測

從 `05_skybound_riders/` 執行 Node 測試。各組瀏覽器腳本使用 Playwright，其中離線測試由 `tests/browser.cjs` 對應本地檔案。設定 `SR_OUT` 指定輸出，`SR_WEBKIT` 為 WebKit 可執行檔，省略時使用 Chromium。各人員及原需求對照工單。

|編號與承辦|檔案及驗證|
|---|---|
|SR-20.1　中央|`js/boost-secret.js`、`js/flight.js` 和 `js/controls.js` 與 0.5.5 相同。`node tests/boost-secret.mjs` 通過 100 組長推、一段 10 分鐘模擬及 660 組掃掠。`tests/hub.cjs` 與 `--classic` 各驗兩裝置三語。影片前 12 秒由公開站以瀏覽器錄下，長按至出現選項 5.191 秒。後 9.4 秒為引擎逐格重播，共 282 幀，258 幀持續推進，能量保持 100% 並顯示 ∞，讀到 1,390 km/h。|
|SR-20.7a　中央|`js/icons.js`、`js/views.js`、`js/hud.js` 和 `css/abilities.css`。`node tools/icons/emblems.cjs --check`、`node tools/audit.cjs` 核對四份新圖、六份無損交件，共 69 張原件、66 張無損發行圖、7 音檔與 3 份授權，模型保持原樣。`node tests/emblems.cjs` 在兩引擎各驗 75 組候選、15 組預設，五人三語，候選尺寸 390×844、844×390、320×568、568×320、1440×900。技能按鍵高度至少 44 CSS px，文字溢出 0。`node tests/emblem-network.cjs` 刻意延遲與損壞 WebP。每種載入線稿可區分，解碼成功移除，失敗恢復舊圖。|
|SR-20.7b　riders|`js/relics.js`、`js/pickups.js`。`node tests/relics.mjs` 驗原有判定、192 個旋轉投影、封閉邊及幾何。五件共 1,074 三角形，較原 1,182 減少 9.1%。屬性陣列 128,880 bytes。`tests/relics.cjs`、`tests/relic-flight.cjs` 驗材質、反射與台北低空，八件混合拾取物連光暈增加六次繪製。原本一般 25 m、擴大 72／200 m 範圍皆保留。|
|SR-20.8　cities|`js/meteor.js`、`meteor-paint.js`、`sky-event-fx.js`、`sky-events.js`。流星追隨實體軌跡，白金亮心、琥珀切面、彗尾、碎光共用一個網格與一次提交。`node tests/meteor.mjs` 72 趟、6 次干擾，`node tests/sky-events.mjs` 320 趟。另以 `tests/meteor-play.cjs` 和 `tests/meteor-mask.cjs` 檢查台北、東京、上海、台北橫向低動態。四組 524 個時點，其中 143 幀提交整個場景，GL 錯誤 0，分別於第 98、111、105、98 幀成功一次。台北 126 幀整段繪製，另三組只繪製指定幀。|
|SR-20.6　model_finish 與中央|三組對照為無參數、錯誤大小寫與正確參數。各組 392 個拾取顯示矩陣、165 個邊界、160 個挑戰判定、198 次事件切換及 124 個資源回收通過。複核 API、三語、預載、作弊標記及 WebKit 切換。中央對最終幾何和載入線稿重跑。五人雙招 640 幀及追星 126 幀左右兩版的操作、時間、軌跡、技能和事件一致。音效和語音使用遊戲的觸發時間，僅為試玩重播。|

### 畫面與仍待確認的範圍

- 以台北同一機位抽出純特效，計算 Alpha 至少 128/255 的像素佔全畫面比率。收取前的 92 幀峰值從 38.114% 降至 2.532%，成功碎光 13 幀峰值為 1.572%。此指標衡量擋住視線的面積。低檔流星從 84 增至 830 三角形，緩衝 42,172 bytes，取得後切為 68 三角形。另測台北獨立機位回放，沒有新增著色器連結，整段錄影沒有量測這項。右邊緣彗尾有時會從技能鍵下方通過。
- 中央自評只針對新版圖示、立體道具與流星。輪廓、方向、辨識、對位、近距離可視性明顯改善。手持裝置過熱和真實玩家主觀驗收另列。無法用離線逐格影片認定已達原參考遊戲品質或真機 FPS。保留地圖右上、直式優先、橫轉跟隨、第一與第三人稱。
- SR-19.5 實體 iPhone Safari 尚未連接。待以同一台裝置從中心啟動，轉向、四指連按、掠水及低飛，30／60 FPS 各飛 10 分鐘，記錄第 1、5、10 分鐘 P95／P99、熱降頻及觸控。手機系統沒有開放網頁震動時使用碰撞聲、鏡頭與減速。Safari 網頁無法直接驅動 iPhone 震動馬達。

## 發布及 LIB-01

SR-20.1 正式試玩、M98～117 與遠端驗證見[先前交接](2026-12-30-skybound-flight.md)。此次依 `AGENTS.md`、遊戲收件庫、[共用技能庫](https://github.com/littlebow11549/skill-library/tree/ff1ff4cd4cfd9e690c49033b00cd3bf7c4cb474d)與最新交接查閱原件，採用清單見[製作表](../../05_skybound_riders/PLAN.md)。舊版來源承接 M76、M98、M99、M101、M114、M116、M117。私有參考片未公開。

### 公開站與實測範圍

- [be6a322](https://github.com/littlebow11549/games/commit/be6a3223580e932dc2c84e2e8ddcfc77f0a16ab3) 已通過 [Pages 發布](https://github.com/littlebow11549/games/actions/runs/52797369590)。逐檔比對遊戲中心、程式與執行素材共 282 件，包括 15 個 GLB、27 個地圖資源、8 張圖集及 3 份 MP3。雜湊一致。全站上傳 1,660,767,318 位元組，Actions 提示超過 1 GB 及 Node 20 淘汰，這次部署成功。
- 公開一般版在 Chromium、新版在 WebKit 各核對中英日的主入口及卡片。兩版均未開啟開發者模式，各載入一張技能圖集及一張道具圖集。實際從中心點到台北，分別記錄到 1,098／1,107 km/h 時能量維持 ∞。同時使出兩招，關閉後能量都降至 89%，結果頁仍顯示「∞ 密技飛行」。沒有頁面或下載錯誤。測試介面顯示的數字與主機渲染幀率應分開解讀。
- 離線雙引擎各五人試操作。390×844 轉至 844×390，再回直式，切換第一、第三人稱，轉向、衝刺與兩招可同時生效。Chromium 模擬四指觸控，WebKit 用按鍵維持轉向與推進、觸控點招。另以 Mesa llvmpipe、低設定、4 倍多重取樣重跑四條路徑。台北 29、沙丘 23、河面 26、花林 22 個對應時點，飛行中繪製呼叫、貼圖上傳、緩衝配置與上傳量均未增加。各場景預載多連結一個程式，飛行中新增連結 0。這項測試沒有涵蓋裝置熱限制。
- 教學 21.4 秒、雙招約 21.3 秒、流星 4.2 秒，以及 12 秒簡版均通過解碼。Chromium 以檔案選擇器、Linux WebKit 直接開檔及分段串流，各通過 39 個跳轉點。Linux WebKit 從檔案選擇器產生的 `blob:` 網址跳轉失敗，建議直接開 MP4 或使用支援 Range 的網站。此限制只涉及審片。

### SR-20.1 長按放手

公開站加驗時，以 Chromium 390×844 日文直式長按標誌中心。第 5 秒確認按鈕出現在手指下方，放手時瀏覽器將相容點擊送到新按鈕。`r56-hold` 在 `js/boost-secret.js` 要求新一次主指在同一選項按下並放開。多指交錯、指標取消、轉向及失焦清空動作。鍵盤與輔助啟動仍可直接選擇。

中央用 `node tests/boost-release.cjs` 測正常入口，不套用測試時鐘。三語、兩版、兩個瀏覽器共 12 組，覆蓋 390×844、320×568 和 844×390。重現落指點、測鍵盤、分開確認與取消、放手誤點及重載。model_finish 獨立模擬 944 項，初次發現的五種交錯及中斷風險已修正。`node tests/boost-secret.mjs` 另驗 100 組持續推進、10 分鐘模擬、660 組拾取與排行隔離。`r56-hold` 僅更新主程式、舊研究入口和長按模組快取，入口參數不變。

### 長按修正版公開驗收

[57af462](https://github.com/littlebow11549/games/commit/57af462ccda10c5892b0a22fc65ebe76bc29828e) 已通過 [Pages 發布](https://github.com/littlebow11549/games/actions/runs/52804517214)。依前述流程回讀公開站，282/282 個檔案與 Git 一致。相較 `be6a322` 只有兩個遊戲頁面和三支程式改變。503 條靜態引用都找到對應檔案。版本字保留 `v0.5.5`，主程式與長按模組的查詢參數是 `v=r56-hold`。玩家從[一般入口](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r56-hold)進入台北時，遊戲頁網址仍顯示 `v=r55-flight`，這個參數用來選畫面。兩個入口都會載入修正版長按程式。

- 進入正式遊戲中心，依次驗證一般入口與 R56 試玩。兩引擎各跑三語、兩種入口，共 12 組。每組先檢查短按、拖動，再分兩次長按，分別取消、接受並重新載入，合計 24 次。確認鈕高度最小 46 CSS px，文字未溢出，重新載入後都還原。Chromium 另外用觸控序列測第二指取消。WebKit 用滑鼠長按再觸控選擇。所有組別皆讀到新程式，沒有 `dev` 參數、頁面例外或 HTTP 錯誤。
- 再由 Chromium 實際進入 R56，由桌面 WebKit 進入預設版。台北起飛、推進、雙招、暫停與飛行效能、長按關閉、恢復、結算全部通過。兩者分別在 1,095、1,107 km/h 仍顯示 ∞，關閉後能量降至 89%，結算仍標記密技。另跑 `tests/boost-hold.cjs` 的操作及斷言，略過重複截圖。兩引擎都能在空中按住空白處關閉密技，正常推進 2 秒後能量剩 72%，重新開啟、復飛及切到背景再結算通過。
- 另用 Chromium 的網路與資源計時核對兩張試玩圖集。劍仙與道具初次分別傳輸 843,908 和 1,381,496 位元組。後續 CSS 對同一網址的兩筆存取均命中快取，第二次傳輸 0 位元組。兩個瀏覽器都在雲端 Linux 上以軟體渲染，幀率只供測試環境內比較。
- 共用方法見 [E63 觸控長按後，確認要另點](https://github.com/littlebow11549/skill-library/blob/59fa459112126c28417d95485ad3695ea681e122/notes/games/E63-dual-skills.md)。已查 72 個技能、24 份筆記和 687 個連結，錯誤 0。

### LIB-01 跨遊戲收件

[M118～126](https://github.com/littlebow11549/games/commit/53b8c41b68f7db32d9fa1e2c7048fca99b6632f1) 已同步預設分支。九筆原件與九份紀錄的 Git 物件編號均與 GitHub 相符。共用索引、逐作採用表及四項庫測試通過。M124、M125 超過 GitHub 建議的 50 MB，均已完整收到。

|編號|原件與用途|
|---|---|
|M118～120|[三語圖示與各尺寸](../../game-library/records/skybound-r56-emblems/asset.zip) · [五件立體道具](../../game-library/records/skybound-r56-relics/asset.zip) · [三城追星與遮蔽量測](../../game-library/records/skybound-r56-comet/asset.zip)|
|M121～123|[流星動態對照](../../game-library/records/skybound-r56-meteor-film/asset.mp4) · [五人十招對照](../../game-library/records/skybound-r56-skills-film/asset.mp4) · [無限衝刺教學](../../game-library/records/skybound-r56-boost-film/asset.mp4)|
|M124～126|[重製腳本、原始錄影與 12 秒簡版](../../game-library/records/skybound-r56-replay/asset.zip) · [雙引擎及四場景測試](../../game-library/records/skybound-r56-flight/asset.zip) · [六段前版錄影](../../game-library/records/skybound-r56-before/asset.zip)|

九筆合計 272,988,171 位元組。六個壓縮檔內的 377 項內容逐件核對。取出歸檔資料重算流星軌跡、遮蔽與四場景繪製成本，三份 JSON 結果相同。使用歸檔輸入與編輯腳本重新產生三支成片和 12 秒教學，四支 SHA-256 全部吻合。M125 紀錄 `be6a322` 當時的原始實測，後續放手修正的重現見本頁及[遊戲測試](../../05_skybound_riders/tests/boost-release.cjs)。

## 貼到新對話

請接手 littlebow11549/games 的 05_skybound_riders《天際行者》主開發。先 fetch 預設分支 claude/fervent-ride-4h0vjm，勿強推。讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md、[最新交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-skybound-emblems.md)及[工單](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/05_skybound_riders/PLAN.md)。核對 codex/skybound-icons-r56 和遊戲中心。SR-20.1 五秒無限衝刺已上線（57af462），SR-20.7／20.8 用 art=celestial 試玩，認可前維持原預設。保留插畫、直式優先及 LIB-01，依 E63、VIS-02 續驗 iPhone Safari 長飛、轉向及發熱。
