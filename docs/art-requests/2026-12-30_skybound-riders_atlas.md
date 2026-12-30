# AR-SR15｜天際行者飛行地圖

2026-12-30 熊隊長要求「每個場景要有地圖設計」。中央交由 game-scene 城市組 characters、地貌組 desert、game-ui 與 game-engineering 中央、game-qa 獨立複核 release_review。工單 [SR-12.2／SR-15](../../05_skybound_riders/PLAN.md)。沿用 AR-SR01 已核准的遊戲中心美術、字標與 AR-122 五位飛行者。無外部生成或扣點。

## 使用情境

- 手機預設直拿，旋轉手機可改橫向。桌上電腦預設直式。選擇場景可打開地圖、讀懂出發位置及地標。實飛可核對自己、機首、目標、航線和鄰近地形。
- 使用一致的公尺制世界座標，正北對應 −Z，向東 +X。每張方形地圖以其中心為錨，邊界為中心加減半圖幅。圖框、繁中／英／日地名、起點、機首及任務進度由介面繪製，底圖不烘字。
- 飛行當下保留核心視野。戰術操作不得搶搖桿及技能觸點，打開詳圖時暫停物理與倒數。避免在飛行幀重新生成地貌或讀回 WebGL。限制同時解碼數量。

## 規格與交件

|素材編號|用途|製作依據|承辦|
|---|---|---|---|
|atlas01～04|台北、上海、東京、好萊塢全圖|地勢、水系、道路與城市輪廓|characters|
|atlas05～08|四都市區詳圖|出生點、地標、城市街區、橋梁及八門路線|characters|
|atlas09|大世界總覽|山稜、沙丘、湖泊、海岸與七區的相對關係|desert|
|atlas10～16|沙丘、森林、瀑布、雪山、峽谷、群島、海岸|每區獨立構圖，對照原始地形、植被、建物、出發點及八門路線|desert|

- 在 `05_skybound_riders` 中以 `assets/source/pic/atlas/skybound_riders_atlasNN_用途.png` 封存原稿，以 `assets/runtime/pic/atlas/` 同名無損 WebP 交付。禁止以小圖放大充數。每張至少 1024 × 1024。各圖位置與公尺範圍記錄在 `js/atlas/cities.js` 及 `js/atlas/wild.js`。製圖程式歸檔於 `tools/atlas`。
- 台北用專案既有街廓與地形資料。所有台北地圖畫面均附 © OpenStreetMap contributors、ODbL 及 [資料來源與下載](../../05_skybound_riders/flight/data.html)。其他城市和大世界以遊戲空間為依據，不能宣傳為實際導航資料。
- 驗收包含原圖對照、圖內可飛地標、三語、直式和橫式操作、航線及導航方向、舊機與窄畫面的可讀性、遊戲中心實際入口。保留實畫證據於 game-library，通用做法同步 skill-library。
