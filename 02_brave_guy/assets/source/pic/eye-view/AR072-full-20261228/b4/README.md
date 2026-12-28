# AR-072 第四批：校園、夜森林、村莊及共用材質
工法：ImageGen 內建 raster 原生圖，無付費工具、0 點。此交付僅原稿與圖像檢查，不聲稱已套入遊戲。原生母圖另存 native/（不經裁切改尺寸），輸出 textures/。所有可接邊 PNG 為 sRGB，拼接檢查 qa/ 包含各自 2×2／3×3（天空為 2×1 環接）與 SHA256、尺寸、色值記錄。原場景/走道/攻擊預警與程式不改。

## 通用提示詞
Professional 3D anime RPG game texture, hand-painted high quality premium clean material, orthographic exactly top-down flat diffuse/albedo, no directional lighting or shadows or perspective or bevel frame, muted medium-light color suitable under game lighting, fine detail with broad natural variation, no letters, no numbers, no graphics. Tileable seamless composition.

## 逐項提示詞
| 編號 | 槽位 | 個別要求 |
|---|---|---|
| T42 | floor_1-2_v2 | Purple-gray muted fine aggregate basketball court perimeter paving, color #6d597c lifted slightly, fine non-directional hairline cracks and sand particles. No lines; no red or orange. |
| T43 | floor_1-3 | Muted weathered clay brick-red running track surface, low saturation dusty brick-red not orange, fine worn scattered chalk scuffs, subtle grains, no line markings or long diagonal patterns. |
| T44 | floor_1-4 | Purple-gray old irregular broad stone flagstone pavement, fine soil seams with sparse little grass tufts, subtle wear, quiet muted purple gray. |
| T45 | floor_2-1 | Damp forest stone paving of broad worn slabs, scattered small leaves and patches of moss in joints; neutral cool gray olive, subdued not dark, no baked moonlight. |
| T46 | floor_2-2_v2 | Village cobblestones blue-violet #5f5285 lifted slightly, subtly irregular broad rounded rectangular cobblestones, staggered rows, subtle dirt and tiny moss in narrow joints, no warm lamp light, no orange. |
| T61 | court_surface | Neutral light gray synthetic sports court surface, matte plastic granules and subtle wear, neutral very low saturation, fine delicate scuffs. No court painted markings. |
| T62 | ground_grass_v2 | Lush stylized short lawn, layered individually painted grass blades and a few scattered tiny pale field flowers, very even dense coverage, moderate greens, no dark shadows. |
| T63 | ground_checker_v2 | Precise material-resolution upscale edit of user-owned game texture. Keep EXACT original 4×4 layout, tile outlines, alternating lavender purple and warm pale cream, grout seams, round corners, positions, size, proportions. No redesign. Improve hand-painted ceramic by adding tiny surface grain, restrained fine abrasion, subtle speckles, clean rounded bevels, no shadows; same orthographic checkerboard. |
| T64 | sky_1-4 | Purple moonlit night over a distant campus town; dark blue purple sky gradient, bands of soft violet clouds, distant mountain silhouettes and tiny muted warm town lamps along bottom 14%. |
| T65 | sky_2-1 | Blue-green moonlit deep forest night; teal-indigo night gradient, fine sparse stars, thin atmospheric wisps, far misty tree silhouettes only along bottom 13%, layered subtly. |
| T66 | sky_2-2_v2 | Deep BLUE night sky, not magenta: zenith #0b1a47, horizon #1b3071. Thin delicate blue clouds, sparse stars, distant blue mountains and village lights and chimney smoke along bottom 12%. Full moon upper-left only. |
| T67 | foliage_night | Original premium hand-painted stylized anime RPG vegetation sprite atlas on true transparent alpha; 3×2, six independent 512 cells, each isolated and centered with ample transparent gutters. Top row blue-green tuft, deep green tuft, white night flowers; bottom purple flowers, night grass, hanging vine with faint fungi. Soft neutral night-scene light, no ground shadow. |
| T68 | bark_common | Tall vertical 1:2 tree bark tile, subtle medium warm brown vertical fissures and layered fine bark detail, seamless all four edges. |
| T69 | bark_forest | Tall vertical native portrait 1:2 old twisted tree bark; gnarled vertical weathered ridges, split bark with restrained moss in cracks, cool brown moss green. No branches. |
| T70 | water_ripple | Square grayscale neutral water ripple diffuse mask, ripples varied soft branching network and subtle restrained fine crests, no directional highlight, no color, no borders. |
| T77 | mat_bark_dark | Square dark charcoal black fractured stone cross-section with irregular stone facets and fine fractures, NOT wood bark, black volcanic throne and crystal seat material. Restrained contrast, no highlights. |
| T81 | mat_canvas | Square woven market-stall canvas textile, dusty cream and muted blue-gray vertical stripes, subtle small matching stitched patches, faded fibers, no folds. |
| T82 | mat_rooftile | Square stylized purple gray curved clay roof tiles, rows of overlapping curved tiles evenly aligned, texture albedo no shadows no perspective. |
| 新增 | sky_1-2 | Sunset, upper pink-lavender #d8a1ae to peach golden horizon #fbb08f, elegant layered soft clouds and distant tiny birds, low dark hills restricted bottom 10%. Subdued warm light. |

## 天空分段提示
每組三張相同色調、不同雲形的原生 2.4:1 橫幅，不複製同一張圖。
Professional original wide panoramic background for stylized premium anime RPG video game, native extreme horizontal 2.4:1 landscape artwork, camera at horizon; left segment of a longer continuous wrapping panorama. Place sky features throughout, smooth continuous gradient at far right and left edges, horizon at 87% from top. No foreground geometry, no text, no frame. Soft hand-painted game backdrop, carefully art-directed, no overpowering saturation.
Middle/right: Generate a NEW segment of a single continuous wrapping panorama, referencing the attached left segment ONLY for identical color grading, scale, horizon height at 87% and painted style. Do not repeat exact cloud shapes or features. No moon or sun disc on middle/right, no foreground; same low terrain baseline, matching gradients at image edges. Slightly varied soft mid-sky clouds and sparse far-right clouds.

## 後製
- 原生 1254² 方圖、887×1774 樹皮等比例縮至指定尺寸，四邊接縫窄幅平衡；沒有低解析原生圖硬拉大。
- 夕陽與三種夜幕均以三張原生長幅等比以高度 640px 縮圖，再以重疊柔接得到 4096×640；未從單圖拉寬。環接左右 64px 微調。
- T43 降彩以避紅橘警示；T61、T70 無彩灰階（RGB 三值一致）。
- T63 現用原圖由倉庫分支取得，像素幾何與色彩為主，ImageGen 原生高頻細節局部疊入磚芯，格的輪廓、數量、比例、色相不變；不是重新設計。
- T67 原生透明底，六格保持單獨完整，保留原生半透明 alpha，不畫黑底、假棋盤或陰影。
- 顏色、實際地平線與警示疊加仍須由同鏡頭 390×844 實機驗收。無烘入場景燈光，未變更遊戲程式/玩法/正式檔。
- T81 條紋帆布目視 3×3 時發現接邊條帶不等寬，改為在原生圖裁取 1117² 三個完整條紋週期，兩端皆落在同一奶油條帶中段，保留縫補與纖維細節。三個週期縮至 1024² 再進行窄幅接邊。
- T67 原生 alpha 最大 254，大多實心葉面為 252；正規化 252→255、最微弱小於 7 的背景噪點清零，保留半透明葉緣。
