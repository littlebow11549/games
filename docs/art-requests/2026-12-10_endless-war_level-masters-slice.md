# AR-046 無盡之戰：切片關卡 1-1、1-2 視覺母圖與 Tripo 場景

- 狀態：**母圖已獲使用者同意；兩關 3D 進行中，首批地標已初裝。**
- 發單部門：中央（場景部的副本規劃已通過 `dungeon-check`）
- 需求對象：GPT
- 付費：Tripo 點數，**母圖經使用者認可後才開始**；點數不足時請先告訴中央，由中央請使用者同意
- 畫法：照 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md)，少年漫畫動畫風。目標畫面是使用者已認可的 [style02 v4](../../03_endless_war/assets/source/pic/style/endless_war_style02_combat_v4.png)
- 末世程度：「廢墟中仍有燈火」

## 副本平面圖（依鐵則第 19 條附上）
- 房間、連線、尺寸、遭遇、目標和地標，以下面的規劃檔為準：
  - [1-1.dungeon.json](../../03_endless_war/levels/1-1.dungeon.json)、[平面圖](../../03_endless_war/levels/svg/1-1.svg)；
  - [1-2.dungeon.json](../../03_endless_war/levels/1-2.dungeon.json)、[平面圖](../../03_endless_war/levels/svg/1-2.svg)。
  - 規劃檔的 `design` 是設計說明，`landmarks` 是地標，`camera` 是鏡頭與房間尺寸規則。
- 不增減房間，也不改動線；有建議寫在交付紀錄。

### 1-1 末世都市・中央車站（樞紐放射，破壞巢核）
魔導都市的中央車站與站前廣場。裂變時能量雨打穿車站穹頂，單軌高架崩落，小型巨獸在月台下結巢。車站是五條街道的匯集點，天生是放射狀。廢墟中仍有燈火：商店街霓虹還亮著一半，北方天際一直看得到無限動力反應爐塔的青光。

| 房間 ID | 名稱 | 類型 |
|---|---|---|
| start | 月台出口 | start |
| plaza | 站前廣場 | hub |
| shop | 霓虹商店街 | combat |
| underpass | 高架橋下 | combat |
| loot | 便利商店倉庫 | loot |
| canal | 斷橋運河 | combat |
| secret | 淹水的地鐵月台 | secret |
| tower | 交通管制塔 | objective |
| nest | 車站大廳・巢核 | boss |

### 1-2 反應爐街區（鑰匙鏈，關兩道洩壓閥 → 朱厭）
供應全城動力的反應爐街區：冷凝廠房、壓力槽與冷卻塔圍著中央反應爐。反應爐過熱，洩壓系統全開，街上是蒸汽與高溫管線；朱厭被封在反應爐中庭。

| 房間 ID | 名稱 | 類型 |
|---|---|---|
| start | 封鎖線檢查站 | start |
| street | 反應爐大道 | hub |
| market | 廢棄夜市 | combat |
| rooftop | 天台溫室 | combat |
| westplant | 冷凝廠房・洩壓閥一 | objective |
| pipes | 檢修管廊 | gauntlet |
| vault | 聯邦物資庫 | vault |
| valve2 | 壓力槽室・洩壓閥二 | objective |
| cooling | 冷卻塔頂・封鎖哨 | combat |
| secret | 停擺的鐘錶行 | secret |
| rest | 反應爐前休息站 | rest |
| boss | 反應爐中庭 | boss |

## 交付一：視覺母圖（先交，經總監審核和使用者驗收後才做交付二）
每關交 3 種圖：
1. **全關總覽**：`endless_war_level1-1_master-overview.png`，1-2 同規則。
   - 尺寸 3000×3000。
   - 照平面圖的配置，以 52° 斜俯視畫整關。
   - 看得出：每間房的地標、主色、出入口、高低差，以及主線和支線。
2. **關鍵房間的遊戲鏡頭圖**：`endless_war_level1-1_room-<房間ID>.png`，直式 1080×1920。
   - 照實際遊戲鏡頭：52° 斜俯視，畫面寬約 12 m，角色約 1.7 m 高，構圖照 style02 v4。
   - 每關 3 張：起點或樞紐、招牌時刻的房間、首領房。
   - 1-1 畫 `plaza`、`tower`、`nest`；1-2 畫 `street`、`valve2`、`boss`。
3. **場景素材拆件表**：`endless_war_level1-1_kit.png`，3000×2000，標出每件的大約公尺尺寸。要拆的有：
   - 從母圖拆出要用 Tripo 做的建築、地標和道具；
   - 地坪和牆體的模組；
   - 可破壞物件；
   - 會動的環境，例如蒸汽、水面、霓虹。

## 交付二：Tripo 場景資產（母圖認可後）
- 照拆件表用 Tripo 做帶貼圖模型。
  - 貼圖用平塗加硬陰影，不要厚塗光影；遊戲裡用卡通著色加描邊。
  - 面數：道具 ≤1.5k，一般建築與地標 ≤8k，大型地標 ≤20k；每間房合計 ≤150k。貼圖 ≤1024，大型地標可以 2048。
  - 輸出 GLB，原點在底部中心，單位是公尺。
- 路徑：
  - 原檔放 `03_endless_war/assets/source/model/scenes/level1-1/`；
  - 減面後的版本放 `03_endless_war/assets/runtime/models/scenes/level1-1/`；
  - 1-2 同規則。
- 點數紀錄：寫進 `03_endless_war/assets/records/endless_war_tripo-log.csv`。

## 共同規格
- 圖上不放字；需要標註的另交一張標註版。
- 母圖要交原生解析度，不要放大；交付紀錄附 SHA-256。
- 禁用元素照 VISUAL_DIRECTION：不要櫻花和日式屋頂；敵人不用角色辨識色；紅色只用在預警。

## 檢查方式（Claude 收檔後執行）
- 規格檢查，對照平面圖確認房間和動線沒被改。
- 遊戲總監審核，再請使用者驗收。
- 交付二收檔後：執行 validate-glb，檢查面數和尺寸；接進灰模，用實際鏡頭對照母圖。

## 交付紀錄
（GPT 填寫）

### 2026-12-11｜兩關母圖定案與地標首批初裝

使用者明確同意照既有母圖建模。首批破損站廳、管制塔、反應爐、溫室，已從 Tripo 匯出並放入可編輯 Blender 初裝；兩關為 21 房間／25 連線。四件平面外框不進入核准走區，仍須全關做碰撞、視角及材質驗證。本提交只歸檔首批四張與次批十一張建模輸入，未放正式遊戲程式或執行素材。下一批包含高架、拱門、運河、冷卻塔、夜市、壓力槽、管廊、冷凝廠與兩道洩壓閥；未完成項目不可算交付。
