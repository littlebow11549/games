# AR-072 第一批 V2｜財務部調色
以已認可的 AR-075 3-6 進場圖為基準。三張取得 V2 PNG，原稿不覆蓋。交付與使用：牆1024×1536，地、黃銅各1024×1024，不透明 RGB 色彩圖；不含方向光及場景。

原生母檔留 `ar072-v2-native/`，方形原生1254² -> 1024²縮小，牆原生1024×1536。邊緣技術處理：窄幅12px（牆、地）／32px（黃銅）的相對像素平滑混合，保留內部紋理，牆僅左右，地/brass四邊。2×2 拼接圖附上，RGB最大邊差對要求接邊皆0。色彩平均：牆 43,72,57；地 137,126,115；黃銅 174,120,49。地面/牆主要接縫是材質固有磚線；不額外貼場景燈光。正式遊戲中需確認材質照亮與預警紅橘可見性。未實機接入；無額外點數。

## 逐張 ImageGen 提示詞

### wall_v2

AR-072 T08 V2, a 1024×1536 portrait orthographic flat color-only game wall tile, left and right seamlessly tileable. Image 1 existing V1 light jade wall texture to replace, image 2 approved 3-6 financial vault room visual target (use ONLY wall material and colors, no scene). Deep dark ink-green polished large planar rectangular stone panels, median base near #43584B (slightly brighter than lit target #395043), noticeably larger blocks and stronger but subtle varied values, thin narrow aged brass horizontal inlays, small brass outlines, stylish hand-painted anime environment material: large planar blocks, medium faint edge wear and small scratches, only sparse wispy veins (no dense marble waves). Draw only the rectangular uninterrupted wall surface edge to edge, no window, no columns, no furniture, no visible perspective, no scene lighting, no direction of shadows or baked reflective beams; subtle bevel ambient crease and specular color accents as paint only. Left and right edges repeat smoothly and symmetrically, mortar lines continue correctly when tiled. Maintain mostly dark subdued green, muted brass at seams, avoid oversized flashy highlights, no geometric icon, text, watermark. Flat diffuse/albedo map, clean high-quality hand-painted game texture.

### floor_v2

AR-072 T53 revision V2, 1024×1024 square flat seamless COLOR-ONLY top-down game floor texture. Input 1 old pale green floor, input 2 approved 3-6 finance room. Replace the old jade green with warm neutral grey stone: base near #82796D, slightly lighter than lighting target; variation in taupe and grey, quiet contrast. Exactly a repeating flat 3×3 grid of large square stone tiles with very thin subtle grout seams near the edges and slight bevelled highlight. Each large slab has handpainted fine subtle scratches, faint marble veins and polished use wear, some corners have tiny chip marks. No footprints, no objects, no text, no central emblem, no metallic inlay except occasional very subtle muted brass in grout if appropriate, no large red/orange regions. No perspective, no shadows or painted illumination, no baked directional highlights or environmental reflections. All four edges connect seamlessly in a grid. High quality hand-painted anime 3D game diffuse texture; broad stone planes, mid-scale differences, fine but restrained details. Preserve legibility of character and red battle telegraphs when shown at phone size.

### brass_v2

AR-072 T71 diffuse material map V2 for finance room and 23 small brass objects. 1024×1024 square flat texture only. First image is the V1 brass texture; second is approved 3-6 vault room brass rails and furniture. Improve brass visually: warm brighter muted antique gold, subtle fine irregular horizontal brushed scratches and minute wear, small worn paler golden edges in scratches, brown-toned low areas, layered handpainted variation; aim median warm golden brass about #B58B45. No ornament, no broad design pattern, no borders, no panel or seams, no screw, no objects, no vignette, no light-direction shadow or gradient, no highlights shaped like windows. Flat albedo suitable for any mesh, naturally tileable on ALL FOUR edges. No black marks, no green spots, no gloss photo, no words or watermark. High quality hand-painted anime environment texture, material legibility at small size.

