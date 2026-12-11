# AR-047 無盡之戰：遊戲配樂封面（Suno 上傳用）

- 狀態：待製作
- 發單部門：中央
- 需求對象：GPT
- 付費：無
- 對應：[AR-045 Suno 配樂](2026-12-11_endless-war_suno-music.md)。每首曲子一張封面，使用者上傳 Suno 時使用。
- 使用者原話：「也要規劃每一首的音樂封面 再發出給美術部」。

## 共同規格
- 尺寸：2048×2048 正方形。交原生尺寸，不放大；交付紀錄附 SHA-256。
- 畫法：照 [VISUAL_DIRECTION.md](../../03_endless_war/VISUAL_DIRECTION.md)，少年漫畫動畫風。人物照已定案的 v3 設定圖。
- **整套要是同一個系列**：
  - 同一種構圖語言：主體置中偏下，上方留出天空或留白。
  - 同一種青銅邊角飾：細的雲雷紋角花，四角一致。
  - 依分類換主色：
    - 系統類：火橘加象牙白；
    - 各區：該區的主色；
    - 首領：該首領的主色加預警紅點綴；
    - 劇情：低彩度；
    - 隱藏章：丹紅加青銅金。
- **圖上不放字**：曲名由 Suno 顯示。片頭 `op` 留出 logo 的位置，但不放 logo。
- 劇透限制：司鏡＝帝江不得出現。b6-dijiang 只畫帝江本身。
- 縮到 200×200 時主體仍要認得出來。
- 交付路徑：`03_endless_war/assets/source/pic/reference/music-covers/`。
- 檔名的編號 = 39 + 專輯曲序（cover40 是第 1 首 OP），封面和專輯曲目一一對應。
- 製作順序照 AR-045 的批次：第一批是切片要用的 12 首（title、base、briefing、z1-explore、z1-combat、b0-miniboss、elite、b1-zhuyan、boss-intro、win、lose、rest）。

> **不用畫的 3 張**：z6-explore、s-reveal、b6-dijiang 改用新作原曲，沿用已交的封面：
> - cover33 青铜之钟；
> - cover34 實惟帝江也；
> - cover35 逆神之意（小修中）。
>
> 下表這 3 張不用畫，實際共 32 張。

## 封面清單（照 AR-045 的專輯曲序，共 35 曲，要畫 32 張）

| 曲序 | 檔名 | 曲目 ID | 段落 | 畫面 |
|---|---|---|---|---|
| 01 | `endless_war_cover40_op.png` | op | 開場 | 片頭：全員主視覺，衛焰在前，巨獸群在後，logo 留白 |
| 02 | `endless_war_cover41_title.png` | title | 標題與據點 | 標題主題：衛焰背對鏡頭站在廢墟高架上，身後畢方火翼展開，遠方反應爐塔的青光 |
| 03 | `endless_war_cover42_base.png` | base | 標題與據點 | 據點：破曉小隊在臨時據點屋頂休息，夜色、零星燈火，溫暖的一刻 |
| 04 | `endless_war_cover43_map.png` | map | 標題與據點 | 世界地圖：五區和崑崙在羅盤式的青銅地圖上發光，小隊剪影站在地圖邊緣 |
| 05 | `endless_war_cover44_briefing.png` | briefing | 標題與據點 | 簡報：昏暗作戰室，白崇的全息投影，三人的側臉，緊張 |
| 06 | `endless_war_cover45_z1-explore.png` | z1-explore | 第一區 1-1 末世都市 | 第一區探索：末世都市，崩塌高樓之間仍亮著的霓虹，反應爐青光 |
| 07 | `endless_war_cover46_z1-combat.png` | z1-combat | 第一區 1-1 末世都市 | 第一區戰鬥：衛焰在斷高架上對異化兵出拳，衝擊格 |
| 08 | `endless_war_cover47_rest.png` | rest | 第一區 1-1 末世都市 | 休息站：祝福精靈的光羽落在破碎的神龕前，安靜 |
| 09 | `endless_war_cover48_boss-intro.png` | boss-intro | 第一區 1-1 末世都市 | 首領登場：巨大的獸眼在黑暗中睜開，鑼與裂痕 |
| 10 | `endless_war_cover49_b0-miniboss.png` | b0-miniboss | 第一區 1-1 末世都市 | 1-1 小型巨獸：車站大廳裡被異化藤包住的巢核和小型巨獸 |
| 11 | `endless_war_cover50_win.png` | win | 第一區 1-1 末世都市 | 勝利：衛焰火拳高舉，速度線，熱血 |
| 12 | `endless_war_cover51_lose.png` | lose | 第一區 1-1 末世都市 | 失敗：倒下的頭盔和熄滅的耳罩，雨 |
| 13 | `endless_war_cover52_result.png` | result | 第一區 1-1 末世都市 | 結算：三人擊掌，背景是戰後的晨光 |
| 14 | `endless_war_cover53_elite.png` | elite | 第一區 1-2 反應爐街區 | 菁英：獵獸部隊菁英剪影，身後各自的精靈靈相 |
| 15 | `endless_war_cover54_b1-zhuyan.png` | b1-zhuyan | 第一區 1-2 反應爐街區 | 朱厭：白首赤足的巨猿在反應爐中庭咆哮 |
| 16 | `endless_war_cover55_s-humanity.png` | s-humanity | 第一區 1-2 反應爐街區 | 喚醒人性：巨獸身上浮出原本的人影，衛焰伸手 |
| 17 | `endless_war_cover56_z2-explore.png` | z2-explore | 第二區 沉沒港區、深海神殿 | 第二區探索：沉沒港區，水下神殿的青銅門，光柱 |
| 18 | `endless_war_cover57_z2-combat.png` | z2-combat | 第二區 沉沒港區、深海神殿 | 第二區戰鬥：海瀾在浪頭上揮水刃，相柳的影子 |
| 19 | `endless_war_cover58_s-bond.png` | s-bond | 第二區 沉沒港區、深海神殿 | 羈絆：小隊在屋頂看日出，背影 |
| 20 | `endless_war_cover59_b2-xiangliu.png` | b2-xiangliu | 第二區 沉沒港區、深海神殿 | 相柳：九首人面的蛇在深海神殿盤繞 |
| 21 | `endless_war_cover60_z3-explore.png` | z3-explore | 第三區 雷暴浮城、雷神塔 | 第三區探索：雷暴中的浮空城，連續箱梁軌道 |
| 22 | `endless_war_cover61_z3-combat.png` | z3-combat | 第三區 雷暴浮城、雷神塔 | 第三區戰鬥：沈霆藍白雷槍突刺，閃電滿天 |
| 23 | `endless_war_cover62_b3-kui.png` | b3-kui | 第三區 雷暴浮城、雷神塔 | 夔：一足雷獸，眼神裡還認得衛焰（悲壯） |
| 24 | `endless_war_cover63_z4-explore.png` | z4-explore | 第四區 荒原礦場、地心熔爐 | 第四區探索：荒原礦場，地心熔爐的紅光從裂縫透出 |
| 25 | `endless_war_cover64_z4-combat.png` | z4-combat | 第四區 荒原礦場、地心熔爐 | 第四區戰鬥：石破外骨骼重拳砸地，熔岩飛濺 |
| 26 | `endless_war_cover65_b4-paoxiao.png` | b4-paoxiao | 第四區 荒原礦場、地心熔爐 | 狍鴞：人面羊身、腋下有眼的饕餮，在熔爐張口 |
| 27 | `endless_war_cover66_z5-explore.png` | z5-explore | 第五區 崑崙核心、天地之間 | 第五區探索：崑崙核心，晝夜分割的天空，懸浮的山 |
| 28 | `endless_war_cover67_z5-combat.png` | z5-combat | 第五區 崑崙核心、天地之間 | 第五區戰鬥：六人小隊同框衝鋒，最終決戰的氣勢 |
| 29 | `endless_war_cover68_s-sacrifice.png` | s-sacrifice | 第五區 崑崙核心、天地之間 | 白崇的犧牲：白崇背影走進光裡，白芷伸手 |
| 30 | `endless_war_cover69_b5-zhulong.png` | b5-zhulong | 第五區 崑崙核心、天地之間 | 燭龍：人面蛇身的燭龍，一半白晝一半黑夜 |
| 31 | `endless_war_cover70_z6-explore.png` | z6-explore | 隱藏章 鏡淵 | 隱藏章探索：鏡淵，倒映的城市，巨大的青銅之鐘（不用畫，沿用原封面） |
| 32 | `endless_war_cover71_s-reveal.png` | s-reveal | 隱藏章 鏡淵 | 真相揭露：碎裂的鏡子映出不同的臉（不用畫，沿用原封面） |
| 33 | `endless_war_cover72_z6-combat.png` | z6-combat | 隱藏章 鏡淵 | 隱藏章戰鬥：衛焰和鏡中的自己對打，鏡面碎裂 |
| 34 | `endless_war_cover73_b6-dijiang.png` | b6-dijiang | 隱藏章 鏡淵 | 帝江：照 cover34 的丹火混沌囊體、四翼六足、青銅編鐘（隱藏章，可以劇透，因為只在破關後出現）（不用畫，沿用原封面） |
| 35 | `endless_war_cover74_ed.png` | ed | 結局 | 片尾：戰後的城市重建，小隊和喚醒的巨獸們並肩 |

## 檢查方式（Claude 收檔後執行）
- 規格檢查，並排確認系列一致。
- 遊戲總監審核，再請使用者驗收。

## 交付紀錄
（GPT 填寫）

### 2026-12-11｜32 張配樂封面整批送審

依專輯曲序製作 cover40–74 中的 32 張新稿。cover70（z6-explore）、cover71（s-reveal）和 cover73（b6-dijiang）不新畫，仍沿用需求單指定的原曲封面。12 首切片優先曲也包含在本次整批。

- 原生 **1254×1254 RGB**，均為原生正方形，不裁切、不放大；未達 2048×2048 的目標尺寸。四角統一疊同款青銅雲雷紋；原圖無文字、曲名交 Suno 顯示，OP 沒有烙入標誌。
- 每張以 200×200 並排自檢。標題、據點和勝負封面的主體有區別；各區色調主要以末世青橙、港區水青、雷區藍紫、礦區熔橘、崑崙金青分組。鏡淵封面不展示院長身分。
- **請總監優先看**：cover45 的人物搶過探索場景；cover49 的獵獸人影比巢核／小巨獸突出；cover56、66 的人群與探索場景主次；cover54 朱厭核心與 cover65 狍鴞腋下眼的造型清晰度；cover57 相柳影子是否足夠可辨。這些列為待審，照要求不在審稿前各自改方向。
- [對應曲序、尺寸與 SHA-256](../../03_endless_war/assets/records/endless_war_ar047_all32_covers_sha256.csv)。**狀態：初稿整批待總監審**，未上傳 Suno，未生成、換用或發布任何音樂，也未重做既有封面。

## 總監審核（2026-12-11）與修改單
結果：通過 23、小修 7、退回 1（使用者 2026-12-11 同意照總監意見修改）。尺寸 1254×1254 由中央接受（Suno 封面用途足夠），不必重出 2048。
1. cover48_boss-intro **退回重畫**：不得畫人面九首蛇（那是第二區相柳，與 cover59 重複且劇透）。改為巨大獸眼睜開、青銅鑼與裂痕，主色第一區橘青＋預警紅。
2. cover45_z1-explore：人物縮成中景或剪影，以末世都市、霓虹與反應爐青光為主體。
3. cover49_b0-miniboss：放大被異化藤包住的巢核與小型巨獸，縮小或移除獵獸人影。
4. cover56_z2-explore、cover66_z5-explore：古裝神系六人群像改為破曉小隊或剪影，場景為主體；兩張人物不可重複。神系角色不得提前出現在探索封面。
5. cover57_z2-combat：浪下畫出清楚的九首蛇影，縮到 200px 仍可辨識。
6. cover74_ed：小隊身旁加入被喚醒的朱厭、夔等巨獸並肩。
7. 整批四角：細金 L 形框改為有雲雷紋樣的青銅角花（可統一後製疊加，不重畫插圖）。
修改後重附 SHA-256 清單。
