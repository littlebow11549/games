# AR-040 無盡之戰：介面量產

> ✅ **恢復製作（2026-12-10）**：使用者已認可 AR-044 第二輪總覽圖（清單見 VISUAL_DIRECTION.md 已定案）。照少年漫畫畫法製作。尚未定案的部分：衛焰 sheet01 v3、石破、ui03、style04 字型；用到這些的項目等它們定案。
> - 介面保留青銅主題，改用漫畫化畫法：粗外框、硬邊、高對比、整體提亮。
> - **追加交付**：必殺技喊招字卡的框和底（透明 PNG，字由程式放）、擬聲字的底飾。

- 狀態：待製作
- 發單部門：中央（階段二，代 ⑩ 介面多語部；使用者 2026-12-10 指示能發的需求先發）
- 需求對象：GPT
- 付費：無
- 交付資料夾：`03_endless_war/assets/source/pic/ui/`、`03_endless_war/assets/source/pic/icons/`
- 推送分支：見 [README](README.md)
- 依據：介面初稿 ui01～05（[AR-037](2026-12-10_endless-war_interface.md)）、標誌 logo06（已定案）、[VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md)

> **2026-12-10 修訂（依遊戲總監審核與使用者定案的視覺決定）**：見 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 與修訂單 [AR-044](2026-12-10_endless-war_art-revisions.md)。
> - 初稿 ui01、02、03、05 被總監退回：版面可以留，外觀沒有青銅語言。本單的外觀以 AR-044 重做後的 ui 為準：鼎耳或編鐘形框、玉璧形按鈕、雲雷紋飾帶、鏽綠加金線、魔導青光線。
> - 可以先做不受影響的圖示類：技能、獸魂、碎片、精靈祝福卡面插圖。
> - 衛焰的辨識色是 #E88826。

> **使用者最新視覺定案（2026-12-11）**　開始／選關與讀取各有指定原圖。第 1–8 項以對應原圖為準；下列通用面板規則不能覆蓋上述兩個畫面。

> 🔴 **最優先：全套遊戲介面美術（使用者 2026-12-11：「這些介面也是要靠美術來優化的」）**
> 遊戲裡目前所有面板、按鈕框、進度條都是程式樣式佔位。請一次做齊下表，**全部照本單「總監審核」第 1 條的面板語言**：黑色粗外框 6～8px（2x）＋內側青銅金帶與連續雲雷紋＋有厚度的青銅鑲角＋頂部鼎耳；鏽綠底、金線、魔導青光線；少年漫畫硬邊高對比。不准做深色矩形加細框。
> - **實機截圖**（現在的佔位畫面，照位置和尺寸做）：[`assets/records/ar040_screen_tour_2026-12-11/`](../../03_endless_war/assets/records/ar040_screen_tour_2026-12-11/) 01～14。
> - **標題版面已由使用者認可**：[參考圖](../../03_endless_war/assets/source/pic/reference/loading-approved/01-deployment-briefing-reference.png)。版面不動，只把各元件換成青銅漫畫美術。
> - 規格：透明 PNG、CSS 尺寸 ×2 交付；可伸縮者做 9-slice 並在交付紀錄寫四邊切線 px；圖上不放字；每個狀態一個檔。交付到 `03_endless_war/assets/source/pic/ui/ar040_v2/`，每組附一張總覽 PNG 與一張套在 390×844 實機截圖上的合成示意（巨獸決戰用 844×390）。
>
> | # | 畫面 | 檔名 `endless_war_ui_…` | CSS 尺寸 | 狀態／備註 |
> |---|---|---|---|---|
> | 1 | 標題 | `menu_brief_panel` | 390×430，9-slice | 簡報底板：上緣融入背景（半透明漸層＋雲雷紋飾帶），下方實心 |
> | 2 | 標題 | `menu_divider` | 346×6 | 「作戰區域／01—01」下方的分隔飾條 |
> | 3 | 標題 | `menu_stage_chip_{normal,selected,locked}` | 120×44，9-slice | 關卡切換鈕 |
> | 4 | 標題 | `menu_party_card_{normal,active}` | 108×46 | 出擊編成卡，左側 42×42 頭像槽；頂邊一條屬性色光線由程式染色 |
> | 5 | 標題 | `menu_start_{normal,pressed,disabled}` | 346×60，9-slice | 「開始行動」主按鈕，右下斜切角保留；金色青銅 |
> | 6 | 標題 | `menu_start_sweep` | 80×60 | 待機掃光條（由左到右掃過按鈕用），透明 |
> | 7 | 標題 | `menu_gear_{normal,pressed}` | 44×44 | 設定鈕，玉璧形，內含齒輪紋 |
> | 8 | 載入 | 原版讀取進度條 | 手機直式 | 依使用者定案圖保留暗底細金線與百分比。撤回綠色管身與端蓋的試接。見 [AR-038 原圖與遊戲截圖](2026-12-10_endless-war_loading.md#原版讀取畫面核對) |
> | 9 | 劇情卡 | `story_caption_panel` | 360×120，9-slice | 字幕框；左上留名牌位置（名牌沿用 `dialog_nameplate` 小修版） |
> | 10 | 通用彈窗 | `panel_modal` | 340×（自動），9-slice | 暫停、設定、出擊簡報、全滅提示共用；頂部鼎耳中間留標題位置 |
> | 11 | 通用彈窗 | `panel_title_plaque` | 160×44，9-slice | 彈窗標題牌（暫停／設定） |
> | 12 | 設定 | `segment_{normal,selected,pressed}` | 64×36，9-slice | 難度三選一 |
> | 13 | 設定 | `row_divider` | 300×4 | 條列式設定的分隔線 |
> | 14 | 戰鬥 HUD | `hud_pause_{normal,pressed}` | 52×52 | 暫停鍵，沿用 `hud_action` 銅框語言，中央雙直條 |
> | 15 | 戰鬥 HUD | `hud_objective_bar` | 300×44，9-slice | 頂部「目標」列，左端留「目標」小牌 |
> | 16 | 戰鬥 HUD | `hud_room_tag` | 140×24，9-slice | 房間名小牌 |
> | 17 | 戰鬥 HUD | `hud_party_frame_{active,idle,down}`、`hud_key_badge` | 150×64；badge 22×22 | 三人頭像框（取代 `party_avatar_frame` 小修）；倒下態要一眼看出 |
> | 18 | 戰鬥 HUD | `hud_banner_plate`、`hud_toast_plate` | 300×72／260×40，9-slice | 「首領出現」等大字橫幅底、短提示底 |
> | 19 | 祝福 | `blessing_frame_{common,rare,legendary}` | 104×150 | 依第 1 條重做；三種稀有度**輪廓不同**，不能只換色 |
> | 20 | 首領 | `hud_boss_meter_{frame,fill}`、`hud_boss_nameplate` | 300×18；名牌 160×28 | 丹紅＋青銅金邊（使用者已定） |
> | 21 | 結算 | `result_panel`、`result_failure_panel`、`result_title_plate_{win,lose}`、`result_badge_{s,a,b,c}` | 340×自動 9-slice；標題牌 240×60；徽章 96×96 | 依第 1 條重做；勝利金、失敗暗紅鏽，不含字 |
> | 22 | 巨獸決戰（橫式 844×390） | `kaiju_hp_{frame,fill_player,fill_enemy}` | 300×16，9-slice，左右對稱可水平翻轉 | 雙方血條 |
> | 23 | 巨獸決戰 | `kaiju_energy_pip_{empty,full,flash}` | 22×14 | 鬥氣能量格（每方 5 格） |
> | 24 | 巨獸決戰 | `kaiju_tug_{frame,fill_player,fill_cpu,marker}` | 420×20；marker 20×28 | 鬥氣對拼拉鋸條（玩家藍金、CPU 赤紅） |
> | 25 | 巨獸決戰 | `kaiju_target_{l,m,s}`、`kaiju_target_hit_{1,2,3}`、`kaiju_cpu_claw_{1,2,3}` | L 170、M 135、S 110（正方）；hit／claw 同 L 尺寸可縮放 | 全畫面點擊目標（出現即可點，不要倒數圈）、命中爆裂 3 格、CPU 搶點的紅色爪痕 3 格 |
> | 26 | 巨獸決戰 | `kaiju_move_{small,big,charge}_{normal,pressed,disabled}` | 160×64，9-slice | 小招（1 點）、大招（2 點）、蓄勢；左側留能量點數示意位置 |
> | 27 | 巨獸決戰 | `kaiju_defend_arrow_{normal,gold}` | 200×120 | 防禦滑動提示箭頭；金色是反彈窗 |
> | 28 | 巨獸決戰 | `kaiju_round_plate`、`kaiju_perfect_stamp`、`kaiju_support_{normal,ready,pressed}` | 360×90；stamp 260×120；支援 96×96 | 回合大字底、完美充能章（無字）、隊友支援鈕 |
>
> - 順序：先交 1～7＋10～14（標題、設定、暫停，玩家第一眼看到的）各一套給總監和使用者審；通過後同語言量產其餘。
> - **總監實機審核追加（2026-12-11，同一批交）**：
>   | # | 畫面 | 檔名 `endless_war_ui_…` | CSS 尺寸 | 狀態／備註 |
>   |---|---|---|---|---|
>   | 29 | 出擊簡報 | `briefing_frame` | 360×550，9-slice | 左右分區：隊伍預覽、敵情（首領、弱點）、任務條；照[部署簡報參考](../../03_endless_war/assets/source/pic/reference/loading-approved/01-deployment-briefing-reference.png)的資訊層級 |
>   | 30 | 首領 | `boss_banner` | 450×120 | 「首領戰」字卡框，無字 |
>   | 31 | 通用 | `common_confirm_panel` | 280×200，9-slice | 「回選單？」「跳過劇情？」確認框 |
>   | 32 | 戰鬥 HUD | `hud_overdrive_frame` | 120×8，9-slice | 頭像下方失控度條框（填色沿用已定丹紅） |
>   | 33 | 祝福 | `blessing_icon_01`～`08` | 44×44（母檔 256） | 8 隻祝福精靈小圖示，給卡片與 HUD 用；卡面插圖仍照原清單 |
>   | 34 | 字型 | `title_font` 或指定可商用字型名稱 | — | 「末世都市」「進入末世都市」「首領戰」等大字要用 logo 同款粗斜體潑濺字風；請交可商用字型名稱與授權，或交 0–9、常用漢字的字樣圖 |
>   - 點擊目標（第 25 項）**用形狀區分**大小與命中狀態，不靠黃綠藍顏色；**不要倒數收縮圈**（使用者 2026-12-11：「出現就是按就對了」）。
>   - 雙方血條：畢方用畢方橘 #E88826 系，巨獸用暗赤鏽色；兩者都要和預警紅拉開明度。
> - **追加 35（出擊編成，2026-12-11）**：`squad_drawer` 名冊抽屜底板 390×420 9-slice（直式底部彈出）；`squad_slot_{normal,locked,empty,recommended}` 編成格 108×46；`squad_lock` 鎖頭 20×20；`squad_recommend_tag` 推薦小標 48×20；`squad_reserve_badge` 後援效果小牌 140×28。規則見 `03_endless_war/PLAN.md`「出擊編成」。
> - 舊清單「巨獸決戰 HUD：變身剩餘時間、建築破壞計數」作廢，以第 22～28 項為準（玩法見 `03_endless_war/KAIJU_BATTLE.md`）。

> 🔺 **優先：喊招演出重做（使用者 2026-12-11 退回）**
> 遊戲裡目前的喊招畫面，是程式拼出來的佔位：純橘色平行四邊形，加上對話用的站姿立繪。使用者判定「背景不行，美術深度要再更強」。請 GPT 做成每個角色專屬、分層的喊招美術。程式只負責排版、動畫和放字。
>
> **先交衛焰一套當樣張**，總監和使用者通過後，再量產其他 13 套。
>
> | 圖層 | 檔名 | 規格 | 內容 |
> |---|---|---|---|
> | L1 背景帶 | `endless_war_cutin_<id>_bg.png` | 1600×900，不透明 | 角色專屬的元素場景，要有遠、中、近三層深度。衛焰：火焰漩渦、畢方火羽、燃燒的天空。其他角色依屬性：沈霆紫雷雲、白芷青色狐火、月璃金紫日月、海瀾青藍巨浪、石破岩土崩裂。中景放漫畫集中線或速度線（粗細對比要明顯）。上下兩緣是青銅雲雷紋飾帶加墨色潑濺破邊。少年漫畫的兩到三階硬陰影，不要純色塊或漸層。 |
> | L1 遮罩 | `endless_war_cutin_<id>_bg_mask.png` | 1600×900，灰階 | 背景帶的破邊輪廓，程式用來做斜切和進場動畫。 |
> | L2 角色 | `endless_war_cutin_<id>.png` | 1600×900，透明 | **出招瞬間的動態特寫，不是對話立繪**：強透視、出招的手或武器朝鏡頭、眼神銳利、頭髮和衣服受氣流吹動。允許角色衝出背景帶的上下緣（破格）。臉和服裝照已定案設定圖。 |
> | L3 前景 | `endless_war_cutin_<id>_fx.png` | 1600×900，透明 | 前景的火花、羽毛、碎石、速度條紋，程式拿來做視差。 |
> | 字卡框 | `endless_war_cutin_title_frame.png` | 透明，不含字 | logo 同款粗斜體潑濺字風的底框，全角色共用。招式名由程式依語系放字。 |
>
> - **樣張**：衛焰另交一張 390×844 直式合成示意。四層疊好，放上招式名「畢方焚天」的示意字。這張只供審核，遊戲不使用。
> - **參考**：style04 的喊招格、style02 v4 的目標畫面。
> - **ID**：`<id>` 照 `data/combat/presentation.json` 的 `cutin_*`。巨獸 6 套和巨靈畢方要等巨獸決戰的玩法定案（AR-043 暫停），先做 6 位隊員和神焰・畢方。

> **追加（2026-12-11）**：必殺技喊招字卡要用的角色特寫，共 14 張，ID 照 `03_endless_war/data/combat/presentation.json` 的 `cutin_*`。
> - 規格：透明 PNG，1600×900，胸像特寫，少年漫畫畫法。
> - 字卡底框依字型定案（logo 字風）。
> - 有用到的人物要等設定圖定案：石破等它的小修。

## 目的
把介面初稿擴充成整套可以接進遊戲的元件。視覺語言照初稿：
- 青銅禮器：雲雷紋、饕餮紋、鏽綠。
- 加上魔導發光線。
- 直式為主。
- 不要通用科技風細框。

## 共同規格
- 透明 PNG，以手機 2 倍解析度交付（CSS 尺寸 × 2）。
- 可伸縮的框和按鈕要做成 9-slice，在交付紀錄寫明四邊切線的 px。
- 圖上不放任何文字，文字由遊戲疊上去。
- 圖示要在 CSS 44 px（交付 88 px，另附 256 px 母檔）下仍看得出來。
- 每類元件附一張總覽 PNG。

## 逐項清單

| 類別 | 內容 | 檔名前綴 |
|---|---|---|
| 技能圖示 | 6 位角色各 4 個（普攻、技能一、技能二、大招），共 24 個；加神焰・畢方、閃避、切換、合力技（5 種組合） | `endless_war_icon_skill_` |
| 獸魂召喚 | 朱厭、相柳、夔、狍鴞、燭龍，共 5 個 | `endless_war_icon_soul_` |
| 精靈祝福卡 | 卡框 3 種稀有度（一般、稀有、傳說）；8 隻祝福精靈（spirit19～26）各一張卡面插圖，每張 600×840；以及 8 個小圖示 | `endless_war_ui_blessing_` |
| 世界碎片 | 碎片圖示、收集進度框、碎片記憶閱讀框 | `endless_war_ui_fragment_` |
| 世界地圖 | 直式 1080×1920 地圖：5 區＋隱藏區鏡淵（未解鎖時以霧遮住）；各區節點圖示 | `endless_war_ui_worldmap_` |
| 訓練所（基地） | 選隊面板、圖鑑框（獸魂、精靈、碎片）、音樂收藏框 | `endless_war_ui_base_` |
| 對話與過場 | 直式對話框、名牌、選項按鈕、跳過按鈕 | `endless_war_ui_dialog_` |
| 戰鬥 HUD | 依 ui02 和 ui03 拆出零件：三人頭像框、血條、共鳴值條、失控度條（滿時看起來在獸化）、首領血條（可分階段）、搖桿底和桿頭、動作按鈕（一般、按下、冷卻、不可用） | `endless_war_ui_hud_` |
| 巨獸決戰 HUD | 巨靈畢方和巨獸的對峙血條、變身剩餘時間、建築破壞計數 | `endless_war_ui_kaiju_` |
| 結算與失敗 | 結算面板、評價徽章、失敗面板（顯示死因的位置） | `endless_war_ui_result_` |
| 通用 | 主要與次要按鈕（一般、按下、不可用）、開關、滑桿、分頁、關閉鍵、返回鍵 | `endless_war_ui_common_` |

## 禁止
- 圖上的文字（標誌除外）、浮水印。
- 換色湊數；不同功能的元件只差顏色。
- 覆蓋既有檔案；重做用 `_v2`。

## 檢查方式（Claude 收檔後執行）
- 尺寸、透明背景、9-slice 切線。
- 依畫面用途試排：選單、出擊簡報、劇情與過場使用 390×844 直式；戰鬥 HUD 另驗 844×390 橫式，巨獸決戰依專屬橫式規格。檢查安全區及戰鬥視野。
- 遊戲總監審核，再請使用者驗收。

## 交付紀錄
（GPT 填寫）

### 2026-12-11｜衛焰四款技能圖示

依 `data/combat/heroes.json` 使用 ID `weiyan_atk`（火拳連擊）、`weiyan_flamedash`（爆炎衝刺）、`weiyan_featherkick`（焰羽迴踢）、`weiyan_ult`（畢方焚天）。依序以火拳、前衝爆芒、迴轉靴、畢方單足展翼做剪影；共用雲雷紋青銅框及玉色扣，技能主色為橙與象牙白，不以換色區分功能。

[四款總覽](../../03_endless_war/assets/source/pic/icons/endless_war_icon_skill_weiyan_overview_v1.png) 底列為 44 CSS px。每款交原生向量渲染 256 px 母圖及 88 px 透明 PNG；無文字，名稱仍由語言檔供應。已驗證尺寸、透明角與小尺寸辨識度；未整合 HUD 或測安全區。此批 4／24 角色技能，剩下五位角色與其他元件仍待做。[檔案與 SHA-256](../../03_endless_war/assets/records/endless_war_ar040_weiyan_icons_v1_sha256.csv)。

### 2026-12-11｜六人技能圖示齊套＋獸魂及共用招式

沿用衛焰第一批已交的青銅雲雷紋框與玉色扣，不覆蓋既有圖。這次新增沈霆、白芷、月璃、海瀾、石破各四款，搭配原衛焰四款，**角色技能圖示合計 24／24**。圖形以 `data/combat/heroes.json` 的實際技能機制為準，名稱留給多語檔。另新增五款獨立獸魂造型圖示、以及神焰・畢方、閃避、切換、五種合力技，共八款共用招式圖示，合力技對應 `data/combat/resonance.json` 的實際 ID。

所有 33 張新圖示均為無字透明 PNG，各附 256 px 原生渲染與 88 px 版。已核對尺寸、透明外角、對照英雄資料與 44 CSS px 的剪影辨別；沒有修改 HUD 程式。總監審稿與實機安全區仍待測。

[五人 20 款與校驗](../../03_endless_war/assets/records/endless_war_ar040_remaining20_icons_v1_sha256.csv) · [五獸魂與八共用招式校驗](../../03_endless_war/assets/records/endless_war_ar040_souls_actions_v1_sha256.csv) · [總覽](../../03_endless_war/assets/source/pic/icons/endless_war_icon_skill_roster_overview_v1.png)

### 2026-12-11｜青銅介面分件

另附 50 個透明 PNG 元件，涵蓋主／次按鈕狀態、開關、滑桿、分頁、返回／關閉、對話框與選項、三種稀有度卡框、局內 HUD、巨獸 HUD、基地、碎片進度與閱讀、結算／失敗**基礎框**。九宮格給左、上、右、下像素，載於 [分件檔與 SHA-256](../../03_endless_war/assets/records/endless_war_ar040_ui_components_v1_sha256.csv)；可縮放 / 可填滿的材質分開。祝福卡框與頭像視窗保留透明，已以 alpha 實測。標籤及實際鍵位仍由程式疊加，不畫進素材。這些是未接入遊戲的分件，不是正式 HUD 已更換。

[介面元件總覽](../../03_endless_war/assets/source/pic/ui/endless_war_ui_components_overview_v1.png)。世界地圖、祝福卡 8 張主圖、小圖、結算評級徽章與 14 張喊招特寫不在本批。

### 2026-12-11｜技能圖示退回

使用者回覆「技能圖不行」。前批技能圖示不是定稿，暫不接入或量產。原圖保留供比對；新版另加版號。此退回只針對技能圖示，其他美術項目狀態不變。

### 2026-12-11｜原 HUD 版 V3：角色技能圖示齊套

使用者指著原 HUD 截圖確認「這個可以」。以 AR-044 原版戰鬥 HUD 為準，不採前一輪 V2 概念稿。底框逐位元組沿用 `assets/source/pic/ui/endless_war_ar044_manga/jade-action-normal.png` 的原生 256 px 素材；火拳連擊、閃避和切換沿用同資料夾三張正式符號。其他符號按技能效果各自繪製，色值與原符號一致。不替換原 HUD 版面、按鍵位置、冷卻數字或名稱牌。

- 6 名角色各 4 招（24 款），神焰、閃避、切換與 5 種合力技（8 款），五獸魂（5 款），合計 37 款。保留前批 V1，檔名用 `_v3` 區隔。
- 每款 256／88 px 透明 PNG。另附可單用的原底框 256／88 px、無字中央符號圖集（1024×640、每格 128×128）與 UV。接入現有 HUD 時應取無框符號，讓冷卻、按下、禁用狀態沿用舊控制框；不要把圓框疊兩次。文字由現有語言檔排上名稱牌。
- 已核對資料內技能 ID、尺寸、透明邊界與 44 CSS px 的小圖。鍊雷用串接節點、普攻用長槍尖、踏擊用厚靴、大招用三道落雷，避免只改色。此次只交設計資產和靜態合成；實際遊戲畫面、手機操作與安全區不是本批已完成項。使用者確認的是原版 HUD 方向，並未先驗收本次 37 個新圖。

[尺寸、語言鍵與 SHA-256](../../03_endless_war/assets/records/endless_war_ar040_original_hud_icons_v3_sha256.csv) · [無框圖集 UV](../../03_endless_war/assets/records/endless_war_ar040_original_hud_glyph_uv_v3.csv)。

## 總監審核（2026-12-11）與修改單
結果（使用者 2026-12-11 同意照總監意見修改）：技能圖示 v3 小修；介面零件 v1 的面板與框類**退回**，其餘小修或通過。kaiju_* 屬暫停中的 AR-043，不判定，重啟時一併處理。
通過保留：common_back、common_close、dialog_skip、slider_knob、slider_track、hud_action_* 四態、toggle_on/off、hp_meter_fill、resonance 條；其餘圖示（見審核紀錄）。
1. **退回重做**面板與祝福卡框（base_codex／music／party_frame、blessing_frame_common／rare／legendary、dialog_panel、fragment_memory_frame、result_panel、result_failure_panel）：現在是深綠矩形加髮絲細框，屬禁止的通用科技框。改為黑色粗外框 6～8px（2x 基準）＋內側青銅金帶與連續雲雷紋＋四角有厚度的青銅鑲角＋頂部鼎耳或饕餮額飾。祝福卡三級輪廓不同：一般素框、稀有加側耳、傳說加頂冠與光羽，不可只換色。
2. 小修 common_primary_*／secondary_*、tab_*、dialog_nameplate、dialog_choice_*、hud_hp_meter_frame、boss_meter_frame、party_avatar_frame、fragment_progress_frame：外框加粗成黑色硬邊，內部加青銅金屬兩階硬陰影，兩端菱形改雲雷紋小件。
3. hud_boss_meter_fill、hud_overdrive_meter_fill：避開珊瑚橘紅（會與衛焰橘及預警紅混淆）。使用者 2026-12-11 確認照總監：丹紅＋青銅金邊，明度與紋樣要與預警紅拉開。
4. hud_joystick_base／knob：加粗外圈，加青銅紋樣刻度，不要細圈十字。
5. 圖示重畫：hailan_atk（清楚的水刃／水波輪廓）、weiyan_featherkick（靴放大＋火羽尾、弧線加粗）、shenting_chain（鎖環或分叉連鎖閃電）、shipo_quake（折線加粗、塊體放大）、divine_bifang（單足加粗）、bond_weiyan_*、bond_yueli_weiyan、baizhi_atk（主符號放大到圈內 60% 以上，88px 基準線寬 ≥6px）。
6. 補交面板與框的 9-slice 四邊切線 px 紀錄。

## 交付紀錄｜2026-12-11：衛焰「畢方焚天」分層樣張（待複審）

- `cutin_weiyan`：背景 RGB、斜切墨邊 L 灰階遮罩、動態近身出拳角色 RGBA、前景火羽 RGBA 均是 1600×900；另有透明無字共用字卡底框。層次為遠方鐵道與燃燒天空、中景火焰、近景墨線與火羽。
- [390×844 靜態試排](../../03_endless_war/assets/records/ar040_cutin_weiyan_review/weiyan-phone-390x844.png) · [圖層校驗](../../03_endless_war/assets/records/ar040_cutin_weiyan_review/layers-sha256.csv) · [提交給 Claude 的交接](../handoffs/2026-12-11-endless-war-art-to-claude.md)。
- 手機圖上的「畢方焚天」只供審核，正式 UI 保持多語文字覆疊。七類後續角色／獸魂分層不視為已做，待本張驗收後依需求單的放行順序處理。現有遊戲畫面未被此提交替換。

### 2026-12-11｜八隻精靈祝福卡面與小圖示（已交付待檢查）

依遊戲資料 `bless01～08` 製作鹿蜀、夫諸、精衛、耳鼠、乘黃、當康、鯥、鸞鳥八張 600×840 無字透明插圖。每隻以原設定為參照，場景對應各自的祝福能力。卡面與稀有度框分層，圖示取自各精靈原設定，另附 256×256 母檔與 88×88 介面用檔。

素材位於 [ar040_v2](../../03_endless_war/assets/source/pic/ui/ar040_v2/)。檔名以 `endless_war_ui_blessing_` 起首，卡面為 `illustration_01～08.png`，圖示為 `icon_01～08.png`，母檔在編號後加 `_256`。八張原生插圖另收在 `endless_war_ui_blessing_illustrations_native.zip`。已逐檔核對角色 ID、尺寸、透明度與 SHA-256，以 44 px 圖示套入三選一原截圖檢查文字空間。八隻精靈的卡面與圖示已接入遊戲，工程接入與直橫式八隻選卡驗證見[公開遊戲接入核對](../handoffs/2026-12-11-endless-war-blessing-art.md#公開遊戲接入核對)。

[八隻精靈總覽](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar040_blessing_review/blessing-overview.png) · [390×844 三選一示意](../../03_endless_war/assets/records/ar040_blessing_review/blessing-390x844.png) · [角色、尺寸與檔案校驗](../../03_endless_war/assets/records/ar040_blessing_review/manifest.csv)

### 第 9 項｜半身對話介面審稿

使用者要求撤下方框，對話使用人物半身像。審稿版以半身人物搭配無框漸暗字幕。衛焰和沈霆依劇本使用既有表情立繪，司鏡使用定案人物頁的半身裁圖，旁白保留場景全幅。[逐張預覽、操作與版本依據](../handoffs/2026-12-11-endless-war-story-dialogue.md)

## 總監複審 V2.3 退回項目（2026-12-11，三項美術修訂已交待複審）

已通過並接入遊戲的：10 個主框 v2、對話名牌與選項、碎片進度框、分頁、首領血條、失控度填色、7 款 v4 圖示符號、速度線與集中線 v2、預警 v2、雜訊與流動貼圖、CG03 v2、CG06 v2、祝福卡面與圖示。以下要修：

| 檔名 | 問題 | 怎麼改 |
|---|---|---|
| `icons/endless_war_icon_skill_hailan_atk_v5_glyph(_88).png` | 44 px 下看起來像香蕉或牛角，看不出是水刃 | 刃身後緣加浪頭捲曲和兩三顆水滴，刃尖改成浪峰鋸齒；維持單色符號 |
| `icons/endless_war_icon_skill_bond_weiyan_shenting_v5_glyph(_88).png` | 火焰旁的鉤形讀不出是雷 | 鉤形改成穿過火焰的鋸齒分叉閃電，與火交叉，表示「同心」 |
| `ui/endless_war_ui_common_{primary,secondary}_{normal,pressed,disabled}_v3.png` | v2 是深綠矩形加銅框，和已定案 ui01 v3、ui05 v2 的淺玉色箭頭切角按鈕不一致 | **使用者 2026-12-11 選定沿用 AR-044 淺玉箭頭按鈕**：依 `ui/endless_war_ar044_manga/primary-button.png`、`secondary-button.png` 的輪廓與配色，補畫一般、按下、停用三態（含 9-slice 切線，2x 透明 PNG） |
| HUD 搖桿、隊伍頭像框、血條框 v2 | 黑底銅橘，疊在 ui02 v2 上跳色 | **不用重做**，遊戲改用 AR-044 切片 |

> 青銅色：使用者 2026-12-11 決定這批主框先接；**下一輪量產起，介面青銅統一為金青銅約 (186,153,91) 搭配淺玉**，新件一律照此。

### 2026-12-11｜世界地圖、六區節點與鏡淵遮霧（已交付待檢查）

五區地形整合中央車站、沉沒港、雷神塔、地心熔爐及崑崙核心。隱藏區的古鐘以 cover33 v2 為參照。地圖以 1080×1920 滿版呈現，地名與節點各自分層。鎖定版顯示五個公開節點，鏡淵位置只有霧；解鎖版在同一座標替換成鏡淵與第六枚節點。

[素材目錄](../../03_endless_war/assets/source/pic/ui/ar040_v2/) 內的檔案均以 `endless_war_ui_worldmap_` 起首。`locked.png` 與 `unlocked.png` 是無字地圖，`base.png`、`mirror_fog.png` 和 `mirror_revealed.png` 供分層接入。六款 `node_*` 各附 88 與 256 px 透明 PNG。地圖原生繪圖為 941×1672，已等比輸出至需求尺寸；原圖與節點向量均收在 `native.zip`。

已核對 11 關的區號、兩態合成像素和透明邊界，並在 390×844 標題畫面截圖上試排 44 px 節點。五區地名取自繁中關卡資料作為地標。此批為美術審稿，地圖程式接入待定。

[兩態及六枚節點總覽](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar040_worldmap_review/worldmap-overview.png) · [鎖定手機試排](../../03_endless_war/assets/records/ar040_worldmap_review/phone-locked.png) · [解鎖手機試排](../../03_endless_war/assets/records/ar040_worldmap_review/phone-unlocked.png) · [定位與顯示規則](../../03_endless_war/assets/records/ar040_worldmap_review/layout.json) · [檔案校驗](../../03_endless_war/assets/records/ar040_worldmap_review/manifest.csv)

### 首批介面分工｜2026-12-11

開始／選關介面沿用既有定案。本線撤回第 1–7 項認領及開始畫面的套圖。第 34 項的選關標題字與第 35 項的編成抽屜也暫停套入開始畫面。

本線續作第 10–14、29–32 項缺件。第 29 項承接有首領關卡的雙欄框切件；1-1 中央車站沿用本單末段的獨立構圖與等寬按鈕。通用 primary／secondary 三態與兩枚技能符號仍依 V2.3 線紀錄。

### V2.3 三項修訂｜美術已交待複審

海瀾水刃、雷火同心各交兩種尺寸，主、次淺玉箭頭按鈕各交三態，共十張透明 PNG。附 44 px 示意、390×844 截圖試排、九宮格切線與校驗清單。[美術總覽](../../03_endless_war/assets/records/ar040_v23_review/overview.png) · [完整交接](../handoffs/2026-12-11-endless-war-art-intake.md)

### 第 29 項｜中央車站出擊確認的版面審稿

依使用者指定，兩個操作鍵等寬並對齊隊伍列。出擊簡報僅使用 390×844 手機直式。此圖供美術審核，第 29 項切件依原線交付狀態安排。[整頁設計與尺寸](../handoffs/2026-12-11-endless-war-art-intake.md#1-1-中央車站出擊確認畫面)

### 第 10–14、29–32 項｜設定與戰鬥介面切件交付

12 張無字透明 PNG 與可編輯母檔已交美術審核。390×844 手機試排包括設定、暫停、回選單確認、1-2 反應爐街區出擊簡報和朱厭登場。第 29 項展示首領關雙欄資料，第 31 項使用暫停選單的二次確認操作。　[五個畫面](../../03_endless_war/assets/records/ar040_pause_combat_ui/overview.png) · [分組圖、規格及交接](../handoffs/2026-12-11-endless-war-pause-combat-ui.md)

<a id="ar040-hud-runtime"></a>

### 戰鬥按鍵實裝｜原 HUD 無框符號

戰鬥按鍵原先在操作框內又顯示一圈技能圖框。現已按 V3 原稿的 UV 接入 28 款透明符號，含 23 款角色招式、操作及合力技，以及 5 款獸魂。按下、冷卻與就緒的外觀由原操作鍵負責。遊戲目前開放朱厭召喚，其餘四款的圖集位置已核對。

七款通過的 V4 繼續使用各自單圖。海瀾普攻與衛焰／沈霆合力技沿用目前遊戲的版本，新稿待複審。

以 390 × 844 手機尺寸從標題、世界地圖與作戰簡報進入 1-1。另於評測模式驗證觸控使用技能、切換隊員、合力技圖示回切、冷卻遮罩、大招就緒與朱厭召喚，並檢查 844 × 390 橫式按鍵。圖集 37 個位置及分流有自動測試。

[戰鬥按鍵實際畫面對照](../../03_endless_war/assets/records/ar040_hud_glyphs_runtime/comparison.png) · [原稿圖集座標](../../03_endless_war/assets/records/endless_war_ar040_original_hud_glyph_uv_v3.csv)

### 第 30 項｜首領登場接入

900 × 240 原圖已接入中央車站與反應爐首領登場事件，待美術驗收。首領名稱依實例及語系顯示。[可玩審稿、直橫式截圖與交接](../handoffs/2026-12-11-endless-war-pause-combat-ui.md#首領登場的遊戲內審稿)
