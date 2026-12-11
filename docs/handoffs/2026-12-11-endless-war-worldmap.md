# 《無盡之戰》AR-040 世界地圖

已交付 1080×1920 世界地圖兩態與六枚無字節點。五個公開區域以各自的地標辨識。鏡淵使用 cover33 v2 的青銅鐘造型，鎖定時其名稱、圖示和古鐘都不顯示。[兩態與六區節點總覽](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar040_worldmap_review/worldmap-overview.png)

- 完整的 `locked` 和 `unlocked` 圖可直接作底圖。分層版本共用 `base`，選一張 440×380 透明層疊在 (628, 60)。六枚地標以圖釘底部中央對位，顯示 44 CSS px；88 px 介面圖與 256 px 母檔各六張。[素材目錄](../../03_endless_war/assets/source/pic/ui/ar040_v2/) · [11 關對照、節點座標與解鎖條件顯示](../../03_endless_war/assets/records/ar040_worldmap_review/layout.json)
- 地圖原畫 941×1672，兩張疊圖各自保留原生 PNG。節點母設計保存為六張 SVG，可獨立修改。[原檔 ZIP](../../03_endless_war/assets/source/pic/ui/ar040_v2/endless_war_ui_worldmap_native.zip) · [來源與製作參照](../../03_endless_war/assets/records/ar040_worldmap_review/art-direction.json)
- 已驗證兩狀態只有鏡淵所在範圍的像素改變，並核對兩組節點顯示清單、PNG 尺寸及透明度。以 390×844 選單原截圖製作手機合成示意，美術待驗收，當時尚待正式接入。[鎖定示意](../../03_endless_war/assets/records/ar040_worldmap_review/phone-locked.png) · [解鎖示意](../../03_endless_war/assets/records/ar040_worldmap_review/phone-unlocked.png) · [SHA-256](../../03_endless_war/assets/records/ar040_worldmap_review/manifest.csv)

正式入口已接入，流程、存檔解鎖判斷與版本記錄見[世界地圖選區接入](2026-12-11-endless-war-engineering.md#世界地圖選區接入)。
