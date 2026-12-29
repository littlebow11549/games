# EW-AUDIT.3.3 · 中央車站相同操作複測

[六人左右對照，16 秒無聲影片](EW-Game-R3.mp4) · [每步測量及指令](play/run.json)

遊戲提交 7baf4d12，以 Chromium 390×693 觸控視窗，開發模式進入 1-1。用原有換人系統輪流切換六人。左為預設，右為 auditMotion=1 及 auditReview=3，無整批插畫切換。先載入實際模型，固定種子及控制指令，以每秒 60 步推進，5 步擷取 1 幀，中央畫面放大兩倍。不含 DOM，前景有時會擋住人物。為了同一鏡位，關閉全遊戲預取，並未測試網路載入或裝置 FPS。

每人兩輪各 156 步，切換動作的幀號、動作、連段編號與位置（小數四位）相同。候選版逐步測得蒙皮未低於地平面。試玩完整關卡與使用者驗收仍待進行。此段測不同版本整體行為，單獨關節修正另見 [對照 PDF](../../../03_endless_war/review/ew-audit/motion/skin/review.pdf)。

重跑可另行複製腳本及相關目錄，避免改寫歷史影片。站根為 03_endless_war，執行 node gameplay.cjs http://127.0.0.1:8069 後用 bash join.sh 串接，需 Chromium、Playwright、ffmpeg、Noto CJK 字型。原尺寸無聲影片各六支在 play/。
