# EW-AUDIT.3.6　無盡之戰角色光影試玩

[13 組近拍及戰鬥視角](https://littlebow11549.github.io/games/03_endless_war/review/ew-audit/motion/film/) · [試玩](https://littlebow11549.github.io/games/03_endless_war/?look=film&lang=zh-Hant) · [原版](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant)

20261229r34，基準 8dc95f0c。角色美術與技術美術由總監整合於 release/ew-four，獨立 QA others4，中央統籌驗收。素材沿用 model01–06、08、AR-112/114、EW-TRIPO-4 及既有敵人。使用既有六人立繪、CG02、03、08、13 作為配色與光線參考。E42 分階陰影、Three.js 材質與打光、VIS-01 與 E53 同條件驗收。模型角度與 UV 已固定，保留原衣裝、模型、過場、場景、介面、骨架、動作與 Tripo 原檔。未花點數。

只在網址 look=film 啟用。js/world/cinematic.js 使用平滑法線、冷暖分面、雙色輪廓和金屬高光，沿用即時受擊通道。主要入口涵蓋 spirit-effects、stage11-art、beast-form、ar112、tripo4、tide-art、kaiju/model。額外描線只用在五位主角，每次顯示多一次繪製及 9,374–10,238 個三角形。月璃的薄披風在初版有大塊黑色背面，改用材質內陰影。複核後畢方採自身識別決定光照，崑崙略過描線投影。畫面為風格試作，獵獸精英低面數輪廓、原臉型與石破裝甲造型差異仍在。尚未測試實體手機幀率與全部關卡。

## 復驗

在 03_endless_war 執行 python3 -m http.server 8069。使用 Chromium WebGL 與 Playwright。

- node tools/tests/cinematic-scan.cjs 輸出 [34 份骨架模型](scan.json)，包含遠景版本。各檔獨立載入、渲染、設定受擊發光再渲染，檢查帶圖材質、法線、非黑畫素與 WebGL 錯誤。未逐動作評分。
- node tools/tests/cinematic-materials.cjs /tmp/base 及 node tools/tests/cinematic-materials.cjs /tmp/film film。1-1、1-2、4-2 的遊戲 iframe 內固定角色位置、朝向和 18 步待機。先移動相機檢查，再用戰鬥鏡頭直出畫布。沒有 HUD，暫停背景批次預載。[原版](base.json) 與 [候選](film.json) 的 13 組模型範圍相同。52 張 WebP 位於 review/ew-audit/motion/film，近拍頁另讀原立繪。390 及 1240 寬度已逐項切換三種檢視、檢查圖檔與水平溢出。
- node tools/tests/rig-release-entry.cjs [預設入口](entry.json)。node tools/tests/rig-release-play.cjs [原版操作](gameplay.json) 和加環境變數 LOOK=film 的[試玩操作](play-film.json)輸出一致。全套 627 項有 604 通過，23 個既有失敗與第五輪清單相同。asset-list 核對 1,033 檔。新的共用方法見 skill-library 的 notes/games/handoffs/2026-12-29-auditable-art-review.md。
