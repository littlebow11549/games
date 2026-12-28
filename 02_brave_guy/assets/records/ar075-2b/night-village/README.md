# AR-075 2B-1｜2-2 夜村氛圍素材
5/18 原稿候選，0 點。村屋 P02、看台 P03 由 Claude 負責，不重做。只交 source，不改遊戲程式、runtime、玩法。
## 設計調用紀錄
查閱共用技能庫 games 查表、E45 分層、E46 目標與實際材質、threejs-materials-lighting，以及 AR-075 第 4 節、核准進場／魔王場地規格。E45：底材／光形／空氣分離，保留紅橘預警；E46：交付真正可疊的單張圖而非以目標圖假冒場景；灰階遮罩由程式著色、色圖 sRGB，資料線性，避免全屏後製。實機同鏡與效能由 Claude 接入後驗證。未變更模型與遊戲動態。
## 檔案
materials/ 五張 PNG。L07 1024 灰階橢圓柔光池帶微弱框影；L11 1024 灰階左右週期貼地薄霧（左右端逐像素相同）；L12 1024 灰階 2×2 煙霧，左上／右上各炊煙、左下／右下各暗霧。三者為數學生成獨立遮罩，technical_masks.py 可重現。
D03 2048 RGBA，4×4 16 格（row-major）：車轍二、泥二；濕卵石三、花瓣一；花瓣一、稻草二、裂石一；碎石一、裂縫一、苔泥兩。固定 512 格，四周 8px 透明安全區。
D14 2048 RGBA：正俯視正圓，月相古石徽記，淡苔，灰中性，不用紅橘。
ImageGen 母圖各 1254×1254，原樣封存於 originals。按需求提供 2048 PNG 交付尺寸，僅作透明、格位及尺寸正規化，不宣稱增加原生細節。D03 原圖空處 alpha 4–80 霧底，清除低 alpha 殘留並保留已繪圖形，D14 低 alpha 清理。合成深色底目視 16 格清楚、無明顯白邊。QA dimensions.json 記尺寸、透明端點、SHA 與霧貼合；qa/g1_overview.png 展示；mist_horizontal_tile.png 左右拼接證據。沒有實機、真機效能或使用者驗收。
## ImageGen 提示詞
D03: Premium hand-painted stylized 3D night-village ground decal atlas, exact 4x4 independent top-down diffuse decals: worn cart-wheel ruts, mud, damp cobblestone, fallen pale petals, straw, cracks and moss. Neutral gray-brown, purple-gray, desaturated moss; no red/orange, no text, no cast shadows, generous gutters, true transparent RGBA.
D14: One centered perfectly circular overhead ancient stone medallion, eight moon phases, central full moon, engraved concentric stone rings, gray stone and desaturated moss, three-layer hand-painted wear, transparent background, no glow, text, red or orange.
