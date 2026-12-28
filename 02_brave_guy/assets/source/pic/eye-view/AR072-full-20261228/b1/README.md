# AR-072 第一批剩餘 11 張＋3-6 專用天花版
依 AR-072、AR-075 最新定案製作。T08/T53/T71 已驗收不重做；T11 白天窗景只供 3-1、3-7。3-6 財務部四面實牆，不可加窗景或烘焙窗光。輸出 12 張 RGB/sRGB 不透明原稿，封裝 PNG，無文字、非寫實照片、無法線圖。各用途／尺寸／SHA256 見 manifest.json。0 付費點；未改程式、未直接試裝／上線。

## ImageGen 原圖及提示詞摘要
- day.png（T11）：Landscape daytime city through windows, foreground rooftops and water towers, varied midground civic buildings, distant skyline/light clouds, full-width charming hand-painted animated JRPG environment. No window/frame/lettering/people.
- banner.png（T23）：Tall flat deep ink-green woven cloth, vertical gentle folds, narrow restrained brass-gold trim, geometric coin medallion and lower ornament; no rod, backdrop, perspective, text or cast shadow.
- pillar.png（T24）：Tall 1:3 orthographic neutral limestone column, complete flared base/shaft/stepped capital, restrained fluting and stone grain, average 75% gray, no direct lighting.
- trim.png（T25/T59）：Two-row native 1536×1024 atlas, upper orthographic stone wainscot/dado with repeating recessed panels and moldings; lower stone kerb with sloped beveled upper face and lower vertical face. Both quiet neutral light gray, left-right repeat, no words/perspective.
- cornice.png（T26）：Wide 3:2 master of three uninterrupted, orthographic horizontally wrapping stepped limestone cornice candidate bands, 65–85% gray, subtle fine bevels, no cast shadow.
- coffer.png（T36）：Single square orthographic light-gray plaster coffer cell with gentle stepped relief, neutral 75% value, all outer edges matching. No lamp, strong light, perspective or text.
- vault.png（T36-3-6）：Single repeating dark ink-green charcoal coffer cell; four solid stone beams and restrained narrow brass inner perimeter, albedo only, no windows or baked light. Room after lighting target #243230.
- panel.png（T40）：One straight-on ceiling light panel proportioned to 2.0×2.9m, quiet charcoal grille and pale gray-white glass diffuser, middle soft bright, gray perimeter contained within surface. No outside wall or cast light.
- surround.png（T57）：Square overhead tileable elevated light-gray limestone slab, subtle matte flecking, subdued strata, quiet contrast, no borders, direction or salient marks.
- metal.png（T72）：Four-way repeating deep blue-gray matte brushed metal, value 0.38–0.52, subtle painted wear, no rust, black areas, light bands or prominent scratches.
- wood.png（T73）：Four-way seamless medium warm-brown wood, vertical flowing grain, restrained small knots, no plank/door frame or repeating stain.

## 後製與 QA
原生圖逐一保留於 native/。Pillow/numpy 執行目標尺寸裁切或縮小、色彩校正、接邊微調與 sRGB ICC。T40 按 2.0×2.9 實際比例生圖並轉正方 UV；T23 原生 887×1774，原紋理不放大，僅外緣無字布面鏡像延展到 1024×2048；T59 原生截取尺寸 1536×484，兩端原像素延展到 512 高；T24 原生圖輪廓外白改用鄰近石材延拓，以避免不透明 UV 白邊。T26 選一條母圖並縮高。其他原生大於或等於目標。
中性圖平均亮度約 74.3%、零色差，T72 全像素亮度最低 35.1%。標示可接的方向採 24px 局部漸變邊共享，所有接縫首末像素平均差 0，低於圖內相鄰差。各張 2×2 QA 拼圖在 qa/，總覽已人工看圖。主紋理不作整幅鏡射。
待接入後以遊戲同角度及 390×844 Chrome 實機比對，檢查天花板UV、柱材陰影與警示視認；本交付不代表正式版已更新。原生絕對尺寸與物件在遊戲內的實際鋪貼比例以需求單為準。
