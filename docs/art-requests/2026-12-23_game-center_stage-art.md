# AR-064 遊戲中心首屏主視覺重做與星之旅途外語字標

- 狀態：**第一批可開工；第二批等使用者認可第一批後再做**
- 主責：④ 美術收檔。協作：⑩ 介面。工作分支：遊戲中心／AR-064。承辦：GPT 製圖，Claude 收圖、壓縮、套用
- 唯一交付資料夾：`assets/source/pic/hub-stage/`（repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`）
- 合計 16 張：第一批 6 張、第二批 10 張
- 取代 AR-063 第三批的橫幅，那 10 張不用做

## 1. 為什麼重做

首頁現在讓所選遊戲的畫面撐滿整個首屏：<https://littlebow11549.github.io/games/>

目前用的是方形 icon 底圖，放大後有兩個問題：

1. 魔幻卡包：兔子腰部以下被切斷，浮在空中，下面是一大塊空的深色。
2. 記憶水晶：巴哥和水晶是兩張圖疊起來的，光線不一致，像貼紙；腳也被字標蓋住。

需要專為首屏畫的完整場景：角色站在場景裡，光線一致，畫面延伸到底。

## 2. 共同規格

- PNG，sRGB，不透明，**完全無字、無 logo、無按鈕、無邊框、無圓角**。
- 角色長相、服裝、比例照參考圖，不可重新設計。手指、耳朵、道具完整，不變形。
- 直式與橫式要各自構圖，不可互相裁切或延伸拼貼。

| 版型 | 尺寸 | 主體位置 | 必須單純的區域 |
|---|---|---|---|
| 手機直式 `_mobile` | 1024×1536 | 臉與主要道具在高度 12%–62%，左右各留 8% | 最上 10% 偏暗（放標題與語言）；最下 30% 是場景的自然延伸，偏暗、細節少（會疊字標） |
| 電腦橫式 `_desktop` | 1536×1024 | 臉與主要道具在畫面右側 55%、高度 10%–72% | 左側 42% 偏暗、細節少（疊字標、說明、按鈕）；最下 25% 偏暗（疊縮圖列）；上下各 8% 可能被裁掉 |

- 直式下方 30% 必須看得出場景（地面、台階、星雲、光），**不可以是一片空黑**，角色身體也不可在畫面中間斷掉。

## 3. 第一批（6 張）

| 檔名 | 內容 | 參考 |
|---|---|---|
| `game_center_stage_card_pack_mobile.png` | 兔比正在撕開宇宙卡包，光從撕口噴出。站在星空平台上，看得到完整身體或自然延伸到畫面下方，星雲和光帶由上貫穿到底 | [icon 底圖](../../assets/source/pic/hub-refresh/game_center_event03_card_pack_icon_base.png) |
| `game_center_stage_card_pack_desktop.png` | 同一幕橫式構圖，兔比在右，光帶往左帶 | 同上 |
| `game_center_stage_memory_crash_mobile.png` | 太空巴哥站在發光圓台上，手勢介紹身後的巨大藍水晶，四周浮著紫、綠、橘寶石。水晶的藍光要照到巴哥身上，腳要踩在台上且落在高度 68% 以內 | [巴哥](../../assets/source/pic/banner/game_center_branding07_memory_pug_presenter_01.png)、[水晶場景](../../assets/source/pic/banner/game_center_branding01_banner_01.png) |
| `game_center_stage_memory_crash_desktop.png` | 同一幕橫式構圖，巴哥與水晶都在右側，巴哥不可擋住水晶中心 | 同上 |
| `star_journey_logo_en.png` | 字標，文字逐字為 **Star Journey** | [現有繁中字標](../../04_idle_party/assets/runtime/pic/branding/star-journey-crest-768.webp) |
| `star_journey_logo_ja.png` | 字標，文字逐字為 **星の旅路** | 同上 |

字標兩張：1536×1024，真透明 PNG。保留原字標的星環、少女剪影、寶石、花瓣、緞帶和玫瑰金書法質感，只換文字，三語看起來是同一套。文字在深紫底縮到 270 px 寬時仍要好讀，不可加副標或其他文字。

## 4. 第二批（10 張，先不要做）

`game_center_stage_{porter,christmas_star,lucky_wheel,survival_spin,brave_guy}_{mobile,desktop}.png`，規格同第 2 節，參考各自的 icon 底圖與主視覺。生存轉盤不可出現蒙面守衛或影集識別符號。

星之旅途、無盡之戰的首屏沿用現有主視覺，不用重畫。

## 5. 交付前自檢

1. 尺寸、檔名、sRGB 正確，PNG 能重新開啟；字標為真透明，沒有假透明格紋。
2. 直式縮到 390 px 寬、橫式縮到 1440 px 寬看一次：臉清楚，保留區夠暗夠單純。
3. 圖中沒有任何文字（字標除外）；字標逐字核對。
4. 完成後把本單與 `docs/art-requests/README.md` 的狀態改為「第一批已交付待檢查」，只推素材與這兩份文件，不改程式與正式壓縮檔。
