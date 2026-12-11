# AR-040｜半身對話與出擊頁校正

使用者回修要求「對話用人物半身像」，並指出設定冊第 50 頁出擊選單有誤。兩項修正在此交接。

## 1-1 半身對話

開啟 `03_endless_war/?storyUI=review`，選 1-1 並按「開始行動」。序章先以城市全景呈現旁白，再從司鏡切到微笑的衛焰、常態的沈霆。說話者半身置於前景，姓名與台詞疊在底部漸暗區。使用者審稿後由中央決定正式預設切換。

- 衛焰、沈霆使用 AR-042 既有透明立繪。劇情讀取每句指定的表情。另三名已有立繪的可操作角色可套用同一規則；本次 1-1 出場三人已實測。
- 司鏡沿用 `sheet10_sijing_v2.png` 左方已定案主立繪的含背景半身鏡頭。從 3000 × 2000 母頁裁取 (62,286) 至 (1012,1254)，等比縮至寬 780，另存 `portrait_sijing_story.webp`。沒有新畫表情或調整造型。
- 方框退回稿保存在 `assets/_alternate/story-caption-box/`。本次只處理對話審稿與出擊圖冊校正，大招和其餘量產項目由原線接手。
- 390 × 844 的完整六句及 320 × 568 窄螢幕已用 Chromium 測過點按、空白鍵、Enter、最後一句的離場與聚焦跳過鍵。[四幕審稿預覽](../../03_endless_war/assets/records/ar040_story_dialogue_review/dialogue-overview.jpg)

## 設定冊第 50 頁

此頁使用既有交接指定的「出擊畫面」第一張原圖，與載入畫面的第二張區分。移除舊審稿的厚青銅面板構圖及相關圖說。手機版、完整主冊和都市出擊分冊同步採用原圖，角色冊獨立。[出擊參考原圖](../../03_endless_war/assets/source/pic/reference/loading-approved/01-deployment-briefing-reference.png)
