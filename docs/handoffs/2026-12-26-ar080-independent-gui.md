# AR-080 小巴隊長獨立 GUI 元件 v1｜交接 Claude
分支 claude/fervent-ride-4h0vjm；先 fetch 最新，禁止 force push。熊隊長認可後才接入。
- 58 PNG / 4 原生母圖 / 兩張檢查圖 / QA 與提示詞已在 01_memory_crash/crew/assets/source/pic/gui_v2/；具體接入與檔案索引看 AR080_GUI_COMPONENTS_README_v1.md。
- 以既有五章、60 獨立地標、七道具、數字、單獨挑戰三按鈕為基準，不重做，不覆蓋正式檔。三語維持程式排版。
- 先建非正式預覽，提取候選 WebP/PNG 或 CSS 9-slice，保持棋盤格、座標、觸控、倒數、玩法。模式與狂熱只切換資產。地標無新增鎖關。
- 實測 320、390 CSS px 與桌機 Chrome，包含開始/模式切換/目標/Combo/按鈕與開關各狀態/暫停結果/回到地圖，提供實機截圖及版本資訊給熊隊長。此批尚未執行 runtime 測試，不代表正式上線。
- 工具 GPT ImageGen 原生母圖，Pillow/NumPy/Scipy 切圖與 alpha、尺寸、色相統一；無額外外部付費服務。