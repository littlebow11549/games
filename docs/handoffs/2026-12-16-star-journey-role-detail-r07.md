# 《星之旅途》19e／15f｜核准角色詳情 R0.7（候選）
 
- 基準：正式分支 `claude/fervent-ride-4h0vjm` 的 `15670a7f5985`。工單主責介面部；中央接入。已讀 AGENTS／共同分工／遊戲流程／前次詳情交接；採 game-workflow、H5 game production，重用既有 viewer、角色原畫與技能圖。沒有製作或搬移資產。
- 玩家確認：用指定粉墨構圖，左原畫頂到底填滿上半區域、右資料不移位、右上大「×」。點原畫用現有完整原畫 viewer，viewer 自己有「×」，先關 viewer 再回角色頁；角色頁關閉回原卡冊焦點。
- 四顆招式原順序同排，點圖示顯示真實名稱，不走戰鬥施放。靈寵是內容預留，沒有新功能。保留治療支援、突破、招式詳文和原資料值。六部位底列使用實際裝備資料、未穿為空槽，首屏露下一張。已穿且選中才提供現有「卸下」操作；不改養成、確認扣款、裝備分配、存檔鍵、抽卡或戰鬥。
- 路徑：`04_idle_party/js/party-ui.js`（詳情 UI）、`js/arsenal-ui.js`（現有六槽資料）、`js/app.js`（DOM 狀態與既有操作接線）、`css/party-overlay.css`（作用域限定角色層）。入口與快取標記 `20261216-role-r07a`。僅 `?preview=1&heroLayout=r07&screen=roster` 或 dev 加 `heroLayout=r07` 啟用新版；正式預設不改。
- 驗證：候選未併正式。實體 iPhone、完整全遊戲重跑與獨立部門驗收另列待驗，不把本次局部檢核說成正式發布。

> 貼到新對話：接手 littlebow11549/games《星之旅途》04_idle_party，工單 19e／15f，候選分支 dot/g04-role-detail-r07。先讀 AGENTS.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-16-star-journey-role-detail-r07.md，核對正式最新版本。用 preview=1&heroLayout=r07&screen=roster 驗角色詳情與雙層關閉、技能、六槽、養成、裝備和舊存檔，無另行發布指示不得上正式。
