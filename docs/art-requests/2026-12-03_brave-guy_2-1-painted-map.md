# AR-007｜勇氣超人 2-1「黑森林」手繪地圖

- 狀態：**待製作**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene06_2-1_forest_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_2-1/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 2-1「黑森林」——沒有人告訴我往哪走。
- 拼法：房間由南往北串成一條：A → B → C（A 最南）。每間的北門接下一間的南門。
- 飄落物：需要新圖集：森林落葉＋螢火蟲（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_2-1_A_edge.png` | A 森林入口（起點，第 1 波） | 北 | 巨大樹根與倒木圍出彎曲小徑，發光蘑菇點綴。 |
| `brave_guy_map_2-1_B_maze.png` | B 迷路林（第 2 波） | 南、北 | 這關迷宮感最強：苔岩、樹根、互相矛盾的指路木牌、蘑菇叢圍出真正的迷宮路線，至少一條死路，盡頭放一圈螢火當獎勵點。 |
| `brave_guy_map_2-1_C_clearing.png` | C 林間空地（狂潮＋魔王） | 南 | 四周古樹圍成圓形空地，中央淨空；北側兩棵古樹之間透出暖光（出口焦點）。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a dark enchanted forest clearing with no clear path. Wooden signposts pointing in many
contradicting directions, mossy boulders, giant roots framing the edges, clusters of softly glowing
mushrooms, fallen logs. Exit at top: a narrow gap between two ancient trees with faint warm light.
Palette 60% deep moss green / 30% bark brown / 10% warm firefly gold.
Materials: moss, bark, wet stone, glowing fungus.
Lighting: very dim cool moonlight through the canopy; small warm pools from mushrooms and fireflies only.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 3 張底圖 ＋ 9 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_2-1/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。
