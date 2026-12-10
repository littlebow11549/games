# AR-033 無盡之戰：場景視覺設定集（6 區＋訓練所，13 張）

- 狀態：V2 待使用者驗收
- 發單部門：中央（確認期依使用者 2026-12-10 指示先行開單，代 ⑤ 場景部）
- 需求對象：GPT
- 付費：無
- 交付資料夾：`03_endless_war/assets/source/pic/concept/`
- 推送分支：見 [docs/art-requests/README.md](README.md)
- 共用規格：風格方向同 [AR-031](2026-12-10_endless-war_character-sheets.md)
- 可平行製作：是，和 AR-030、AR-031、AR-032 同時進行；每區彼此獨立

## 目的
定下每個區域的視覺語言：地標、材質、色調、光影、可以拆成 3D 模組的零件。之後的「每關視覺母圖」和 Tripo 場景模型都要照這套語言做。

**注意：這不是關卡母圖。** 依[遊戲製作鐵則第 19 條](../GAME_DEV_PROCESS.md#0-遊戲製作鐵則每次進入製作必讀)，每關的母圖要等該關的副本規劃（房間、連線、平面圖）通過檢查後才另開需求單。本單只畫區域的概念與素材。

## 風格方向
- **主要參考：使用者的專輯封面**（[album-covers.md](../../03_endless_war/assets/source/pic/reference/album-covers.md)）：崩塌的摩天大樓、淹沒的城市、霓虹街道、火海與煙塵、霧中的城市輪廓；青藍、藍綠為主調，橘紅火光與電藍、亮綠能量為對比。**封面是參考，不是絕對；整體往這個方向走。**
- 再加上「魔法科幻」與「山海經」：魔導科技的發光管線和符文、青銅器紋樣的遠古遺跡。

## 共同規格
- 每區 2 張，2560×1440 PNG：
  1. **區域主視覺**：氣氛與地標，可以是遠景，也可以是遊戲鏡頭附近的角度。
  2. **素材與模組表**：從上方約 52 度斜看（遊戲鏡頭），逐一排出這區的地板、牆面、3～5 種可當掩體的物件、2～3 個地標、光源、危險地形；再加一排色票。這張之後會拆給 Tripo 建模，物件要完整、彼此不重疊。
- 有動態的元素（水流、風、閃電、熔岩、晝夜）在主視覺裡要看得出方向與強弱，並在交付紀錄寫明。
- 圖上不放任何文字、標註或簽名。

## 逐張清單

| 檔名 | 區域 | 關卡 | 內容 |
|---|---|---|---|
| `endless_war_concept01_city.png`／`concept02_city-kit.png` | 末世都市 | 1-1、1-2 | 魔導科技城市的廢墟：崩塌高樓、斷橋、霓虹招牌殘骸、植物吞沒街道；遠方是發光的「無限動力」反應爐塔。巨獸朱厭的爪痕 |
| `concept03_deepsea.png`／`concept04_deepsea-kit.png` | 深海 | 2-1、2-2 | 沉沒的港區與漁村、半淹的樓、青綠色海水與光束；深處有覆滿青銅紋與珊瑚的古神殿 |
| `concept05_storm.png`／`concept06_storm-kit.png` | 雷暴 | 3-1、3-2 | 漂浮在雷暴雲中的浮空城、以鎖鏈相連的平台、矗立在中央的雷神塔（戰鼓造型）；紫藍閃電、強風 |
| `concept07_earth.png`／`concept08_earth-kit.png` | 大地 | 4-1、4-2 | 荒原上的獸核礦場、巨型採掘機、獵獸部隊的營地；地心深處的熔爐，赤紅熔岩與饕餮紋的遠古石壁 |
| `concept09_kunlun-day.png`／`concept10_kunlun-night.png` | 崑崙核心與天地之間 | 5-1、5-2 | 同一個地點畫兩張：燭龍睜眼的白晝（金紅光）、閉眼的黑夜（暗藍）。崑崙山腹裡的巨型反應爐「無限動力」與山海核結晶 |
| `concept11_kunlun-kit.png` | 崑崙核心素材 | 5-1、5-2 | 同共同規格的素材與模組表，含白晝與黑夜兩種光照下的同一批物件 |
| `concept12_mirror-abyss.png` | 鏡淵（隱藏區） | 隱藏章 | 時間倒流的鏡之深淵：前面五區的碎片像鏡子一樣漂浮、倒映、反轉；神聖、不可侵犯、從上往下凝視的壓迫感 |
| `concept13_academy.png` | 覺醒者訓練所（基地） | 選單與整備 | 小隊的家：收容覺醒少年少女的訓練所，溫暖但有隱約的監視感（院長司鏡的伏筆）；直式構圖 1440×2560 |

## 禁止
- 圖上的任何文字、標註、浮水印、簽名。
- 照抄封面或其他遊戲的場景。
- 畫成某一關的具體房間配置（那是之後的關卡母圖）。
- 覆蓋既有檔案；重做用 `_v2`。

## 檢查方式（Claude 收檔後執行）
- 尺寸、命名、素材表物件完整且不重疊、可拆給 Tripo。
- 和專輯封面、AR-030 選定的畫風並排比對；六區之間在色調與地標上要明顯不同。
- 在對話中逐張展示給使用者驗收；使用者認可前不作為定案。

## 交付紀錄

### V2 修訂稿 · 2026-12-10 · 待使用者驗收

設定冊第 37–49 頁依進度排列六區地標、模組與訓練所。崑崙核心保留同場景的白晝、黑夜與模組三張。這批用於區域美術驗收。各關房間分布與可玩動線仍須通過 dungeon-check 後另開關卡母圖需求。

| 地點 | V2 圖稿 |
|---|---|
| 末世都市 | [區域主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_concept01_city_v2.png) · [模組](../../03_endless_war/assets/source/pic/concept/endless_war_concept02_city-kit_v2.png) |
| 深海 | [區域主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_concept03_deepsea_v2.png) · [模組](../../03_endless_war/assets/source/pic/concept/endless_war_concept04_deepsea-kit_v2.png) |
| 雷暴 | [區域主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_concept05_storm_v2.png) · [模組](../../03_endless_war/assets/source/pic/concept/endless_war_concept06_storm-kit_v2.png) |
| 大地礦場 | [區域主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_concept07_earth_v2.png) · [模組](../../03_endless_war/assets/source/pic/concept/endless_war_concept08_earth-kit_v2.png) |
| 崑崙核心 | [白晝](../../03_endless_war/assets/source/pic/concept/endless_war_concept09_kunlun-day_v2.png) · [黑夜](../../03_endless_war/assets/source/pic/concept/endless_war_concept10_kunlun-night_v2.png) · [模組](../../03_endless_war/assets/source/pic/concept/endless_war_concept11_kunlun-kit_v2.png) |
| 鏡淵 | [區域主視覺](../../03_endless_war/assets/source/pic/concept/endless_war_concept12_mirror-abyss_v2.png) |
| 覺醒者訓練所 | [基地](../../03_endless_war/assets/source/pic/concept/endless_war_concept13_academy_v2.png) |

[翻閱場景設定](../../03_endless_war/artbook/endless_war_visual_setting_book_v2.pdf#page=37) · [V2 檔案與校驗清單](../../03_endless_war/assets/records/endless_war_art_delivery_v2_2026-12-10.csv)

[場景原圖 ZIP](../../03_endless_war/assets/source/pic/concept/endless_war_ar033_v2_native.zip)

### V1 歷史交付

2026-12-10 · GPT 美術 · 交付稿 01 · 已交付待檢查

六區的地標、材質與光照依專輯推展。都市的枝葉和布條隨風向右，深海洋流向右、斜光向下，雷暴由天空落向鼓塔與鎖鏈。大地熔岩由右上流入熔爐。崑崙兩圖採同一鏡位，白晝金光向下、黑夜改由藍色結晶發光。鏡淵的區域碎片旋向上方的古鐘。第 13 張訓練所依單據採直式，暖色庭院中可見監視鏡。已逐張檢查模組間距及地標辨識。崑崙模組表的眼形物件在兩種光照中皆採睜眼造型。

PNG 依本單像素尺寸輸出。ImageGen 原圖封存在同資料夾的 ZIP，保留原始位元組與色彩。審稿圖以 Lanczos 重採樣，畫面細節以原圖解析度為準。已重新解碼各 PNG，驗證尺寸與 RGB 模式，並核對 ZIP 內原圖的 SHA-256。 [下載原生 PNG 合集](../../03_endless_war/assets/source/pic/concept/endless_war_ar033_scenes_native.zip) · [逐檔尺寸與 SHA-256](../../03_endless_war/assets/records/endless_war_art_delivery_2026-12-10.csv)

| 畫面 | 審稿 PNG | 原生像素 | 交付像素 |
|---|---|---|---|
| 末世都市 | [endless_war_concept01_city.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept01_city.png) | 1672×941 | 2560×1440 |
| 都市模組 | [endless_war_concept02_city-kit.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept02_city-kit.png) | 1672×941 | 2560×1440 |
| 沉沒港區 | [endless_war_concept03_deepsea.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept03_deepsea.png) | 1672×941 | 2560×1440 |
| 深海模組 | [endless_war_concept04_deepsea-kit.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept04_deepsea-kit.png) | 1672×941 | 2560×1440 |
| 雷暴浮空城 | [endless_war_concept05_storm.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept05_storm.png) | 1672×941 | 2560×1440 |
| 雷暴模組 | [endless_war_concept06_storm-kit.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept06_storm-kit.png) | 1672×941 | 2560×1440 |
| 獸核礦場 | [endless_war_concept07_earth.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept07_earth.png) | 1672×941 | 2560×1440 |
| 大地模組 | [endless_war_concept08_earth-kit.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept08_earth-kit.png) | 1672×941 | 2560×1440 |
| 崑崙白晝 | [endless_war_concept09_kunlun-day.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept09_kunlun-day.png) | 1672×941 | 2560×1440 |
| 崑崙黑夜 | [endless_war_concept10_kunlun-night.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept10_kunlun-night.png) | 1672×941 | 2560×1440 |
| 崑崙模組 | [endless_war_concept11_kunlun-kit.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept11_kunlun-kit.png) | 1672×941 | 2560×1440 |
| 鏡淵 | [endless_war_concept12_mirror-abyss.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept12_mirror-abyss.png) | 1672×941 | 2560×1440 |
| 覺醒者訓練所 | [endless_war_concept13_academy.png](../../03_endless_war/assets/source/pic/concept/endless_war_concept13_academy.png) | 941×1672 | 1440×2560 |

## 雷暴高架鐵道修訂

依使用者指出的車尾與帶電鏈節相接問題，重新繪製第 41 頁。近景保留完整列車與通往對岸月台的連續橋梁，背景以兩道鎖鏈連接塔身高處的錨點。第 42 頁的組裝說明同步標出車軌、箱梁、橋墩與錨座。

[第三稿原生 PNG](../../03_endless_war/assets/source/pic/concept/endless_war_concept05_storm_v3.png)，原生尺寸 1672 × 941，SHA-256 為 `f048701131293d4ed070166210f9bc46e49fc64548f5be50465116ef3d8980b5`。已編入視覺設定冊，待使用者驗收。
