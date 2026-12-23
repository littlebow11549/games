# AR-063 遊戲中心美術升級、分類標籤與五款抽獎遊戲

- 狀態：**第 1B 批已交付待檢查**
- 主責：④ 美術收檔（`game-art-intake`）。協作：⑩ 介面（`game-ui`）。工作分支：遊戲中心／AR-063。承辦：GPT 製圖，Claude 收圖、壓縮、套用
- 原稿唯一交付資料夾：`assets/source/pic/hub-refresh/`（repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`）
- 正式壓縮檔由 Claude 產出到 `assets/runtime/pic/`，GPT 不用處理
- 合計 53 張（含幸運轉盤 icon 重做一張）

## 1. 目的

遊戲中心新增五款抽獎遊戲：幸運轉盤、生存轉盤、魔幻卡包、聖誕星願、狗狗波特的驚喜。每款一輪 50 抽，抽完可再玩一輪。

現況的問題：

1. 分類標籤只有灰色小字，沒有圖示，選中狀態只差一圈細框。
2. 頁面是整片深藍，沒有場景與材質。卡片底只有單色漸層。
3. 五款新遊戲的 icon 是從分享圖裁切的暫用圖，主體被切到、大小不一。
4. 五款新遊戲還沒有精選橫幅，也缺繁中、日文字標。

## 2. 參考圖（先看再畫）

| 遊戲 | 參考（`mootech-asia/cms_system`，分支 `main`） | 必須延續 |
|---|---|---|
| 幸運轉盤 | [分享圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_lucky_wheel/assets/images/share/lucky_wheel_IMG025_share-preview.jpg) | 金框燈泡轉盤、紅絨布幕、暖金舞台光 |
| 生存轉盤 | [分享圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_survival_spin/assets/images/share/survival_spin_IMG024_share-preview.jpg) | 桃紅與墨綠、階梯迷宮、黑底座轉盤 |
| 魔幻卡包 | [分享圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261118_card_pack/assets/images/share/card_pack_IMG010_share-preview.jpg) | 兔比、紫藍宇宙、鐳射箔卡包 |
| 聖誕星願 | [分享圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261204_christmas_star/assets/images/share/christmas_star_IMG025_share-preview.jpg) | 棕髮聖誕女孩、金星聖誕樹、墨綠廳堂 |
| 狗狗波特 | [分享圖](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_mystery_box/assets/images/share/mystery_box_IMG032_porter-garden.webp) | 黑白邊境牧羊犬、星星泡泡、夜晚花園 |

首頁原有四款的 icon 與橫幅也要一起看：<https://github.com/littlebow11549/games/tree/claude/fervent-ride-4h0vjm/assets/runtime/pic>。新圖放在旁邊，精緻度與飽和度要一致。

兔比的外形以 [品牌包](https://github.com/mootech-asia/cms_system/tree/main/brand/moo-rabbit) 為準。

## 3. 共同規格

- **整體方向**：夜間的遊戲展示廳。深藍（`#070e1b`）為底，暖金（`#f8d577`）為主光，青色（`#73d9ef`）為輔光。物件要有體積、金屬或琺瑯材質、清楚的邊緣高光，不要扁平圖示。
- **光源**：主光一律在左上前方，輔光在右後方。
- **格式**：PNG，sRGB。標「透明」的要有真正的 alpha，不可畫棋盤格，也不可留白邊。
- **尺寸**：以 GPT 原生尺寸出圖（1024×1024、1536×1024、1024×1536），不要自行放大。
- **文字**：只有 icon（B1）與字標類（`hub03`、B3）可以有字，而且只能是指定的 logo 文字，其餘圖不得出現任何文字、數字、浮水印。文字由程式疊上。
- **縮小檢查**：icon 縮到 96 px、分類圖示縮到 24 px，仍要一眼看出是什麼。
- **主體範圍**：透明圖的主體佔畫布 80～88%，置中，四邊至少留 40 px。

### 禁止

- 生存轉盤不得使用任何影集的識別元素：圓形／三角形／方形面具符號、連帽制服守衛、該作品的標誌或字體。**參考圖裡的蒙面守衛不要畫進新圖**，改以轉盤與迷宮為主體。
- 不得使用其他商業作品的角色、標誌或素材。
- 不以龍、虎、鳳凰、麒麟、錦鯉、貔貅等中國神話與生肖類動物為主體。
- 不覆蓋、不刪除既有檔案。重做用 `_v2`、`_v3`。

## 4. 製作順序

| 批次 | 內容 | 張數 |
|---|---|---:|
| **第一批：代表樣** | `hub01_bg_desktop`、`hub04_cat_lucky`、`hub05_tag_selected`、`event01_lucky_wheel_icon` | 4 |
| **第 1B 批：icon** | 五張含 logo 的遊戲 icon（B1） | 5 |
| 第二批 | 其餘 A 組（遊戲中心與分類標籤） | 20 |
| 第三批 | B2 橫幅 | 10 |
| 第四批 | B3 字標、C 組再玩一輪徽章 | 14 |

第一批與第 1B 批交付後都先停，在對話逐張展示預覽，等使用者認可再繼續。

## 5. 逐張清單

檔名前面一律加 `game_center_`，副檔名 `.png`。例如 `game_center_hub01_bg_desktop.png`。

### A. 遊戲中心與分類標籤（23 張）

| 檔名 | 尺寸 | 透明 | 內容 |
|---|---|---|---|
| `hub01_bg_desktop` | 1536×1024 | 否 | 頁面背景。夜間展示廳的縱深空間，兩側有金屬與琺瑯立柱，遠處柔和的青色光。中央 70% 要暗而乾淨，讓卡片與白字可讀；底部漸暗到 `#070e1b` |
| `hub01_bg_mobile` | 1024×1536 | 否 | 同一場景的直式構圖，裝飾集中在頂部 30% |
| `hub02_emblem` | 1024×1024 | 是 | 遊戲中心徽章，也作網站小圖示。金屬與琺瑯的遊戲手把結合星芒，輪廓簡單，32 px 可辨識 |
| `hub03_logo_zh` | 1536×1024 | 是 | 字標「遊戲中心」。立體金屬字，單行 |
| `hub03_logo_en` | 1536×1024 | 是 | 字標「GAME CENTER」，同一造型系統 |
| `hub03_logo_ja` | 1536×1024 | 是 | 字標「ゲームセンター」，同一造型系統 |
| `hub04_cat_favorites` | 1024×1024 | 是 | 分類：最愛。紅寶石愛心 |
| `hub04_cat_all` | 1024×1024 | 是 | 分類：全部。四格寶石方塊 |
| `hub04_cat_lucky` | 1024×1024 | 是 | 分類：抽獎。小轉盤加一顆金星 |
| `hub04_cat_puzzle` | 1024×1024 | 是 | 分類：益智。立體拼圖塊 |
| `hub04_cat_memory` | 1024×1024 | 是 | 分類：記憶。兩張疊放的發光水晶牌 |
| `hub04_cat_action` | 1024×1024 | 是 | 分類：動作。拳套加閃電 |
| `hub04_cat_casual` | 1024×1024 | 是 | 分類：休閒。圓潤的骰子與泡泡 |
| `hub04_cat_idle` | 1024×1024 | 是 | 分類：放置冒險。沙漏加羅盤 |
| `hub05_tag_normal` | 1536×1024 | 是 | 分類標籤底板，未選中。橫長膠囊，比例 3.4:1，深藍琺瑯加細金屬邊。左右端各 25% 放造型，中段平整可拉伸 |
| `hub05_tag_selected` | 1536×1024 | 是 | 同輪廓、同尺寸、同位置，選中狀態。暖金材質，有明顯厚度與內光，深色字疊上要可讀 |
| `hub06_card_frame` | 1024×1536 | 是 | 遊戲卡外框，中央全透明。四角有金屬造型，四邊平直可拉伸，邊寬不超過 60 px |
| `hub07_heart_off` | 1024×1024 | 是 | 收藏鈕未選。空心金屬愛心 |
| `hub07_heart_on` | 1024×1024 | 是 | 收藏鈕已選。與上一張同輪廓，紅寶石填滿並發光 |
| `hub08_play_button` | 1536×1024 | 是 | 「立即遊玩」按鈕底板，比例 3.2:1，暖金立體，中段平整留給文字 |
| `hub09_badge_new` | 1024×1024 | 是 | 新遊戲角標底板，青色緞帶星芒，中央留空給文字 |
| `hub09_badge_hot` | 1024×1024 | 是 | 熱門角標底板，火焰造型，中央留空給文字 |
| `hub10_empty_slot` | 1024×1024 | 是 | 「新遊戲準備中」空位插圖。蓋著絨布的展示台，低對比，不搶主卡 |

8 張分類圖示要一起設計：同視角、同材質、同外框大小，每張一個主色，不能只靠顏色區別。

### B. 五款遊戲（24 張）

**B1. icon，1024×1024，不透明滿版，每張都要有該遊戲的 logo。** 程式會加圓角，主體與 logo 的全部文字都放在中央 84%。

做法比照首頁現有遊戲，先看這三張：[勇氣超人](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/02_brave_guy/assets/runtime/pic/branding/brave_guy_branding04_icon_01.webp)（主要基準）、[星之旅途](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/04_idle_party/assets/runtime/pic/branding/star-journey-crest-icon-420.webp)、[記憶水晶](https://github.com/littlebow11549/games/blob/claude/fervent-ride-4h0vjm/01_memory_crash/assets/runtime/pic/branding/memory_crash_branding04_icon_02.webp)。

- 每款只做一張，三語共用。logo 為繁中大字，下方加較小的英文，與勇氣超人相同。
- logo 放在畫面下方三分之一，寬度佔畫布 70～80%，疊在主角或道具前方，與場景同光源、有厚度與投影，不可像貼紙。
- 不可遮住角色的臉、轉盤指針或主要道具。主體往上移，留出 logo 的位置。
- 造型與材質沿用下表的既有字標，不可只用系統字加外框。
- 縮到 140 px，繁中字要清楚可讀；縮到 96 px 仍認得出是哪一款。
- 文字逐字核對，除 logo 外不得出現其他文字。錯字即退回。

| icon | logo 繁中 | logo 英文 | 造型參考 |
|---|---|---|---|
| event01 | 幸運轉盤 | LUCKY WHEEL | [既有字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_lucky_wheel/assets/images/title/lucky_wheel_IMG029_title-en.webp) |
| event02 | 生存轉盤 | SURVIVAL SPIN | [既有字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_survival_spin/assets/images/title/survival_spin_IMG028_title-en.webp) |
| event03 | 魔幻卡包 | COSMIC MAGIC CARD PACK | [既有字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261118_card_pack/assets/images/title/card_pack_IMG011_title-en.webp) |
| event04 | 聖誕星願 | CHRISTMAS STAR | [既有字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261204_christmas_star/assets/images/title/christmas_star_IMG029_title-en.webp) |
| event05 | 狗狗波特的驚喜 | PORTER'S SURPRISE | [繁中字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_mystery_box/assets/images/ui/mystery_box_IMG036_title-zh.webp)、[英文字標](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_mystery_box/assets/3d/porter/mystery_box_IMG031_title.png) |

畫面內容：

| 檔名 | 內容 |
|---|---|
| `event01_lucky_wheel_icon_v2` | 沿用第一版的金框燈泡轉盤與紅絨布幕（方向正確），轉盤上移，底座位置改放 logo |
| `event02_survival_spin_icon` | 桃紅黑轉盤的低角度特寫，後方是墨綠與桃紅的階梯迷宮，無守衛 |
| `event03_card_pack_icon` | 兔比半身，手中的鐳射卡包正被撕開，紫藍光迸出 |
| `event04_christmas_star_icon` | 聖誕女孩半身捧著紅金禮物，身後是發光的金星聖誕樹 |
| `event05_porter_icon` | 波特的大頭近景，前掌碰著裝有禮物的星星泡泡，夜晚花園 |

**B2. 精選橫幅，1536×1024，不透明，無字。** 每款兩張，檔名把 `icon` 換成 `banner_desktop`、`banner_mobile`。

- `banner_desktop`：會裁成中央的橫條，比例約 3.9:1（畫面高度的 31%～69%）。主體全部放在這條橫帶內、靠右 60%；左側 40% 較暗，留給字標與按鈕。橫帶以外延續背景即可。
- `banner_mobile`：會裁成約 1.2:1（中央寬 1230 px）。主體放在右半部，左下留給字標與按鈕。
- 場景與主體同該款 icon，鏡頭拉遠，看得到完整道具與角色。

**B3. 字標，1536×1024，透明。** 沿用各款既有英文字標的造型與材質，不可只用系統字加外框。逐字核對，錯字即退回。

| 檔名 | 文字 |
|---|---|
| `event01_lucky_wheel_logo_zh`／`_ja` | 幸運轉盤／ラッキーホイール |
| `event02_survival_spin_logo_zh`／`_ja` | 生存轉盤／サバイバルスピン |
| `event03_card_pack_logo_zh`／`_ja` | 魔幻卡包／マジックカードパック |
| `event04_christmas_star_logo_zh`／`_ja` | 聖誕星願／クリスマススター |
| `event05_porter_logo_ja` | ポーターのサプライズ（繁中已有，不用做） |

英文字標沿用活動現有檔案，不重做。

### C. 再玩一輪徽章（5 張）

1024×1024，透明，無字、無數字。50 抽用完時放在「再玩一輪」按鈕旁。五張都要有「循環箭頭」的形狀，再換成各款材質。

| 檔名 | 內容 |
|---|---|
| `event01_lucky_wheel_refill` | 金色循環箭頭繞著紅寶石轉軸 |
| `event02_survival_spin_refill` | 桃紅黑循環箭頭繞著空白票券 |
| `event03_card_pack_refill` | 紫色光環箭頭繞著一疊卡包 |
| `event04_christmas_star_refill` | 紅金緞帶繞成循環箭頭，中央是金星 |
| `event05_porter_refill` | 泡泡串成循環箭頭，中央是金色爪印 |

## 6. 交付與檢查

1. 原稿放 `assets/source/pic/hub-refresh/`，commit 後推到 `claude/fervent-ride-4h0vjm`。推送前先更新到最新版，不可強制推送。
2. 在下方「交付紀錄」逐檔填寫，並把 [需求單索引](README.md) 的 AR-063 狀態改為「第 N 批已交付待檢查」。
3. 在對話逐張展示預覽，標明用途與「待驗收」。
4. 不改程式、不改正式檔、不登錄素材清單。這些由 Claude 收圖後處理。

自我檢查：檔名與尺寸相符；透明圖放在深色與淺色底都沒有白邊；字標逐字正確；icon 縮到 140 px 時 logo 可讀、96 px 可辨識，分類圖示縮到 24 px 可辨識；兩張標籤底板疊起來輪廓重合；沒有多餘文字。

## 7. Claude 收圖後

檢查規格 → 裁切並壓成 WebP → 換掉五張暫用 icon → 套用背景、分類標籤、卡框、角標與橫幅 → 三語及 360／390／1440 寬度截圖 → 登錄素材清單 → 使用者驗收。

暫用 icon：`assets/runtime/pic/events/game_center_event01～05_*_icon_420.webp`，換圖時沿用同檔名。

## 交付紀錄

| 批次 | 日期 | 檔名 | 尺寸 | 自我檢查 | 與需求不同或做不到的地方 |
|---|---|---|---|---|---|
| 第 1 批 | 2026-12-23 | `game_center_hub01_bg_desktop.png` | 1536×1024 | RGB／sRGB；夜間展示廳、兩側金屬立柱，中心暗區；檢視無字無浮水印。 | 無；尚未由 Claude 接入畫面。 |
| 第 1 批 | 2026-12-23 | `game_center_hub04_cat_lucky.png` | 1024×1024 | RGBA／sRGB 真 alpha；主體 844×875 px，四邊留白皆 ≥40 px；深淺底無白邊，24 px 轉盤與金星可辨。 | 生成原生 1254×1254，僅向下取樣至指定 1024×1024，清除孤立 alpha 雜點；沒有放大。 |
| 第 1 批 | 2026-12-23 | `game_center_hub05_tag_selected.png` | 1536×1024 | RGBA／sRGB 真 alpha；主體 1238×364 px，比例 3.401:1；四邊留白 ≥40 px；深淺底無白邊，中心無字可延展。 | 生成後僅等高縮短可拉伸中段 102 px 使比例合規，端帽保持原像素，無放大；未選底板屬第二批，尚不能疊合。 |
| 第 1 批 | 2026-12-23 | `game_center_event01_lucky_wheel_icon.png` | 1024×1024 | RGB／sRGB；金框燈泡、星格指針、紅絨布幕、暖金主光；96 px 可辨識，重要圖形留在安全區，無文字／數字。 | 生成原生 1254×1254，僅向下取樣到 1024×1024，沒有放大；未接入正式。 |

本批依 AR-063 及 E31 控制範圍；已閱五款分享圖和四款遊戲的 icon、橫幅，採暖金／深藍／青色材質系統。PNG 完整重新開啟、尺寸、ICC sRGB、alpha、安全區及深淺底、24／96 px 目視自檢通過。待中央規格檢查、總監／QA 複核和使用者認可；未做第二至四批、未改程式或素材清單、未驗整合／真機。

### 第 1 批收圖紀錄（Claude，2026-12-23）

四張尺寸、透明度與檔名相符，已壓成 WebP 並套用到遊戲中心（`951fa67`）。給後續批次的提醒：

- `event01_lucky_wheel_icon`：第一版無 logo，依新規格重做 `_v2`，原檔保留。
- `event02_survival_spin_icon`：現用暫用圖仍有蒙面守衛，新圖不可出現。
- `hub01_bg_mobile`：手機頂部是頁名與語言選單，立柱亮部請避開中央與上緣 80 px，否則文字難讀。桌機版因此由程式壓暗。
- `hub04` 其餘 7 張：以轉盤的外框粗細、左上高光與主體大小作為同組基準。
- `hub05_tag_normal`：主體範圍需與 `tag_selected` 相同（以 alpha 40 計為 1239×365 px），否則切換時會跳動。

### 第 1B 批交付紀錄（GPT，2026-12-23）

| 批次 | 日期 | 檔名 | 尺寸 | 自我檢查 | 與需求不同或做不到的地方 |
|---|---|---|---|---|---|
| 第 1B 批 | 2026-12-23 | `game_center_event01_lucky_wheel_icon_v2.png` | 1024×1024 | RGB／sRGB，不透明滿版；幸運轉盤／LUCKY WHEEL；金框燈泡、紅絨幕、星格指針完整；立體金紅字標約 72% 寬，140 px 繁中可讀、96 px 轉盤可辨。 | 字標上緣約 63%，略高於下方三分之一，與底座重疊以建立前後層次；無遮擋盤面。 |
| 第 1B 批 | 2026-12-23 | `game_center_event02_survival_spin_icon.png` | 1024×1024 | RGB／sRGB，不透明滿版；生存轉盤／SURVIVAL SPIN；桃紅墨綠階梯、黑底座、指針完整；奶油金／桃紅立體字標約 76% 寬；140 px 可讀、96 px 可辨。 | 字標上緣約 64%；無人物、守衛、面具或影集識別符號。 |
| 第 1B 批 | 2026-12-23 | `game_center_event03_card_pack_icon.png` | 1024×1024 | RGB／sRGB，不透明滿版；魔幻卡包／COSMIC MAGIC CARD PACK；品牌兔比、彩色眼鏡與耳機、撕開鐳射卡包；字標約 77% 寬；140 px 可讀、96 px 可辨。 | 耳尖略超過中央 84% 安全區（不觸畫布邊界）；臉、撕包動作及字標完整。 |
| 第 1B 批 | 2026-12-23 | `game_center_event04_christmas_star_icon.png` | 1024×1024 | RGB／sRGB，不透明滿版；聖誕星願／CHRISTMAS STAR；棕髮女孩捧紅金禮物、金星聖誕樹與墨綠廳堂；金紅立體字標含冬青約 75% 寬；140 px 可讀、96 px 可辨。 | 無。 |
| 第 1B 批 | 2026-12-23 | `game_center_event05_porter_icon.png` | 1024×1024 | RGB／sRGB，不透明滿版；狗狗波特的驚喜／PORTER'S SURPRISE；黑白邊牧、前掌、禮物泡泡與夜花園；兩行繁中加小英文，字標約 76% 寬；140 px 可讀、96 px 可辨。 | 毛尖及外圍裝飾泡泡略超中央安全區，臉與禮物、文字完整；未實際套用圓角。 |

已重讀更新版 B1、檢視三款既有遊戲 icon（勇氣超人為主要基準）、五款活動既有字標及分享圖，另核對兔比品牌母圖。五張皆逐字目視核對繁中與英文，原尺寸及 140／96 px 縮圖檢查無多餘文字；寬度為含立體字標裝飾的目視估算。生成原生 1254×1254，僅向下取樣至 1024×1024，嵌入 sRGB ICC，完整重新開檔驗證。不覆蓋第 1 批，未修改程式、正式圖或素材清單；未套用實機、未驗實際圓角。等候中央檢查、總監／使用者認可，再做第 2–4 批。
