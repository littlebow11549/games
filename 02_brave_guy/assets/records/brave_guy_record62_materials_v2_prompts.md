# AR-075-M1 V2｜材質生成紀錄

2026-12-26，內建 imagegen，未使用 CLI／付費外部工具。使用者退回 V1 畫質後製作的三張原創材質；不是實機畫面。
要求 2048²，工具實際原生輸出均 **1254² RGB**；保留原檔與 source/runtime 逐 byte 一致，沒有插值放大。尺寸、SHA256、來源及檔案大小見 record61。
原稿 `assets/source/pic/eye-view/brave_guy_material0{1,2,3}_*_v2.png`；遊戲僅讀 `assets/runtime/stage-art/surface-v2/` 同名檔。

## 提示詞
共同：Use case stylized-concept; production 3D game seamless albedo material; native 2048x2048 requested; orthographic flat top-down edge-to-edge material only; high quality crafted painterly realism; neutral diffuse illumination; no perspective, border, text, vignette, directional sun or cast shadows; tileable four edges. No characters or scene mockup.

01 forest slate：aged irregular blue-gray slate paving for a richly detailed stylized fantasy forest game; 5–6 large uneven tightly laid flagstones across, chipped bevels, medium-scale layered mineral grain, thin dark recessed joints with sparse olive moss, subtle damp worn patches, muted gray with tiny warm ochre inclusions. Crisp natural detail, no soft blurry noise. Ambient occlusion in joints only.

02 moss rock：weathered forest granite and slate, large fractured mineral planes with readable strata, chipped edges and medium fissures with dark olive moss, a few muted lichen patches, blue-gray stone with warm gray inclusions; about 15% moss in cracks only. Rounded believable weathering; no photographic speckle or separate stones, objects, grass or scene. Intended for triplanar mapping on existing meshes.

03 clear water：clear deep turquoise river, dense delicate sharp silver-blue irregular ripple ridges and thin interlocking turquoise caustic filaments; top-to-bottom directional flow, small and medium crisp varied ripples, subtle riverbed stones beneath transparent water. Deep teal majority; no bank, land, waterfall, sea, horizon, objects, large white waves or sun patch. Animated lighting added in the game.

## 接入及已知限制
地面 1254² 色圖；凹凸／粗糙度資料 1024²；池岸距離 512²。岩石三向投影，水面雙層平移取樣及短波法線。正式素材與候選不混用，只有 `materials=new` 載入。
原稿已在對話逐張展示；實機截圖另外標示為 Chromium 軟體渲染。工具對無縫提示不保證逐像素邊界完全一致；真機及藝術驗收仍待確認。檔案總共 8.68 MB；高畫質 GPU 記憶體增加，尚未量實體手機幀率。
