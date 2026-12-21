# VIS-01　共用場景製作與複測

2026-12-22（台灣時間）。分支 `codex/star-journey-17c-starter-roster`，取景基準 `7a7072e9`。總監 director08_10 核定跨遊戲範圍，中央整合承辦，品質複核 local_check。參考 [Astra 3D Studio](https://github.com/0xCodez/astra-3d-studio/tree/b1f6e03f1998638f107052914a944d4f29623158/docs)，製作方法見 [SKILL.md](../../tools/scene-review/SKILL.md)。採用 game-workflow 的本機隔離、threejs-qa-release 的可玩狀態取景、threejs-materials-lighting 的材質與幾何分層。

| 工單 | 交付與驗收 | 製作 | 接入共用流程 | 玩家端發布 |
|---|---|---|---|---|
| VIS-01a | AGENTS、game-workflow、GAME_DEV_PROCESS、技能入口與參考索引 | 完成 | 是 | 不適用 |
| VIS-01b | 記憶水晶，種子 19，提示與可輸入棋盤 | 完成 | 是 | 不適用 |
| VIS-01c | 勇氣超人，1-0 位置 (0,0)，操作畫面與同一幀的原材質、灰模、線框 | 完成 | 是 | 不適用 |
| VIS-01d | 無盡之戰，畢方對朱厭，第一回合實際點擊圈 | 完成 | 是 | 不適用 |
| VIS-01e | 星之旅途，曙星天門行軍、推進、首領及排距試驗 | 完成 | 是 | 排距僅試驗 |
| VIS-01f | 新遊戲 custom 接入、雜湊驗證、對照工具與可攜技能包 | 完成 | 是 | 不適用 |

## 驗證及限制

- 在專案根目錄依技能文件執行 review.py、compare.py，另跑 `python tools/scene-review/test_review.py`。自訂遊戲 320 × 480 測試包括就緒取景、拒絕空白畫面與已替換的圖片。雙倍像素 Chromium 取景 01、02 使用 390 × 844，03 使用 844 × 390，04 畫布 390 × 430。PNG 與 report.json 皆為本機測試輸出，沒有新增遊戲素材。未跑全關、行動真機效能或全平台驗收。
- 01 外部 Google Fonts 被隔離，採替代字型。02 三張材質圖採渲染器原生尺寸，透明物件不列入灰模／線框。03 跳過全章背景下載。初版測試擷取到對拼準備，改為測試時定格有兩個點擊圈的一幀，等內外畫面完成繪製。獨立複驗確認畫面與狀態一致。
- 04 行軍 2,968 m、2,972 m 與副本戰鬥固定在第 3 秒。單倍像素兩次基準三張雜湊逐一相同。後排頭部遮擋前排腳下的問題可用較大排距改善，僅透過瀏覽器測試攔截替換單一參數。正式採用前另核對窄螢幕、不同隊伍、寵物和戰鬥時的可視區。
- 技能入口在本庫 .agents/skills 與 .claude/skills，指向 tools/scene-review。其他專案另行帶入技能包。非瀏覽器引擎請用各自原生取景介面。
- [星之旅途 R6.5](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.5) 維持原狀。[13b-4 背包 1,000 件](2026-12-21-star-journey-bag.md) 仍是本機候選 1／10。VIS-01 未修改任何玩家端程式、帳號與存檔，未推送或發版。

## 貼到新對話

請接手 games 的中央整合，分支 codex/star-journey-17c-starter-roster。先讀 AGENTS.md、docs/HANDOFF.md、docs/handoffs/2026-12-22-scene-review.md 與 tools/scene-review/SKILL.md。VIS-01 已接入四款遊戲的製作流程，新作從第一個可操作場景建立入口。修改前後固定同一場景實拍，分層檢查與複核。星之旅途正式 R6.5，13b-4 背包為本機候選 1／10，排距試驗尚未套入玩家端。依玩家最新指示安排下一項，沿用工單，交接附更新後的提示詞。
