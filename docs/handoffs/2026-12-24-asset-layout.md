# 2026-12-24 全遊戲資料夾結構統一、歸檔與無損瘦身

## 使用者要求

整個 game 資料夾瘦身、圖片盡可能無損、沒用到的圖歸檔、整理資料夾結構，每個遊戲一致並標準化。

## 改動

- 四款遊戲一律只從 `assets/runtime/` 載入。`source`、`records`、`_alternate`、`tools`、星之旅途的 `server`／`ops` 都不再發布（`_config.yml`）。
- `runtime/` 下統一為 `pic/ audio/{music,sfx}/ video/ fonts/ models/`；《勇氣超人》另保留 `stage-art/`。
  - 記憶水晶：載入檔由 `assets/source/` 搬到 `runtime/`。
  - 勇氣超人：音訊由 `source/` 搬到 `runtime/audio/`；`runtime/lossless/pic/` 併入 `runtime/pic/`；字型併入 `runtime/fonts/`。
  - 無盡之戰：`runtime/{bg,bless,cg,fx,icons,portraits,ui}` 併入 `runtime/pic/`；`assets/review/` 併入 `runtime/{pic,video,audio}/`。
  - 星之旅途：原本已符合，只歸檔。
- 未引用的圖搬到各自的 `assets/_alternate/`，README 寫明來歷。沒有刪除任何素材。
- 發布的 210 張 PNG 以 oxipng 重壓，逐張比對 RGBA 像素與色彩描述檔一致。
- 《勇氣超人》小天使／惡夢超人的 6 張大招字圖原本放在不發布的資料夾，正式站為 404；移到 `runtime/pic/titles/` 後恢復。
- 《勇氣超人》模組版本鍵統一，修正同一模組以兩個版本鍵載入的問題。

搬移對照：`assets/records/game_center_layout-moves-2026-12-24.json`。舊交接文件中的路徑是當時紀錄，不回改。

## 結果

發布內容 1,514.9 MB → 1,399.3 MB，3,860 檔 → 約 3,090 檔。其中大部分來自停止發布母稿、紀錄與未使用圖，PNG 無損重壓約省 3.2 MB。Git 歷史容量不會因此變小。

## 檢查

- `python3 tools/check_assets.py`：`Asset layout OK`。
- 02／03／04 測試以相同環境對照改動前後，沒有新增失敗；既有失敗維持原狀。
- 本機以發布規則組出的網站，用瀏覽器開啟首頁、四款遊戲與各關卡，沒有缺檔。

## 未驗證

- 《星之旅途》登入後的畫面（本機沒有帳號服務；該遊戲只歸檔與重壓，沒有改路徑）。
- 實體手機。
