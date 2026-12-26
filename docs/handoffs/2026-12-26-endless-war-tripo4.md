# EW-TRIPO-4｜高模階段紀錄

熊隊長已核准四獸造型。[最新遊戲版與交接](2026-12-26-endless-war-tripo4-runtime.md) 取代以下舊進度。後續製作零追加扣點。

## 原始高模送審時狀態

**禁止重送或追加扣點。** 四本體及六配件已生成。依[任務帳](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/README.md)，每件 70 點，共 700 點。夔為 AR-052／076 共用母模。尚未核准減面、綁骨、動畫或接入遊戲。

[四獸正背面總覽](../../game-library/records/ew-tripo4-highpoly-qa/asset.jpg) · [原始檔複驗紀錄](../../03_endless_war/assets/review/ew-tripo4-highpoly/verified-9e44f72.json)

| 本體 | 目前可見差異 | 原始高模驗收 |
|---|---|---|
| 小型巨獸 | 四指、岩甲保留。紅晶偏霧面 | [五視圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/01-miniboss01/review/original_art_comparison.jpg) · [轉台](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/01-miniboss01/review/original_360.mp4) |
| 夔 | 鬃毛分色較淡，背面金邊 V 帶缺失 | [五視圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/02-kui/review/original_art_comparison.jpg) · [轉台](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/02-kui/review/original_360.mp4) |
| 狍鴞 | 雙角、四蹄與腋眼保留。毛髮與甲片分色較弱 | [五視圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/03-paoxiao/review/original_art_comparison.jpg) · [轉台](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/03-paoxiao/review/original_360.mp4) |
| 帝江 | 四翼六足及無面保留。側面厚度較薄 | [五視圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/04-dijiang/review/original_art_comparison.jpg) · [轉台](../../03_endless_war/assets/source/model/beasts/ew-tripo4-highpoly-v1/body/04-dijiang/review/original_360.mp4) |

複驗基準為 9e44f72。四本體、戰旗、吊墜共 24 個分卷，逐件依序重組後驗證整件 SHA-256、位元組數及 GLB 標頭。18 張獨立 4096 × 4096 貼圖均與 GLB 內嵌位元組一致。各本體 QA 的來源雜湊與三角面數符合清單，四段 480 × 480、48 幀、4 秒無聲轉台可完整解碼。正背總覽按輪廓排版，原比例以五視圖及轉台為準。此批僅驗檔和審圖，不代表造型核准或可直接用於遊戲。腰瓶、破碎時輪、六鈴腰帶及浮晶由 Kevin 另行歸檔，未列入本次六件複驗。

## 高模時期交接原文（已過期）

接手 EW-TRIPO-4，先 fetch 最新預設分支並查 LIB-01、E14、任務帳及後續 QA。十組皆已付費生成，禁止重送。先等熊隊長確認造型。核准後才處理遊戲 LOD、非人形骨架、實際口部開合（帝江維持無面）及原地動作。付費綁骨另報點核准。夔雷槍走特效；保留時輪缺口、六鈴和浮晶，維持遊戲尺寸、介面與機制，實機驗收後再決定上線。

---

## 歷史紀錄｜以下為 4c48ead 送件前的狀態，已由上方進度取代

### EW-TRIPO-4｜四獸 Studio 建模前置

[比對圖](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/comparison.jpg) · [配件](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/props.jpg) · [輸入與逐隻驗收](../../03_endless_war/assets/source/model/beasts/ew-tripo4-v1/README.md) · [前一版 Three.js 候選](2026-12-26-endless-war-four.md)

中央總監 → 美術收檔和角色動作 release/ew-four → terrain_qa 獨立檢查。AR-039 續單。本體 4 組四向、6 組配件三向。ImageGen 依原畫重整姿勢，保存原生稿及 768 方形送件稿。未更動遊戲、存檔、部署入口、模型或正式設定集。Studio 生成 0/4，沒有扣點。雲端共享 Chrome 控制元件啟動失敗，未開到 Studio，登入狀態、歷史任務、餘額、實際點數均待查。

採用共用庫 character-design、character-rig、[E14 四視圖](https://github.com/littlebow11549/skill-library/blob/f14a2b614081ef9eab9472cca0a584b283d97dcf/notes/games/handoffs/2026-12-22-t-pose.md)、[波特真實嘴部形變與小巴 AR-066](../art-requests/2026-12-24_3d-characters.md)。核對角色設定集、EW-FOUR 來源與 AR-076 夔設定。原三向 52° 俯視與此次正交要求不符。單足夔和無面帝江按物種處理。帝江只用決戰造型，不混舊稿。第一輪修正背尾方向及石指數，獨立 QA 後再修狍鴞低尾、兩組掌向，換破碎時輪及浮晶。圖面驗證不能取代網格驗收。待網站控制恢復，按上述輸入說明續作。

複核紀錄：terrain_qa 複驗 34 張 PNG，檔名、來源、尺寸與 SHA-256 一致。各組可見高度差最多 1 像素，最小邊距 80 像素，未見截斷。立體化後必驗帝江六足不融合與時輪缺口不補實。
