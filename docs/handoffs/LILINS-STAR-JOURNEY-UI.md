# LilinS 交接｜星之旅途 H5 美術與介面

**第一張請做隊伍卡冊。** 這是一款手機直式 H5 放置角色遊戲。玩家已親自調整正式版，指定《伊甸之魂》的異種卡冊為主要美術參考。先讓玩家在小螢幕上看到角色、四個席位與可選的卡，再談裝飾。底部五鍵以原版為定案基準。

| 本作正式畫面，390 × 844 | 玩家指定的主參考 |
|---|---|
| [<img src="../../04_idle_party/assets/records/ui-baseline/party.webp" width="230" alt="星之旅途隊伍卡冊">](../../04_idle_party/assets/records/ui-baseline/party.webp) | [<img src="../../04_idle_party/assets/source/pic/reference/08-eden-alien.png" width="230" alt="伊甸之魂異種卡冊">](../../04_idle_party/assets/source/pic/reference/08-eden-alien.png) |

[下載交接 ZIP，含指南、實拍、主要參考與五鍵原圖](https://raw.githubusercontent.com/littlebow11549/games/design/lilins-star-journey-ui-handoff/04_idle_party/assets/source/lilins-ui-handoff.zip)

## 玩家已做的決定

- 沿用羅盤／雙卡／手記／星券／棚店的五種物件、中文名稱和亮色選中牌。全金紫細線、加月冠星點的五枚替換圖已被退回。玩家調過的原圖及五個狀態請直接取自[原版五態實拍](../../04_idle_party/assets/records/ui-baseline/dock-original.png)。
- 直式構圖以人物為主，保留臉、代表道具和看板下緣。正式隊伍有四席、兩前兩後。角色卡同時顯示名字、稀有度與上陣／候補狀態。底部按鈕與圖片維持安全區。
- 創世神厄羅多釋尼的原畫已核准。以該原畫設計的 **35-01 入口圖示仍待玩家審**；入口候選與全站底欄分開處理。[候選原寸圖](../../04_idle_party/assets/records/35d-preview/entry.png)
- 這次移交視覺設計。隊伍規則、卡池機率、武器掉落、交易、音樂及存檔均有獨立工單。九段配樂與可編輯譜已另交付。[配樂索引](2026-12-15-star-journey-music.md)

## 第一輪交什麼

1. **390 × 844 的隊伍卡冊對照。** 使用與附圖相同的陶阿圓、四人隊與選中狀態。左欄放正式版，右欄放 LilinS 候選。參考異種卡冊的角色占比、席位跨弧線、卡片留白與輪廓，保留本作的角色畫風。說明滑動前能看見哪些卡、玩家如何換人。
2. **320 寬底欄實際大小。** 放原版五鍵與候選卡冊搭配的效果，各示「隊伍」與「招募」選中態。縮到 1× 仍要分辨物件、讀出中文字。原版五鍵可以直接沿用。
3. **交玩家審圖。** 每個改動指出對應參考與改善的閱讀問題。深／淺卡冊底色若要變更，用同一角色和相同狀態並排展示。玩家核准後再接正式。

## 接手入口

| 要做的事 | 檔案或連結 |
|---|---|
| 查看目前可玩的遊戲 | [正式 H5](https://littlebow11549.github.io/games/04_idle_party/) |
| 取設計規則、元件尺寸、字色及驗收方法 | [UI 指南](../../04_idle_party/UI_GUIDELINE.md) |
| 查看全部玩家原圖與各圖的參考部位 | [截圖目錄](../../04_idle_party/assets/source/pic/reference/README.md) |
| 查角色、四席、卡片的實際結構與樣式 | [編隊程式](../../04_idle_party/js/party-ui.js) · [卡冊基礎樣式](../../04_idle_party/css/atlas.css) · [正式版覆寫樣式](../../04_idle_party/css/ui-guide-party.css) |
| 查底欄與原圖 | [五鍵行為](../../04_idle_party/js/mobile-shell.js) · [原版插畫所在目錄](../../04_idle_party/assets/runtime/pic/atlas/) |
| 查看實機基準 | [入口](../../04_idle_party/assets/records/ui-baseline/entry.webp) · [隊伍](../../04_idle_party/assets/records/ui-baseline/party.webp) · [商城](../../04_idle_party/assets/records/ui-baseline/shop.webp) · [320 寬底欄](../../04_idle_party/assets/records/ui-baseline/field-320.webp) |

交接分支為 `design/lilins-star-journey-ui-handoff`，內含原版實拍、指南及獨立入口候選。獨立 QA 在三種視窗比較普通與入口候選的五鍵，15 組底欄截圖逐像素相同。LilinS 的新卡冊尚待設計。交接資料可直接轉交，本次未代為傳訊給 LilinS。
