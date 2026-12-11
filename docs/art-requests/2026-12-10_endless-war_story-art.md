# AR-042 無盡之戰：劇情立繪與過場插畫

> ✅ **恢復製作（2026-12-10）**：使用者已認可 AR-044 第二輪總覽圖（清單見 VISUAL_DIRECTION.md 已定案）。照少年漫畫畫法製作。尚未定案的部分：衛焰 sheet01 v3、石破、ui03、style04 字型；用到這些的項目等它們定案。
> - 立繪和插畫用新畫法；主角群 15～17 歲；大人角色帥氣、不畫老。
> - 過場仍是單張插畫，不用漫畫分格（使用者沒選）。

- 狀態：待製作
- 發單部門：中央（階段二，代 ⑨ 過場劇情部；使用者 2026-12-10 指示能發的需求先發）
- 需求對象：GPT
- 付費：無
- 交付資料夾：`03_endless_war/assets/source/pic/cinematics/`
- 推送分支：見 [README](README.md)
- 依據：[STORY.md](../../03_endless_war/STORY.md)（使用者已確認的劇本，不改劇情）；人物與群像設定圖 V2；分鏡 storyboard01（衛焰覺醒）

> **2026-12-10 修訂（依遊戲總監審核與使用者定案的視覺決定）**：見 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md) 與修訂單 [AR-044](2026-12-10_endless-war_art-revisions.md)。
> - 白崇的立繪與插畫等 AR-044 的修訂版：改成 40 多歲、疲憊。
> - 司鏡：照使用者已認可的 sheet10_sijing_v2，可以立即開始。
> - 帝江照 cover34。
> - 神焰・畢方（cg23）照 AR-044 的 sheet20。
> - 其他可以立即開始。不要畫櫻花和日式屋頂。

## 目的
- 劇情對話和過場都只在直式畫面播放。
- 對話用立繪。
- 關鍵劇情用整張插畫。
- 其餘鏡頭由遊戲內 3D 和特效演出。

## 一、對話立繪
- 透明 PNG，1024×1536，腰部以上，面向畫面左或右（交付紀錄註明）。
- 主要角色每人 4 個表情：平常、笑、生氣、悲傷：
  - 衛焰、沈霆、白芷、月璃、海瀾、石破、白崇、嚴烈、院長司鏡
- 次要角色每人 2 個表情：平常、悲傷：
  - 嚴烈的弟弟（cast01）、朱厭生前（cast02）、漁村村民代表（cast03）、獵獸精英（cast04）、訓練所學員（cast07）
- 古神每位 1 個表情：儵、忽、西王母、刑天、帝江真身
- 檔名：`endless_war_portrait_<角色>_<表情>.png`，例如 `endless_war_portrait_weiyan_smile.png`。
- 同一個人每個表情的肩線、比例、位置要一致，切換時不能跳動。

## 二、過場插畫（直式 1080×1920，不透明）

| 檔名 | 劇情位置 | 畫面 |
|---|---|---|
| `endless_war_cg01_prologue-city.png` | 序章 | 「無限動力」照亮的魔法科幻都市，崑崙方向的反應爐塔 |
| `endless_war_cg02_first-mission.png` | 1-1 | 破曉小隊三人第一次出任務，院長司鏡在訓練所門口送行 |
| `endless_war_cg03_zhuyan-rises.png` | 1-2 | 朱厭在反應爐街區甦醒，比樓還高 |
| `endless_war_cg04_yueli-descends.png` | 1-2 | 月璃降臨，光讓朱厭恢復片刻理智 |
| `endless_war_cg05_the-bet.png` | 1-2 | 衛焰對巨獸打賭：「你一定還是人」 |
| `endless_war_cg06_save-me.png` | 1-2 喚醒 | 朱厭消散前的人影：「……救我……」 |
| `endless_war_cg07_hailan-ambush.png` | 2-1 | 海瀾單獨襲擊獵獸部隊 |
| `endless_war_cg08_village-memory.png` | 2-2 喚醒 | 相柳的九張臉化回漁村村民，海瀾看見家人 |
| `endless_war_cg09_confession.png` | 3-1 | 白芷和沈霆互訴心意，衛焰在遠處撞見 |
| `endless_war_cg10_kui-shield.png` | 3-2 | 夔認出白芷，用身體擋下嚴烈的砲擊 |
| `endless_war_cg11_fall.png` | 3-2 | 夔墜入雷暴深淵，隊伍名單上的空位 |
| `endless_war_cg12_blame.png` | 3-2 | 白芷怪罪衛焰，衛焰的火焰開始獸化，月璃按住他 |
| `endless_war_cg13_shipo-defects.png` | 4-1 | 石破帶著真相倒戈 |
| `endless_war_cg14_brother.png` | 4-2 喚醒 | 嚴烈想起吃掉家人的巨獸就是弟弟，崩潰痛哭 |
| `endless_war_cg15_father.png` | 5-1 | 白芷站到父親白崇面前，背後燭龍半睜眼 |
| `endless_war_cg16_shenting-returns.png` | 5-2 | 沈霆從獸核中被喚回，歸隊 |
| `endless_war_cg17_all-to-yueli.png` | 5-2 | 全員把力量交給月璃，不讓她一個人犧牲 |
| `endless_war_cg18_baichong-stays.png` | 結局 | 白崇留在燭龍體內，以自己換回眾人 |
| `endless_war_cg19_carnival.png` | 結局 | 重建城市的嘉年華，人群中閃過一張沒有臉的人影（伏筆） |
| `endless_war_cg20_mirror-shatters.png` | 隱藏章入口 | 大團圓畫面像鏡子一樣碎裂，時間倒流 |
| `endless_war_cg21_sijing-reveal.png` | 隱藏章 | 院長司鏡的臉變成鏡面，藏鏡者現身 |
| `endless_war_cg22_gods-descend.png` | 隱藏章 | 混沌古神群降臨：儵與忽、西王母、刑天、燭龍 |
| `endless_war_cg23_divine-bifang.png` | 隱藏章 | 衛焰化身神焰・畢方 |
| `endless_war_cg24_order-restored.png` | 隱藏結局 | 叛神消散，記憶回到人類身上，世界回復秩序 |

## 共同規格
- 風格與角色造型以設定圖 V2 為準；整體參考專輯封面，參考，不是絕對。
- 直式構圖：上方約 1/6、下方約 1/4 會被對話框和按鈕蓋住，主體放在中間。
- 圖上不放任何文字。

## 禁止
- 改劇情，或加入劇本裡沒有的角色互動。
- 血腥畫面；悲劇場面要哀傷，不要恐怖。
- 覆蓋既有檔案；重做用 `_v2`。

## 檢查方式（Claude 收檔後執行）
- 尺寸、透明背景、表情對位。
- 縮到 390×844 看構圖，確認主體沒被對話框蓋住。
- 遊戲總監審核，再請使用者驗收。

## 交付紀錄
（GPT 填寫）

### 2026-12-11｜衛焰對話立繪首組

平常（neutral）、笑（smile）、生氣（angry）、悲傷（sad）共四張，檔名 `endless_war_portrait_weiyan_<表情>.png`，原生 1024×1536 RGBA，腰部以上，面向畫面左。依已認可 `endless_war_sheet01_weiyan_v3_textless.png`，檢查髮型、耳罩、象牙白與橘服、斜肩帶、肩包與青銅扣。第二輪修正笑、生氣、悲傷外緣透明殘影；四張以 alpha 128 為界的外框端點差異不超過 2 px，同框比對肩線與主配件。臉以外局部筆線和色階仍有細微差異；切換實機、與對話框疊合及總監審核未執行，不能視為已接入。AR-042 的其餘角色立繪與 24 張過場未完成。

[四表情 SHA-256 校驗表](../../03_endless_war/assets/records/endless_war_ar042_weiyan_portraits_v1_sha256.csv)。

### 2026-12-11｜四名角色四表情與序章、第一區過場

- 對話立繪：沈霆、白芷、月璃向畫面左，海瀾向畫面右；各平常／笑／生氣／悲傷，共 16 張原生 1024×1536 RGBA。沿用原角色定稿。已檢查肩線、服裝與配件、角落與裁切；各組的 alpha 128 外框端點最多差 5 px（不是逐像素完全一致），待實機驗證交換是否顯得跳動。未動已交的衛焰。
- CG01 序章都市、CG02 小隊初次出擊、CG03 朱厭在反應爐街區甦醒。均原生 941×1672 RGB，未插值為 1080×1920。構圖比對頂部 1/6 與下方 1/4：人物臉與獸核不落在主介面覆蓋區；CG02 司鏡位置下移；CG03 修正為丹紅獸核、鏽綠金屬，保留白首赤足。目視無文字、水印、血腥內容。實際手機 HUD／字幕疊圖仍待接入。
- [尺寸、表情、方向與 SHA-256 清單](../../03_endless_war/assets/records/endless_war_ar042_portraits_cg_v1_sha256.csv)。本輪不含其餘角色、CG04～24、語音、動態或引擎整合。
