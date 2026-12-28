# AR-075 2B-2｜財務部、共用高窗光素材
5/5 原稿；累計10/18，0點。遵循 E45 分層、E46 同鏡頭預覽目標、threejs-materials-lighting。這批是可疊用的素材，不是實機畫面。
## 清單
- L01 light_window_tall：1024 灰階，3×5 投向斜切窗格，一側柔一側銳。L09 beam_window：1024 灰階，斜射光束內有濃淡與微塵。兩者為數學遮罩、周邊純黑。**依 AR-072 最新定案，3-6 財務部四面無窗，請勿加窗或刻意用窗格光；燈／金庫光由程式產生。L01、L09 可用於有窗的 3-1、1-0、3-7。**
- D05 decal_lobby：2048 RGBA 4×4，每格獨立，依序四個磨亮走道痕、四組刮痕、四組石裂、兩組硬幣、兩組黃銅修補。初稿有足印／爪痕，已用 ImageGen 局部重畫第一排，改成四種石材磨亮擦痕，保留無字樣。色調中性，不以紅橘搶預警。
- D15 medallion_office：2048 RGBA，正圓正上方，灰石加黃銅齒輪與星芒、遠看清楚。只低飽和金／灰，不發光。
- D18 plants_office：2048 RGBA 3×3：龜背芋、虎尾蘭、黃金葛；橡皮樹、半枯榕、金錢樹；龍血樹、蔓綠絨、半枯小樹。保持原風格，無戶外花床。
## 工具與提示詞
ImageGen：3 組 1254×1254 原生透明母圖；D05 另有修訂母圖（第一排改為石地走道耗損，去除足印／爪痕），原件均保留。D05 prompt: 4×4 isolated top-down worn polished paths, scuffs, branching masonry cracks, scattered antique coins, brass-filled crack repairs; neutral warm gray handpainted, no text or baked light, no background haze. D15 prompt: circular exact overhead gray stone brass inlay medallion, eight-point geometric star, gear motif, fine masonry joints, no glow, no text, transparent. D18 prompt: nine distinct indoor plant sprites, 3×3, shaded softly, ceramic pots gray teal and muted brass, thick silhouettes, no outdoor beds. ImageGen output alpha normalization and resizing (no added native detail), cell interiors scaled uniformly with at least 8px transparent margin, original untouched. D05 low-alpha background matte cleaned, 16 cells all nonempty. D18 9 cells all nonempty, exact margins. L01/L09 math generation with open parameters, prepare.py. Dimensions, SHA, alpha and pure black border tests in qa/dimensions.json; overview in qa/g2_overview.png. Not actual integration, no device testing.
## 實機目標
熊隊長要求實機氛圍和已認可預覽圖相符，不是僅交素材。3-6 保留已定案四面無窗；以金庫暖金照明、墨綠／灰石材質冷暖反差、走道兩側散布細痕、徽記與盆栽加層次。預警紅橘不可被光污干擾；遊戲的主角、鏡頭、走道、碰撞不得變更。請 Claude 接入後鎖同鏡頭與相同角色位置，附原版／目標／新實機，檢查陰影與地面反光、遠近、動態微粒和 390×844 視角，實機未驗不可報完成。與使用者認可的目標有落差要列出並繼續修。
