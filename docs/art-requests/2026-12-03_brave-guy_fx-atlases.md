# AR-018｜勇氣超人 各主題飄落物圖集

- 狀態：**已交付待檢查**
- 共用規格：[painted-map-common.md](painted-map-common.md)
- 範本：`02_brave_guy/assets/source/pic/scene/map_1-1/brave_guy_map_1-1_fx_particles.png`（1-1 花瓣與葉子，已採用）
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/fx/`

每張 1024×512、透明背景、4×2 格（每格 256×256），單片置中、不重疊、不要陰影，畫風與該關底圖一致。遊戲會讓它們在畫面上飄、轉、落地。

| 檔名 | 用在 | 上排 4 格 | 下排 4 格 |
|---|---|---|---|
| `brave_guy_fx_dusk_leaves.png` | 1-4 校門口 | 4 種橘紅、深紅落葉 | 4 種琥珀、褐色落葉 |
| `brave_guy_fx_forest.png` | 2-1 黑森林 | 4 種深綠、苔綠樹葉 | 4 種螢火蟲光點（柔和暖金光球，中心亮、邊緣透明） |
| `brave_guy_fx_embers.png` | 2-2 夜晚的村落 | 4 種火星（橘金小光點） | 4 種灰燼片（灰黑、邊緣微紅） |
| `brave_guy_fx_paper.png` | 3-0～3-7 職場 | 4 種小紙片、便利貼（空白，粉、黃、白） | 4 種灰塵光點與小紙屑 |
| `brave_guy_fx_coins.png` | 3-6 財務部 | 4 種旋轉角度的金幣（無文字） | 4 種空白收據紙片 |
| `brave_guy_fx_rift.png` | 4-1 董事長室 | 4 種紫色水晶碎片 | 4 種暖白金光點 |

交付後在本文件最下方寫交付紀錄，並更新 README 清單狀態。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_fx_dusk_leaves.png` | 1024 × 512 |
| `brave_guy_fx_forest.png` | 1024 × 512 |
| `brave_guy_fx_embers.png` | 1024 × 512 |
| `brave_guy_fx_paper.png` | 1024 × 512 |
| `brave_guy_fx_coins.png` | 1024 × 512 |
| `brave_guy_fx_rift.png` | 1024 × 512 |

- 分主題新畫六組，以 1-1 圖集為風格參考；擷取透明圖元後置中排入固定格，從左至右、先上排後下排。紙片組下排為兩個灰塵光點、兩個小紙屑。
- 自檢：六張皆為 RGBA PNG、4 × 2 個 256 × 256 格，每格單一可見圖元、置中、四周完整留空；逐格檢查 alpha、透明區與邊界，沒有跨格或底板，並目視核對上下排素材種類、色系、無文字與無地面投影。光點保留柔化透明邊。無需關卡遮罩。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
