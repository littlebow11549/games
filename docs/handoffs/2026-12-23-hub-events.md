# 遊戲中心｜五款抽獎遊戲上架與 AR-063 美術需求

使用者要求五款抽獎遊戲預設 50 抽、抽完可重來，並放到遊戲中心；遊戲中心整體美術與分類標籤要提升，美術交 GPT 製作。

歸屬：總監交 ③ 工程與 ⑩ 介面整合。美術需求交 ④ 美術收檔，單號 AR-063。

## 首頁改版（現行版本，優先於下方舊敘述）

- `index.html`＋`assets/css/stage.css`＋`assets/js/stage.js`。`hub.css`、`hub.js`、`carousel.js` 與金框系列壓縮圖已移除，由 Git 回溯。
- 首屏為所選遊戲的滿版畫面，背景、字標與整頁底色一起切換；下方為大小不一的滿版卡片與文字分類。支援 `?game=<id>` 直達。
- 新增遊戲：在 `GAMES`、`WORLD`、`ORDER` 各加一筆，並放入底圖與三語字標；同時檢查 `stage.css` 的 `.mosaic` 排列沒有留下空格。
- 本機 Chromium 已驗 1440 繁中、820 英文、390 繁中、360 日文：分類、最愛、鍵盤切換、遊玩連結正常，無缺圖、無橫捲。未測實體手機。
- 手機版字標與說明置中。網站圖示為簡化手把 `runtime/pic/hub/game_center_icon.svg`。
- [AR-064](../art-requests/2026-12-23_game-center_stage-art.md) 14 張已收圖並套用：`<id>_desktop.webp` 用於電腦首屏，`<id>_mobile.webp` 用於手機首屏與卡片；星之旅途英日介面改用對應字標。五款舊方形底圖與 `card-pack.webp` 保留、未載入。

## 已實作

- 遊戲收藏新增幸運轉盤、生存轉盤、魔幻卡包、聖誕星願、狗狗波特的驚喜，分類為抽獎與休閒。新增「抽獎」分類。
- 遊戲程式只有一份，位於 `mootech-asia/cms_system` 的 `event/`，卡片連到其正式站並帶 `?from=game-center&lang=`。繁中開繁中版，英文與日文開英文版（活動尚無日文）。
- 每款 50 抽，歸零後主要按鈕變成「再玩一輪 ×50」，紀錄保留。資料存在玩家瀏覽器，無伺服器結算。
- 從遊戲中心進入時不顯示 CMS 商城按鈕。
- 手機收藏列最多顯示一個空位。

## 驗證

Chromium 本機：繁中與日文 1440、英文 390，三語皆 9 張卡、抽獎分類 5 張、最愛可用、無橫向捲動、無程式錯誤。未測實體手機。共用技能庫查詢工具缺 catalog.json，本次未能查詢。

## 未完成

- AR-063 第一批 4 張已套用（背景、抽獎分類圖示、選中標籤底板、幸運轉盤 icon）。使用者要求 icon 都要放遊戲 logo，做法為每款一張無字底圖，程式疊上該遊戲正式 logo 並依語系切換；共用位置與檔名見需求單 B1。第 1C 批已套用上線（`hub.js` 的 `layeredIcon`）。其餘 15 張（橫幅 10、再玩一輪徽章 5）待製作。第 1B 批含字版只作構圖依據，不上線。
- 第二批已套用：頁首字標、8 個分類圖示、標籤底板、卡框、愛心、遊玩按鈕、NEW 角標、空位、手機背景、網站小圖示。「熱門」角標未啟用，等有熱門依據再接。
- 五款尚未加入精選輪播，等橫幅與字標。
- 增加抽數的機制由使用者後續設計。

## 貼到新對話

```text
請接手 littlebow11549/games（分支 claude/fervent-ride-4h0vjm）的 AR-063 收圖。先讀 docs/handoffs/2026-12-23-hub-events.md 與 docs/art-requests/2026-12-23_game-center_refresh.md，核對 assets/source/pic/hub-refresh/ 的交付檔，再依需求單第 7 節壓縮、換圖、套用分類標籤與輪播。遊戲玩法在 mootech-asia/cms_system 的 event/，不要複製到本 repo。
```

## 2026-12-24 活動遊戲改由 mootech 發布

六款活動遊戲的連結改為 `https://littlebow11549.github.io/mootech/cms_system/event/`（`stage.js` 的 `EVENT_ROOT`）。遊戲仍在 `mootech-asia/cms_system` 修改，同步到 `littlebow11549/mootech` 的 main 後自動發布；沒同步，遊戲中心就看不到新版。舊網址保留。瀏覽器紀錄依網域分開，玩家在新網址重新開始。

## 2026-12-24 首屏 logo 與按鈕同寬

使用者選定 B 方案。電腦版 10 款 logo（三語）與「立即遊玩」共用 `--logo-w`，最寬 440px，矮螢幕依剩餘高度縮小。手機 logo 統一 270px，按鈕維持滿版。7 張帶透明留白的 logo 以 `stage.js` 的 `LOGO_TRIM` 校正，**換掉這些 logo 檔時要同步更新數值**。版本 stage13。

## 2026-12-24 生存轉盤繁中字標改橫式

收 `220bb51` 的 V2 原稿套入首屏，只換圖，不改程式。已在 1440／390／360 寬核對三語：與電腦版按鈕同寬 440px、手機 270px 以內置中；英／日文字標未動。

## 2026-12-24 Android 開遊戲自動全螢幕

`assets/js/fullscreen.js` 由四款遊戲的入口頁載入（勇氣超人在 `play.html`），玩家第一次點畫面時進全螢幕，自己退出後不再強制；iPhone 不變。瀏覽器換頁會退出全螢幕，所以不能在首頁「立即遊玩」觸發。六款活動用 cms_system 的 `event/shared/fullscreen.js`，兩份內容相同，改動要同步。以 Android 模擬逐款驗證，未測實體手機。
