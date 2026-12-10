# 《無盡之戰》參考畫面板（確認期）

- 用途：確認期第二輪給使用者看，並附在風格示意需求單 AR-030 與之後的美術需求單。依[生產線 §3.3](../../../../../docs/GAME_DEV_PROCESS.md#33-參考遊戲畫面的用法)，每張都寫「學什麼、不學什麼」。
- 製作：② 風格方向部 `game-style`，2026-12-10。狀態：**待使用者確認**（第二輪）。
- 來源：01～08 是各遊戲 Steam 商店頁公開的官方截圖（1920×1080），縮成 1600×900 JPEG，每張不超過 300 KB。版權屬各遊戲公司，**只作內部參考**，不得放進遊戲、宣傳物或公開頁面，也不得描圖或拼貼進正式美術。09～11 是本專案灰模原型（`03_endless_war/proto/`）的實際截圖，可以直接疊畫。
- 下載方式：Steam `appdetails` API 取截圖網址 → 下載到 session 暫存區的獨立資料夾 → 確認是 JPEG 圖片 → 壓縮後複製進本資料夾。

## 總覽

| # | 檔名 | 遊戲 | 主要學習點 |
|---|---|---|---|
| 01 | `endless_war_reference01_hades_combat-camera.jpg` | Hades | 鏡頭角度、角色比例、戰鬥房掩體 |
| 02 | `endless_war_reference02_hades_boss-arena.jpg` | Hades | 首領房大小、首領血條 |
| 03 | `endless_war_reference03_zzz_squad-switch-combat.jpg` | 絕區零 Zenless Zone Zero | 俯視角下的小隊切換按鈕配置 |
| 04 | `endless_war_reference04_children-of-morta_room-objective.jpg` | Children of Morta | 房間目標開門、隊員血條 |
| 05 | `endless_war_reference05_ravenswatch_boss-telegraph.jpg` | Ravenswatch | 首領地面預警、巨獸與角色比例 |
| 06 | `endless_war_reference06_zzz_anime-city-character.jpg` | 絕區零 Zenless Zone Zero | 日系動畫風 3D 角色、魔法科幻都市材質 |
| 07 | `endless_war_reference07_nier-automata_ruined-city.jpg` | NieR:Automata | 末世都市廢墟 |
| 08 | `endless_war_reference08_black-myth-wukong_giant-beast.jpg` | 黑神話：悟空 | 神話巨獸的壓迫感與比例 |
| 09 | `endless_war_reference09_greybox_combat-room.jpg` | 本作灰模 | 戰鬥房實際鏡頭與比例（可疊畫） |
| 10 | `endless_war_reference10_greybox_team-ult.jpg` | 本作灰模 | 三人同框的合力技瞬間（可疊畫） |
| 11 | `endless_war_reference11_greybox_boss-room.jpg` | 本作灰模 | 首領房與衝撞預警（可疊畫） |

## 逐張說明

### 01 Hades：鏡頭與戰鬥手感
- 來源：<https://store.steampowered.com/app/1145360/Hades/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_c0fed447426b69981cf1721756acf75369801b31.1920x1080.jpg>
- 學什麼：
  - 固定的俯視斜角鏡頭，角色約佔畫面高度 1/10，手機上也看得清楚。
  - 房間裡的高柱同時是掩體和地標，戰鬥會繞著它們移動。
  - 角色、敵人和地板的明暗對比強，招式範圍（白色揮擊弧）一眼可見。
  - 介面集中在四個角落，畫面中央留給戰鬥。
- 不學什麼：
  - 希臘冥界題材，以及大面積螢光綠、洋紅的配色。
  - 手繪 2D 精靈圖的做法；本作是 3D 動畫風。
  - 房間沿 45 度斜放的構圖。本作橫式畫面預設讓房間沿畫面橫向展開，45 度斜角保留為灰模的 `?cam=iso` 選項。

### 02 Hades：首領房
- 來源：同上；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/ss_34e6660705cfe47d2b2f95189c37f7cb77f75ca6.1920x1080.jpg>
- 學什麼：
  - 首領房比一般房間大一圈，中央空曠，周圍留掩體。
  - 首領名稱和血條放在畫面上方中央。
  - 首領出招前的動作夠大，看得懂。
- 不學什麼：
  - 雙首領配置與觀眾席背景。
  - 希臘建築紋樣。本作的首領房要用山海經與青銅器紋樣，再加上魔法科幻廢墟的材質。

### 03 絕區零：小隊切換戰鬥
- 來源：<https://store.steampowered.com/app/4162040/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4162040/2a14c91d19eee69d315417a468b96b75624b64c1/ss_2a14c91d19eee69d315417a468b96b75624b64c1.1920x1080.jpg>
- 學什麼：
  - 右下角以普攻為中心排出閃避、技能、切換按鈕；灰模的右手按鈕就照這個方向排。
  - 俯視角下，角色靠顏色和發光的武器軌跡來辨識。
  - 末世都市「空洞」的廢墟地面。
  - 切換登場時有一段衝擊特效（灰模的登場衝擊波）。
- 不學什麼：
  - 這個模式的灰階濾鏡、計時與評分介面。
  - 角色造型與世界觀專有名詞（版權）。
  - 抽卡與養成介面。

### 04 Children of Morta：房間目標與隊伍
- 來源：<https://store.steampowered.com/app/330020/Children_of_Morta/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/330020/ss_7e1a090f480f8392e1e1ae019624425a8ded8484.1920x1080.jpg>
- 學什麼：
  - 上方的目標列寫明「清完房間才開門」，完成一項就打勾；灰模的「摧毀異化核心 0/2 → 開門」照這個做。
  - 角色頭像和血條排在角落。
  - 技能放出時，招式的形狀很清楚。
- 不學什麼：
  - 像素美術與洞窟的棕暗色調。
  - 雙人連線介面和圓形小地圖。
  - 換角色要回基地選人；本作戰鬥中隨時切換。

### 05 Ravenswatch：首領地面預警
- 來源：<https://store.steampowered.com/app/2071280/Ravenswatch/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2071280/ss_265f4aa30b0a9d57f26a35ac672c628371337715.1920x1080.jpg>
- 學什麼：
  - 巨型敵人的直線攻擊，先在暗色地面上亮出紅色預警帶。灰模的重砸（紅圈）、橫掃（扇形）、衝撞（長條）都用「外框＋逐漸填滿」表示倒數。
  - 巨獸比角色大很多，但頭部和攻擊方向仍然看得清楚。
- 不學什麼：
  - 暗紅加墨綠的漫畫墨線風格與童話題材。
  - 特效太密時會把地板和預警蓋掉；本作的預警永遠要比招式特效醒目。

### 06 絕區零：日系動畫風角色與都市
- 來源：同 03；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4162040/9528b2f82d6867c0136f08bfe5da8d0c3ecb39d4/ss_9528b2f82d6867c0136f08bfe5da8d0c3ecb39d4.1920x1080.jpg>
- 學什麼：
  - 3D 賽璐璐上色：乾淨的明暗分界，髮色和服裝有一個高彩度重點色，剪影清楚。
  - 魔法科幻都市的材質：磚牆、玻璃、霓虹招牌，加上能量光效。
- 不學什麼：
  - 角色造型與服裝。本作的衛焰、沈霆、白芷造型還沒定案，只學畫風。
  - 偏性感的姿勢。
  - 乾淨的白天都市；本作是末世廢墟。
  - 第三人稱近距離鏡頭。

### 07 NieR:Automata：末世都市廢墟
- 來源：<https://store.steampowered.com/app/524220/NieRAutomata/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/524220/ss_a6d164452c1aa00a0d7b7ca31aa76d787853b39e.1920x1080.jpg>
- 學什麼：
  - 崩塌的高樓、斷裂的道路和被植物吞沒的城市，可以當房間牆外的遠景剪影（灰模牆外的高樓方塊與斷裂高架橋就是預留位置）。
  - 廢墟尺度遠大於角色，營造末世感。
- 不學什麼：
  - 偏寫實的材質與大量霧氣；霧太濃會讓俯視畫面對比不足。
  - 角色造型。
  - 第三人稱鏡頭。

### 08 黑神話：悟空：神話巨獸
- 來源：<https://store.steampowered.com/app/2358720/Black_Myth_Wukong/>；原圖 <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2358720/ss_415397426d4c939ebb8a93ac66831f28ee7199be.1920x1080.jpg>
- 學什麼：
  - 中國神話巨獸的壓迫感：巨獸填滿半個畫面，角色只有牠的一小部分。
  - 低角度的明暗讓巨獸登場有份量。
  - 骨骼與古物結構的造型語言。
- 不學什麼：
  - 寫實的 UE5 渲染與血腥恐怖感。
  - 這款遊戲的妖怪設計。本作巨獸依《山海經》原文設計（朱厭、相柳、夔、狍鴞、燭龍），身上帶古籍插圖線條與青銅器紋樣（饕餮紋、雲雷紋），並維持日系動畫風。

### 09～11 本作灰模截圖（可直接疊畫）
- 來源：`03_endless_war/proto/` 灰模，844×390 橫式、deviceScaleFactor 2 截圖，隱藏介面後縮成 1600×739。
- 09 戰鬥房：衛焰在中央，四周有矮牆、廢車、斷柱等掩體，右上是紫色的異化核心（房間目標），小怪腳下有紅色預備攻擊扇形，黃綠色線是射手的瞄準線。
- 10 合力技瞬間：場上平常只有一位操控角色。合力技發動和切換登場時，三人會同框：衛焰（紅橘）在中央，沈霆（藍紫、長槍）、白芷（青綠、尾巴與狐火）在兩側。
- 11 首領房：衛焰站在朱厭灰模的衝撞預警帶上，左邊是石柱（引誘首領撞柱會造成破綻）。
- 學什麼：
  - 實際的遊戲鏡頭：俯角 52 度、視角 40 度。一般房的鏡頭距離 14.5 公尺，首領房 17.5 公尺。
  - 角色高約 1.6～1.8 公尺，畫面高 390 時約 40 像素；巨獸約 4 公尺高。
  - 靠鏡頭一側的牆降低到 0.45 公尺，不擋住角色；高柱擋住角色時會變半透明。
  - 落腳點、掩體位置和出入口。
- 不學什麼：
  - 灰色方塊與膠囊的外形、顏色與材質，全部只是佔位。
  - 地面上的 1 公尺格線只用來量尺寸，正式美術不要畫出來。
