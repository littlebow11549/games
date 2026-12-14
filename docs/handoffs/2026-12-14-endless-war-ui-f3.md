# 《無盡之戰》20261214f3 手機介面與戰鬥呈現

2026 年 12 月 14 日使用者授權 F3 上線。以 010405ef 為發布基準，遊戲及遊戲中心採 c46d679d 驗收版本。舊版對照與製作中實拍亦有使用暫時版本鍵 20261214ui1。最後登記鍵採既有八碼日期、單字母和單位數規格。

## 工作歸屬

中央核心 → game-director（b4_director）→ 既有部門和工作分支。沿用 [派工規則](../../MODULAR_WORKFLOW.md) 和技能前查。角色插畫及技能使用專案既有美術，參考圖只用於構圖、動態與配色。

| 主責與協作 | 分支 | 承辦 | 核對方式 |
| --- | --- | --- | --- |
| game-ui、game-engineering | 評測、首領、觸控 | duel_audit，中央補回歸測試 | 五關直達、長按與存檔隔離 |
| game-style、game-ui | 共用面板、招式 | b4_qa | 金核面板、角色立繪、三語、觸控和窄螢幕 |
| game-ui、game-audio | 遊戲介面和終戰 | scene_forms，中央補片尾入口及三語 | 戰鬥介面、鏡淵、影片切換點 |
| game-scene、game-engineering | 封門與潮汐鐘 | bug_f3，中央補三語 | 東橋重現、南門解鎖和共用門狀態 |
| game-vfx、game-character | 換人、鬥氣交鋒 | vfx_f3 | 角色配色、減少動態、碰撞濾色和觸控 |
| game-artbook | 設定集換頁 | book_sync | 候選圖版與換頁表，保留原冊 |
| game-qa | 獨立複核 | game_qa | 按工單逐項核對畫面、觸發及測試 |

## 驗收入口

- 以遊戲目錄作網站根目錄。一般網址保留正式流程。標題畫面長按五秒、確認後進入評測，也可用 index.html?quickpass=1。評測不寫正式進度。評測面板在地圖按下拉所選關卡，迷宮內按本關。1-1、1-2、2-2、6-1 可跳首領，2-1 直達燈塔菁英，只有劇情的關卡不提供該按鈕。相柳按初始階段出場。
- 暫停或設定 → 操作說明 → 招式。看六人普攻、技能、共鳴、閃避、追擊、登場技。選看角色不改編隊。戰鬥換人測短暫立繪及技能配色，核對雙排按鍵輪廓與觸控位置。一般／評測、手機和桌面分開查。防選取限制在遊戲內，保留輸入欄和原生控制。
- 2-2 潮汐大廳第一波後往東可重現舊的透明阻擋。新封門與中央敲鐘提示反映既有關卡限制。敲鐘三次，逐波清敵，取得 tide1 後再驗東、南出口。四關共九個鑰匙門與三個臨時封門。6-1 使用獨立鏡拱。
- 鬥氣對決以 Screen 混合畫布呈現雙向電弧。寶珠優先顯示，碰撞點可能被寶珠短暫遮擋。蓄力片、判定與傷害維持原值。
- 6-1 正篇從曙光開始沿用〈天光接住了我們〉，CG22 集結及 CG23 睜眼、破鏡不切歌也不重新定位，到第三戰換原戰歌。index.html?quickpass=1&show=awakening 的單段預覽自行起播。已撤回強拍剪輯。5-2 試看入口 show=lanterns 和正篇都嘗試自動播放，瀏覽器擋下時提供片名播放鍵。

## 直式戰鬥 HUD

三人頭像、姓名與血條在頂部橫排。RING-F3 沿用上揚的深色姓名牌，圓形頭像下方的彩弧標示出場角色，單色弧標示待命隊員，倒下時灰化。翠綠色為生命值，弧線不表示能量。頭像與觸控區維持直立。CSS 位於 css/upper-hud-f3.css，保留任務內文與倒數的水平排版。右側暫停鍵使用與選單相同的深藍與金色切角。任務與房名在隊列下方，小地圖靠右。移除原共鳴橫條。鎖定以圖示操作，保留讀屏名稱。以月璃在 2-2 換人的畫面核對。

## RING-F3 出擊與圖鑑

- game-director 分派 game-ui 簡報分支 b4_qa、圖鑑分支 scene_forms，game-qa 的 game_qa 負責獨立測試，game-artbook 的 book_sync 負責換頁。中央整合頭像與生命條。使用 game-workflow、threejs-game-ui-designer 與 game-art，採用既有 Three.js 場景與 DOM 介面，無需 Phaser 或外部角色素材。
- 簡報依本關隊伍顯示三人，對陣畫面沿用遊戲內首領資料與圖像。2-2 對陣相柳。1-1 從 minibosses 讀取巢穴之主，未提供專用插畫時使用光陣與真名。無首領關卡和 6-1 均不提前展示對手。
- 招式圖鑑左側兩欄角色選擇，右側立繪，搭配角色招式與追擊資訊。只切換說明內容，不修改出擊人選。

## PAD-7-F3 雙排操作鍵

- 主責 game-ui 的 b4_qa 驗證六種角色樣式，book_sync 更新圖版，game_qa 獨立檢查，b4_director 審核。中央統合下排個人大招、共用閃避與觸控、三語及試拍。採用 game-workflow 與 threejs-game-ui-designer，照最後一張參考圖，左側保留圓搖桿，右側上三下四，使用無傾斜的方鍵，最小寬高 44px，385px 以下視窗使用 46px。原生圓角與 overflow:hidden 避免遮掉隔壁按鍵。
- 上排由左至右為閃避、換人、鎖定。下排為普攻、主動技、金框個人大招、合體技。下排第三鍵內的 #ult-meter .charge 沿框追蹤實際共鳴值，蓄滿時整圈發光，施放後隨能量重設。減少動態模式保留靜態亮框。閃避始終使用 icon_skill_dodge，銀藍框和冷卻不套角色色。原各角色追擊由技能鍵觸發。喚醒保留獨立情境鍵。
- 合體技常駐。合體技黑框先跟隨共用能量，保留最後一小段，當能量達標、換入已解鎖的搭檔且可出招時才閉合，原本的兩秒時限另用數字顯示。能量不足、未配對、視窗過期、施放中無法按。金框提示可切換的隊員。已移除中途試作的左上合體技橫條。按鈕拒絕觸控、輔助點擊與鍵盤 G 的提前輸入。程式判定仍在 party.js。
- 一般模式技能、閃避及換人顯示遮罩與剩餘秒數。追擊與原主動技各取自身冷卻，暫停與減少動態分開核對。沿用評測模式的零冷卻、共鳴常滿設計，需回到正式模式才看得到冷卻。設定集與實拍使用 Ring/After。
- game-ui 分工由總監分派 b4_qa 處理主鍵造型、scene_forms 處理冷卻、中央處理合體鍵與計量，game_qa 獨立驗證，book_sync 同步設定集。

## 迷宮方向

手持裝置的迷宮含首領戰只支援直式。出擊簡報說明直式限制，迷宮內橫放時保留最後一幀，不顯示全螢幕轉向圖，攔截操作並凍結戰鬥時間，轉直時保留原本的暫停狀態，不推進敵人、招式冷卻或合體倒數。巨靈決戰仍為橫式，桌面保留直式 H5 外框。較早橫放迷宮的截圖作廢。

## 驗證範圍

在遊戲目錄執行 node --test --test-concurrency=2 tools/tests/*.test.mjs。另以 Chromium 觸控和 WebKit 手機模式檢查長按、選取、音量、首領與六人三語招式。這些結果無法代表實機效能。舊版 slice-smoke 腳本包含過時的合力技和召喚快捷鍵，不能以單元測試通過宣稱全專案閘門通過。AR-061 維持原交接，未動 Tripo、蓄力或過場影片。

## 候選版檢查紀錄

- RING-F3 的三位出場者輪替測試依序指定 62%、25%、0% 生命，核對實際裁切、彩弧所屬與倒下狀態。另以繁中 320、390、桌面直式框及英日 390 檢查七鍵。以 Chromium 模擬，未測實體手機。
- 本輪設定集換入 14 張實拍，頁碼 51、52、56A、62A、62B、62C，保留其餘圖版及編號。

- 394 項 Node 測試通過。場景、戰鬥、過場、介面與音訊五模組自動檢查通過，手動項目另見實拍。
- 雙排方鍵版以 Chromium 320、390 直式觸控檢查，核對按放及鍵位。另用正常模式測試下排第三鍵，觸發 shenting_ult，能量 100 降至 0。換人實拍由測試程式設定能量，在模擬時間定格。石破只驗樣式，未當作實際上場。
- 以下 WebKit 紀錄為前一版操作介面。WebKit 手機模擬由評測入口直達 1-1 首領，核對轉向、轉回後鎖定與換人。較早測試有載入後程序異常中斷，最後在 Linux 設定單一軟體渲染執行緒，關閉 DMA-BUF 及硬體合成後複跑通過。不能據此認定原因或實體手機穩定性。
- 設定集按原頁碼替換 26 頁，增補 9 頁，保留原 233 頁目錄編號與增頁字母，合計 242 頁。原檔保留。交付包獨立提供，未提交大型 PDF 至遊戲儲存庫。

## 讀取、交鋒與遊戲中心複驗

本次更新以 1e6be733 為整合基準，保留其他遊戲與交接紀錄。中央經 b4_director 交由介面、特效、品質與設定集各組處理。遊戲中心輪播另用 2172 × 724 新原畫，已確認繁中、日、英的桌機與手機顯示，手機的標誌和入口移至圖下。原畫與對照冊另行交付。

- 依序測試啟動、標題、開場、地圖、關卡、劇情、關卡讀取、出擊、操作、暫停。使用 Chromium 與 Playwright，從遊戲目錄執行 `node tools/qa/ui-flow.cjs 輸出目錄 完整遊戲網址 20261214f3`。此流程需從一般入口進入。
- 三人血條含警戒、危急、回血提示及倒下。閃電使用獨立繪製模組，濾色疊加與搶玉觸控分層。一般寶珠出現即具有原尺寸，避免縮放起點為零。戰鬥判定時間不改。
- 以 13 張公開預覽圖做反向搜尋，選錄 52 張視覺參考，出處和選擇原因見另附參考冊。未將參考素材植入遊戲。
- 以上紀錄來自 Chromium 行動模擬。

## TITLE-F3 主選單與評測面板

中央依 game-art、threejs-game-ui-designer 與 game-workflow 重製。總監 b4_director 審視長短螢幕比例與圖層，game_qa 實點選關與評測操作。初版標題的天空沿用了開機畫面，長屏可看見重複的角色。現已移除，獨立夜空與三人近景分層顯示，Logo 和按鈕仍是獨立控制項。

- 母檔位於 `03_endless_war/assets/source/pic/style/`，含 `endless_war_style01_main-menu_v6.png` 和 `endless_war_style01_title_sky.png`。主圖 1122 × 1402 AVIF 採 4:4:4，WebP 備援 930 × 1162，天空 1254 × 1254。三語 Logo 以原母檔輸出 960 像素寬。資料見 `data/art-catalog.json`。重建 `tools/art/build-runtime.py` 需 FFmpeg 含 libaom-av1 及 libwebp。已在 Chromium 驗證一般與強制回退載入。
- 主選單驗收入口 `index.html?lang=zh-Hant`。第 46 頁同步三語。選關頁 320 寬英日版齒輪曾被摘要區攔點，提高層次後，三語兩尺寸皆可開關設定與返回地圖。
- 評測入口 `index.html?lang=zh-Hant&quickpass=1&show=panel`。變更 `js/ui/quick-pass.js`、`css/quick-pass.css`、`css/typography.css` 及三語提示。實際場景依所選關卡套用，圖源從遊戲頁路徑計算。迷宮使用當前首領，地圖使用選中關卡。測試涵蓋子路徑與選項切換。第 52A 頁同步實拍。一般入口不會自動啟用評測。
- 正式站入口 [主選單](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f3) 與 [評測面板](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&show=panel&v=20261214f3)。上線前完成 18 組驗收及 132 次關卡切換。尚未實測實體手機。

## H5 F4

2026 年 12 月 14 日接續 F3 上線要求，發布修正版本 20261214f4。本提交供 GitHub Pages 部署，部署完成需以公開 js/version.js 及實際入口複核。

- F3 的 mountDesktopH5 略過手持裝置。03_endless_war/js/core/orientation.js、js/main.js、css/game.css、css/ui-surfaces-f3.css 改為全裝置共用安全區及等比例框。開機、主選單、地圖、劇情、進關、一般迷宮及迷宮首領固定 9:16。僅在 body 直屬 #kj 存在時容許 16:9，手持直握時等待轉向。迷宮橫置凍結，轉回直握不會解除手動暫停。沿用原圖與音樂，未新增媒體。
- 中央實作，b4_director 審核，game_qa 獨立驗收。候選單元測試 395 項全通過，含 tools/tests/portrait-maze.test.mjs。以 tools/qa/ui-flow.cjs 依次檢查開機至迷宮暫停共十站，390×664 模擬視窗均為 378×672 邏輯畫幅。實際顯示等比縮放。另驗一般迷宮直橫轉向、手動暫停，以及評測 2-2 相柳的暫停、恢復、回選單與略過。手機模擬 390×844 顯示 390×693.33，轉為 844×390 的決戰顯示 693.33×390。桌機 1440×900 決戰顯示 864×486。未測實體 iPhone Safari、自然勝敗及逐隻巨獸重試。
- 入口 [主選單](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f4&lang=zh-Hant) 和 [評測面板](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f4&lang=zh-Hant&quickpass=1&show=panel)。復測時選 2-2，再按巨獸戰。

## BLESS F5

2026 年 12 月 14 日以 3c201b70 為基準，依使用者要求重做精靈祝福。中央實作，b4_director 審查，game_qa 獨立複核。使用者已核准正式發布 20261214f5。以 c8aafe2e 為驗收基準，移除舊卡分支，正式與評測共用新版介面。

- [正式入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f5&lang=zh-Hant) 的迷宮預設使用新版。[評測直達](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f5&lang=zh-Hant&quickpass=1&stage=1-1&show=bless) 省略關卡開場。快速預覽使用關卡第一個祝福房實際抽選，不寫正式進度。
- js/main.js、js/version.js 控制入口與新樣式。js/ui/hud.js 配合 css/blessings.css 顯示單幅原畫、和鳴雙畫、稀有度與能力數值。取代前顯示新技能，返回原選擇會恢復焦點。沿用 AR-040 的 assets/runtime/bless/card_01.webp 至 card_08.webp，各 400 × 560，依精靈編號映射，文字由本地化資料提供。未改素材、稀有度權重、效果或存檔。設定集第 53 頁備有預覽替換頁。
- 395 項單元測試通過。Chromium 驗證繁中和英文手機模擬、日文桌面、和鳴雙圖、等級、替換返回與確認。英文窄屏和鳴初測需捲動 10 像素，調整間距後 320 × 568 三張均完整顯示。另驗觸控、Tab、遊戲減少動態與評測直達。未驗實體手機、瀏覽器全組合及每一種隨機組合。
- 重現方式為啟動本機伺服器，執行 node tools/qa/blessing-ui.cjs http://127.0.0.1:8000/index.html zh-Hant /tmp/zh。語言可改 en。測試以現有遊戲資料造出固定三選一、等級提升、和鳴及欄位互斥案例。
- 正式候選另跑 395 項單元及無 blessUI 的 1-1 評測入口，確認 Tab、觸控選取與減少動態。提交後由 GitHub Pages 部署，需核對公開版本及無開關的實際體驗。

## EW WIDE

- 依使用者要求復原手機巨獸戰全寬。以 45b62589 中的 F5 為基準，版本 20261214f7。js/core/orientation.js 的 h5Bounds 只在手持裝置、巨獸戰且橫握時回傳整個可用安全區及原比例。保留直握提示、一般 9:16、劇情、桌機與觸控行為。未合入 F6 操作特效或片尾字稿，沒有改素材。js/version.js 同步更新快取版本。
- 由 b4_director 指派 game-engineering，中央依 game-workflow、threejs-game-ui-designer 進行尺寸適配和實測，總監及 game_qa 複核。單元 395 項通過，含 tools/tests/portrait-maze.test.mjs 的手機全寬、離戰和桌機檢查。Chromium 觸控模擬從 390 × 844 直握進 2-2 相柳，橫握 844 × 390、1189 × 479 及暫停均滿可用區，返回後 390 × 693.33。未測實機 Safari。可從 [評測入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261214f7&lang=zh-Hant&quickpass=1&chapter=2-2&show=arena) 重測。

## SKILL H2

使用者已要求蜂巢技能介面正式上線。以 7218dd86（F7）為基準，僅將 3570e193 已試玩之七鍵、角色技能圖示和斜紋共鳴條設為預設。版本 20261214h2。一般網址無須預覽參數，原有劇情、橫式決戰、搖桿、音效、技能規則、片尾不變。未合入另案 F6 及片尾字樣。

- 總監 b4_director 指派 game-ui 蜂巢介面、game-engineering 部署由中央代辦，原 game_qa 獨立複核。先讀交接及流程，採 game-workflow 的評測與版本檢查、threejs-game-ui-designer 的小螢幕及按鍵檢查。js/main.js 預設啟用 js/ui/hex.js，js/version.js 載入 css/hex.css。移除 skills=hex 開關，僅 quickpass=1 且 show=skills 可直達指定關卡略過開場。
- 395 項單元全通過。於 03_endless_war 執行 node tools/qa/hex-quick.cjs <index.html網址> <證據目錄> 320 核實進場七鍵、充能、換人與合體時窗。hex.cjs 同參數可驗開發模式 76% 和冷卻。Chromium 手機模擬，未驗實機 iOS。工作區 EW-Wide/H2 記錄測試與部署回讀。另見 [正式評測入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261214h2&lang=zh-Hant&quickpass=1&show=skills&stage=1-1)。

## TITLE H3

依使用者截圖移除首頁「開始遊戲」初次載入的青色框線。以 a664b7bb 為準，js/main.js 保留自動聚焦及 Enter，由首度失焦事件移除 initial-focus。css/ui-surfaces-f3.css 只針對該按鈕初次程式聚焦隱藏 outline，其他焦點樣式不受影響。js/version.js 版本 20261214h3。未改橫式尺寸、按鈕尺寸、金色切角、箭頭、技能介面、片尾或遊戲規則。

總監 b4_director 指派 game-ui 首頁焦點、game-engineering 整合實測由中央代辦，game_qa 獨立複核。依 game-workflow 驗版本與原版比較，依 threejs-game-ui-designer 核對焦點狀態和觸控區。395 項單元通過。Chromium 模擬 390×844，繁中首頁首次進入直接比較 outline 及 getBoundingClientRect，2px 淡青實線變為無框，兩者均為 352×60，Shift+Tab 再 Tab 恢復提示，點按能進片頭。工作區 EW-Wide/H3 記錄前後圖及驗證日誌，未驗實體手機。

## PINK H4

[H5 金黃修正版示意](ew-gold-h5.svg) 使用此次向量素材和原技能圖案繪製，並非瀏覽器實拍。

以 fdaecdd6 為基準，review/ew-pink-h4 獨立試稿。依使用者圈選大招與閃避對調，角色技能與合體對調。另依使用者圈選將評測第一排和第二排對調。總監 b4_director 指派 game-ui 及工程中央承辦，game_qa 唯讀複核。採 game-workflow 的獨立預覽、三語與評測，threejs-game-ui-designer 的觸控、焦點、版面與對比。雲端執行器未能啟動，改用 GitHub 和靜態核驗，未經瀏覽器實測或使用者核准，不替換預設。

- 從此分支啟動 HTTP，遊戲首頁加 ?lang=zh-Hant&buttons=pink，測首關加 ?lang=zh-Hant&buttons=pink&quickpass=1&show=skills&stage=1-1。移除 buttons=pink 恢復原樣。js/version.js 僅當開關啟用載入 css/expedition.css。js/main.js 保留按鈕本身及原語系，英文小標跟隨選關動作和浮層主鍵，窄分頁與含技能說明的雙行按鍵採精簡版。js/ui/quick-pass.js 切換評測時保留 buttons=pink。
- css/expedition-frame.svg、expedition-arrow.svg、radar-frame.svg 為本版自繪向量，用於粉黑主按鈕、雙箭頭和青綠小地圖。戰鬥小地圖沿用既有 SVG 座標、玩家標記及展開操作。保留紅色危險、次要與禁用動作。評測 CSS 將第三、四顆調到上排，無首領時巨獸戰跨欄；不改事件與 nth-child 圖示。支援 reading-flow 的瀏覽器依格線走焦點，舊版仍依原 DOM 順序。
- 已靜態核驗開關、語系鍵、位置、引用與 JS 語法。瀏覽器恢復後，在 03_endless_war 執行 node tools/qa/expedition.cjs http://localhost:8080/index.html /tmp/h4 驗 320、390、375、360 寬截圖與按鍵命中，另驗首領及故事關、窄螢幕長字和鍵盤順序。未動橫式、搖桿、戰鬥規則和存檔。

## GOLD H5

2026 年 12 月 14 日使用者要求正式發布，且維持金黃色。20261214h5 以 H3 為線上基準，取 H4 斜切板、雙箭頭、位置與小地圖。H4 粉黑版為歷史試稿。js/version.js 預設載入 css/expedition.css，js/main.js 不需 buttons 參數。繁中首頁為 700 字重、純金黃字、無描邊及陰影。地圖展開時地名置中，去除壓字的裝飾線。未調整方向、畫幅、技能數值、劇情及音樂。

- 總監 b4_director、獨立 game_qa、中央承辦。依 game-workflow、threejs-game-ui-designer 與 threejs-qa-release 核對觸控、字樣與預設入口。按鍵上大招、下閃避、左下角色技能、右下合體。評測首排巨獸與首領，次排進關與劇情。
- 在 03_endless_war 啟動 HTTP 後跑 node tools/qa/expedition.cjs http://127.0.0.1:8047/index.html /tmp/H5 。395 單元測試通過。Chromium 320 與 390 實點七鍵、展開、評測換排與無首領跨欄，390 複驗首頁及地名。未測實機。稀疏檢出無齊備美術歷史原檔，完整閘門的交付檢查及預設 Playwright 執行檔檢查未通過。介面測試另用系統 Chromium。
- [正式入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261214h5&lang=zh-Hant) · [參考圖庫](../references/game-images/README.md)。設定集依 H5 截圖獨立交付，技能合併成兩頁，不變更舊版追蹤基準。

## GOLD H6

H5 由 Pages 成功發布後，依使用者要求把開始遊戲置中放大，沿用金黃色。依最後兩張運動字參考，繁中四字以手繪幾何線條重製，前傾、斜切筆端，小標跟齊字標左側。css/start-zh.svg 為 446 × 100 向量，css/expedition.css 限定首頁，DOM 標籤仍保留，強制色彩模式用文字。H5 的裝置畫幅、地圖、技能位置與評測換排不動。H5 示意圖僅供歷史對照。

Chromium 觸控模式測 390、320 繁中、375 日文、360 英文，核對按鈕與字標中心偏差小於 1 CSS px、右箭頭沒有遮字、點擊能啟動片頭。H5 的四種尺寸評測測試全部通過。未測實機。以 [正式站](https://littlebow11549.github.io/games/03_endless_war/?v=20261214h6&lang=zh-Hant) 為準。後續不要誤用 H4 試稿。

## GOLD H7

依最後的「時尚躍動」字樣及底圖過大回饋，開始遊戲改用專屬金黃短底板、黑色四字、英文小標與斜紋。覆蓋 H6 首頁設計，原觸控範圍、其他按鈕和畫幅保留。css/start-plate.svg 272 × 60，css/start-zh.svg 446 × 100，css/expedition.css 的 --action-face 只在首頁設定。版本 20261214h7，無試稿參數。
Chromium 320、390、375、360 寬三語檢查標題置中、無重疊和點擊開場。正式圖冊改採 H7 金底黑字。重驗從 [首頁](https://littlebow11549.github.io/games/03_endless_war/?v=20261214h7&lang=zh-Hant) 進入。

## GOLD H8

[遊戲正式入口](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&v=20261214h8) 使用金黃切角底板、黑色粗斜字與下沿速度紋。大按鈕保留英文小標與箭頭，小按鈕避免擠入第二行。標題主字中心左移 6 CSS px，未改觸控區與畫幅。日文按鈕使用 EW Sprint JP 900 子集，來源及授權在 assets/runtime/fonts。改日文詞庫後用 tools/art/ew-action-jp.py 重建。更新 css/expedition.css、expedition-frame.svg、expedition-arrow.svg 和 js/version.js。

一般文字鍵、工具鍵、地圖地名、評測面板、劇情、出擊、暫停、操作說明、巨獸操作、結算和重試共用樣式。保留青色戰鬥蜂巢、搖桿、地圖、角色頭像和祝福卡插畫。停用灰階，選取有深色記號，離開確認為深紅字。鍵位、數值與存檔不變。

以系統 Chromium 測三語四尺寸首頁與點擊，繁中另測從開場到戰鬥、暫停、地圖、評測換排。重測用 tools/qa/expedition.cjs 及 tools/qa/ui-flow.cjs。仍需實機 Safari 覆核。

## GOLD I1

[正式入口](https://littlebow11549.github.io/games/03_endless_war/?v=20261214i1&lang=zh-Hant)。依玩家最新指示，取代 H8 全介面套用。css/expedition.css 只對首頁 #title-start 與明確的確認選項使用金黃切角底板及粗斜字。涵蓋評測入口、祝福取代、暫停後回選單二次確認。保留原文案、操作和按鈕大小。移除通用樣式、舊箭頭和自動插入英文小標的監聽器。工具列、劇情播放鍵、戰鬥暫停鍵、選關、設定、出擊和一般動作都用原有美術。保留已確認的評測排序、地圖、七鍵位置和畫幅。H8 示意與設定集截圖不代表這次的按鈕範圍。

tools/qa/expedition.cjs 核對開始、評測確認與取消，並檢查首頁工具鍵、暫停及評測入口沒有套用新底板。另測手機觸控模式和日文字重。實機 Safari 尚待驗證。
