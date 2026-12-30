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

## 貼到新對話

接手巨鯊狂襲 UI-16／AR-SH16 品質驗收。先讀 littlebow11549/games 的 claude/fervent-ride-4h0vjm 分支 docs/handoffs/2026-12-30-shark-rush-hub.md，依 AR-063／064 對照 mootech-asia/cms_system 的 main 分支 event/20261229_shark_attack，保留三語字標和追逐解鎖，優先實測手機旋轉、WebGL 與 26 句船長錄音。
