# 巨鯊狂襲 · UI-16／AR-SH16　2026-12-30

[遊戲中心繁中](https://littlebow11549.github.io/games/?game=shark-rush&lang=zh-Hant) · [English](https://littlebow11549.github.io/games/?game=shark-rush&lang=en) · [日本語](https://littlebow11549.github.io/games/?game=shark-rush&lang=ja) · [CMS v4](https://mootech-asia.github.io/cms_system/v4/site/shark-rush.html) · [素材工單](../art-requests/2026-12-30_shark-rush_hub.md) · [六槽明細](../../assets/records/game_center_record05_shark_rush.json)

玩家要求「這個遊戲也要同步到遊戲中心。所以該做的圖也請一起補上」。中央統籌，總監派 ④ 美術、⑩ 介面與多語、品質核對。Codex 在 event/shark-rush-game-center 先提交 6686fb9 工單、3bd9702 接入與圖檔，整合時以正式分支最新版本為父提交，保留天際行者 R5.1、勇氣超人及其他交接。沒有 force push 或重建模型。

## 入口與同步

遊戲中心第 2 個輪播項、動作、休閒、全部、收藏，加上直達網址。第一項仍是天際行者。點主視覺或卡片都使用同一份遊戲，來源、語系和 standalone 參數會保留至追逐與返回。直接網址會停在巨鯊，切換語言會更新該網址。舊的 11 款遊戲維持原路徑。

- [CMS 326c391](https://github.com/mootech-asia/cms_system/commit/326c391847ac9b7d0b3ba26b4e3dfc73638093ea) · [部署](https://github.com/mootech-asia/cms_system/actions/runs/52669449005) · [mootech d151e65](https://github.com/littlebow11549/mootech/commit/d151e655c2b5e472c407753b39193fee72895d78) · [Deploy games](https://github.com/littlebow11549/mootech/actions/runs/52669980666)。
- [遊戲中心 c020d5a](https://github.com/littlebow11549/games/commit/c020d5a4155c417db2dfd13c9b7d03b46e495875) 的 [Deploy site](https://github.com/littlebow11549/games/actions/runs/52670272949)、CMS 的 Deploy GitHub Pages 和備份的 Deploy games 均顯示成功。正式站來源分支為 claude/fervent-ride-4h0vjm。共享遊戲路徑是 mootech/cms_system/event/20261229_shark_attack/play.html。程式只在 cms_system 維護，兩個網域分別使用本機存檔。
- 保留 CMS 的完整品牌與配色。首次從追逐取得 10 幣解鎖獎金，兩種模式及遊戲內文字為五語，手機自動轉向。藍色玻璃按鈕、胖鯊與橘色雙白條快艇沿用定案。配樂由玩家處理。
- 接續用 [CMS 六項工單及驗收](https://github.com/mootech-asia/cms_system/blob/326c391847ac9b7d0b3ba26b4e3dfc73638093ea/event/20261229_shark_attack/docs/DELIVERY_CHECKLIST.md) 核對待驗項目。遊戲中心沒有另行加入金流或登入資料同步。

## 編號與素材

| 編號 | 來源及用途 | 網頁版本 |
|---|---|---|
| SH16-M | 手機直式獨立海面構圖 | 1024 × 1536 JPG |
| SH16-D | 電腦橫式獨立構圖，左側保留操作區 | 1536 × 1024 JPG |
| SH16-I | 無字笑鯊，原生 1254 方圖，交付 1024 方圖 | 480 × 480 JPG，另疊字標 |
| SH16-ZH | 既有正式 IMG001 巨鯊狂襲 | 960 × 480 透明 WebP |
| SH16-EN | 既有正式 IMG008 Shark Rush | 1024 × 512 透明 WebP |
| SH16-JA | シャークラッシュ，原生 1774 × 887，交付 1536 × 1024 | 840 × 420 透明 PNG |

三張無字圖、日文字標和兩個縮圖尺寸已在原對話展示，等待玩家觀感驗收。原始 PNG 在 assets/source/pic/hub-stage 與 hub-refresh。六個瀏覽器檔案皆在 assets/runtime/pic/stage/shark-rush_*，合計 1,967,319 bytes。原圖、交付及網頁檔共 12 個。兩款主圖分別製作。分享沿用 CMS 既有 1200 × 630 橫幅。參考 SHARK05、M46–M51、E56、AR-063／064 和共用技能庫，採用內容見素材工單。新增美術隨專案歸檔，不重複收件。

## 驗收

- V8 載入實際首頁程式和 DOM 模型。以三種語言、原版和 AR-082、現行和 classic 各跑一輪，354 個檢查通過。逐一比對原有遊戲網址、分類與字標，驗證進入遊戲、追逐、主選單和收藏，另核對語言網址、14 種寬度的圖文區分配及 12 個檔案的 SHA-256。
- CMS 與備份的 69 個變更檔案已比對。兩份部署清單各查到 75 個入口、程式、模型及其他引用檔。遊戲中心 22 個提交檔案已逐一比對。本次 Deploy site 清單亦包含 index.html、stage.js、stage.css 及六個上架圖檔。
- 三語共 33 個流程斷言與五語 20 個重試及刷新斷言通過。流程模擬用全新儲存區，經卡片、追逐、按下安全方向、首次得幣和返回後進入獎金模式，結算後重開檢查餘額。這些檢查不取代實機。
- 在專案根目錄執行 `node tools/qa/shark-rush-hub.mjs` 可驗證檔案，安裝 Playwright Chromium 的環境另加 `--browser` 可執行實際入口、圖片解碼、語系、首次閃躲賺幣和獎金 WebGL 驗收。可用 GAME_CENTER_URL 選擇已架設的首頁。
- 工作機啟動失敗，未在本機執行 Node CLI、Playwright、WebGL 著色器編譯、真機、截錄與效能量測。待驗 iOS/Android 自動旋轉、按鍵、切換分頁與載入。繁中保留 17 段船長聲，另 26 句候選錄音未取得可供部署的檔案，需先核聽和切點。無新模型委託或額外聲線。
- 首次玩家只開追逐，成功閃躲加 10 幣。回選單應可進入獎金，金幣不足時要回到追逐。桌機和平板固定直向，手機橫放才使用寬版。

## PERF-22／23 · 首次載入與 REPLAY-24 · 環島回看

玩家要求「目前讀取過慢，所有應該出現的圖要在一開始進遊戲的 loading 就完成」。沿用 UI-16 和 AR-SH16。中央統籌，總監依既有部門分工。CMS ③ 負責載入和回看，②④⑤ 協作，⑥ 驗收。Codex 在 event/shark-rush-archipelago 承辦。遊戲中心本次僅更新交接和索引，遊戲程式由 mootech 的 cms_system/event/20261229_shark_attack/ 提供。採用技能庫 829966b 的活動流程、H5 與 game-3d-scene-qa，詳見 [CMS 工單與驗證紀錄](https://github.com/mootech-asia/cms_system/blob/main/event/20261229_shark_attack/docs/DESIGN_TASKS.md)。

| 工單 | CMS 正式 | 遊戲中心遊戲來源 | 每站部署紀錄核對的執行檔數 |
|---|---|---|---:|
| PERF-22 | [166a75b](https://github.com/mootech-asia/cms_system/commit/166a75bc1e2ab3c518b05216eb14c2f32e62a67a) · [部署 52684542837](https://github.com/mootech-asia/cms_system/actions/runs/52684542837) | [4d1ef2f](https://github.com/littlebow11549/mootech/commit/4d1ef2f828be8796900cdbe91e887703cf3e94bd) · [部署 52685373500](https://github.com/littlebow11549/mootech/actions/runs/52685373500) | 18 |
| PERF-23 | [1968e64](https://github.com/mootech-asia/cms_system/commit/1968e641e0070e099fc5c9d291d382acd9b37640) · [部署 52686039738](https://github.com/mootech-asia/cms_system/actions/runs/52686039738) | [215782e](https://github.com/littlebow11549/mootech/commit/215782e4b4be105c195f0a9d6412fb115f10faa1) · [部署 52686616456](https://github.com/littlebow11549/mootech/actions/runs/52686616456) | 33 |
| REPLAY-24 | [989ba60](https://github.com/mootech-asia/cms_system/commit/989ba603886638601b5864c096c527bcbe054318) · [部署 52687309000](https://github.com/mootech-asia/cms_system/actions/runs/52687309000) | [78dba16](https://github.com/littlebow11549/mootech/commit/78dba16586cfef288a183013c1d57d5447a2bf69) · [部署 52687912580](https://github.com/littlebow11549/mootech/actions/runs/52687912580) | 11 |

- 以遊戲中心 f9f6c3a 的 GC-13.2 複核，巨鯊現為第 3 個輪播項。保留既有三語連結和六張上架圖。兩站的活動目錄共有 405 筆檔案及目錄項，Git 樹一致，另核對四個共用程式檔。
- 一般入口先載入並解碼 10 張遊戲圖，包含當前語系字標、港灣、主視覺、海底、兩張模式讀取圖、追逐、暗礁、事件和救援。繁中 3,725,460 bytes。加 art=1 的地景預覽另含 30 幅地區圖。啟動失敗時保留已解碼的項目，只重試缺圖。分享圖、圖鑑大圖及其他語系字標不在當前遊戲清單內。
- 影像測試採 V8 模擬。五語兩種頁面各輪流讓一張圖片解碼失敗，共 250 次，均能攔住進場並只重試缺項。另驗 90 次網路停滯。圖檔全部可用後才開啟選單，模型平行備妥。支援解壓的裝置下載海岸資料 3,107,707 bytes，原檔為 7,223,564 bytes，還原逐位元組比對一致。模型載入或 WebGL 編譯較慢時，切換模式仍會等待第一幀。
- [原速一圈](https://mootech-asia.github.io/cms_system/event/20261229_shark_attack/replay.html?lang=zh&pace=full) 與 [獎金巡覽](https://mootech-asia.github.io/cms_system/event/20261229_shark_attack/replay.html?mode=bonus&lang=zh) 各自讀取示範資料，不扣金幣。一般遊戲不下載回看時間軸與錄影程式。沿用 V2 模型。30 區精修版維持 [獨立預覽](https://mootech-asia.github.io/cms_system/event/20261229_shark_attack/play.html?lang=zh&art=1&standalone=1)。

### 真機複驗

1. iOS Safari 和 Android Chrome 各以新工作階段進 CMS 和遊戲中心，分別測首次與快取重開。在遊戲文件中讀取 performance.getEntriesByName("shark:art-ready")[0].startTime，記錄從該文件導航到解碼就緒的毫秒數。另記選單可操作及首幀時間，勿相互替代。
2. 確認先進追逐賺 10 枚幣。再回選單開獎金，檢查兩張讀取圖、海底、救援及結算。關閉開發工具的停用快取選項後核對是否再次傳輸，分辨瀏覽器快取與網路回應。
3. 驗證第 30 區回到陽光島、錄製一圈及儲存影片。環境未能啟動瀏覽器，沒有實機秒數、GPU 實畫或影片檔。新 26 句船長錄音尚待取回、核聽與接入。未改配樂、金幣或帳戶。

## 貼到新對話

接手巨鯊狂襲 PERF-22／23、REPLAY-24 真機驗收。先讀 [遊戲中心交接](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/docs/handoffs/2026-12-30-shark-rush-hub.md) 和 [CMS 工單](https://github.com/mootech-asia/cms_system/blob/main/event/20261229_shark_attack/docs/DESIGN_TASKS.md)。沿用 H5、3D 場景 QA 與追逐解鎖規則，先測 iOS、Android 首次及重開載入、切模式與整圈錄影，回報實測值。
