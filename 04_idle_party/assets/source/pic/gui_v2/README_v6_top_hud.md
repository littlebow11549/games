# AR-077｜02 戰鬥 V6：頂部資源列
使用者在 V5 後指定頂端驛站／資源列再調整。只修改 y=88..165 原稿頂部橫帶，保留 V5 全部其他畫面及功能（角色、關卡／上方其他操作、行進里程、角色卡、技能、五楔形導航、主場景和危險區皆原樣）。完整新稿 `star-journey_gui_02_v6.png`，780×1688，在 04_idle_party/assets/source/pic/gui_v2/ 歸檔時保留 V1–V5。非程式製作，不新增功能或改數值。

## 原生美化
原生 ImageGen 一次，輸出 `exec-d2bc5c12-3ea4-4557-a307-2fc0f1e8bec3.png` 2172×724 RGBA 真透明。引用 V5 頂部原資源列、V5 新五底部導航 icon 藝術圖及完整頁面；對應四種資源圖示改為一致的細緻立體古銅金、真皮與珠寶色質材。驛站為有住宿木牌、暖黃燈、紫色簷的大路驛館，非重複商店；金幣為星徽金幣疊；星石為立面紫晶；里程券為綠皮金角的雙站點路徑券，和下方招募紫晶星印券不同。無數字、文字或底色方框。四物件由 alpha 連通區精確分離、去除外圍零星像素、保持真透明 alpha，依原資源列位置合成。
原 ImageGen V4 戰鬥皮面真材質與金線裁回當窄型背景，細金分隔線與星點對齊資源欄。精確文字「驛站」18 CSS，三資源名稱（金幣、星石、里程券）12 CSS、三個 0 均16 CSS。原值和功能不變，無新增圖示底座。
OpenAI 原生 ImageGen、Pillow、SciPy/Numpy。無第三方付費、Tripo 或程式修改。本次透明四圖只是審查用藝術稿，不等同正式 runtime 元件。

### 完整原生提示詞
> Create exactly FOUR separate production-quality dimensional fantasy RPG top HUD resource icons, one horizontal row on authentic transparent alpha, no tile behind them, no checkerboard, no letters or numbers. Match reference 2 premium Star Journey travel-journal gold/brass/wood/leather/enamel sculpted icons, not old flat cyan cartoon icons. Four objects left-to-right: (1) a compact little fantasy roadside traveler waystation shelter/inn, distinct from a merchant storefront, a pitched slate/plum roof, warmly lit lantern, a wooden signpost and petite pennant to communicate lodging/rest; (2) a small stack of two or three embossed warm gold coins with a prominent four-point star on the front coin, clean circular silhouette; (3) a single large faceted amethyst-purple star crystal with a small companion shard, sculpted gem highlights and minimal gold collar, recognizable gemstone silhouette; (4) a small single cream-and muted jade mileage coupon/ticket, elegant irregular notched rectangular shape with a clear golden route line and two waypoint dots, a subtle tiny compass footprint motif, distinguish it from the wider purple wax-seal recruit ticket in reference 2. Consistent upper-left illumination, polished aged bronze gold, restrained deep jade and purple, clear bold silhouettes readable at 20-24px. Four equally spaced, similarly weighted objects, full silhouette separated without overlap, front-on three-quarter game icon realism, no labels or painted text, no background or UI frames, no excessive ornaments.

## 自檢
- 780×1688 PNG；唯一改動區 x=0..779、y=88..165（78px，390px畫面為39 CSS），外部 1,255,800 像素 RGB 差異 **0**；區內60,569 像素變更。上方 44 CSS 安全區不動，未碰下一行關卡/遠征地圖/返回驛站按鍵。
- 390×844、320寬（320×692）靜態目視清楚，數字與文字不碰相鄰資源；頭部圖標約 24–36 CSS 寬，27–31 CSS 高。非物理手機／響應式 CSS 或互動運行測試。
- 透明四圖母圖 2172×724、RGBA alpha 0–255，完全透明 1,025,449/1,572,528 像素；無假棋盤格。附 V5/V6 資源列原尺寸對照與 qa_v6.json／SHA256。
- 停在 V6，等待使用者認可：未做其他頁面、正式元件、上線或程式接入。
