# AR-040｜劇情對話介面

審稿入口為 `03_endless_war/?storyUI=review`。選 1-1、按「開始行動」，由序章進入訓練所送行。此開關供本輪審稿；正式採用請以使用者回覆為準。

- 旁白用完整寬度的字幕框；司鏡顯示姓名；衛焰與沈霆依 CG02 劇本切換微笑及常態頭像。場景、台詞與按句推進沿用原劇本。
- 第 9 項 `story_caption_panel` 從既有 dialog_panel V2 可伸縮層的中央各收 8 個原生像素，成為 720 × 240 的透明 PNG。切線依左、上、右、下為 61、77、61、60 像素。94 × 33 額飾獨立置中。名牌沿用 V2，跳過圖標沿用既有成品。[原圖](../../03_endless_war/assets/source/pic/ui/ar040_v2/story_caption_panel.png) · [來源與 SHA-256](../../03_endless_war/assets/records/ar040_story_dialogue_review/assets.csv)
- 四個對話分工中，本線只接第 9 項字幕框與 1-1 劇情畫面審稿。立繪、CG、名牌、跳過圖標均自原交付取用。後續角色與大招仍由各原製作線交件。
- Chromium 實際走完 1-1 的六句，驗證點按、空白鍵、Enter、末句離場、跳過鍵盤焦點及 320 × 568 窄畫面。四張 390 × 844 實機截圖供比較。[畫面對照](../../03_endless_war/assets/records/ar040_story_dialogue_review/dialogue-overview.jpg)
