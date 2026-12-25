
## ART-09a　R6.1 行軍與施招
新增角色 23 名沿用 17d 身分。六份 PNG 原稿在 source/pic/combat-r61，執行 node tools/pack-field-art.mjs 以各角共同比例對齊行軍和出招，輸出至 runtime/pic/combat-r3。每角 512×256 透明 WebP，取格、來源、雜湊見 records/idle_party_combat-r3.json。

## 戰鬥發光特效（2026-12-25）
- `runtime/pic/glow-fx/idle_party_fx_glow_hits_6x5.webp`：1152×960 黑底 RGB（加色疊加，黑即透明），6 欄×5 列、每格 192px。與 `02_brave_guy` 的 `brave_guy_fx02_glow_hits_6x5.webp` 同圖，由該處的 `tools/build-glow-hits.py` 重組自無盡之戰既有檔案。角色顏色由程式換色，不另存檔。
