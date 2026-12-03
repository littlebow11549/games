# AR-010｜勇氣超人 3-1「一樓大廳與打卡機」手繪地圖

- 狀態：**待製作**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene09_3-1_lobby_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-1/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-1「一樓大廳與打卡機」——下不了班。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：沿用 AR-018 的紙張圖集。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-1_A_entry.png` | A 員工入口（起點，第 1 波） | 北 | 感應閘門、隔離柱與紅龍繩、盆栽排成排隊動線。 |
| `brave_guy_map_3-1_B_hall.png` | B 大廳（第 2 波） | 南、北 | 接待櫃台、沙發區、展示架隔出走道；一側是電梯凹槽（畫在牆上）。有一條死路，盡頭放發光的識別證。 |
| `brave_guy_map_3-1_C_clock.png` | C 打卡機前（狂潮＋魔王） | 南 | 北側是做成校門造型的巨大打卡機（紅色光，焦點）與後方旋轉玻璃門；大理石地面中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a corporate ground-floor lobby built inside an old school. A giant punch clock shaped like the
school gate stands at the top centre, a glass revolving door behind it, pale marble floor, an elevator
recess on one side, a reception counter and potted plants on the other, a canopy overhead.
Palette 60% pale cool marble / 30% brushed steel and glass / 10% warm red punch-clock light.
Materials: polished marble, brushed steel, glass, leather.
Lighting: flat white fluorescent ceiling light, cool daylight from the door, one warm red glow from the punch clock.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-1/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。
