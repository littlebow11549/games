# 勇氣超人｜對話框 V2 全面盤點

來源基準：`541b2099c9c582525b01c048c94ef48cc67c4e86`（2026-12-28，AR-115 已交）。由 play.html、所有 JS 動態 dialog、CSS 及 AR-078 已上線元件逐證據盤點。以下以實際入口／DOM 家族去重，不把每一句台詞當一種框；同一框的情境顏色、文字長度及狀態另外列。原稿 46 張 RGBA PNG + 46 SVG 母稿，無文字/數字、畫面輸出皆 0 點。

| 編號 | 現行入口 / DOM | 需換情境 | V2 元件 |
|---|---|---|---|
| D01 | `#dialog .dlg-box`（story.js／main.js） | 16 關 intro、bossIntro、outro、NPC/主角/小天使 | frame_story_hero/angel/enemy/guest、nameplate_* |
| D02 | `#dialog.narration` | 無說話者、舞台指示、章節 | frame_narration；保留空名牌隱藏 |
| D03 | `#dialog.stars`（transform-art.css） | 第一次變身 17 句、星空、等待、服裝、賓果/牌卡 | 同 D01、D02；保留原圖卡 |
| D04 | `#opening article.dialogue-paper`（opening.js） | 七幕序章、重播、天使幕 | frame_story_hero/angel；原語言及進度 |
| D05 | `#cinema[data-dialogue-tone=normal]`（cinematics.js） | 魔王、勝利、昇華、首擊、敗北、片尾一般字幕 | frame_story_hero/enemy/guest、nameplate_* |
| D06 | `#cinema[data-dialogue-tone=impact]` | 高衝擊過場、對話字色按 data-voice | impact_burst、nameplate_* |
| D07 | `#world-ui .dmg.shout.battle-shout` | 各魔王/主角戰鬥喊話 | impact_burst；保留原字色／時長 |
| D08 | `#world-ui .taunt.hero:not(.has-word-art)` | 勇氣/小天使/惡夢角色回嘴 | bubble_hero/angel/nightmare、tail_* |
| D09 | `#world-ui .taunt:not(.hero,.scared,.has-word-art)` | 敵人挑釁、被擊中、求饒 | bubble_enemy、tail_danger |
| D10 | `#world-ui .taunt.scared:not(.has-word-art)` | 變身後小怪退縮 | bubble_scared、tail_guest |
| D11 | `#angel-bubble[data-support]` | 小天使、student、brave 三種支援 | bubble_angel/guest/brave_support、tail_*、保留 live name/line |
| D12 | `#menu-bubble` | 主選單吐槽、語錄；選關/戰鬥時原本隱藏 | bubble_menu；不加尾巴、不改現行位置 |
| D13 | `#coach`、`#route-guide` | 新手教學、戰鬥警告、導航短句 | bubble_hint/urgency；原 status 及可見性 |
| D14 | `.art-bubble` | 原面板 CSS 的備用氣泡類別；此次未發現確定 live DOM 建立點 | bubble_hero、tail_hero（備用） |
| D15 | `#pause-menu .card`、`#pm-guide` | 暫停、操作/戰鬥提示展開、品質、繼續/重試/返回、語言 | panel_pause、tile_hero；原核准藝術字、按鈕保留 |
| D16 | `#overlay.result[data-outcome]` | 過關/敗北/最終／完整計時、最快紀錄、結果統計 | panel_result_win/lose、tile_system、tile_hero；原突破藝術字與數據 |
| D17 | `#roster-picker`（playable-roster.js） | 可玩/鎖定/選中、返回；三現役可選角色 | panel_roster、header_hero；原選角卡片與解鎖條件 |
| D18 | `#unlock-dialog` | 小天使/惡夢解鎖、任務訊息、逕行關閉 | panel_unlock、bubble_angel/nightmare；原角色頭像 |
| D19 | `#secret-dialog`（secret-toggle.js） | 原隱藏功能確認/取消 | panel_secret、bubble_angel；原角色與觸發 |
| D20 | `#restart-journey`（journey-restart.js） | 重玩劇情開始/取消 | panel_restart、header_system |
| D21 | `#reset-progress`（progress-reset.js） | 清除進度破壞性確認/取消/清除失敗 | panel_reset、header_danger、tile_danger；危險紅按鍵 |
| D22 | `#portrait-gate`（orientation-gate.js） | 裝置方向限制（沒有按鈕） | panel_orientation、header_guest；保留旋轉圖示 |

**22 組介面族／情境列，含一個備用類別 D14；其餘 21 組確認有程式入口。** 此外開機載入、載入失敗與 retry、任務 HUD、技能浮字、原核准藝術字與傷害數字均非對話框：此批不重做、不改玩法；也不新增選項／刪除邏輯。原 `.has-word-art` 文字藝術不可包進新泡泡。

## 規範
- 風格延續 AR-078：黑墨切角＋雙層薄邊、左上及右下閃電、有限網點；紙色霜米白，深綠黑面板；粉紅／紫／青區分角色情境，系統金、破壞性珊瑚紅。無寫實金屬浮雕或發光方底。
- 長框 780×300、名牌 300×100、泡泡 440×220 + 尾巴 52×46、黑白 impact 960×360、直板 640×800、標題條 520×100、資訊格 440×184。PNG 皆 alpha，母稿系統同畫布同錨點。九宮格切片與安全內容區見 components.json；避免整張拉扁，文字、技能字、聲音、台詞、角色、語系由原程式保留。
- 維持原 44px 操作熱區，焦點、觸控、Escape、關閉、回退、滾動、收合等既有行為。長文按寬度換行與垂直捲動；危險確認必須與取消清楚區分。
- 原始 GUI 正式版不變，獨立 opt-in `?dialogue=v2` 供視覺測試；`?ui=old` 或不帶參數均不啟用。未經熊隊長認可不切正式預設。
- 產出用 Inkscape SVG 原生重繪與透明 PNG 匯出、Pillow/NumPy 靜態組合，非生圖/付費。預覽圖示意在原 1-1 校園及 2-2 夜村參考背景上疊字，並非真實遊戲截圖；按鈕示意沿用既有圖，原使用狀態與配置仍由實際畫面決定。實機須額外驗 320、390、740×360、844×390、三語、各種開關與長句。


## 同步後新增第 23 列（40575a2）
D23：#item-card 道具說明卡，僅在 itemui=new 建立。另有 AR-116 I05 專用 640×480 青綠規格，應依該單交稿；不可用一般對話框代替。其餘五種道具 UI 由 AR-116 處理。

I05 已另外交原稿：components/ar116-item/brave_guy_gui_item_card_v1.png；640×480，14px 真透明邊，九宮切片 64px，不含指向箭頭。dialogue=v2 預覽才套入；AR-116 其餘 5 件另單。
