# 《星之旅途》UI-DS05｜商城／招募共用控制（候選）

- 基準：正式分支 `af67f2decbc6`。主責：介面部；中央承辦。先讀 AGENTS、遊戲流程、H5 Game Production、共用視覺規格。玩家要求商城同列兩鍵同大小，商城與四種招募池要統一控制樣式。
- 原因：正常商城的公告改為共用 `.sj-outcome` 後，舊 `.copy + .drawer-controls` 對齊規則失配，兩顆的內容與漆層受不同既有規則。招募既有選中樣式仍位移，兩層塗版各自作用。
- 候選：用 `data-commerce-actions` 鎖定兩種商城動作列；商城、所有招募池、常駐券／石類型及抽數使用候選共用漆層、尺寸和焦點規則。選中沿角色詳情的梅紫粉墨；普通淺紫、主要薄荷、停用保留可讀文字。保持兩張限定圖既有裁切，常駐／限定角色主圖統一框高。角色原畫、五鍵導覽、稀有度、角色頁 R0.7 與規則、貨幣、保底、存檔都不改。
- 接入：`04_idle_party/css/commerce-controls.css` 配合 `shop-ui.js` 動作列語意。入口標記 `20261216-commerce1`，候選須帶 `?commerce=unified`；一般入口沒有旗標時維持原本視覺。
- 驗證：Chromium 320／390／430 px 從實際一般入口開商城及四池。商城雙鍵、池選單、貨幣切換與抽數各列同 y、48 CSS px，原生停用保留；常駐／限定角色主圖實測 164／167.69／184 CSS px，切換兩位保底目標仍相同。正式商城依舊無自領。測試使用隔離存檔與測試餘額，不抽卡、不扣值；未驗實體手機。未發布正式站，待玩家確認。

> 貼到新對話：接手 littlebow11549/games《星之旅途》04_idle_party，工單 UI-DS05，候選分支 dot/g04-commerce-controls。讀 AGENTS.md、docs/HANDOFF.md 和 docs/handoffs/2026-12-16-star-journey-commerce-controls.md，先比較正式分支最新差異。以 commerce=unified 驗商城、常駐／限定角色／武器控制與主圖框；不改機率、藝術資產或扣款，等玩家認可才發布。
