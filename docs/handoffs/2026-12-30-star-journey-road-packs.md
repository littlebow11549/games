# 星之旅途 R6.8｜29d-5-2 主線巡獸群

2026-12-30 · 分支 `codex/star-journey-road-packs` · 基準 `df6dd880` · [正式入口 R6.8](https://littlebow11549.github.io/games/04_idle_party/?v=20261230-R6.8) · [工作清單](2026-12-15-star-journey-tasks.md)。玩家指定提前發行，合併 697c26f0 到 df456da8，保留天際行者更新。入口、模組及快取統一為 20261230-R6.8。下一批 0／10。無重置或帳號服務異動。

## 規格及驗收

| 主線 | 遭遇總數 | 組成 |
|---|---|---|
| 普通 | 1 | 維持原狀 |
| 困難 | 1、2、3 各三分之一 | 開戰抽一次，讀檔保留 |
| 地獄 | 4 | 一般路段四隻小怪 |
| 夢魘 | 4 | 每場一隻會蓄力的精英與三隻同地區另一種小怪 |

第 17、34 關的精英已含在總數內。第 50 關首領單獨出場，副本不變。既有戰鬥沿用存檔，下一場套用新規。全滅才過關，普通路段不加發里程碑獎勵，精英關保留原掉落表。戰敗重試視為新遭遇。

總監 stones_director 指派及複審，戰鬥關卡部主責，工程、介面、場景由中央承辦。依 LIB-01、game-workflow 和 T08 在 [model.js](../../04_idle_party/js/model.js) 保存目標及各怪的血量、出手時間和位置，手動、自動擊殺共用轉移目標及結算流程。[arsenal.js](../../04_idle_party/js/arsenal.js) 按關卡保留精英掉落。T07、VIS01 套用在 [戰場](../../04_idle_party/js/scene.js)、glow-fx.js、app.js、field-power.js 和 world-route-ui.js。沿用 ART10 怪物圖，血條為金圈目標，戰力為存活敵方合計。沒有新增外部參考。

- T12 回歸在 repo 根目錄執行 `node --test 04_idle_party/tools/*-test.mjs`，40 項通過。[新增測試](../../04_idle_party/tools/road-pack-test.mjs) 涵蓋亂數邊界、進攻、換目標、讀檔、切換難度、單次掉落、敗退及重試。
- `node 04_idle_party/tools/max-party-clear-test.mjs` 以四位 300 級七星 RAINBOW、四把四象星儀，通過主線 2,000 關、12 條副本路線及 9 場素材副本。一次模擬各難度最低單人血量依序為 96.03%、95.67%、90.02%、81.07%，實際數值隨隊伍及隨機遭遇變動。
- `python3 -B 04_idle_party/tools/main-campaign-ui-test.py` 通過 320×568 地圖進度及夢魘解鎖測試。stones_qa 獨立核對 4,500 組遭遇，總監抽驗 72 組。Chromium 模擬 320×568、375×667、391×710、390×844、430×932，修正短畫面左側護衛受遮擋，再驗蓄力及目標環。[320 寬實畫](2026-12-30-star-journey-road-320.png) · [390 寬實畫](2026-12-30-star-journey-road-390.png)。畫面使用本地隔離評測存檔，未驗實體手機。

## 貼到新對話

你是《星之旅途》中央製作人。先讀 littlebow11549/games 預設分支的 game-library/README.md、AGENTS.md、docs/HANDOFF.md 與共用技能庫，遵守 LIB-01。在預設分支讀 docs/handoffs/2026-12-30-star-journey-road-packs.md。29d-5-2 主線怪群依玩家指示提前發行，核對 R6.8 及公開入口，下一批 0／10。保留存檔及帳號，累積十項或玩家指定提前發行時，整合最新預設分支、統一版本與快取，重跑戰鬥及手機測試再發布。
