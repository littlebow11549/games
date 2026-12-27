# E40、E48 勇氣超人追加評測

[共用技能庫 2a9f030](https://github.com/littlebow11549/skill-library/commit/2a9f0309d95e9e5282ae42a6148765bef5f7da89) 已更新戰鬥喊招的文字與肖像分層、雙方同時施放及直入首領的例外。沿用既有收件，沒有新原件、影片或第三方素材。

[勇氣超人候選分支](https://github.com/littlebow11549/games/tree/codex/brave-finale-nightmare/02_brave_guy) 以 418add0 為基準。中央與總監 Codex，戰鬥部 beam、介面部 Codex、獨立 QA review。本次僅同步逐作採用紀錄，正式遊戲維持 845f29a。

- BG-01a　E48。以 tools/qa/rush-route.cjs 逐關驗證，13 王關 39 段流程通過，1-0 與 3-0 保留。4-1 完整讀過或跳過開場，都不走動即接登場及王戰。以 tools/qa/route-cinematics.cjs 另測覺醒與結局。
- BG-04　E40、E13、S05、T07。以 tools/qa/nightmare-callout.cjs 檢查繁中、英文、日文，包含 320×568 窄直向、橫向、同時施放、換語言和減少動態。截圖複核後修正小畫面操作按鈕、任務欄與首領名牌遮擋。其他四作未改遊戲。兩項皆待實機及玩家驗收。

## 貼到新對話

以總監接手 littlebow11549/games 的共用庫 E40 與 E48。讀預設分支規範、逐作紀錄及 skill-library 2a9f030。勇氣超人 BG-01a、BG-04 在 codex/brave-finale-nightmare 待實機及玩家驗收，正式站仍為 845f29a。
