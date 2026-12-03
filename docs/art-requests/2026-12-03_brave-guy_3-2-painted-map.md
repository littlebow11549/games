# AR-011｜勇氣超人 3-2「開放式辦公室與茶水間」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene10_3-2_openoffice_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-2/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-2「開放式辦公室與茶水間」——小圈圈與甩鍋。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-2_A_cubicles.png` | A 隔間辦公區（起點，第 1 波） | 北 | 鼠尾草綠隔板小隔間圍成小圈圈，形成迷宮走道。 |
| `brave_guy_map_3-2_B_pantry.png` | B 茶水間（第 2 波） | 南、北 | 咖啡機、吧台、飲水機、冰箱靠牆；地上散落幾個銅色平底鍋；中島吧台把空間分成兩條路。 |
| `brave_guy_map_3-2_C_floor.png` | C 開放辦公室中央（狂潮＋魔王） | 南 | 地板上留著淡淡的舊籃球場線；四周隔間，中央淨空；北側吊燈暖光為焦點。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: an open-plan office where faded basketball-court lines still show on the floor. Clusters of
cubicles along the sides forming little cliques, a pantry corner with a coffee machine, framed coffee
counter and satin tiles, a few frying pans lying around (blame-shifting pun), a water cooler.
Palette 60% light grey floor with faded court lines / 30% sage partition panels / 10% copper frying pans and red mugs.
Materials: carpet tiles, fabric partitions, satin ceramic tile, copper.
Lighting: white fluorescent strips, warm pendant light over the pantry counter as the focal point.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-2/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-2_A_cubicles.png` | 1254 × 1254 |
| `brave_guy_map_3-2_A_cubicles_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-2_A_cubicles_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-2_A_cubicles_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-2_B_pantry.png` | 1254 × 1254 |
| `brave_guy_map_3-2_B_pantry_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-2_B_pantry_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-2_B_pantry_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-2_C_floor.png` | 1254 × 1254 |
| `brave_guy_map_3-2_C_floor_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-2_C_floor_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-2_C_floor_mask_water.png` | 1254 × 1254 |

- 3 張分開原生手繪生成，近正交高俯視，取 3-2 概念的淺灰地毯、鼠尾草隔間、紅杯與銅鍋，以及冷白燈加少量暖光；沒有拼貼或縮放。A 的南門經局部生成關閉。
- A 只有北口，左右隔間錯落（走道較寬，以免鏡頭下夾死）；B 南北雙口，中央長島台分成兩路，冰箱、瓶裝飲水、咖啡機和銅鍋靠牆；C 只有南口、北牆暖燈，保留淡薄球場線和兩側隔間，中央淨空。B 銅鍋靠櫃腳掛／放，沒有擋在走道中央。
- 畫布邊緣的連續地板約為 A 北口 x=42–57%、B 北口 x=41–59%／南口 x=40–59%、C 南口 x=42–58%；需由 H5 端驗證實際接縫與碰撞。
- 底圖及遮罩皆 1254×1254。疊圖檢查 foliage 跟隨盆栽花葉與角落樹冠，light 跟隨燈光及發光螢幕；三遮罩純 0/255、互不重疊。沒有指定流動水面，瓶裝飲水不納入水面，water 全黑；紙屑沿用 AR-018。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
