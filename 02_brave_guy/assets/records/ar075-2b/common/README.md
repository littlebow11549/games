# AR-075 2B-4｜共用氛圍素材 5 張
累計 18/18 原稿全部交付候選，0 點。採 E45 地面底材分層、E46 同鏡頭實機對照、threejs-materials-lighting。保留前三關已定案基礎物件、地板和鏡位；不能改遊戲玩法或正式程式。
## 交件名／格位（PNG 2048×2048，RGBA）
- D07 edge_grime：八條水平可接材質，256px 一帶，自上而下灰塵兩條、苔兩條、落葉兩條、紙屑兩條。原圖 8 帶位置以 alpha 行密度分割，按比例調整；左右128px premultiplied RGBA 平滑過渡，邊像素完全相同。列間透明、無牆／地背景。
- D08 wall_outdoor：4×4；第一排藤蔓，第二排磚牆裂損，第三排雨痕，第四排空白海報殘片兩、花串兩。無字無標誌。
- D11 hanging_school：4×4；三角旗、燈串、布掛飾、社團旗各4。無文字、圖騰或品牌，色彩柔和。
- D17 flowers_day：3×3；雛菊、繡球、薰衣草／牽牛、蕨、花草／高草、疏密花叢、疏草。高低錯落，不是盆栽或平鋪花床。
- D19 air_particles：4×4；四種單瓣、四種單葉、兩張空白紙片＋兩光點、兩晶屑＋微餘燼與浮塵。程式控制移動、尺寸、透明與發光。
## 工具與提示詞
ImageGen 原生 1254² 透明圖，保留 originals，2048² 交件正規化不宣稱增加原生細節。D07: eight horizontal repeatable wall-foot strips, dust/moss/leaves/paper, transparent separate bands, no background wall, neutral handpainted; D08: 4x4 outdoor wall ivy, cracked plaster/bricks, rain streaks, blank ripped posters and flower garlands; D11: 4x4 bunting, string lights, fabric pennants, blank club flags muted cream/blue/lavender/sage; D17: 3x3 varying daisies, hydrangea, lavender, morning glory, ferns and grasses; D19: 4x4 single petals/leaves/paper/light/crystals/ember/dust. All transparent, independent, no text, no red/orange warning-like shapes. Original image alpha cleanup, proportionate cell centering and 8px+ margins; D07 edge math in prepare.py. QA dimensions.json includes SHA and actual alpha, grid counts, left/right difference0. Edge tiled proof and overview included.
## 實機整合／未完成
本單原稿完成，**不是實機接入或正式上線**。熊隊長要求實際可玩畫面達核准目標：請 Claude 在2-2、3-6、1-2 同原圖位置、相機、時相先做預覽，逐層比對暖冷主光、地面紋理及反光、植物、接觸陰影、霧、風吹與光斑動態，避免紅橘預警被遮蓋。在不同距離與手機390×844檢查；維持走道、角色、碰撞和玩法。原圖與實機有差異逐項列出，不可把原稿交件當成驗收。財務部四面無窗，窗光用其他關。待熊隊長認可方展開 AR-075 第3批其餘13關（26張目標圖）。
