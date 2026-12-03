# AR-006｜勇氣超人 1-4「校門口」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene05_1-4_gate_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_1-4/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 1-4「校門口」——惡夢超人。
- 拼法：單一房間，北側焦點是牆上的出口或魔王焦點（不要開口）。
- 飄落物：需要新圖集：橘紅落葉（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_1-4_A_arena.png` | A 校門口廣場（魔王戰，單一房間） | 無 | 魔王專用的大廣場：北側巨大的鐵校門（焦點，夕陽從門後照來），警衛亭在角落，地上長影子與旋轉的落葉；地面大範圍淨空，只在四邊放磚柱和花台。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: the school front gate at dusk, a boss arena. Tall iron gates at the top centre, a guard booth,
lavender-wing building silhouettes behind, fallen leaves swirling, long stretched shadows across the
paving, a sense that the gate is far too big.
Palette 60% dusky lavender-grey paving / 30% amber sunset light / 10% crimson leaves.
Materials: wrought iron, brick, stone paving, dry leaves.
Lighting: low amber sunset from behind the gate, cool violet shadows filling the foreground.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 1 張底圖 ＋ 3 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_1-4/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_1-4_A_arena.png` | 1254 × 1254 |
| `brave_guy_map_1-4_A_arena_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_1-4_A_arena_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_1-4_A_arena_mask_water.png` | 1254 × 1254 |

- 單一場地，四周封閉。北側是完整閉合的鍛鐵雙門及夕照透光，沒有通往畫布邊緣的開口。警衛亭在右上，磚柱、花台靠邊；夕光長影與弧形紅葉落在無障礙的中央戰區。
- 1 張原生 1254×1254 方形手繪生成底圖 + 3 張同尺寸遮罩（未縮放或拼貼）。逐層疊圖檢查：落地葉與石磚不做風擺，旗幟、紅葉樹冠和花台植物做風擺；燈罩、警衛亭窗光、鐵門透入亮區做發光。純水遮罩全黑。風擺/發光純黑白互斥；無字、無 UI、無人物。旋轉落葉動畫仍使用 AR-018 圖集，這張底圖無動畫。
- 僅美術資產自檢，未接 H5，場邊與校門的碰撞須整合後測試。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
