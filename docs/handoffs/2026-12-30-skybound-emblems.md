# 天際行者｜SR-20.1 密技、SR-20.7 十招與道具、SR-20.8 金色流星

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r55-flight) · [遊戲中心 R56 試玩](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&art=celestial&v=r56-art) · [台北 R56](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r56-art&art=celestial&lang=zh-Hant) · [原版發布與八支影片](2026-12-30-skybound-flight.md) · [工單](../../05_skybound_riders/PLAN.md) · [美術單](../art-requests/2026-12-30_skybound-riders_speed.md) · [素材表](../../05_skybound_riders/assets/ASSETS.md)

## 玩家可以如何確認

- 2026-12-30。SR-20.1 已在遊戲中心 0.5.5 公開。從主畫面按住《天際行者》標誌 5 秒，按「開啟密技」。版本旁及能量條顯示 ∞。按住右下衝刺推進，放開即收。再長按 5 秒或重新載入可關閉。密技不會消除冷卻及碰撞，本局保留密技標誌，不進一般排行。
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

SR-20.1 正式試玩、M98～117 與遠端驗證見[先前交接](2026-12-30-skybound-flight.md)。此次依 `AGENTS.md`、遊戲收件庫、共用技能庫與最新交接查閱原件，採用清單見[製作表](../../05_skybound_riders/PLAN.md)。舊版來源承接 M76、M98、M99、M101、M114、M116、M117。維持私有參考片使用界線。候選整合與比較已完成，公開試玩回讀與本輪歸檔另記。

## 貼到新對話

請接手 littlebow11549/games 的 05_skybound_riders《天際行者》主開發。先 fetch 預設分支 claude/fervent-ride-4h0vjm，勿強推。讀 AGENTS.md、game-library/README.md、docs/HANDOFF.md、[最新交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-skybound-emblems.md)及[工單](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/05_skybound_riders/PLAN.md)。核對 codex/skybound-icons-r56 與遊戲中心。SR-20.1 五秒無限衝刺已公開，SR-20.7／20.8 用 art=celestial 試玩，認可前維持原預設。保留插畫、直式優先及 LIB-01，續驗 iPhone Safari 長飛、轉向及發熱。
