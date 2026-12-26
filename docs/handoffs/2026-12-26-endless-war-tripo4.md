# EW-TRIPO-4｜四獸 Studio 建模前置

[比對圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/comparison.jpg) · [配件](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/props.jpg) · [輸入與逐隻驗收](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/README.md) · [前一版 Three.js 候選](2026-12-26-endless-war-four.md)

中央總監 → 美術收檔和角色動作 release/ew-four → terrain_qa 獨立檢查。AR-039 續單。本體 4 組四向、6 組配件三向。ImageGen 依原畫重整姿勢，保存原生稿及 768 方形送件稿。未更動遊戲、存檔、部署入口、模型或正式設定集。Studio 生成 0/4，沒有扣點。雲端共享 Chrome 控制元件啟動失敗，未開到 Studio，登入狀態、歷史任務、餘額、實際點數均待查。

採用共用庫 character-design、character-rig、[E14 四視圖](https://github.com/littlebow11549/skill-library/blob/f14a2b614081ef9eab9472cca0a584b283d97dcf/notes/games/handoffs/2026-12-22-t-pose.md)、[波特真實嘴部形變與小巴 AR-066](../art-requests/2026-12-24_3d-characters.md)。核對角色設定集、EW-FOUR 來源與 AR-076 夔設定。原三向 52° 俯視與此次正交要求不符。單足夔和無面帝江按物種處理。帝江只用決戰造型，不混舊稿。第一輪修正背尾方向及石指數，獨立 QA 後再修狍鴞低尾、兩組掌向，換破碎時輪及浮晶。圖面驗證不能取代網格驗收。待網站控制恢復，按上述輸入說明續作。

複核紀錄：terrain_qa 複驗 34 張 PNG，檔名、來源、尺寸與 SHA-256 一致。各組可見高度差最多 1 像素，最小邊距 80 像素，未見截斷。立體化後必驗帝江六足不融合與時輪缺口不補實。

## 貼到新對話

接手 littlebow11549/games 預設分支 EW-TRIPO-4，先讀 game-library/README.md、AGENTS.md、最新交接和 03_endless_war/assets/source/model/beasts/ew-tripo4-v1/README.md。使用已登入的 Tripo Studio 網頁版，查重、核對方向和私密設定，取得當次點數與熊隊長同意再送件。保留舊版，不把 Three.js 模型當成 Tripo。先展示高模比對再綁骨，另核對綁骨費用，玩家實機驗收前不改正式版。
