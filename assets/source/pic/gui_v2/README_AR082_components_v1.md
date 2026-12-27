# AR-082 / AR-110 第 2 項｜遊戲中心 GUI 元件（候選交付）

本單依 AR-110 §2.2（優先於舊 AR-082 §2），交 11 張獨立無字透明元件、修正的第 3 頁 V2、修正總覽 V2。原 V1 所有圖保留。資料夾 `assets/source/pic/gui_v2/`；未修改正式 runtime 或程式；未上線，不扣點，待 Claude 接入與熊隊長驗收。

## 元件規格
| 檔名（components/） | 尺寸 | 用途／顏色 |
|---|---|---|
| gc_gui_icon_all.png | 192×192 | 全部／四格，白 #FFFFFF |
| gc_gui_icon_favorites.png | 192×192 | 最愛／空心，白 #FFFFFF |
| gc_gui_icon_lucky.png | 192×192 | 抽獎／星輪，白 #FFFFFF |
| gc_gui_icon_action.png | 192×192 | 動作／閃電，白 #FFFFFF |
| gc_gui_icon_puzzle.png | 192×192 | 益智／拼圖，白 #FFFFFF |
| gc_gui_icon_memory.png | 192×192 | 記憶／重疊星牌，白 #FFFFFF |
| gc_gui_icon_casual.png | 192×192 | 休閒／手把，白 #FFFFFF |
| gc_gui_icon_idle.png | 192×192 | 放置冒險／沙漏，白 #FFFFFF |
| gc_gui_heart_off.png | 192×192 | 未收藏／白框 #FFFFFF |
| gc_gui_heart_on.png | 192×192 | 已收藏／珊瑚紅實心 #FF3B5C，與 off 完全同邊界 17,18,175,164 |
| gc_gui_empty_favorites.png | 720×480 | 無收藏插畫／獨立中性深藍卡片、橘紅愛心，無既有角色及文字 |

圖示 PNG 真 RGBA，每邊至少 8px 透明（本次實測最小 11px）；8 分類每個非透明 RGB 均為純白。空狀態母圖原生 1536×1024，保留 `masters/gc-empty-native.png`；僅移除 alpha≤1 的微雜訊，依原比例置中縮到 720×480，透明邊 left 96, top 18, right 97, bottom 18。十張可編輯 SVG 原稿放 `masters/`，線條圓角 14px（192 master，手機 24→1.75px）；狀態不用顏色單獨區分，心形以空心 vs 實心。分類列、卡框底、輪播點、文字及按鈕由程式渲染，本單不交這些圖。

## 版本與原稿
- `game-center_gui_03_v2.png`（780×1688）：最後一張「記憶水晶」改為正式「衝啊小巴隊長」。保留同卡片座標、比例、類型「益智・記憶」；使用現役 `assets/runtime/pic/stage/memory-crash_pug.webp`（908×1000 原透明），搭配 stage.js WORLD 原背景 `assets/runtime/pic/game_center_branding01_banner_01.webp`（2000×667），及 `01_memory_crash/assets/runtime/pic/branding/pug-captain/pug_captain_logo_zh-Hant.webp`（640×482）。直接等比例縮放原件、背景依 WORLD 約 82% 水平裁切；舊字標完整移除，不重繪巴哥、Logo 與背景。頁面仍是審稿概念圖，程序顯示文字不烘到元件。
- `game-center_gui_board_v2.png`（1500×1138）：以原版總覽為底，只換 Page 03 最後一張卡以及標題 V2 版本數字；Page 01/02、其餘卡片逐像素相同。V1 原稿未動。
- `AR082_components_board_v1.png`（1600×1180）：十一元件總表（含每張檔名、名稱、24px 實際縮圖）及 Pug 新舊卡片對照。
- `AR082_390px_readability.png`（390×844）：靜態等尺寸可讀性展示，**不是實際接入或真機截圖**；分類白色圖示、收藏兩態、空最愛狀態。
- `AR082_components_qa.json`：完整尺寸、色值/alpha 邊界、SHA256、頁面差異限制、現役素材雜湊；11/11 通過；頁 03 變動 144115 像素，全在 [402,1118,744,1592]；總覽變動 38233 像素，僅版本號及同卡片區域（範圍見 JSON），兩者範圍外均 0 變動。
- `masters/gc-empty-prompt.json`：原生 ImageGen 提示詞、參考圖名稱。工具 ImageGen／Inkscape／Pillow；所有圖採原始母圖、無損 PNG。
- 設計調用紀錄：`AR082_design_call.md`：AR-091、AR-110、game-ui-art、threejs-game-ui-designer、mobile-viewport、VIS-01、N02/N15/N16/N19；領隊只驗候選，互動、320/390 真機、三語長字、手機安全區、收藏持久化待 Claude 接入檢查。

## 已知問題及接手
V1 總覽尚未由熊隊長逐頁認可；V2 與所有元件均為候選，不可覆蓋正式素材或先上線。其餘遊戲中心卡片在本單不更新；實際順序仍以現役 GAMES/ORDER 為準，此審稿板保留 V1 原頁序。遊戲 ID `memory-crash` 保留（目前正式入口 `01_memory_crash/crew`），不修改收藏 ID、分類、玩法、其他遊戲美術。空狀態只有插圖，文案由程式排版。使用者之後修改頁面時以使用者最新認可為準。
