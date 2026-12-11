# 《無盡之戰》AR-050 選關主視覺

依使用者「一次出完」交付五區十關的選關美術。1-1 中央車站沿用定案 style01 v2，1-2 反應爐街區取用先前已提交的朱厭與手機預覽。本次補齊 2-1 至 5-2 八張無字圖，供總監與使用者一起審稿。

[十關總覽](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar050_stage_keyart/stage-overview.png) · [逐關隊伍、原生尺寸與雜湊](../../03_endless_war/assets/records/ar050_stage_keyart/manifest.csv) · [1-2 簡報示意](../../03_endless_war/assets/source/pic/keyart/endless_war_keyart_1-2_review_390x844.png)

- 選關圖交付為直式 1080×1920 PNG。八張新稿等比例縮放至滿版、上緣對齊裁切；七張原生為 941×1672，5-2 原生為 916×1717。原生尺寸版本收在[八張原稿 ZIP](../../03_endless_war/assets/source/pic/keyart/endless_war_keyart_2-1_to_5-2_native.zip)。
- 已逐關核對三人隊伍、前景與地標。2-2 的相柳有九個分開的人面；3-2 用衛焰、白芷、海瀾；5-1 保留一眼與局部鱗甲，5-2 呈現燭龍全身。十張已檢查 PNG 可解碼、輸出尺寸與 SHA-256。構圖提示及設定圖檔名見[製作紀錄](../../03_endless_war/assets/records/ar050_stage_keyart/art-direction.json)。
- 合併狀態為美術母圖交付待驗收。選關程式、執行用 WebP、正式發布及真機換關測試屬後續接入。

## 冷快取試滑紀錄｜2026-12-11

- 把十張 WebP 映射暫接隔離版、保留原選關程式，將 1-2 回應延遲 1.25 秒。Chromium 390×844 在第 580 ms 已無可顯示的背景：舊圖轉場結束移除，下一張還沒解碼。
- 候選做法：保留舊圖，等新圖 `decode()` 成功後才開始動畫；新圖動態進場時讓舊圖不透明地留在底下。用序號丟棄過期下載，無圖／解碼失敗保留舊圖。首次冷啟動沒有舊圖時用標題圖作備援。
- 隔離版 Chrome 通過十關、前後滑、1.25 秒冷載、快速連滑、404、減少動態；120 個抽樣點均有已解碼背景完整覆蓋。另用 Chrome 觸控輸入測離線 1-1 → 1-2 → 1-1。尚未測實體 iPhone Safari。
- 此紀錄不是畫稿驗收或正式接入。未修改共同分支程式、映射或執行圖檔；預覽與候選程式另附交件。
