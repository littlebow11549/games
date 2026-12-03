# AR-009｜勇氣超人 3-0「加班的辦公桌」手繪地圖

- 狀態：**已交付待檢查**
- 共用規格（必讀，先看這份）：[painted-map-common.md](painted-map-common.md)
- 附件（概念圖，風格、配色、材質、光源的依據）：`02_brave_guy/assets/source/pic/scene/brave_guy_scene08_3-0_desk_concept.png`
- 交付資料夾：`02_brave_guy/assets/source/pic/scene/map_3-0/`
- 範本：1-1 的成品 `02_brave_guy/assets/source/pic/scene/map_1-1/`（畫法、遮罩寫法照它）

## 關卡
- 3-0「加班的辦公桌」——好久不見。
- 拼法：單一房間，北側焦點是牆上的出口或魔王焦點（不要開口）。
- 飄落物：需要新圖集：紙張與灰塵（見 AR-018）。

## 要畫的房間（每間一張，正方形）
| 檔名 | 房間 | 門口 | 內容 |
|---|---|---|---|
| `brave_guy_map_3-0_A_office.png` | A 深夜辦公室（單一房間，第 1 波） | 無 | 一排排空辦公桌與暗掉的螢幕排成走道迷宮；北側唯一亮著的辦公桌（2026-12-03 更正：原寫南側是錯的，見 AR-019）（檯燈、獎狀牆、椅背上的灰色圍巾）；北側電梯門透出一條細光（出口焦點，畫在牆上）。 |

## 本關美術方向（取自已驗收的概念圖需求，畫風照概念圖）
```text
Scene: a dark open-plan office late at night where only one desk is lit. The lit desk sits at the
bottom-centre with a desk lamp, a framed award wall behind it, a grey knitted scarf hanging on the chair,
cold coffee. Rows of empty desks with dark monitors fade into the edges; the classroom-style clock on
the wall. Exit at top: an elevator door with a thin line of light.
Palette 60% cool grey carpet and partitions / 30% muted beige desks / 10% the single warm red of the scarf tassel and lamp.
Materials: carpet, laminate, frosted glass, knitted wool.
Lighting: almost dark cool blue-grey; one strong warm desk-lamp pool as the only focal light.
```

## 每張底圖都要另交 3 張遮罩
`_mask_water.png`、`_mask_foliage.png`、`_mask_light.png`，規則見共用規格第 4 節。

## 交付
- 1 張底圖 ＋ 3 張遮罩，放 `02_brave_guy/assets/source/pic/scene/map_3-0/`，推到 `claude/fervent-ride-4h0vjm`。
- 在本文件最下方寫「交付紀錄」（逐張檔名、實際尺寸、自我檢查、和需求不同的地方），並把 README 清單狀態改成「已交付待檢查」。


## 交付紀錄｜2026-12-03

| 檔名 | 實際尺寸 |
|---|---|
| `brave_guy_map_3-0_A_office.png` | 1254 × 1254 |
| `brave_guy_map_3-0_A_office_mask_foliage.png` | 1254 × 1254 |
| `brave_guy_map_3-0_A_office_mask_light.png` | 1254 × 1254 |
| `brave_guy_map_3-0_A_office_mask_water.png` | 1254 × 1254 |

1 張新繪底圖以 ImageGen 維持 1-1 高角俯視，原生 1254×1254，未拼貼／縮放。北側電梯閉合留細縫暖光；南側亮桌、咖啡杯、無文字獎狀、椅背灰色圍巾及紅色流蘇；四桌沿東西牆分布，隔板形成兩側凹位及中央大通道，走道比高密度辦公迷宮更開闊，任何畫布邊均無通行出口。3 張遮罩同底圖尺寸、純 0/255、互不重疊，已目視疊查；無水全黑，foliage 擷取牆外亮葉／花叢，light 僅南側檯燈和電梯縫。未接 H5 或驗證碰撞。

僅交付美術原檔，未改程式、未部署、未驗證 H5 實機。
