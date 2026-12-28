# AR-111 A｜目標畫面原稿交付

- 範圍：AR-111 A 六張；原稿原生 941×1672 PNG RGB，每張無文字/UI，未縮放、未用插值放大或修改生成原稿。AR-111 B/C 後續另批交；不做材質貼圖 8 張、既有已核准場景、3D、綁骨、音效或正式程式。
- 製作：OpenAI 內建 ImageGen，逐張以 AR-111 實際遊戲底圖當幾何參考，核准的 AR-103 中樞／首領目標畫面為同關風格參照。0 點；沒有外部付費工具。
- 設計調用：AGENTS.md、AR-111、AR-103、skill-library E45/E46 場景對照、E44 證據式製作；同一底圖構圖鎖定，僅重新設計材質、光影與遠景。以下提示詞與實際影像、390 px 並排、42% 底圖疊圖及 SHA256 交付。
- 所有目標仍是 **畫面設計稿，不是 3D 實景或正式遊戲**；生成器可能重繪主角局部輪廓、裝飾與表面輪廓數像素，並非逐像素像素配準。不可依這些紋飾重建碰撞；Claude 接入時沿用原房間邊界、柱子與祭壇位置、光橋範圍、鏡頭與主角模型。覆核同鏡位與操作手機畫面後交隊長驗收。共鳴台原程式六支水晶與浮雕八面體，底圖視角部分遮擋；設計稿移除守衛與歌者，保留主角。
- 交付檢查：`AR111_A_dimensions.json` 六張原生 PNG 解碼及精確尺寸/雜湊；`AR111_A_overview.png` 總覽；`AR111_A_before_after_390.png` 手機寬逐幅比較；`AR111_A_overlay_390.png` 底圖疊圖。待使用者認可、實機對照；未測實體手機。

## 生成提示詞（A1、A2）

### A1 — ew5_target_5-1_observatory.png

Precise game-environment material paintover, portrait 941:1672 ratio. INPUT 1 is the exact existing game screenshot and HARD geometry lock, INPUT 2 is the approved next-room art direction ONLY for palette/material quality. Redraw ONLY textures, material surface decoration, wear, lighting and cloud scenery of image 1. Preserve EXACT crop, camera, room and walkable floor boundaries, all object silhouettes and coordinates, floor circle and cyan line positions, four translucent rectangular light bridge panels at their original coordinates, rails and background pillars, and centered orange-white player at exact existing feet/head scale and pose. This Observatory has central brass armillary rings on white octagonal plinth: make its existing rings antique engraved gilded bronze and its plinth white jade, still the same exact size and topology, don't enlarge or add blue crystals. Warm natural high-altitude sunshine, white pearly jade stone slabs with subtle veins, aged metallic gold edges, teal accents, restrained raised Chinese cloud motifs as part of surfaces, volumetric white clouds at top only. Clear, readable, premium 3D stylized anime game materials, exact same frame, not a new composition. Preserve gameplay, no new obstacles, no extra characters, no UI or text or watermark, no large red ground. Native portrait 941x1672 if available.

### A2 — ew5_target_5-1_lightbridge.png

Precise 3D stylized East Asian fantasy anime game material paintover. Portrait 941:1672 ratio. Image 1 existing game screenshot = strict coordinate, silhouette, geometry, framing and camera lock. Image 2 approved core art = style and material ONLY. Redraw only textures, light, worn gold, decorative incised surface marks and depth of background cloud sea. This lightbridge frame has a rectangular walkable area: two enormous flat translucent pale-gold platforms with exact existing boundaries (upper starts near x339 y265 through right and y666, lower starts near x286 y806 through right and bottom). These bridge footprints MUST stay identical. Keep the column top center at x470 y15-240 and partial right column x850 y520-798, corner mechanical deck triangles, upper back rail, blue vertical line along far left, circular floor spiral signs, hero orange-white exact pose and feet position. Keep every spatial boundary fixed. Polished pearly white jade stone slab flooring with subtle veins, metallic antique engraved gilt bronze edge rails, natural shadows, illuminated translucent gold glass bridge with same original grid, volumetric white cream clouds with depth on both sides, warm sun. No new obstacles, no new windows, no UI/text, no red ground, no added characters. Match the approved core art quality and keep geometry from input 1 exactly.

## A3–A6

見 `AR111_A_root_prompts.md`，含最終選稿與比例返修的提示詞。

