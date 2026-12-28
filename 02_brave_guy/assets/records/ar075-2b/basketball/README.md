# AR-075 2B-3｜1-2 籃球場氛圍素材
3/3 原稿；累計13/18，0 點。採共用 E45 層次材質、E46 同鏡頭對照、threejs-materials-lighting；素材層與遊戲實際照明分開，保留原走道、鏡位、角色、碰撞、預警，不改程式或 runtime。
- L04 light_leaves：1024 灰階純黑底，週期多尺度樹冠光斑、柔邊與干擾變形；左右與上下端點逐像素相同，2×2拼接圖 qa/leaves_2x2.png。
- L06 light_fence：1024 灰階純黑底，斜投影菱格鐵網、柱影、長橫欄，周邊淡到純黑。由程式染夕光，偏金非橘紅。
- D01 decal_school：2048 RGBA 4×4，每格獨立至少8px透明邊；第1排四種鞋痕/擦痕，第2排兩道粉筆痕、兩種裂縫，第3排兩種補丁、兩組落花，第4排兩種草縫、兩種水痕。中性灰紫及小量綠白紫，不搶紅橘警示。
## 工具與提示詞
L04、L06 由數學遮罩生成，prepare.py 可重現；D01 由 ImageGen 原生1254²透明母圖，正規化尺寸與alpha、每格裁切等比置入 512²；不聲稱增加原生細節。不含文字數字或商標。Prompt: 4x4 isolated top-down handpainted school ground decals, athletic shoe/rubber scuffs, broken chalk marks and asphalt cracks, resurfaced patches and petals, grass in cracks and damp traces, neutral gray purple/cream/green, no red orange or baked lights, true transparent complete motifs, no grid lines.
## QA及接入
qa/dimensions.json 記尺寸、SHA256、透明16格、光斑左右上下接合、黑底/邊界；g3_overview.png。素材確切規格已測，**未接入/未做實機操作或真機效能**。
熊隊長要求實機與認可預覽氛圍一致：實際遊戲用已正式的看台，不重做；夕陽金色主光、看台和鐵網長影、籃框亮點、藍紫地面磨損水痕、植物輕微風吹。保留球場尺度、鏡頭、碰撞與紅橘提示，視角須比對同一時相的目標圖、原版和新實機。遊戲中的陰影、風、反光與動態由程式控制，不能靠靜態素材假裝。
