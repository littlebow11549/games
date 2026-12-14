# 設定集同步工作

`game-artbook` 隨遊戲製作部門一起開工。先執行 `node tools/gate/department-skills.mjs game-artbook`，讀 [部門指引](../../.claude/agents/game-artbook.md) 和當期設定集的來源索引。以下指令使用 Python 3.11 以上和 Git，在倉庫根目錄執行。

## 每次有視覺更新

1. 每次完整執行 `node tools/gate/gate.mjs --game 03_endless_war`，自動列出已登錄遊戲從追蹤基準到工作區的新增、修改、刪除，包含已提交、暫存和未追蹤素材。單獨檢查某個模塊時則由同步部先跑下列掃描。程式、樣式、遊戲資料與語系可能影響畫面，也列入待核對。工具、舊書輸出和第三方引擎不列入。遊戲發布與畫冊驗收分開，影片可先上，未完成書稿必須留在交接。
2. 對照實際發行分支、鏡頭、台詞及實機截圖。試玩版另開工作副本。只改邏輯的檔案記錄免收原因。刪除或改名的素材同時檢查舊頁、相關取圖規則與外部來源，後兩者不能只依 Git 路徑判斷。任何遊戲畫面修改提案先附每一項的截圖與原因，交使用者確認。
3. 將核准素材的 SHA-256 和圖版位置填到 `tools/artbook/<遊戲>.json`。用 `--prepare` 在獨立工作目錄製作無損圖版和頁碼對照。手動替換書稿來源前先把原版整冊及編輯稿留存至該版 Archive。視覺舊稿轉備選，不得刪除遊戲故障備援。
4. 在工作副本排版並重製完整 PDF、手機分冊、目錄和讀取器。使用相同的圖版設定執行 `--verify-pdf`，按頁比對 PDF 內嵌影像的解碼像素。這只核對已指定圖版。頁面上是否遮擋、裁切、用字及選圖正確仍須總監逐頁看圖。若使用拼版、轉色或跨頁合成，工具無法比對時應以原圖與最終畫面人工重驗並附證據。
5. 獨立 QA 驗下載檔、手機畫質、章節次序、版本及連結。中央在所有待辦都有收錄或免收紀錄後才把 `base` 推進至已驗收版本的遊戲提交，保留交接紀錄。不可只因上線或輸出圖版便推進。設定集交付前執行 `--check`，有未結清差異時回傳 1，空清單回傳 0。缺少歷史、工具或權限時視為待查，不能當成已同步。

```sh
python3 tools/artbook/sync.py --game 03_endless_war --report ../book-review/pending.json
python3 tools/artbook/sync.py --game 03_endless_war --prepare ../book-review/plates
python3 tools/artbook/sync.py --game 03_endless_war --prepare ../book-review/plates --verify-pdf ../book-review/full.pdf
python3 tools/artbook/sync.py --game 03_endless_war --check
node --test tools/artbook/sync.test.mjs tools/gate/department-skills.test.mjs
```

## 圖版與版本

- `base` 為完整 Git 提交，必要時可用 `--base <提交>` 指定較早基準。淺層檢出缺基準時需先取得該提交。新遊戲先放同名 JSON 並寫入基準，才會接入完整閘門。
- `slots` 以遊戲根目錄相對路徑為鍵。每個 `plates` 項依序為頁碼、全冊唯一的圖版代號、從零開始的幀號。靜態圖的幀號填 `null`，原檔直接複製。影片以 FFmpeg 依幀號擷取原尺寸 PNG。模型、著色器、介面或美術字改動需提供經核准的實際遊戲截圖，不能用模型縮圖交差。
- 同名圖版換版前先按舊檔 SHA-256 封存至工作目錄的 `Archive/`，重驗後才替換。使用 `pending.json` 對照檔名、幀號與校驗值。來源變更未再次核准時不重製，舊圖版即使仍在工作目錄也不得使用，禁止按目錄全收。PDF 檢查使用 PyMuPDF，只讀取書稿。
- 《無盡之戰》第五版共 224 頁。2026-12-14 核對的可編輯稿為工作區 `BookV5/src/build.py`、`pages.txt`、`j7.py`、`assets.tsv`、`parts.json` 及相依檔，依賴 `EW-Artbook-V3.pdf`，成冊為 `EW-Artbook-V5.pdf`。不要用倉庫早期的 `artbook/build_visual_book.py` 覆蓋第五版。移轉工作環境時須一併取回這些來源。追蹤從 7c8f1ab 開始，尚未追溯核對舊書全部歷史。帝江對照第 194 頁，神炎畢方對照第 202、203 頁。鐘樓素材只在試玩版列候選。
