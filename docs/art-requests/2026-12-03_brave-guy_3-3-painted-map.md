# AR-012｜勇氣超人 3-3「會議室」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene11_3-3_meeting_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-3/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-3「會議室」——無限會議。
- 拼法：房間由南往北串成一條：A → B（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-3_A_hallway.png` | A 會議室走廊（起點，第 1 波） | 北 | 兩側一排排會議室門與玻璃窗；白板架、椅子堆隔出走道。 |
| `brave_guy_map_3-3_B_meeting.png` | B 無限會議室（狂潮＋魔王） | 南 | 長長的會議桌貼著左右兩側往北延伸（中央留寬走道給魔王戰）；北側講台與發光投影幕（焦點）；兩側牆有白板。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a meeting room that never ends: a very long conference table running toward the top, endless
identical chairs, whiteboards with blank charts on the side walls, a presentation stage and projector
screen at the top centre glowing pale, directional carpet pattern.
Palette 60% cool blue-grey carpet / 30% walnut table and chairs / 10% warm projector light and a red marker.
Materials: walnut veneer, carpet, whiteboard enamel, fabric.
Lighting: cool ambient, a warm cone of projector light at the top as the only focal light.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 2 張底圖 ＋ 6 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-3/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-3_A_hallway.png` | 1254 × 1254 |
| `brave_guy_map_3-3_A_hallway_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-3_A_hallway_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-3_A_hallway_mask_water.png` | 1254 × 1254 |
| `brave_guy_map_3-3_B_meeting.png` | 1254 × 1254 |
| `brave_guy_map_3-3_B_meeting_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-3_B_meeting_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-3_B_meeting_mask_water.png` | 1254 × 1254 |

- 兩張原生手繪式底圖，近正交高俯視，深冷藍灰人字紋地毯、胡桃木與銅色暖燈；畫法取 1-1、風格取 3-3 概念圖，未拼貼或縮放底圖。
- A 僅北口，兩側木門／玻璃、可移動白板和堆椅引導出中間走廊；B 僅南口，左右雙列長會議桌、北側暖色無字投影幕，中央寬場不放任何物件。門邊連續地板接畫布：A 北約 x=41–58%，B 南約 x=40–60%；接縫與碰撞尚無實機測試。
- 逐張 1254×1254。三種遮罩尺寸同底圖、純 0/255、互不重疊；目視疊圖核對盆栽、外圍樹葉與幕布，light 為屏幕及發光燈罩。無流動水面，water 全黑；紙屑沿用 AR-018。
- A 走廊左上另有一張明亮的會議看板；它不改變孔位，B 主投影幕視覺尺寸更大。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
