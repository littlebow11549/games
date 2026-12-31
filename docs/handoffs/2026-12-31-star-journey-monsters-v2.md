# 星之旅途 R6.8-monsters1｜十區怪物造型擴充

熊隊長確認每個地區十種不同怪物造型，而非同時十隻。保留原二十款普怪與十位首領；新增八十款獨立造型，合計一百種普怪和十首領。

- 原稿：04_idle_party/assets/source/pic/monsters-art10-v2/，十張透明 RGBA 母圖、catalog.json、QA.json、README、三張審稿圖。
- Runtime：04_idle_party/assets/runtime/pic/monsters-art10-v2/，八十張無損透明 WebP（15,108,926 bytes）。逐張與母圖裁切像素比對、透明邊界、SHA-256 和 58px 辨識檢查通過。原有素材不覆蓋，0 點。
- road-monsters.js 定義八十個新 ID／名稱／飛行屬性；主線每區十種普怪輪替，17/34 關原巡邏、50 關首領不變，副本怪物保留原設定。
- 普通 1、困難 1–3、地獄 4、夢魘 1 精英＋3 隊形保留。現有存檔、角色、獎勵、難度與戰鬥機制不改；沿用 road1 加寬道路及地面對齊。
- 測試：41/41 Node 測試通過；候選版以實際 Chrome Canvas 驗證 110/110 怪物名稱及圖像解碼、十區 320px 夢魘隊形；80 個新增圖檔全部載入。這是桌面 Chrome 小尺寸模擬，並非實體 iPhone 測試。
- 審稿：[01–05](../../04_idle_party/assets/source/pic/monsters-art10-v2/review_01-05.jpg)｜[06–10](../../04_idle_party/assets/source/pic/monsters-art10-v2/review_06-10.jpg)｜[58px](../../04_idle_party/assets/source/pic/monsters-art10-v2/review_58px.jpg)

版本：20261231-R6.8-monsters1
