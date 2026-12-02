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
