# 2026-12-02 遊戲開發 skill 納入 repo

## 需求
使用者要求上網搜尋遊戲開發 skill 增強能力，全部安裝並放進 games repo。

## 已實作
`.claude/skills/` 新增 43 個第三方 skill（已先檢視內容，無自動執行程式）：
- Phaser 官方 28 個，目錄加 `phaser-` 前綴（phaserjs/phaser `skills/`）。
- threejs-game-skills 10 個（majidmanzarpour/threejs-game-skills）。
- game-engine（github/awesome-copilot）、web-games、game-art（sickn33/agentic-awesome-skills）、pixel-art-sprites（omer-metin/skills-for-antigravity）、sprite-forge（tdimino/claude-code-minoan）。

## 使用限制
- `threejs-image/3d/audio-generator`、`sprite-forge` 需自行提供 Gemini／Tripo／ElevenLabs／fal／Retro Diffusion 金鑰，未設定、未測試。
- `sprite-forge` 影片轉圖集流程與 AGENTS 連續動畫規格（直接繪製、禁止補幀）衝突，不得採用；素材規則仍以 AGENTS.md 為準。

## 未驗證
43 個 skill 尚未在實際任務中呼叫；未檢查授權條款；需重開 session 才會載入。

<a id="game-tools-4"></a>
## 2026-12-14 新增四項遊戲開發技能

依使用者提供的四個專案，對照官方 API、授權及範例後撰寫繁體中文技能。原有 52 個，本次新增 4 個。各自的主檔為 `.claude/skills/<名稱>/SKILL.md`。Codex 在 `.agents/skills/<名稱>` 使用相對符號連結共用同一份內容，避免兩份規格分歧。若環境未載入新目錄，可直接讀取主檔。使用順序見 [製作流程 §3.2](../GAME_DEV_PROCESS.md#32-製作模塊與-skill-串接)。

| 技能 | 使用部門及目的 | 核對來源與主授權 |
| --- | --- | --- |
| [effekseer](../../.claude/skills/effekseer/SKILL.md) | ⑧ 特效。檢查 WebGL 狀態、骨點、特效時間和資源回收 | [Effekseer](https://github.com/effekseer/Effekseer/blob/master/LICENSE) 與 [WebGL](https://github.com/effekseer/EffekseerForWebGL/blob/accb827e32e60d3986fe9924237ebe81d98b55f0/LICENSE) MIT |
| [recast-navigation](../../.claude/skills/recast-navigation/SKILL.md) | ⑤ 場景與 ⑦ 戰鬥。建置導航、封門和不可達檢查 | [Recast 與 Detour](https://github.com/recastnavigation/recastnavigation/blob/9f4ce64458dfae86e1239c525ddc219c4e9e06f1/License.txt) zlib，選用 [Web 包裝庫](https://github.com/isaac-mason/recast-navigation-js) MIT |
| [ozz-animation](../../.claude/skills/ozz-animation/SKILL.md) | ⑥ 角色。骨架轉換、取樣、動作混合和效能比較 | [ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/LICENSE.md) MIT |
| [godot-voxel](../../.claude/skills/godot-voxel/SKILL.md) | ⑤ Godot 分支。洞穴、局部編輯及區塊儲存 | [Voxel Tools](https://github.com/Zylann/godot_voxel/blob/5c13111d4589f0a2b0ea7fb07837776ab714230b/LICENSE.md) MIT |

四項均為文字指引，無自動執行腳本、資料上傳、費用或金鑰需求。引擎整合時仍要核對版本、第三方元件和個別素材的散布條款。Web 版 ozz 需評估 WASM 成本。Godot 分支不改現有 Three.js 遊戲。

已核對技能名稱、描述、兩種讀取路徑與 §3.2 對應，並以測試替身檢查 JS 片段的時間換算、渲染狀態還原和不可達路徑處理。未安裝第三方遊戲執行庫、編譯或進行實機效能測試。本次只提交技能與文件，遊戲版本維持 20261214a2。
