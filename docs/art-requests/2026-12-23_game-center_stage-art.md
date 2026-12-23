# AR-064 遊戲中心首屏主視覺重做與星之旅途外語字標

- 狀態：**代表樣 2 張已交付待檢查；認可後再做其餘 12 張**
- 主責：④ 美術收檔。協作：⑩ 介面。工作分支：遊戲中心／AR-064。承辦：GPT 製圖，Claude 收圖、壓縮、套用
- 唯一交付資料夾：`assets/source/pic/hub-stage/`（repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`）
- 合計 14 張：六款主視覺各直式＋橫式共 12 張，星之旅途字標 2 張
- 取代 AR-063 第三批的橫幅，那 10 張不用做

## 1. 盤點

| 遊戲 | 主視覺 | 手機直式 | 電腦橫式 |
|---|---|---|---|
| 星之旅途 | 合格，保留 | — | — |
| 無盡之戰 | 合格，保留 | — | — |
| 記憶水晶 | 合格，保留 | — | — |
| 魔幻卡包 | **重做**：腰部被切斷，下半張是空黑 | 1 | 1 |
| 狗狗波特的驚喜 | **重做**：身體淡掉消失，下方沒有場景 | 1 | 1 |
| 勇氣超人 | **重做**：女孩被切掉一半，主角偏小 | 1 | 1 |
| 聖誕星願 | **重做**：裙襬浮在黑底上，沒有地面 | 1 | 1 |
| 幸運轉盤 | **重做**：轉盤小又平，四周空 | 1 | 1 |
| 生存轉盤 | **重做**：轉盤小又平，四周空 | 1 | 1 |

另缺：星之旅途英文、日文字標各 1 張。

合格標準（上排手機、下排電腦）：

![合格三款](refs/ar064_approved.jpg)

退回的六款：

![退回六款](refs/ar064_rejected.jpg)

正式頁面：<https://littlebow11549.github.io/games/>

## 2. 共同構圖（九款要整齊的關鍵，逐條照做）

使用者切換遊戲時，主角的大小、高度、明暗要一致，不能忽大忽小、忽高忽低。

| 項目 | 手機直式 `_mobile`，1024×1536 | 電腦橫式 `_desktop`，1536×1024 |
|---|---|---|
| 主角臉（或轉盤圓心）中心 | 寬 50%±6%，高 34%±4% | 寬 68%±5%，高 38%±5% |
| 頭頂（或轉盤頂） | 高 10%–16% | 高 10%–16% |
| 主角加道具的寬度 | 佔畫面寬 78%–92% | 佔畫面寬 46%–56%，左緣不超過寬 40% |
| 身體或底座 | 延伸到高 75% 以下，不可中途斷掉或淡掉 | 延伸到高 85% 以下 |
| 疊文字的區域 | 最上 9%、最下 30%：偏暗、細節少 | 左側 38%、最下 20%：偏暗、細節少 |
| 裁切容許 | 左右各 5% 可能被裁 | 上下各 8% 可能被裁 |

六款都要做到：

1. **場景鋪滿四邊**，有前景、主角、背景三層。暗的地方仍看得到場景，不可以是一片空黑。
2. **一道斜向的光、能量或道具貫穿畫面**，像無盡之戰的火鳳、星之旅途的光帶。
3. **鏡頭近、主角大**，視線或動作朝向鏡頭。
4. 主角最亮，背景暗一到兩階；主角邊緣有和場景同色的輪廓光。
5. 飽和度與精緻度對齊合格的三款。

## 3. 共同規格

- PNG，sRGB，不透明。**完全無字、無 logo、無按鈕、無邊框、無圓角。**
- 長相、服裝、比例、配色照參考圖，不可重新設計。手指、耳朵、道具完整不變形。
- 直式和橫式各自構圖，不可互相裁切或延伸拼貼。

## 4. 主視覺 12 張

檔名：`game_center_stage_<代號>_mobile.png`、`game_center_stage_<代號>_desktop.png`

| 代號 | 遊戲 | 畫面 | 參考 |
|---|---|---|---|
| `card_pack` | 魔幻卡包 | 兔比雙手撕開宇宙卡包，紫白光從撕口斜向噴出，貫穿畫面。身體完整延伸到底，站在星空玻璃平台上，星雲鋪滿四邊 | [兔比與卡包](../../assets/source/pic/hub-refresh/game_center_event03_card_pack_icon_base.png)、[場景](https://github.com/mootech-asia/cms_system/blob/main/event/20261118_card_pack/assets/images/share/card_pack_IMG010_share-preview.jpg) |
| `porter` | 狗狗波特的驚喜 | 邊境牧羊犬波特伸掌碰裝著金色禮盒的大泡泡，星星泡泡繞成弧線。後方是夜晚花園、噴泉、暖燈和繡球花，前景有花與石板地 | [波特](../../assets/source/pic/hub-refresh/game_center_event05_porter_icon_base.png)、[花園](https://github.com/mootech-asia/cms_system/blob/main/event/20261222_porters_surprise/assets/images/share/porters_surprise_IMG032_porter-garden.webp) |
| `brave_guy` | 勇氣超人 | 勇氣超人單獨當主角，紅拳套朝鏡頭揮出，綠色能量斜向貫穿，心魔的紫色巨影在正後方。粉髮女孩手機版不出現，電腦版可在他身後較小 | [主視覺](../../02_brave_guy/assets/runtime/lossless/pic/branding/brave_guy_branding11_menu_keyart_01.webp)、[橫幅](../../02_brave_guy/assets/runtime/pic/branding/brave_guy_branding01_banner_01.webp) |
| `christmas_star` | 聖誕星願 | 棕髮女孩抱著金緞帶紅禮盒對鏡頭眨眼，聖誕樹在後方，樹頂星光斜照到她身上。裙襬與場景延伸到底，前景有雪和禮物 | [女孩](../../assets/source/pic/hub-refresh/game_center_event04_christmas_star_icon_base.png)、[場景](https://github.com/mootech-asia/cms_system/blob/main/event/20261204_christmas_star/assets/images/share/christmas_star_IMG025_share-preview.jpg) |
| `lucky_wheel` | 幸運轉盤 | 金框燈泡大轉盤是主角，略微仰視、有厚度，舞台光束斜照。紅絨布幕圍住兩側，木地板反光延伸到底，前景有金幣與星星 | [轉盤](../../assets/source/pic/hub-refresh/game_center_event01_lucky_wheel_icon_base.png)、[場景](https://github.com/mootech-asia/cms_system/blob/main/event/20261111_lucky_wheel/assets/images/share/lucky_wheel_IMG025_share-preview.jpg) |
| `survival_spin` | 生存轉盤 | 粉綠轉盤是主角，略微仰視、有厚度，粉紅階梯迷宮在後方層層往深處延伸，彩帶斜向飛過，棋盤地板延伸到底 | [轉盤](../../assets/source/pic/hub-refresh/game_center_event02_survival_spin_icon_base.png) |

生存轉盤只畫轉盤與場景：不可出現蒙面人、制服守衛，也不可出現圓形、三角形、方形的影集識別符號。轉盤格內只用禮物與星星。

## 5. 星之旅途字標 2 張

| 檔名 | 文字（逐字） |
|---|---|
| `star_journey_logo_en.png` | Star Journey |
| `star_journey_logo_ja.png` | 星の旅路 |

1536×1024，真透明 PNG。照[現有繁中字標](../../04_idle_party/assets/runtime/pic/branding/star-journey-crest-768.webp)保留星環、少女剪影、寶石、花瓣、緞帶與玫瑰金書法質感，只換文字，三語看起來是同一套。縮到 270 px 寬、放在深紫底上仍要好讀。不可加副標或其他文字。

## 6. 順序

1. 代表樣：`game_center_stage_card_pack_mobile.png`、`game_center_stage_card_pack_desktop.png`。推上後停下，等使用者認可。
2. 認可後做其餘 10 張主視覺與 2 張字標。

## 7. 交付前自檢

1. 把新圖和合格三款並排，直式縮到 390 px 寬、橫式縮到 1440 px 寬：主角大小、臉的高度、明暗看起來是同一套。
2. 量出主角臉（或圓心）中心、頭頂、寬度的百分比，附在交付說明，對照第 2 節。
3. 尺寸、檔名、sRGB 正確，PNG 能重新開啟；字標是真透明。
4. 主視覺沒有任何文字；字標逐字核對。
5. 把本單與 `docs/art-requests/README.md` 的狀態改為已交付待檢查。只推素材與這兩份文件，不改程式，不壓縮正式檔。

## 8. 代表樣交付紀錄（2026-12-23）

- 僅交付 `game_center_stage_card_pack_mobile.png`（1024×1536）及 `game_center_stage_card_pack_desktop.png`（1536×1024），均為不透明 RGB、sRGB PNG；無字、無 logo / UI、未裁切互轉。原圖像資料區塊保留，只補 sRGB 色彩標記，未重新壓縮或量化。
- 依原兔比圖保留白毛、粉耳、虹彩眼鏡、耳麥、深藍連帽背心、雙手撕紫色星芒卡包。雙腿與足底完整，深景星雲與可見玻璃平台反光連續至四邊；紫白光沿右上斜向貫穿、角色最亮。
- 實際將三款合格畫面並排自檢，手機每款 390 px 寬、電腦每款 1440 px 寬。正式 PNG 無疊字；合格參考含既有 UI，對照圖僅供審稿，非正式頁面測試。

| 原稿 | 臉中心 X / Y（%） | 耳頂 Y（%） | 主角＋道具寬（%） | 主角左緣 X（%） | 足底 Y（%） |
|---|---:|---:|---:|---:|---:|
| 手機 | 49.8 / 34.5 | 15.1 | 82.3 | 10.0 | 83.9 |
| 電腦 | 64.3 / 34.8 | 13.4 | 50.1 | 約 40（毛邊目測 40.4） | 91.7 |

量測使用可見臉部中心、耳尖、角色與道具外輪廓（不含光軌），為像素目測近似。桌面左腳最外毛邊約 40.4%，較 40% 目標相差 0.4 個百分點；左 38% 文字安全區仍無角色遮擋，留待代表樣審稿確認。

- 亮度：以 8-bit Y′ 中位數作同張圖的對比檢查，手機臉 129.7、上 9% 4.7、下 30% 19.0；電腦臉 135.8、左 38% 9.2、下 20% 16.0。白色腳掌自然完整保留，底部玻璃與星雲有可辨識細節而非空黑。
- 兩張均重新開啟檢查尺寸、無透明、真 sRGB、無文字及變形，視覺審核確認耳朵與雙手完整；無其他素材、程式或發布變更。尚未套入正式頁面；本次交付後停下，等使用者認可才做剩餘 12 張。
