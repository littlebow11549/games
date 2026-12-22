# LIB-02～10　全遊戲按需採用與追蹤

2026-12-22，中央整合／共用製作工具承辦，director08_10 指派與審核，local_check 獨立複核。工作分支 codex/lib-02-10-adoption，基準 claude/fervent-ride-4h0vjm 的 3e0220ce。採用 game-library 的收件查詢、game-workflow 的工單與交接、threejs-qa-release 的證據及發布範圍檢查。沿用 LIB-01 的 15 筆收件，沒有新附件。授權範圍為共用規則、紀錄與製作工具，玩家端和存檔均無改動。

| 編號 | 已接入的製作步驟 | 驗收依據 |
|---|---|---|
| LIB-02 | 接手與部門開工先查過往經驗 | 部門不帶關鍵字也列歷史採用情形 |
| LIB-03 | 適用就直接採用並填工單 | 根指引、開工確認單連回[採用鐵則](../../game-library/ADOPTION.md) |
| LIB-04 | 未採用寫原因、替代和下次觸發時機 | 鐵則及自檢單 |
| LIB-05 | 新收件逐作評估 | 測試新增星橋步法，漏評時拒絕，補評後可查 |
| LIB-06 | [逐作追蹤](../../game-library/USAGE.md) 65 項具名技能、26 項範例與研究 | 91 個固定編號，刪除 M11 會被攔下 |
| LIB-07 | 美術回查最新核准基準、同場景比對 | VIS-01 與自檢單，這次未改美術 |
| LIB-08 | 交接保留技能編號、證據與缺口 | GAME_DEV_PROCESS、接手指南與下方提示詞 |
| LIB-09 | 部門檢查逐作欄位與證據，發版前逐單核對 | 缺證據、只連技能原文、錯誤路徑測試 |
| LIB-10 | 分列同類、製作、評測和實作，發布另驗 | 四作抽查 S05、T03、G07、M19 |

自檢用 `python3 game-library/test_library.py`、`node --test tools/gate/department-skills.test.mjs`、`node tools/gate/department-skills.mjs --check` 和 `git diff --cached --check`。總監提出無獨立技能鍵的方法也要保留，已加固定編號和刪除回歸測試。獨立複核抽查棋盤提示、勇氣超人命中、無盡之戰評測動作及星之旅途 11 位指定技能角色。自動檢查驗欄位及每列證據檔案，實際內容與各款發布狀態仍須逐一複驗。基準存量的「待查」保留，三筆原件待補。GitHub 同步以預設分支上本交接的提交為準。僅對能讀取本專案規則的工作階段生效。

## 貼到新對話

接手 littlebow11549/games 中央整合。先讀 GitHub 預設分支 AGENTS.md、game-library/README.md、docs/HANDOFF.md 及對應遊戲最新交接。沿用 LIB-01～10，查 game-library/USAGE.md 後主動採用適用經驗，交接附證據與缺口。LIB-02～10 在共用製作流程，無玩家端改版。下次補星之旅途動作先核 M19 和 04_idle_party/js/combat-art09.js，基準 11／36 人。
