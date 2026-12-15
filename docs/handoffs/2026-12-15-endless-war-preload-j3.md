# 《無盡之戰》J3　評測確認框與素材預下載

2026-12-15 ｜ 03 程式、10 介面 ｜ 版本 `20261215j3`

[正式遊戲](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&v=20261215j3) · [部署紀錄](https://github.com/littlebow11549/games/actions/workflows/pages/pages-build-deployment)

## 改動範圍

- 首頁長按五秒叫出評測確認。保留「取消」自動聚焦與 Enter 安全預設，移除觸控引起的矩形白框。鍵盤 Tab 切換時在同款確認鍵內顯示貼合斜邊的深色焦點線。高對比模式保留系統提示。未調整尺寸、遊戲規則、存檔、按鈕配色或排列。
- 啟動時預先解碼首頁、評測圖、地圖節點、當前地圖及關卡主視覺，設有逾時保護。首頁就緒後以三個低優先請求接續預下載。遊戲退到背景或離線時暫停派新工作，回到前台或連線後續跑。失敗項目延遲重試一次。
- 選關、評測選單和劇情切換會提升相關素材的優先順序。進場劇情與模型、地形準備並行，必要模型完成才進入戰鬥，沿用原有錯誤處理。劇情首圖等待時沿用載入背景，後續場景在解碼後切換。片頭保留使用者點擊播放的手勢。
- 清單含 930 個檔案，共 569,746,558 bytes。包含 runtime、review 的圖像、字型、模型與動作、影音、字幕，以及部分延後使用的 CSS 和 JSON。原本啟動即讀取的資料另計，巨靈、鏡淵和結局 JS 模組在首頁後預匯入。

## 維護與限制

所有遊戲相關路徑以 `03_endless_war/` 為根目錄。

| 檔案 | 用途 |
| --- | --- |
| css/expedition.css、css/expedition-focus.svg、js/ui/quick-pass.js | 240 × 62 向量焦點線、按鈕及評測選關 |
| js/main.js、js/ui/story.js、js/ui/review.js、css/game.css | 啟動、入場和首圖銜接 |
| js/core/preload.js、asset-worker.js | 佇列及限定遊戲路徑與清單的快取。支援影音 Range，略過網頁導覽及未知版本 |
| tools/art/asset-list.mjs、data/asset-list.js | 從實際檔案產出 SHA-256 前 24 碼。版本更新沿用內容相同的快取，清除過期鍵 |
| js/version.js、tools/tests/preload.test.mjs | 快取版本及清單、優先序、分段讀取回歸測試 |

更換素材後執行 `node tools/art/asset-list.mjs`，同步提交清單並更新 js/version.js。執行 `node tools/art/asset-list.mjs --check` 和 `node --test tools/tests/*.test.mjs`。部署時保留遊戲根目錄的 asset-worker.js，使用 HTTPS。

第一次完整預下載約 570 MB，行動網路也會下載。首頁不會等全部內容下載完才顯示。冷啟動後立即跳關、空間不足、無法使用 Service Worker 或網路中斷時仍可能看到載入過場。快取受瀏覽器管理，清除網站資料後需重載。本次未快取入口 HTML，也未承諾離線冷啟動。

## 驗收紀錄

- Node 共 399 項通過。同步既有測試假 DOM 的 dataset、append 移動節點行為、評測按鈕順序及操作說明翻譯參數。未更動這些文案和功能。
- 本機 Chromium 模擬手機，390 px 長按對照並檢查鍵盤焦點。375 px 停用 Service Worker，將評測圖片延遲 1.8 秒後測試長按、Tab、Shift+Tab、Enter。
- 378 × 672 測試載入、首頁、片頭、世界地圖、選關、劇情、載入過場、簡報、戰鬥、暫停十個畫面，無頁面錯誤。沿用 tools/qa/ui-flow.cjs，外部測試副本改用整數 9 比 16，持續動態的開始行動以座標強制點擊。
- 本機確認 930 / 930 筆快取，重新整理後新增預下載 0 筆。在已開啟的遊戲斷網播放片頭、顯示地圖、讀取模型及音樂。首段、尾段、開放範圍回 206，超出檔案長度回 416。
- 未用實體 iPhone 或 Android 驗收。提交時待 GitHub Pages 部署，正式狀態依部署紀錄及線上 js/version.js 為準。
