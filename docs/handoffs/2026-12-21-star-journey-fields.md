# 星之旅途｜25-5 遠征十景

[任務總表](2026-12-15-star-journey-tasks.md) · [前三項候選及 R6.2 發版紀錄](2026-12-21-star-journey-weekly.md) · [公開版 R6.2](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.2)

## 版本與分工

2026-12-21，本機候選 4／10。基於 1eefb20，已製作、已套入本機遊戲、已複驗，未發布，待玩家審圖。director08_10 分派及審核，場景部中央承辦原畫與投影，growth 獨立複核。依 04_idle_party/PLAN.md 所列場景、材質、鏡頭、美術、效能技能及無縫地圖筆記製作。採既有 Canvas 道路與相機，未更換引擎、玩法、敵人美術或帳號資料。

## 實作與重製

- [美術單](../art-requests/star-journey-expedition-25e.md) 與 [原圖、格位、來源、SHA256、完整提示詞](../../04_idle_party/assets/records/idle_party_expedition-25e.json) 對應 25-5A 至 25-5D。遊戲目錄執行 bash tools/pack-expedition-25e.sh。16 張 WebP 與原格逐像素比對差異皆為零。
- js/expedition-landscape.js 按十個地區 ID 配遠景、材質、路緣、色調和路側，依世界座標投影石紋和木紋，星盤、木橋鉚釘及礦軌按區烘入道路，遠景視差與霧跟隨彎道。js/scene.js 只在主線使用，停下重用地景，後五區敵人偏移受橋寬限制。圖片尚未就緒或遺失時只替換缺少的圖層。data-painted-field 保留給三圖都已到位時。
- js/app.js 量測戰場高度，css/enemy-target.css 與 css/field-power.css 讓首領、蓄力警報及控制鈕可同時看清楚。短畫面戰鬥的關卡標籤靠左。規格見 UI_GUIDELINE.md。

## 本機驗收

- 在 04_idle_party 跑 python tools/expedition-landscape-test.py，可用 FIELD_EVIDENCE 指定截圖資料夾。390×430 DPR2、320×316、460×500 三種畫布，各十區行軍及遇敵。驗證延遲載入、石板 404、當區三張請求及前進時路面變化。python tools/field-roster-test.py、python tools/frostbear-scene-test.py 和 node --test tools/*-test.mjs 均通過，含 34 個 Node 測試。
- 獨立 Chromium 隔離存檔。320×568、375×700、390×844 及 1366×900，實按暫停與繼續。320、375 將關卡標籤改到左側後與首領實測相距 82、118 像素。另驗軍需庫沿用 vault.webp。獨立攔截天門天空或石板 404，皆可走至 3000 m 進首領戰。未在實體手機或正式帳號測試。
- 首區地景冷載 1,710,900 bytes，曙星天門 1,343,760 bytes。390×844 DPR2 本機行軍短樣本畫布間隔中位 33.2 ms，P95 35.8 ms。不是實機效能承諾。
- 本次工作區 /workspace/scratch/sj25/ 的 qa 為十區場景，final 為一般入口，growth/hud/latest-small 為窄畫面，growth/partial-404 為失敗驗收。交付實拍在 /workspace/shared/downloads/星之旅途-遠征地圖。影片由場景模組固定步長逐格輸出，不含介面、音訊與實機幀率測量。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》。先讀 AGENTS.md、docs/HANDOFF.md、docs/handoffs/2026-12-21-star-journey-fields.md 和任務總表。公開版 R6.2 是 eb4b125。沿用 codex/star-journey-17c-starter-roster 本機開發分支，保留未發的 17d-5 角色滑動、13b-2 武器保底、13b-3 六槽混池、25-5 遠征十景，已驗 4／10。未指定插隊就累積十項再發。沿用 R6 帳號和進度，不重置或重派。每次交接附可直接貼給下一個對話的提示詞。
