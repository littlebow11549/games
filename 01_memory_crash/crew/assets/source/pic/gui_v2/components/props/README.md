# AR-080｜補齊小巴隊長棋盤道具 V1

2026-12-26 依熊隊長要求，盤點全部 60 關與三種獨立挑戰的現行規則及獨立美術。七種尚為 Canvas 簡圖/疊圖的道具全部製作新設計；普通寶箱與危險水晶保留 V3。交付僅美術和盤點，未改 runtime、未接入正式版，不扣 Tripo 點數。

七張各 1024×1024 透明 PNG；原生 GPT Image 1254×1254，以 System.Drawing HighQualityBicubic 等比輸出；alpha_qa.txt 為各檔 alpha 與尺寸檢查，冰封中心 alpha=0。pug-crew_prop_review_v1.png 是審稿板，包含 32/44px 靜態可讀性、現有宝箱/陷阱比例參照；冰封在既有藍色水晶之上，倒數 14 僅為示意程式排字，原稿沒有字。

## 造型提示詞
全體：SINGLE 1024×1024 transparent PNG game board item, match premium clean faceted toy-crystal approved chest/hazard style. Glossy restrained 3D gemstones, soft upper-left highlights, dark clear contours, saturated jewel colors, minimal ornament, readable at 32×32. Center, 10% clear margins; transparent alpha, no background, extra objects, numbers, text, watermark.

- power_row：horizontal starblade, deep cyan elongated octagonal crystal, bright double horizontal arrow, gold end accents, wide silhouette.
- power_col：vertical starblade, deep cyan elongated octagonal crystal, bright up/down double arrow, gold end accents, vertical silhouette.
- power_blast：compact amber-orange round gem, radial golden faceted crystal tips, ivory star core, distinguish from red X hazard; positive power.
- power_color：lavender spherical crystal with six colored jewel nodes, small silver connections and central ivory star, distinctive multicolor silhouette.
- timed_bomb：dark navy graphite fictional timer crystal, red-orange segmented rim, blank dark center for countdown; no numbers, fuse, wires or real weapon design.
- ice_overlay：square translucent cyan frost rim with crystalline corners; center completely transparent (at least 62% of width) for existing gem, no gem rendered inside.
- treasure_locked：match approved cobalt violet faceted chest, gold lid and trims; prominently sized icy-blue polished padlock with silver shackle on front.

參考：gui_v2/pug-crew_prop_review_v3.png、gui_v2/pug-crew_prop_treasure_v3.png；六種既有水晶來自 assets/runtime/pic/gems/memory_crash_ui04_gems_01.webp。完整盤點見 PUG_ART_GAMEPLAY_AUDIT.md，逐關配置見 level_inventory.csv。

## 接入約束
- View / GlowView 共同使用，逐個狀態對應 JS 的 row/col/blast/color/bomb/ice/locked；不替換六種水晶或原本 treasure/mine。
- 計時環、秒數、倒數緊急紅閃由程式；冰封疊在水晶之上，消除後移除；上鎖箱第一次清除變正常箱，第二次才領到。
- 造型僅供目前美術驗收；由 Claude/整合者接入預覽並測試。點擊爆破連鎖屬另行隔離程式預覽，正式玩法未改。
