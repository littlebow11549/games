# AR-121 校園美術 A01–A05 / P01–P04
- 使用 ImageGen 逐件獨立、1254×1254 alpha PNG，目標沿用 AR-120 原圖的黑墨粗框、飽滿 cel shading、左上高光。技術整理：去除 alpha≤2 的零星背景點，保留 alpha 邊緣，按 bounding box 等比例取樣置中畫布；不變形。籃球有效原畫 800×839，僅為 64–90px 邊界作 1.07% 微量重採樣至 809×848（不宣稱增加原生細節），其餘僅下採樣。參考：需求單原 models.jpg 之校園列，AR120 的相應五張 approved Angel 主圖；A05 額外使用現有 brave_guy_item05_紙板人立牌.webp 官方人物，未重設角帽、髮型、眼神與衣著。
- 共同 prompt：Use case: stylized concept. Asset type: game inventory item icon for AR-121 Brave Guy. Image 1 is exact shape and color reference; use only specified object, ignore labels and background. Image 2 is approved AR-120 polished comic inventory icon for matching style: glossy hard-edged anime cel colors, strong outer charcoal black ink outlines, few deliberate interior lines, bright crisp top-left white speculars, compact silhouette. Draw a single prop or grouped prop set occupying about 85% of square native image with clear negative space around it. 3/4 front angle. Match existing model, not a generic redesign. Object completely isolated on genuinely transparent alpha, no decorative frame, no typography, no digits, no letters, no pseudo-text, no trademarks, no logo, no background texture, no cast floor shadow or red glow. Readable at 58px against deep blue-green. Square canvas.

## campus_toss
- ImageGen input 2：brave_guy_item_own_angel_toss_v1.png
- A01: upper-left prop cluster. Green school notebook with thick dark rim and cream blank book title label; one yellow and one pink pencil, both sharpened; yellow short ruler with marks only, blue-and-white eraser. Cluster compactly in a fanned composition, readable as stationery. All labels completely blank. Notebook green, no brand.
- 原始生成檔：exec-b762c4b3-0ee5-4473-8dcd-327d183f6218.png

## campus_bomb
- ImageGen input 2：brave_guy_item_own_angel_bomb_v1.png
- A02: upper-row second model. Teal blue-green alarm clock with two oversized gleaming gold bells on top, metallic ivory clock rim, cream dial with a ring of simple hour graduations only (absolutely no numbers), teal hands, anthropomorphic angry face with bold brows, large eyes and angry open mouth. An unlit curved cream-colored cartoon fuse behind the right gold bell, tiny dark tip, no sparks, no flame. Two small dark teal feet.
- 原始生成檔：exec-4ef2bf70-97e8-4e21-9751-2a8a1630fd23.png

## campus_roll
- ImageGen input 2：brave_guy_item_own_angel_roll_v1.png
- A03: upper-row third object, only a single classic warm orange basketball with bold black curved segmented seams and fine pebbled leather texture. Clean contours and satin cel highlights. No lettering of any sort or brand; no motion streaks or red glow.
- 原始生成檔：exec-28bfae2f-3002-44cf-aa9f-3318bd8e8389.png

## campus_slip
- ImageGen input 2：brave_guy_item_own_angel_slip_v1.png
- A04: upper-row fourth model, blue cleaning bucket with curved metal handle and pink rubber grip; it is tilted and water visibly pours/splashes out, white foam suds and yellow rectangular sponge. Bucket side has simple yellow warning rectangle with top entirely blank, yellow and black diagonal hazard stripe on bottom. No text.
- 原始生成檔：exec-762c9848-2659-4bb7-9f74-70e98bdc337b.png

## campus_decoy
- ImageGen input 2：brave_guy_item_own_angel_decoy_v1.png
- A05: upper-row fifth model. A half-bust cardboard standee: **copy Image 3 exactly for the approved boy identity and costume**: brown swept layered spiky hair, brown eyes, crooked grin, bright yellow backward cap with side brim, plain gold-yellow t-shirt, exact face and proportions. The bust is die-cut with ivory-white edge tracing silhouette, attached below to a small rectangular corrugated brown cardboard backing panel horizontally oriented, two pale gray tape strips at top corners, large inset blank white rectangular paper. Board has no letters or marks. Standee viewed almost front, slight 3/4 depth only on the cardboard. NO legs or additional body: half-body waist-up cutout, not inflatable/walking character. Never add ears, wings or different character.
- 原始生成檔：exec-f743a053-4838-4b9d-96aa-0060e53465d2.png

## P01–P04
P01 作業簿封面，736×960，綠色印刷框線、標題和下方標語框全留白；P02 鬧鐘鐘面 1024²，米色背景、圓框置中，60 格分針刻度、12 個大刻度、指針、怒眉和張嘴、無數字；P03 警示牌 512×256 黃底、上方留白、下方黑黃斜紋；P04 1140×516 紙箱板平面底色和纖維、中央空白白紙，為 A05/C05 共用，無透視。以原生 SVG 作圖、Inkscape 確實尺寸渲染為 RGB PNG，未將角色或模型再生成。可重跑 texture_design.py。
## QA
詳 campus-QA.json（9 個檔 SHA、尺寸、alpha/Safe Margin）；5 張 alpha 0–255，最小 margin 69–88px；長邊 848–886px；58px / #0f5058 目視五件辨識通過，A05 保持胸像紙板、有雙灰膠帶，牌面留白、未加數字，A02 引線未點燃。4 張貼圖全為不透明 RGB，原比、無任何文字或透視陰影。實際模型 UV 與貼圖縮放待接入驗證，未宣稱實機。0 點、沒有 3D、沒有任何 Git 或正式遊戲改動。
