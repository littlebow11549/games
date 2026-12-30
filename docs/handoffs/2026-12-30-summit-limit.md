# 巔峰極限 · SL03／AR-SL02

使用者要求完成後從 CMS 的 Event 與遊戲中心都能玩。中央交總監指派④美術的六槽上架套圖、⑩介面的三語選單及連結、⑫獨立檢查的跨站遊玩，由 Codex 逐段承辦。基準與素材規格見 [AR-SL02](../art-requests/2026-12-30_summit-limit.md)。已讀共用技能庫與遊戲庫的 N01、N03、N04、N16、E56、AR-063、AR-064 及 VIS-01，以直式觸控畫面優先。遊戲中心僅承接上架，對照 CMS 原創角色和三語標題，沒有新增獨立遊戲目錄。保留同期 AR-SH16、SR-14 和 BG-07.1。

## 工單與驗證

| 編號 | 需求 | 改動與交付 | 驗證方式 |
|---|---|---|---|
| SL02 | 遊戲中心也要有 | index.html、assets/js/stage.js、assets/css/stage.css。首頁第一張、橫列縮圖、動作及休閒、最愛與收藏卡。天際行者和巨鯊狂襲保留專屬入口。 | 真實點擊「立即遊玩」，使用 CMS 提供的遊戲頁，加入最愛、切換分類及語言 |
| AR-SL02 | 主圖與入口素材 | [六組 PNG／WebP](../../assets/records/game_center_record06_summit_limit.json)。I、M、D、ZH、EN、JA。真透明字標和無字圖分離。 | 6 組全解析度 RGBA 零差異。比較 360、390、820、1440 寬的 3 語版 |
| SL02.1 | 直式、圓體、按鈕音效與配音 | CMS 使用源泉圓體，冰川、按鍵、冰鎬與單一成年嚮導配音。 | 從遊戲中心進入後使用所選語言，無分享鍵 |
| SL02.2 | 雪豹有實際往上爬的動作，錯格移除 | CMS db28e6e 以 IMG016 攀冰、轉身，退修圖未納入。圖集記錄、製作原稿與音效均由 CMS 維護。 | 拉升、左右跨欄、登頂、失足與重試在 [CMS 測試](https://github.com/mootech-asia/cms_system/tree/db28e6e/event/20261230_summit_limit/qa) |

- [遊戲中心繁中](https://littlebow11549.github.io/games/?game=summit-limit&lang=zh-Hant) · [英文](https://littlebow11549.github.io/games/?game=summit-limit&lang=en) · [日文](https://littlebow11549.github.io/games/?game=summit-limit&lang=ja)。以 lang=zh、en、ja 開啟 [CMS 遊戲](https://mootech-asia.github.io/cms_system/event/20261230_summit_limit/?lang=zh)。CMS 主程式 db28e6e、上架提交 c8fab65。遊戲中心發布分支 claude/fervent-ride-4h0vjm，以該次 Deploy site 的結果為準。
- 自檢執行 `python3 tools/check_assets.py`，複核執行 `python3 tools/qa/summit-limit.py http://127.0.0.1:3216/ /tmp/center`，同時在 3215 提供 cms_system。local 只轉接 CMS 的網域。正式複驗把參數換成 `https://littlebow11549.github.io/games/`，走真實網址。測試通過條件為四種寬度三語圖像成功解碼、按鈕在可視區、語系正確、選冰後收取 120 枚試玩金幣、可回到其他輪播卡。
- 交付範圍為可遊玩的前端活動。未接真金、正式帳戶或金流。未使用玩家實體手機。視覺及嚮導發音待玩家最終確認。新作私有備份須遵守 CMS 的明確 OK 規則。

## 正式站入口與後續驗證

- 「遊戲中心沒看到」。發版提交 e7975945，合併 c9712906。[Deploy site](https://github.com/littlebow11549/games/actions/runs/52676248351) 已成功。2026-12-30 04:09 UTC 實際從沒有附帶參數的首頁進入，390 與 1440 都載入 shark16-r51，第一張是天際行者，巔峰極限卡數為 0。04:11 UTC 重測兩種寬度均取得 sl02-sh16，第一張雪豹卡與收錄卡皆可見。按「立即遊玩」進入 CMS，完成探路、攀登、收取 120 枚試玩金幣。檢查首頁、CSS、JS 與六張圖片共 9 個正式檔案指紋符合。
- [繁中直達](https://littlebow11549.github.io/games/?game=summit-limit&lang=zh-Hant) 可固定此款首圖，無參數首頁會輪播。繁英日 × 360、390、820、1440 寬均核對主圖、字標、收藏與連結，390 的三語和 1440 繁中另點進遊戲。日文收藏卡、動作和休閒篩選另驗。未使用實體手機。
- SL03、SL03.1 依玩家「爬得越高。風雪要越大」「滑入冰塊時要有音效」由共用 [CMS 遊戲 753f763](https://github.com/mootech-asia/cms_system/tree/753f763/event/20261230_summit_limit) 實作。上線路徑沿用，不另製作分叉。由 [CMS Pages](https://github.com/mootech-asia/cms_system/actions/runs/52679523904) 發版。保留語系、提示音開關、兩站入口與原先玩法。驗收時手指橫滑過五個發光格，不要點選，聽一次一格，點一下才會攀登。依站穩高度檢查山風、斜向飄雪、降動態和重玩重設。

## 貼到新對話

請接手《巔峰極限》SL03／AR-SL02。先讀 littlebow11549/games 的 claude/fervent-ride-4h0vjm 分支 docs/handoffs/2026-12-30-summit-limit.md，再查 mootech-asia/cms_system 的 main 分支 event/20261230_summit_limit。遊戲中心 c9712906 已驗入口，遊戲本體含 753f763 的七層風雪與滑入音效。保留全 2D 直式、兔比式全身攀登動畫、圓體、成年嚮導和移除分享鍵的決定。先核對玩家回饋與實機，玩家明說 OK 後再做新作私有備份。
