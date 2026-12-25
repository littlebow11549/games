# AR-077｜星之旅途 02 戰鬥 V5：五導航 icon 重設計
使用者 V4 審後指定：「iCON也重設計」。只換底部五個 icon，沿用 V4 不規則楔形頁籤、金色較高的遠征選中態、其他深紫皮面、原五名稱與順序。上方場景、里程、角色卡、技能等不改。檔名 star-journey_gui_02_v5.png，780×1688；保留前版，不改程式、不新增功能、不開始其他頁。

## 原生製作
原生 ImageGen 一次透明圖 `exec-b882d62c-4620-4367-b91a-14f354d82309.png`（2172×724 RGBA），採 V4 五鍵切角與已交付旅行手冊材質稿（04/10 V2）當參考。五圖示由藍青通用平面漫畫風改成同一旅冊世界的立體雕琢物件：
1. 遠征：古銅金羅盤、象牙色星盤及藍寶石針。
2. 隊伍：兩頁有金角與翡翠裝飾的角色名冊，正面明確人物剪影。
3. 副本：紫色皮革冒險書、金箔星紋和藍色書籤。
4. 招募：帶缺口的金色魔法邀請券、紫晶星印。
5. 商城：古銅金小商店、墨綠象牙白棚與明亮門窗。

保留真 alpha，以每個圖示的連通物件分割及極少邊緣清理除去外圍零星點，不是用棋盤格去背。原 V4 每塊楔形、材質圖和原標籤相同像素定位重組，貼回五新 icon，個別適配光學大小（39–43 CSS 高，語意清楚，券略寬）。真繁中「遠征、隊伍、副本、招募、商城」由 Noto CJK TC 粗體16 CSS 排版。包含同一張去雜點透明 icon 美術圖 `star-journey_nav_icon_art_v5.png` 供藝術審查，並非已認可的正式 runtime 元件；仍需使用者授權後再拆正式狀態。
工具：OpenAI 原生 ImageGen、Pillow、SciPy/Numpy 取連通區及像素比對。無第三方付費、無 Tripo 點數。

### 完整原生提示詞
> Generate a production-quality transparent icon sprite strip of EXACTLY FIVE individually isolated premium dimensional fantasy RPG travel journal navigation objects. Transparent alpha background, NOT a fake checkerboard or any dark tile. No text, no letters, symbols that look like words, labels, numbers or frame backgrounds. Five unique icons separated into equally spaced slots across a wide horizontal composition. Left-to-right: 1 exquisite compact antique brass celestial compass with a large sapphire blue north needle and ivory face/star; 2 two stacked gold-edged parchment character roster cards with a clear dark plum hero silhouette portrait and restrained emerald/amethyst accent; 3 thick plum leather-bound adventure tome with cream page edges and gold fittings, small sapphire bookmark; 4 decorative golden magical invitation/ticket with an amethyst star seal and two recognizable ticket notches; 5 miniature refined merchant storefront canopy with cream and emerald stripes, gold-brass wooden structure and a small clearly visible front door. All same overall visual footprint and optical weight, full object silhouettes with no cropping or overlap, front-facing three-quarter dimensional perspective at similar angles, no excessive bells and ribbons. Rich artisan tactile materials: polished aged gold, brass, jewel accents, sculpted beveled edges, enamel, leather, paper; soft upper-left lighting, clear high local contrast. Sophisticated polished game icon rendering, detailed at high resolution but immediately recognizable at 32×32 mobile scale. No cyan cartoon outlines, no black heavy outlines, no generic flat glyphs. References depict the existing irregular five tabs and the travel journal visual language; redesign the icons themselves, not the tab surfaces. Arrange equally separated on genuine alpha background.

## QA
- 全圖 780×1688 PNG；唯一容許差異 x0–779，y1474–1619。V4/V5 全圖 RGB 比較：區域外 1,202,760 像素，差異 **0**；導航內 25,855 像素改變。上方完全保留。
- 五個新 icon 依原相同的頁籤幾何與位置，遠征金色選中，其他同深紫；16 CSS 標字不改、底部34 CSS 手勢安全區不改。
- 2172×724 RGBA icon 藝術圖透明 alpha 0–255，完全透明像素 1,001,056 / 1,572,528（63.66%）；沒有假去背棋盤格，各圖示原生影像分離。逐一透明 bbox 記錄在 qa_v5.json。
- 390×844 及 320寬（320×692）完整靜態目視清楚；無實體手機響應／點擊測試。另附 780px 寬 V4/V5 底導航對照，方便使用者審查。
- 等待使用者認可 V5，不做其餘頁面、元件或程式接入。
