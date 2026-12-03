# AR-017｜勇氣超人 4-1「董事長室」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene16_4-1_core_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_4-1/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 4-1「董事長室」——夢魘超人。
- 拼法：單一房間，北側焦點是牆上的出口或魔王焦點（不要開口）。
- 飄落物：需要新圖集：水晶碎片與光點（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_4-1_A_core.png` | A 漂浮核心平台（魔王戰，單一房間） | 無 | 靛紫色濃霧中的破碎平台，由宿舍、校園、森林、辦公室的碎片拼成；北側孤立的董事長辦公桌下方是暖白金色裂縫光（唯一焦點）；地上有發光裂縫；四周漂浮著前面關卡的碎片。平台中央淨空。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: the final core arena. A broken platform floating in deep indigo fog, made of fragments of the
dorm, the campus, the forest and the office fused together; a lone executive desk at the top centre;
crystalline rift cracks in the floor; floating pieces of the earlier stages around the edges.
Palette 60% deep indigo-violet fog (not black) / 30% muted fragments of earlier palettes / 10% warm white-gold rift light.
Materials: cracked stone, fractured crystal, wood and carpet fragments.
Lighting: dark cool ambient, a strong warm rift glow under the desk as the single focal point.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 1 張底圖 ＋ 3 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_4-1/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_4-1_A_core.png` | 1254 × 1254 |
| `brave_guy_map_4-1_A_core_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_4-1_A_core_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_4-1_A_core_mask_water.png` | 1254 × 1254 |

- AR-017：原生 1254×1254，底圖以 4-1 原概念配色和 1-1 正向高角度畫法重新手繪生成，未縮放、未拼貼。北側牆後是裂隙光而非實際開門，四周沒有通道；外圍用就寢區窗床、校園拱廊、森林樹根、辦公櫃和文件呼應既有關卡，中央地板全部留空。
- 三張遮罩尺寸與底圖完全相同、只有 0/255、逐像素無重疊；水遮罩全黑，foliage 對應前景樹冠、藤葉和布幡，light 對應董事長桌下的裂縫光、局部發光晶體與桌燈等。疊圖已目視核對；不是 H5 實機驗證。
- 巨型平台為有弧度的斷邊，非真的圓形動線；碰撞以四周石欄內邊及局部破碎邊緣為準，北側焦點不作出口。微亮的遠處裂縫和少量邊角落物是靜態畫面，不擴大遮罩至整片紫霧。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
