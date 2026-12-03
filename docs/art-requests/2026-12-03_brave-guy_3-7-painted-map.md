# AR-016｜勇氣超人 3-7「跨部門與甩鍋會議」手繪地圖

- 狀態：**待製作**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene15_3-7_crossdept_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-7/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-7「跨部門與甩鍋會議」——這不是我的業務。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-7_A_corridor.png` | A 部門走廊（起點，第 1 波） | 北 | 兩側柱廊與壁燈，空白彩色部門布條；柱子與展示架隔出走道。 |
| `brave_guy_map_3-7_B_border.png` | B 部門交界（第 2 波） | 南、北 | 各部門的桌子互相推擠成迷宮，桌上和地上有銅色平底鍋；有一條死路。 |
| `brave_guy_map_3-7_C_hall.png` | C 簡報大廳（狂潮＋魔王） | 南 | 北側層疊式入口透出暖光（焦點）；兩側柱廊，地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a cross-department briefing hall with side colonnades and wall sconces, a layered entrance at the
top centre, a central reading island removed (keep floor clear), department signs as blank coloured
banners, frying pans hanging and flying between the departments (blame-shifting pun).
Palette 60% slate and timber floor / 30% cream colonnades / 10% copper pans and red banners.
Materials: slate, timber, plaster columns, copper.
Lighting: cool ambient, warm sconces along the colonnades, focal warm light at the entrance.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-7/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。
