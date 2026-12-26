# AR-108 衝啊小巴隊長：遊戲中心封面

- 狀態：**已結案，新封面不採用。使用者比較後選回記憶水晶時期的巴哥封面，搭配衝啊小巴隊長 Logo（2026-12-26）**
- 承辦：GPT 製圖，Claude 收圖、壓縮、套用。不扣點
- repo `littlebow11549/games`，分支 `claude/fervent-ride-4h0vjm`，不可 force push
- 背景：遊戲中心已把《記憶水晶》換成《衝啊小巴隊長》並排第一位。目前封面是用遊戲內 3D 小巴合成的暫用圖，精緻度比不上其他款，要換成正式插畫。

## 1. 參考
- 線上現況：<https://littlebow11549.github.io/games/>（第一張）
- 暫用封面：`assets/runtime/pic/stage/pug-captain_desktop.webp`、`pug-captain_mobile.webp`
- 角色：`01_memory_crash/assets/runtime/pic/character/pug_captain_3d_still.webp`，以及 V3 六頁總覽 `01_memory_crash/crew/assets/source/pic/gui_v2/pug-crew_gui_board_v3.png`
- 場景：`01_memory_crash/crew/assets/source/pic/gui_v2/pug-crew_crystal_planet_background_v2.png`
- 水晶與寶箱：`01_memory_crash/assets/runtime/pic/gems/memory_crash_ui04_gems_01.webp`、`01_memory_crash/assets/runtime/pic/pug-captain/prop_treasure.webp`
- 精緻度與構圖基準：`assets/runtime/pic/stage/meow-palm_desktop.webp`、`porter_mobile.webp`

## 2. 畫面
小巴隊長在水晶星地表跳起，雙手舉高、開口大笑，是出發冒險的瞬間。六顆不同形狀的寶石繞著他飛，最近的一顆靠近鏡頭、有明顯透視。腳邊是打開一點、透出金光的寶箱。背後是帶光環的水晶星球與紫色星雲，兩側有發光水晶。頭罩要看得到玻璃反光與光邊。

| 項目 | 手機 `_mobile`，1024×1536 | 電腦 `_desktop`，1536×1024 |
|---|---|---|
| 臉中心 | 寬 50%±6%，高 30%±4% | 寬 68%±5%，高 36%±5% |
| 頭罩頂端 | 高 8%–14% | 高 6%–14% |
| 角色寬度（含手） | 62%–78% | 36%–46%，左緣不超過寬 42% |
| 雙腳 | 完整，在高 72% 左右 | 完整，在高 84% 左右 |
| 留暗區 | 下方 30% 變暗、不放重點（放 Logo 與按鈕） | 左側 40% 變暗、不放重點 |

右上角不放亮色物件，那裡有語言選單。

## 3. 必守
- 小巴造型照角色參考：深棕垂耳、粗眉、棕色大眼、透明圓頭罩、金色項圈、深藍連身衣、胸前金星、金色手套與靴子、手套掌心有肉球。不加披風、不換配色。
- 寶石形狀與顏色照寶石圖集，不自創新種類。不放紅色危險水晶。
- 圖上不可有文字、Logo、數字、浮水印。
- 角色不可被畫面邊緣切到。

## 4. 交付
- 檔名：`game_center_stage_pug_captain_desktop.png`、`game_center_stage_pug_captain_mobile.png`，原尺寸、不放大補足
- 位置：`assets/source/pic/hub-stage/`
- 附提示詞與檢查紀錄。縮到 390 寬仍要一眼認出是小巴
- 只交圖，不改遊戲中心程式，不覆蓋 `runtime` 裡的檔案

## 2026-12-26 電腦版代表樣交付
- 原稿 assets/source/pic/hub-stage/game_center_stage_pug_captain_desktop.png，原生 1536×1024 不放大不裁切；同目錄 game_center_stage_pug_captain_desktop_check_390.png 390×260 與 AR108_PUG_CAPTAIN_README.md（提示詞、參考與構圖自檢）。
- 官方角色跳躍笑口、兩手舉起、六顆既有寶石、半開寶箱，左右保留介面空間。雙腳目視約高78%，比目標84%略高，仍完整懸空；臉中心約69%/32%、頭罩頂12%、角色寬37%。390寬小巴清楚可辨。
- 未改程式或 runtime，未扣點。待使用者認可後再獨立製作手機版。

## 2026-12-26 手機版交付
- 原生 1024×1536、獨立直式構圖，不裁切電腦版；`game_center_stage_pug_captain_mobile.png`。390、140、96 px 縮圖及 AR108_PUG_CAPTAIN_MOBILE_README.md 提示詞、自檢附於同目錄。
- 臉中心約 x51% / y31%；頭罩頂 y13.5%；含手寬約 70%；腳底 y71%，完整。右上安靜，下方中央留暗。寶箱偏右，接入時實測 Logo/CTA 遮擋及小縮圖。
- 本次只交圖及文件，無付費點數，未改程式和 runtime；待熊隊長確認後 Claude 接入手機主視覺與小縮圖，附實機截圖再上線。

## 2026-12-26 16:38 驗收
熊隊長確認「可以」「趕快上吧」，手機版封面定案，授權 Claude 接入手機主視覺及底部縮圖，按先前交接做實機檢查後上線。電腦版不動。

## 2026-12-26 手機版接入
- 手機主視覺與底部小縮圖改用新圖；桌面封面未動。只對本遊戲把圖上移、Logo 縮小。
- 390×844 臉與雙腳都露出；430×932 腳尖與 Logo 上緣約重疊 20 px；390×664、320×568 高度不足，Logo 會蓋住下半身，臉不受影響。

## 2026-12-26 使用者改用舊封面
- 使用者看過新封面後指示換回更早的版本：背景 `assets/runtime/pic/game_center_branding01_banner_01.webp`＋人物 `assets/runtime/pic/stage/memory-crash_pug.webp`，Logo 維持衝啊小巴隊長三語版。電腦、手機、小縮圖同步。
- AR-108 橫直兩張原稿保留，不必重做。
