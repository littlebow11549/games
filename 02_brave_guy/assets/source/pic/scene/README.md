# 場景概念圖與正式母檔

AR-027 的現役完整構圖與原生分區繪稿分關保存於 `map_<關卡>`。遊戲載入已配準的無損 WebP。詳見[檔案與雜湊對照](../../../records/brave_guy_ar027_production_tiles.json)。

2026-12-04 正式 3D 場景另依 `map_<關卡>` 歸檔網格與村落碰撞配置，兩張材質原圖放在本目錄。重製時按各關版本查閱[正式交付與原始檔對照](../../../records/brave_guy_record58_campaign_mesh_sources.json)。以下為早期概念圖交付紀錄。

- 設計需求與每關提示詞：[`../../../records/brave_guy_record57_scene_upgrade_brief.md`](../../../records/brave_guy_record57_scene_upgrade_brief.md)
- 檔名：`brave_guy_scene{編號}_{關卡}_{英文代號}_concept.png`；重出加 `_v2`、`_v3`，舊稿保留。
- 品質基準：`brave_guy_scene01_1-0_dorm_concept.webp`（使用者 2026-12-03 認可）。
- 這裡是原稿參考，不直接載入遊戲；3D 依此建模。

| 編號 | 關卡 | 狀態 |
|---|---|---|
| 01 | 1-0 宿舍房間 | 參考圖已認可；3D 預覽（`js/stage-art/dream-dorm.js`）待驗收 |
| 02–16 | 其餘 15 關 | 使用者 2026-12-03 全部驗收通過；3D 預覽（`js/stage-art/concept-stages.js`）製作中 |

每關原稿、尺寸、雜湊及驗收狀態見 [交接紀錄](../../../../../docs/handoffs/2026-12-03-brave-guy-scene-upgrade.md)。
