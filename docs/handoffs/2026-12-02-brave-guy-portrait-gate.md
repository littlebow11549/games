# 勇氣超人：手機／平板直式選單與過場，戰鬥可直橫切換

- 基準為獨立分支 work/brave-portrait-gate，源自正式分支 473d089。沒有合併其他本機候選變更；歷史構圖巡檢不等於此版本的實作。
- 手機或平板橫拿時，入口 iframe 展開到可用螢幕範圍。戰鬥承接目前場景、進度與計時，無需手動按切換，也不重載。桌面原有入口不變。
- 主選單、選關、角色選擇、暫停選單、結算、開場、劇情對話、Boss 過場與片尾都需要直式。橫拿時由全螢幕模態提示攔截觸控與鍵盤；原有場景內容保留。回到直式自動恢復。程式不要求也不模擬系統旋轉鎖。
- 開場已播放部分在等待時停止累計；新過場可預載圖，但正式開始、動態及該段音效不觸發；續播從停下時刻接續。新劇情台詞會等轉正才出現。沒有修改戰鬥平衡、美術貼圖或存檔結構。
- 入口 index.html、play.html、css/orientation-gate.css；狀態由 js/orientation-gate.js、main.js、opening.js、cinematics.js 管理。新快取鍵是 20261202portraitgate。提示為內嵌向量圖，沒有新增圖片檔。
- 自檢：Node 遊戲測試共 78 項通過。Chrome 由實際 iframe 入口測過 568×320、844×390 及 390×844、左右橫拿、主選單阻擋、序章暫停、場內對話、戰鬥不停止、暫停選單、Boss 勝利與失敗各自等待轉正後從頭開始播，途中再橫拿暫停，以及直式結算和桌面入口保留。Boss 勝負以既有測試入口觸發，並非打完整關。尚未在 iPhone Safari 或 Android 真機驗證。
- 重現：從 repo 根目錄執行 node --test 02_brave_guy/tools/orientation-gate.test.mjs 與 node 02_brave_guy/tools/orientation-browser-check.cjs。後者需要 Chrome 與具備 WebSocket 的 Node。可選 CHROMIUM_PATH 指定瀏覽器執行檔，CAPTURE_ORIENTATION 啟用系統暫存截圖。
- 發布狀態：獨立分支本機候選，未上傳、未部署。若要發版，只合併本次提交並檢查最新正式分支，勿把另一分支尚未合併的修改帶上。