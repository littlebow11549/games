# AR-051 無盡之戰 缺失美術補單（總監盤點 2026-12-11）

- 狀態：B 段三視輸入圖已交待審；C 段四組特效已接入戰鬥審稿；D 段血條 V2 與狀態 V3 已接入中央車站審稿，待驗收，E 段四張地面貼花與四張獨立遮罩已交待驗收，F 段戰鬥數字與轉向提示已交待驗收，A 段依原單
- 發單：中央（依遊戲總監 2026-12-11 全遊戲盤點）
- 需求對象：GPT（含 Tripo 生成、減面、綁骨）
- 付費：Tripo 點數不足時屬「需要付費」，先回報中央請使用者同意，不得改用平面圖或佔位交差
- 交付資料夾：各段另寫；一律 `03_endless_war/assets/source/...`
- 推送分支：見 [README](README.md)
- 共用規格：[VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md)（少年漫畫畫法、52° 俯視、丹紅加鏽綠異化色、紅色只留給敵方預警）
- 可平行製作：是。五段彼此獨立，**先做 P0 段（A、B、C、D）**

## 目的
總監逐畫面盤點後，下列項目玩家在試玩切片（1-1、1-2）一定會看到，但目前是灰模方塊、純色球或 CSS 色塊，而且**還沒有任何需求單**。其他缺件已有單（AR-036、039、040、041、042、043、046、049），照原單製作，不在本單重複。

實機現況（390×844 直式、844×390 橫式）：[戰鬥 HUD](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/06_combat_hud.jpg) · [首領戰](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/09_boss.jpg) · [祝福](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/08_blessing.jpg) · [橫式戰鬥](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/12_combat_landscape.jpg) · [巨獸決戰](../../03_endless_war/assets/records/ar051_screen_refs_2026-12-11/13_kaiju_clash.jpg)

## 色彩規則（本單新增，暫採總監建議，使用者可改）
- 敵方預警：紅（既有，不變）。
- 我方範圍、治療、召喚、拾取物：青白或金。
- 異化物、敵方彈道與腐蝕：丹紅加鏽綠，亮度與外形要和預警紅明顯分開（預警是平面範圍圈，敵方彈是有體積的物件）。
- 不用紫色當異化色。

## A段　副本互動物件套組（P0）
1-2 的兩道洩壓閥已有場景線的建模輸入圖，可沿用外形及朝向核對 1.8 m 互動件、閥輪與開關狀態。[場景交件](2026-12-10_endless-war_level-masters-slice.md#交付紀錄) · [冷凝廠房洩壓閥](../../03_endless_war/assets/source/model/scenes/level1-2/endless_war_level1-2_release_valve_a_input_v1.png) · [壓力槽室洩壓閥](../../03_endless_war/assets/source/model/scenes/level1-2/endless_war_level1-2_release_valve_b_input_v1.png)

程式目前用銅色方塊、白錐、八面體代替。先交**一張無字三視輸入圖**（52° 俯視角，旁標公尺），中央與總監審過再送 Tripo 出 GLB。

- 交付：輸入圖 `assets/source/pic/sheet/endless_war_props01_dungeon_v1.png`（2048×2048）；GLB `assets/source/3d/props/`
- 規格：每件 ≤1,500 面（巢核 ≤3,000），貼圖 1024，原點在底部中心，+Z 朝前，單位公尺
- 拾取物要有自發光材質；在 390 寬畫面上約 40 px 時仍認得出形狀

| 檔名（GLB） | 內容 | 尺寸（約） | 狀態 | 程式用途 |
|---|---|---|---|---|
| `endless_war_prop_nestcore.glb` | 異化巢核（1-1 最終目標）：肉質外殼加發光獸核 | 2.5 m 高 | 完整、孵化中（裂縫發光）、破碎三態，可做成三個節點或三個檔 | `prop_nestcore` |
| `endless_war_prop_valve.glb` | 洩壓閥（1-2 鑰匙）：工業管閥加轉輪 | 1.8 m | 開、關兩態（轉輪角度與蒸氣口） | `valve1`／`valve2` |
| `endless_war_prop_keycard.glb` | 通行卡（浮空拾取物） | 0.4 m | — | `card` |
| `endless_war_prop_floodlight.glb` | 探照燈鑰匙物 | 1.2 m | 亮、滅 | `floodlight` |
| `endless_war_prop_shard.glb` | 世界碎片（山海因子結晶） | 0.6 m | — | `shard` |
| `endless_war_prop_supply.glb` | 補給箱 | 0.8 m | 關、開 | `supply` |
| `endless_war_prop_lootbox.glb` | 戰利品箱（比補給高級，青銅加金飾） | 1.0 m | 關、開 | `loot` |
| `endless_war_prop_lockgate.glb` | 上鎖柵欄門（擋在走廊口，寬 3.6 m） | 3.6×2.4 m | 鎖、開 | `key_item lock` |
| `endless_war_prop_onewaygate.glb` | 單向門（只能從一側推開的鐵捲門） | 3.6×2.4 m | 關、開 | `gate` |
| `endless_war_prop_restpoint.glb` | 休息站（營火加補給帳） | 2 m 寬 | — | `rest` |
| `endless_war_prop_altar.glb` | 祝福祭壇（山海精靈降臨的石座） | 1.5 m | 待機、啟動 | `bless` |
| `endless_war_prop_exit.glb` | 出口標記（地面光陣加立柱） | 3 m 寬 | — | `exit` |

## B段　1-1 首領「小型巨獸」專屬模型（P0）
1-1 首領目前借用 enemy06 放大 1.8 倍，而 enemy06 本身也還沒交，所以 1-1 首領戰完全沒有美術。
- 設計來源：`sheet/endless_war_sheet18_minor-enemies_v3.png` 的小型巨獸；照 AR-039 備註，異化改成丹紅加鏽綠
- 先交三視輸入圖 `assets/source/pic/sheet/endless_war_miniboss01_input_v1.png`，再出 `assets/source/3d/endless_war_miniboss01.glb`
- 規格：≤8,000 面，貼圖 1024，綁骨（四足或 biped 依設計），站高約 4.3 m（對應 `bosses.json` 的 `dungeonHeight`），動作：待機、走、撲擊、吼叫、受擊、倒地
- 程式用途：`miniboss01`

## C段　敵方攻擊特效（P0）

本段由戰鬥介面美術線交付。四張圖集共 44 格，已接到吐息、落地、點射與自爆的實際事件，待美術驗收。[戰鬥審稿入口、素材與接入交接](../handoffs/2026-12-11-endless-war-enemy-fx.md)
目前是純色球。交付 `assets/source/pic/fx/`，透明 PNG 序列圖集（每格 256，8～16 幀，可疊加 additive）。

| 檔名 | 內容 | 程式用途 |
|---|---|---|
| `endless_war_fx_enemy_spit_v1.png` | 腐蝕吐息彈（飛行中，鏽綠芯加丹紅外焰，帶拖尾） | `proj_spit` |
| `endless_war_fx_enemy_spit_pool_v1.png` | 落地腐蝕池（循環 8 幀，俯視） | `proj_spit_pool` |
| `endless_war_fx_enemy_tracer_v1.png` | 士兵點射彈道（細長光束）加槍口火光 | `proj_tracer`／`muzzle` |
| `endless_war_fx_enemy_selfdestruct_v1.png` | 爆核獸自爆三段：膨脹預兆、爆炸、殘火 | `foe_blast` |

## D段　敵人頭頂血條與狀態小標（P0）
目前是黑黃兩色平面。和 HUD 首領血條（AR-040 #20）同一套青銅造型。交付 `assets/source/pic/ui/`。
| 檔名 | 尺寸 | 內容 |
|---|---|---|
| `endless_war_ui_foe_hpbar_frame_v1.png` | 128×16（標 9-slice 切線） | 小兵血條框 |
| `endless_war_ui_foe_hpbar_fill_v1.png` | 128×16 | 填色（丹紅），另附精英版（金邊） |
| `endless_war_ui_status_{wet,poison,mark}_v1.png` | 48×48 | 濕、毒、標記三種狀態小標，在畫面上顯示 24 px 也要認得出 |

## E段　我方範圍貼花（P1）

戰鬥介面美術線已交四張貼花、四張遮罩及遊戲內審稿。
目前是程式色塊。1024 透明 PNG 加獨立遮罩（同 AR-041 預警的規則），外形與色相要和敵方預警紅分開。交付 `assets/source/pic/fx/`。
| 檔名 | 內容 |
|---|---|
| `endless_war_fx_ally_healzone_v1.png` | 白芷治療區（青白狐火圈） |
| `endless_war_fx_ally_quake_v1.png` | 石破地裂、沈霆踏擊的範圍（金色裂紋） |
| `endless_war_fx_ally_summon_v1.png` | 獸魂召喚落點（金色陣紋） |
| `endless_war_fx_foe_spawn_v1.png` | 敵人出生點（丹紅加鏽綠的異化裂口，不得與預警混淆） |

## F段　其他小件（P1／P2，併入 AR-040 的字型與介面風格）

戰鬥介面美術線已交兩張透明 PNG 與無損遊戲圖，待驗收。[素材總覽與兩個遊戲內審稿入口](../handoffs/2026-12-11-endless-war-combat-numbers.md)

| 檔名 | 尺寸 | 內容 | 優先 |
|---|---|---|---|
| `endless_war_ui_dmgnum_atlas_v1.png` | 每字 64×80 | 傷害數字 0–9、暴擊字樣、治療用綠色版；透明 | P1 |
| `endless_war_ui_rotate_hint_v1.png` | 240×240 | 「請轉橫式」手機旋轉提示圖示（巨獸決戰用），不含文字 | P2 |

## 不在本單（記錄用）
- 巨獸決戰的場上角色：暫採總監建議，用 AR-036／039 同一組 Tripo 模型側視呈現，不另開 2D 單；若使用者改選 2D，再補 G段。
- 環境危害 hz01～06、獸核輸送管閥 obj02：2-1 之後的關卡開工時與 AR-046 續單一起開。
- AR-043 舞台圖補充：**舞台圖不得畫入任何巨獸或角色**（現役 kaiju01 概念圖畫了巨鳥與巨獸，與前景角色重複）。此條已補寫到本單，AR-043 製作時一併遵守。

## 交付紀錄
（GPT 交付後填寫：日期、檔名、尺寸、自我檢查、與需求不同之處）

### 2026-12-11｜D 段：敵人頭頂血條與狀態小標（已交付待檢查）

六張無字透明 PNG 已放入 [介面素材](../../03_endless_war/assets/source/pic/ui/)。128×16 的 `endless_war_ui_foe_hpbar_frame_v1.png` 為共用外框；`foe_hpbar_fill`、`foe_hpbar_fill_elite` 分別為丹紅一般填色與金邊精英填色。沿用首領條的銅框與斜紋，外框主色依最新指定使用金青銅 #BA995B 搭淺玉。九宮格左、上、右、下切線為 10、5、10、5 px。三張 `endless_war_ui_status_{wet,poison,mark}_v1.png` 各為 48×48，顯示於 24 px 時以水滴、尖牙骷髏與四角準星區分。

已檢查透明中心、三種寬度的切線和 390×844 手機排版。在本機 1-1 評測場景把一般與精英的示範血量、狀態疊到各自頭頂，素材與截圖供驗收，正式遊戲接入待定。[六件總覽](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-overview.png) · [戰鬥畫面試排](../../03_endless_war/assets/records/ar051_foe_ui_review/foe-ui-390x844.png) · [定位與切線](../../03_endless_war/assets/records/ar051_foe_ui_review/layout.json) · [校驗清單](../../03_endless_war/assets/records/ar051_foe_ui_review/manifest.csv)

### 2026-12-11｜D 段回修：敵人頭頂狀態 V3、血條 V2

使用者退回第一版，也指出第二版三張插畫難以辨認為狀態。這次在 24 px 網格上重新繪製潮濕水滴、中毒骷髏與鎖定準星，三張均輸出 48×48 透明 PNG。一般敵人的血條使用淺玉扣，精英使用青銅獸首與金邊填色；兩者共用 128×16 的外框。固定端飾在血量下降時保留，九宮格四邊依左、上、右、下為 28、5、21、6 px。

[介面素材](../../03_endless_war/assets/source/pic/ui/) 內的送審檔為 `endless_war_ui_status_{wet,poison,mark}_v3.png`，以及 `endless_war_ui_foe_hpbar_{frame,fill,fill_elite}_v2.png`。核對 1-1 評測中兩隻敵人的狀態資料，命中後才顯示圖示，中毒、潮濕與標記分別於第 3、4、6 秒消失。已驗證全部輸出尺寸、透明度及血條 24 組寬度、血量和敵方階級組合。此批待使用者與總監驗收。

[靜態總覽](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-overview-v3.png) · [狀態出現與解除](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-cycle.gif) · [390×844 戰鬥畫面](../../03_endless_war/assets/records/ar051_foe_ui_v3/foe-status-390x844.png) · [圖示顯示條件與切線](../../03_endless_war/assets/records/ar051_foe_ui_v3/layout.json) · [檔案校驗](../../03_endless_war/assets/records/ar051_foe_ui_v3/manifest.csv)

### B 段｜1-1 小型巨獸建模輸入圖已交待審

正、側、背面三視圖原生 2172×724，沿用 sheet18 V3 小型巨獸原畫。請以本圖核對站姿、前後肢比例與背甲走向，再進入模型及動作階段。[原尺寸 PNG](../../03_endless_war/assets/source/pic/sheet/endless_war_miniboss01_input_v1.png) · [美術交接](../handoffs/2026-12-11-endless-war-art-intake.md)

### E 段四組地面貼花交付

白芷治療、沈霆震地、朱厭重砸瞄準與敵人出生已接入戰鬥審稿。圖案及獨立著色遮罩均為 1024 × 1024 透明 PNG，已核對邊界、手機實際尺寸及退場。石破個人招式待接。[八檔清單、原稿與審稿入口](../handoffs/2026-12-11-endless-war-ground-fx.md)

### F 段戰鬥數字與轉向提示交付

數字圖集 704 × 400，含四組 0–9、正負號與三語暴擊字樣。巨獸決戰無字轉向圖 240 × 240。兩件分別接入中央車站戰鬥和巨獸決戰直式提示，已檢查透明圖格、實際回血量以及橫直切換後的計時。[總覽與驗證紀錄](../handoffs/2026-12-11-endless-war-combat-numbers.md)

### D 段回修接入遊戲內審稿

六張既有回修圖接入可操作戰鬥，狀態與血量直接讀取戰鬥實例。已核對手機直橫式、狀態依序解除及重新命中。[遊戲入口與驗證](../handoffs/2026-12-11-endless-war-foe-ui.md#遊戲內審稿)
