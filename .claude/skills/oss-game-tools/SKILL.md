---
name: oss-game-tools
description: 考慮在本 games repo 引入外部開源遊戲工具（特效 Effekseer、尋路 Recast Navigation、體素 Godot Voxel、骨架動畫 ozz-animation 或同類）時使用。列出各工具與本 repo 技術棧（瀏覽器 Three.js、免建置、手機優先）的適配結論、引入門檻與接入步驟。Triggers include：'Effekseer', 'Recast', 'navmesh', '尋路', '卡牆', '追不到人', 'Godot Voxel', 'voxel', '體素', 'ozz-animation', '動作混接', '開源工具', '引入套件', '特效編輯器'.
---

# 外部開源遊戲工具：適配判斷與接入

本 repo 的遊戲是**瀏覽器 Three.js、免建置、手機優先**。任何外部工具先過下列門檻，任一不過就不引入：

1. **能在瀏覽器跑**：有官方或維護中的 JS／WASM 版本；只有 C++／原生引擎版本的不收。
2. **免建置可載入**：能以 ES module／import map 從 `vendor/` 或本機檔案載入，不需要 bundler。
3. **載入預算**：首關新增下載量要寫進載入預算測試；WASM 只在用到的關卡才載入，不阻塞進站。
4. **有人能產出內容**：需要桌面 GUI 編輯器才能製作內容的工具，Claude 與 GPT 都無法操作，除非使用者本人會用，否則不收。
5. **授權**：確認可商用（MIT／zlib／Apache 等），並在交接文件記錄版本與授權。
6. **替代成本**：既有程式（Three.js 內建功能、自寫 shader）已能滿足時不引入。

引入新工具屬於「新依賴」，先向使用者說明用途、載入成本與替代方案，取得同意後才做。

## 各工具結論（2026-12-13 評估）

| 工具 | 授權 | 結論 | 理由 |
|---|---|---|---|
| Effekseer（特效） | MIT | 暫不引入 | 有 EffekseerForWebGL 可配 Three.js，但特效檔（.efkefc）須用桌面編輯器製作，Claude／GPT 無法產出；WASM 執行檔增加首載。現行特效以程式與 shader 撰寫（`js/combat/fx.js`），代理可直接修改。使用者本人要用編輯器做特效時才重新評估。 |
| Godot Voxel（體素地形） | MIT | 不適用 | 僅限 Godot 引擎；本 repo 地圖為房間＋走廊副本，非體素世界。 |
| Recast Navigation（尋路） | zlib | 有需要時引入 | 網頁版為 `recast-navigation-js`（WASM，附 Three.js 輔助）。觸發條件見下節。 |
| ozz-animation（骨架動畫） | MIT | 不需要 | C++ 原生函式庫；Three.js `AnimationMixer` 已有 crossFade 與動作混接，見 `threejs-gltf-loading` skill。 |

## Recast Navigation：何時、怎麼接

**現況（03_endless_war）**：敵人在 `js/combat/foes.js` 直線朝主角移動，X／Z 軸分開檢查 `stage.canWalk()`，撞牆時沿牆滑動；地圖由 `js/world/dungeon.js` 的長方形房間與走廊組成，牆面碰撞由 `hitsWall()` 判定。

**觸發條件**（任一成立才考慮）：
- 實測敵人常卡在門口、牆角或走廊轉角，追不到主角；
- 新關卡出現非矩形或多層地形；
- 單場怪物數多到互相推擠、堵塞走廊。

**先試便宜方案**：矩形房間＋走廊可以先用格子 A*（由 `pathRects` 與房間矩形柵格化），或房間圖（門為節點）做分段尋路，不需要 WASM。只有這些不夠時才接 Recast。

**接入步驟**：
1. 以固定版本放進 `vendor/`（不用 CDN 浮動版本），記錄版本與授權。
2. 由 `dungeon.js` 的可走區域產生導航網格；導航網格只用地板碰撞形狀，不用美術 GLB（美術層不影響動線）。
3. 敵人改為沿路徑點移動，仍保留 `canWalk` 作最後防線；首領與巨獸的既有招式位移不改。
4. 測試：沿用 `tools/tests/walls.test.mjs` 的 11 關可達性，加上「敵人從每個房間都能到達主角」測試；`slice-smoke` 與實機鏡頭檢查卡牆。
5. 量測首載增加量與每幀尋路成本，寫進交接。

## 評估新工具的回報格式

用一張表回報：工具、授權、能否在瀏覽器跑、能否免建置、誰能產出內容、首載成本、與現有方案比較、結論（引入／暫緩／不適用）。結論為「引入」時附觸發條件與接入步驟，並等使用者同意。
