# 備選音訊

2026-11-20使用者要求直接刪除確認廢棄的視覺半成品，本目錄的舊圖、錯版及驗收頁已刪除。詳見docs/reports/2026-11-20-retired-assets-removed.json（repo相對路徑）。

目前保留audio-unused：包含原始匯入音效、備選聲音及歷史音訊；使用者先前明確表示要從未套用的音效中挑選替換，因此未把「目前沒播放」等同廢棄。現役音訊由assets/manifest.json決定。

## AR-002｜1-1 放學走廊


- AR-022 [水渠旁溫室疊畫](AR-022_1-1-greenhouse-paintover.png) 是 1-1 以實機畫面繪製的方向稿，待驗收。[來源與製作紀錄](../../../docs/handoffs/2026-12-04-brave-guy-greenhouse-paintover.md)

- AR-023 的全關概念圖與現役學生比例預覽歸檔在 [campus-route](campus-route/)，尺寸、製作狀態及樣段規格見 [3D 構建規劃](../../../docs/handoffs/2026-12-04-brave-guy-campus-3d-plan.md)。

- AR-026 [全關視覺審稿](stage-map-review/) 保存 1-1 之外各關的新全圖原稿，供核稿與後續高密度拼接參考。

- [2-1 黑森林手繪方向稿](stage-map-review/brave_guy_scene06_2-1_bridge-art-target.png)：2026-12-09 以現行拼圖的完整構圖作參考所繪，原生 1122 × 1402 PNG。待驗收，未接遊戲，不取代已使用的母圖。[製作與後續驗證](../../../docs/handoffs/2026-12-09-brave-guy-walk-route-perspective.md)。

## 2026-12-24 歸檔

- `audio-unused/imports/`、`audio-unused/clean/brave_guy_sfx58_guilt_crack_clean.wav`：原始匯入音效包與未採用的裂紋音，遊戲不載入。
- `character-dialogue/` 內 6 張 `brave_guy_ui10`～`ui15` 大招字圖仍在使用，已移到 `assets/runtime/pic/titles/`。
