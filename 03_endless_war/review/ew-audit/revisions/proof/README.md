# EW 三輪複審・個人大招和合力技
2026-12-29，僅美術複審與 ?auditReview=3 試玩採用，未改正式預設或傷害判定。

六張原生 PNG 每格 400×250，左欄原版，右欄複審版。順序皆由上而下。Chromium WebGL 以原檢視台 stage.js 實際渲染，無社群、選單或戰場遮擋，並非整場戰鬥截圖。未在實體手機量測效能。

- weiyan_ult、bond_weiyan_shenting（0.15、0.45 秒）移除衛焰雙翼的 28 枚火羽，保留爆發、地裂、焰環、沈霆雷擊。
- baizhi_ult、bond_shenting_baizhi（0.15、0.45 秒）移除白芷九尾，保留追擊、光環與落雷。
- hailan_ult、bond_hailan_shipo（0.12、0.28、0.49、0.76 秒）海瀾改成隨傷害方向推進的雙層捲浪、泡沫與拋物水珠，合力技沿石破地裂分流。兩道浪共一次繪製，水珠一次，重用原有噪聲紋理。海瀾攻擊範圍 14×6，石破合力 16×7。
- 其餘五招同時取樣，左右畫面無差異（逐像素 RGB 絕對差合計大於 20 的像素為零）。結果列於 qa-png.log。

驗證由 03_endless_war 目錄執行。靜態站根目錄亦為 03_endless_war。

```
node --import ./tools/tests/register.mjs --test tools/tests/{ink-fx,audit-hero-casts,team-motion,cast-motion}.test.mjs
node tools/tests/audit-hero-browser.cjs http://127.0.0.1:8079 /tmp/heroQA
```
