# AR-039 無盡之戰：Tripo 巨獸、古神與敵人模型

> ✅ **恢復製作（2026-12-10）**：使用者已認可 AR-044 第二輪總覽圖（清單見 VISUAL_DIRECTION.md 已定案）。照少年漫畫畫法製作。尚未定案的部分：衛焰 sheet01 v3、石破、ui03、style04 字型；用到這些的項目等它們定案。
> - 巨獸造型照已定案的設定圖。建模前先畫一張線稿加硬陰影的無字三視圖（52° 俯視）當 Tripo 的輸入，貼圖用平塗加硬陰影。

- 2026-12-26　[EW-TRIPO-4 R1](../handoffs/2026-12-26-endless-war-tripo4-runtime.md) 四獸造型已核，遊戲模型、綁骨及六動作於 2026-12-27 設為正式預設，存放在 `assets/runtime/models/tripo4/`。本次使用既有四本體六配件，追加 0 點，禁止重送。其餘角色維持原進度。
- 發單部門：中央（階段二，代 ⑥ 角色動作部；使用者 2026-12-10 指示能發的需求先發）
- 需求對象：GPT（含 Tripo）
- 付費：Tripo 點數。開工前先估算，點數不足就回報中央
- 交付資料夾：原始輸出 `03_endless_war/assets/source/model/beasts/`；遊戲用 GLB 放 `03_endless_war/assets/runtime/models/beasts/` 和 `.../enemies/`；紀錄寫進 `03_endless_war/assets/records/endless_war_tripo-log.csv`
- 推送分支：見 [README](README.md)
- 依據：巨獸與神祇設定圖 V2（AR-032）、群像 cast、精靈增補（AR-035）

> **2026-12-10 修訂（依遊戲總監審核與使用者定案的視覺決定）**：見 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 與修訂單 [AR-044](2026-12-10_endless-war_art-revisions.md)。
> - 朱厭、相柳、夔、狍鴞、燭龍、古神群的設定圖都已通過，可以立即開始。
> - 帝江照 cover34，等 AR-044 的 sheet16 重做版交付後再開始。
> - 小怪與獵獸部隊等 AR-044 的 sheet18 修訂版：異化改成丹紅加鏽綠、士兵不要白髮。
> - 獸核的發光色是丹紅加青銅鏽綠，不用紫色。

## 目的
做出首領、古神與小怪的 3D 模型。**同一隻首領只做一個模型，兩種場合共用：**
- 副本裡的首領戰：遊戲縮小到房間裝得下（使用者 2026-12-10：「可以適度降低，盡量能符合關卡裝得下」）。
- 巨獸決戰：遊戲放大到比高樓還大。

## 製作順序
1. 朱厭和第一區的小怪（垂直切片）
2. 相柳、夔、狍鴞、燭龍
3. 藏鏡者（帝江）、古神群
4. 其餘小怪、獵獸菁英

## 首領與古神

| 檔名（runtime） | 依據 | 綁骨方式 | 面數上限 | 貼圖 |
|---|---|---|---|---|
| `endless_war_beast01_zhuyan.glb` | sheet11_zhuyan_v2 | biped（猿形）；攻擊用 slash | 20,000 | 2048 |
| `endless_war_beast02_xiangliu.glb` | sheet12_xiangliu_v2 | 蛇身用 serpentine 綁骨；九個頭頸做成獨立節點，Claude 用程式擺動 | 20,000 | 2048 |
| `endless_war_beast03_kui.glb` | sheet13_kui_v2 | 單足，不適合一般步行骨架：用 others 綁骨或不綁骨，跳躍與雷擊由程式處理 | 20,000 | 2048 |
| `endless_war_beast04_paoxiao.glb` | sheet14_paoxiao_v2 | quadruped | 20,000 | 2048 |
| `endless_war_beast05_zhulong.glb` | sheet15_zhulong_v2 | serpentine | 20,000 | 2048 |
| `endless_war_beast06_dijiang.glb` | sheet16_cangjingzhe_v2 | 六足用 hexapod；四翼做成獨立節點，由程式擺動；鏡面臉獨立材質 | 20,000 | 2048 |
| `endless_war_god01_shu-hu.glb`、`god02_xiwangmu.glb`、`god03_xingtian.glb` | sheet17_ancient-gods_v2、cast09～12 | 不綁骨；靠 shader 與程式做出降臨感 | 各 12,000 | 2048 |

**每隻首領都要有：**
- 獸核：發光的弱點，用獨立材質，另附 emissive 貼圖。
- 燭龍：睜眼（白晝）、閉眼（黑夜）兩組 emissive 貼圖。
- 獸魂（喚醒後的召喚技）不另做模型，由 Claude 用靈體材質換掉原材質。
- 遠近兩種距離都要看得清楚：副本裡縮成約 6～10 m，巨獸決戰放大到 50～80 m。輪廓和原典特徵要在兩種距離都認得出來，例如朱厭的白頭赤足、相柳九首、夔一足。

## 小怪與獵獸部隊

| 檔名 | 依據 | 綁骨 | 面數 | 貼圖 |
|---|---|---|---|---|
| `endless_war_enemy01`～`06`（衝撞、遠程吐息、群體小型、自爆、飛行、重甲） | sheet18_minor-enemies_v2 | 依形體選 quadruped、avian、others | 3,000 | 1024 |
| `endless_war_enemy07_hunter-soldier.glb`、`enemy08_light-mech.glb` | sheet18 | biped、others | 3,000 | 1024 |
| `endless_war_enemy09_hunter-elite.glb` | cast04_hunter-elite | biped | 5,000 | 1024 |
| `endless_war_enemy10_core-guard.glb` | cast05_core-guard | biped | 3,000 | 1024 |

**說明：**
- 聯邦菁英的 8 種精靈（spirit11～18）不做模型：菁英共用 enemy09，靠精靈的靈相特效（AR-041）和配色區分。
- 小怪群體出現時會同時有 20 隻以上：面數一定要守住，貼圖可以共用圖集。

## 共同規格
- 流程：
  1. image-to-3D。
  2. 檢查 rendered image。
  3. rig-check，依檢測結果選 rig type；生物用 `v2.5-20260210`。
  4. validate-rig。
  5. 套動作：生物各有一個移動預設，例如 quadruped walk、serpentine march；人形用 idle、run、slash、shoot、hurt、fall。
  6. smart low poly。
  7. 輸出 GLB。
- 座標：Y 軸朝上、1 單位 = 1 公尺、原點在底部中心、面向 +Z。交付時用以下尺寸，遊戲內再縮放：
  - 首領：約 8 m
  - 古神：約 6 m
  - 小怪：1～2.5 m
- 紀錄、根骨與禁止事項同 [AR-036](2026-12-10_endless-war_tripo-characters.md)。

## 檢查方式（Claude 收檔後執行）
- `validate-glb.mjs`：依上表面數與貼圖上限；有骨架的加 `--rigged`。
- 用遊戲鏡頭截兩種尺度：副本首領房、巨獸決戰遠景。
- 遊戲總監逐隻對照設定圖與原典特徵，審完再請使用者驗收。

## 交付紀錄
（GPT 填寫）
 
### 2026-12-11｜朱厭建模前置圖
　
[無字三視對照](../../03_endless_war/assets/source/model/beasts/endless_war_beast01_zhuyan_input_turnaround_v1.png)，原生 1536×1024 RGB，正、側、背同尺度，白首赤足、同一側鎧甲與丹紅獸核；按核色規格重畫並核對。這是建模前置參考，不是 Tripo 產物；實際 52° 玩家視角、GLB、骨架、尺寸、雙尺度、獨立 emissive 材質、扣點紀錄均未完成。 

## Tripo 輸入圖 總監審核（2026-12-11）與修改單
1. beast01 朱厭三視圖：正、正側、背三面同比例、同地平線；側視改正側面（不要 3/4 轉身與駝背），雙臂略離身。長邊至少 1536px。

### EW-TRIPO-4 續單｜熊隊長指定 Studio
本批 1-1 小型巨獸、3-2 夔、4-2 狍鴞、6-1 帝江依 EW-FOUR 對應原畫。此次依最新交接使用正交四向 T 姿（依物種解剖展開），不沿用俯視三向送件。可拆件另出三視圖。Studio Multi-view 優先 H3.5 Ultra、4K、De-light、私密。生成與綁骨分開核價，當次明確同意後才能扣點。
