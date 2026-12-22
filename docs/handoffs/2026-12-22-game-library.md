# LIB-01　永久共用遊戲技能庫

2026-12-22。總監 director08_10 核准，中央整合，local_check 唯讀複核。製作分支 codex/game-library-01，自 littlebow11549/games 預設分支 claude/fervent-ride-4h0vjm 的 23221647 分出。使用 game-workflow 的隔離交付與前查、threejs-qa-release 的證據與範圍核對。既有場景取景工具以 d4fd2c21 帶入，共用資料版與遊戲發版分離。遠端收錄狀態以此檔在預設分支的 Git 紀錄為準。

| 工單 | 成果 | 製作 | 接入 | 玩家端 |
|---|---|---|---|---|
| LIB-01a | [開工查庫鐵則](../../AGENTS.md)、CLAUDE、GPT 接手、game-workflow、game-library 及部門查閱 | 完成 | 全庫 | 無變更 |
| LIB-01b | [58 項技能、15 筆收件、172 筆參考](../../game-library/BROWSE.md)，含 124 個圖片檔與 7 份外部技能查閱本 | 完成 | 全庫 | 無變更 |
| LIB-01c | 補登 23 秒戰鬥示範，補回 MIT 授權的 Character Factory 原文，補 VIS-01 部門對應 | 完成 | 可查閱 | 未執行第三方腳本 |
| LIB-01d | [收件、查詢、索引及檢查](../../game-library/GUIDE.md) | 完成 | 部門開工和檢查工具 | 不發版 |

已執行 python3 game-library/test_library.py、node --test tools/gate/department-skills.test.mjs、node tools/gate/department-skills.mjs --check、git diff --check。隔離 Git 測試驗證新增、搜尋、拒絕覆蓋及異動、缺件、索引過期和目錄連結。獨立複核查閱角色部門、核對 124 張圖片與 7 份外部原文，未見玩家端檔案混入。

僅保存可取得且允許公開的資料。歷史附件有缺口，詳見[清單](../../game-library/README.md)。現有 3 筆待補，另外筆記不等於原件。Codex 全帳號個人化設定在本環境沒有可用入口，尚未寫入。專案新對話需載入有此規則的版本。星之旅途正式 R6.5 不變，13b-4 背包仍在原本機分支候選 1／10。

## 貼到新對話

接手 littlebow11549/games 中央整合，先讀 GitHub 預設分支 AGENTS.md、game-library/README.md 和 docs/HANDOFF.md。LIB-01 已建立，所有遊戲先按任務查庫，收到新範例與技能當次歸檔、驗證並同步 GitHub，交接附更新提示詞。星之旅途 R6.5 的 13b-4 背包仍是本機候選。
