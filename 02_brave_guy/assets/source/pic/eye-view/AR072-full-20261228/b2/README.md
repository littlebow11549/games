# AR-072 第二批原生手繪貼圖
本批依 AR-072 24 個編號製作，使用 ImageGen 原創生成，不購買任何點數。各編號 PNG 的尺寸、實際 SHA256、原生母稿對應、拼接軸向、色彩與邊界數值見 manifest.json。
- 以 AR-075 手繪動畫場景為材質方向，保留大形、中型結構、細部紋理；平面正視或正俯、無場景燈光。
- T30/T33 為 1024×1536 完整直式母稿中央 512×1536 裁切；T31/T32、T34/T35 為各一張 1536×1024 雙橫帶原生稿，依母稿的實際分隔位置拆成兩件並縮小，沒有放大低解析小單元。
- 中性木面、布面及路緣縮減色彩至灰階，目標亮度 75%；地板輕降對比；原始 RGB 保留在 native。
- 需拼接之圖以窄幅平滑處理相對邊緣，避免硬縫；以 2×2 預覽及 manifest 邊界差值查核。牆面、腰板、天花線、路緣只要求左右接合。
- 所有 PNG 都為不透明 RGB 色彩圖，不含法線/粗糙度/金屬圖。
- 目前只交原稿；未在遊戲實際同鏡頭測試，未變更 runtime。需確認色材與 390 px 可讀性、紅橘預警可辨性。

## 逐件提示詞 (原創生成內容)
- T01：1024×1536 seamless horizontally BASE COLOR anime-game dormitory wall: purple-grey muted violet wallpaper, tiny fine embossed stars and crescent moons, top 20% smooth pale purple-grey plaster, softly chalk-brushed, #b79ac9 slightly brighter, restrained.
- T07：portrait 1024×1536 flat front seamless horizontally warm walnut ornate office wall panels, carved rectangular frames, varied wood grain, thin gold inlays, burgundy brown #8a4a3c brightened.
- T10：portrait 1024×1536 deep teal charcoal obsidian slabs, irregular broken edges and strata, sparse slim dark cracks, no glowing cracks, restrained #2f4a4c brightened.
- T10-glow：沿 T10 圖中實際細裂縫手動描線，核心 4px，綠色，兩段柔邊，不含牆材；黑底單獨輸出。
- T13：landscape 1536×1024 distant multi-layer city skyline, orange golden sunset sun centered, backlit building profiles, rooftop detail, orange cloud strata.
- T15：landscape 1536×1024 school campus at dusk, red roof school, clock tower, cherry blossoms, distant layered mountains, warmly lit horizon.
- T16：landscape 1536×1024 near black mysterious void, floating fragmented rocks, emerald-green fissure lights in far distance, cool shadows.
- T17：square front full bleed wooden-framed oil painting of European-style red-roofed school campus, moonlit blue night, trees, distant hills. Frame all image edges.
- T22：square flat front recessed dark walnut bookshelf, three horizontal shelves, muted colored book spines, trophy awards, small potted plants, no writing.
- T30：single 1024×1536 pilaster, walnut deep brown sculpted fluted wood slim gold edge inlays, shaft base capital within central 512-pixel width.
- T31/T32：1536×1024 two horizontal walnut trim bands, upper recessed wainscot with repeating panel gold inlay; lower architectural walnut ornamental cornice, understated carving and gold lines.
- T33：single 1024×1536 pilaster, deep cool teal charcoal fractured obsidian volcanic glass gently faceted bevels, shaft base capital within central 512-pixel width.
- T34/T35：1536×1024 two horizontal obsidian trim bands, upper recessed wainscot faceted beveled slabs; lower continuous obsidian architectural cornice stratified glass, no glowing cracks.
- T37：square seamless top-down warm brown walnut wooden beam grid and planks, wood grain and soft inset bevels.
- T39：square seamless top-down dark obsidian ceiling, broad angular irregular cut black stone panes, soft geological fractures, teal dark gray base.
- T41：square old muted warm brown long wood planks, visible joints, subtle wear, tiny nailholes, quiet low contrast.
- T52：square muted dark brown herringbone walnut floor, restrained grain, soft joints, low contrast.
- T55：square top-down obsidian rectangular slate teal charcoal stone tiles, narrow fractures, no glow, low contrast.
- T56：square neutral pale grey wooden floor plank texture, grayscale brightness around 75%, restrained straight plank grain and joints.
- T60：1536×512 horizontally seamless wooden curb with narrow metal edging, horizontal wood planks, softly beveled strip atop, front orthographic.
- T74：square seamless neutral light grey fine woven fabric base color, soft cotton woven texture, no tufting, buttons or folds, brightness 75%.
- T75：square seamless creamy limestone masonry tile base-color, cream beige subtly varied stone blocks, narrow recessed mortar, mineral grain, no purple/green mix.
- T80：square horizontally seamless flat bookshelf spines, multiple rows of tightly packed books of varied muted earthy tones and heights, no lettering.
共同：Premium painterly anime 3D game base color material; no labels, readable lettering, watermark, baked lighting, cast shadow or vignette. Full bleed, flat orthographic, soft ambient bevel and large/mid/fine detail hierarchy.
