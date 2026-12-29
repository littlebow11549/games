# AR-120 小天使 A01–A05、P01–P03 原稿
素材只交原稿，未接遊戲、未生成 3D、未扣點。 參考：`docs/handoffs/brave-own-items/models.jpg` 的小天使首排、AR-116 `brave_guy_gui_item_glyph_empty_v3.png`。 5 個道具使用 ImageGen 原生 1254×1254、實際 alpha 透明。將原生 alpha bounding box 裁出後等比例下採樣，置中於 1024×1024 透明畫布；未上採樣、未變形或改畫像素。共同 prompt：Use case: stylized-concept. Asset type: standalone game inventory icon, AR-120 Brave Guy. Image 1 is exact existing prop/character shape reference; ignore all labels and the grid backdrop. Image 2 is official AR-116 icon style guide: heavy near-black ink outline, deliberate cel-shaded color planes and graphic highlights. Draw only this one compact prop unit, centered, high-quality hand-painted modern anime action RPG item icon, strong silhouette for readability at 58 pixels, nuanced but simple facets, 3/4 perspective with top-left light, dark charcoal outer and interior ink outlines, crisp white specular highlights, pink/cyan/gold dominant palette. Object fits inside centered 80% square, plenty transparent breathing space on all four sides, isolated actual alpha transparent backdrop; NO text, numbers, logo, frame, checkerboard, black/white backdrop, cast ground shadow, decorative panel, caption, lettering, watermark. Square.
### angel_toss
A01. Draw a pair of overlapping upright white bingo cards, one pink header and one cyan header, neat simple grid with a few oversized heart and check symbols, a purple broad marker angled at the front, and one prominent glossy molded pink heart stamp at the lower left. Blank header boxes, no characters or words whatsoever. Match upper left object silhouette on Image 1.
exec-7d1277fe-2141-4d94-be35-33431cd98abc.png

### angel_bomb
A02. Draw a pink jack-in-the-box with square lid tipped back, thick metal coiled spring supporting a mischievous smiling pale clown face, red double-prong jester cap with two golden bells, pale yellow lid rim, hand-painted gold star on pink front panel, no lettering or question mark. Match second object in top row of Image 1.
exec-e7bcc27e-72ea-495f-a5d0-6f82ff7cf273.png

### angel_roll
A03. Draw a single round circus beach ball of large alternating vertical curved panels of pink, cyan blue, cream-gold and purple, with a simple pink star and cyan heart placed on appropriate panels. No other objects, no letters. Match top center ball in Image 1, but richer clean vibrant colors.
exec-ad1d64b4-aa43-4060-b768-a7e62811f288.png

### angel_slip
A04. Draw a compact cyan and light-blue bubble solution jar tipped diagonally, pink ring around its opened mouth, separate yellow bubble wand with a circular loop; few sizable floating soap bubbles and a small spill of pastel cyan liquid. Pink label with only an abstract heart, completely blank otherwise. Match fourth object in top row of Image 1.
exec-142a2b02-4c2e-43ef-b9c5-ae3f9991ced0.png

### angel_decoy
A05. Draw a full-body life-size standee cardboard cutout on a small pink rectangular base with gold corner bells; exactly replicate the upper-right character in Image 1: anime girl with very long pink hair, two-prong red jester hat with gold bells, tiny pale lavender wings, red hoodie with white stylized chest emblem, short dark skirt/shorts, thigh-high near-black tights, pink and white shoes. Her face, clothing, and silhouette must match; no redesign. Both hands hold a blank ivory rectangular sign with dark outlined edge at chest level. Keep both feet visible. 3/4 front view. No writing or pseudo-lettering anywhere.
exec-c94f8bfc-cdf1-4942-91b9-82c02484668b.png
## P01–03
SVG 原生向量平面圖案並以 Inkscape 渲染相應尺寸 RGB PNG（非立體模型、無透視或烘焙陰影）。P01 640×800；賓果卡標頭留白、格子與愛心/勾標清楚。P02 512×512；粉紅菱格、金色星圖案。P03 2048×1024；等距圓柱展開，八面寬直條，星心印花，接縫四周保留完整圖案，左右首尾像素完全一致。SVG master 位於 qa/。
## QA
5 張主圖 1024×1024 RGBA，透明 alpha min=0 max=255，實際外框距四邊至少72 px。58×58 像素縮圖審視通過；A05 體型/髮型/帽/雙翼及舉牌與原型相符，無字。3 張貼圖尺寸完全符合、RGB 不透明、無文字；P03 首尾列像素相等。所有畫面為美術預覽，未貼模型或實機測試。已知問題：P01、P02、P03 的現有模型 UV 軸向需由整合者核對，不改模型。
