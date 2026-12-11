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
- 製作順序照 AR-045 的批次：第一批是切片要用的 12 首（title、base、briefing、z1-explore、z1-combat、b0-miniboss、elite、b1-zhuyan、boss-intro、win、lose、rest）。

> **不用畫的 3 張**：z6-explore、s-reveal、b6-dijiang 改用新作原曲，沿用已交的封面：
> - cover33 青铜之钟；
> - cover34 實惟帝江也；
> - cover35 逆神之意（小修中）。
>
> 下表這 3 張不用畫，實際共 32 張。

## 封面清單（共 35 張）
| 檔名 | 曲目 ID | 畫面 |
|---|---|---|
| `endless_war_cover40_title.png` | title | 標題主題：衛焰背對鏡頭站在廢墟高架上，身後畢方火翼展開，遠方反應爐塔的青光 |
| `endless_war_cover41_base.png` | base | 據點：破曉小隊在臨時據點屋頂休息，夜色、零星燈火，溫暖的一刻 |
| `endless_war_cover42_map.png` | map | 世界地圖：五區和崑崙在羅盤式的青銅地圖上發光，小隊剪影站在地圖邊緣 |
| `endless_war_cover43_briefing.png` | briefing | 簡報：昏暗作戰室，白崇的全息投影，三人的側臉，緊張 |
| `endless_war_cover44_rest.png` | rest | 休息站：祝福精靈的光羽落在破碎的神龕前，安靜 |
| `endless_war_cover45_result.png` | result | 結算：三人擊掌，背景是戰後的晨光 |
| `endless_war_cover46_win.png` | win | 勝利：衛焰火拳高舉，速度線，熱血 |
| `endless_war_cover47_lose.png` | lose | 失敗：倒下的頭盔和熄滅的耳罩，雨 |
| `endless_war_cover48_z1-explore.png` | z1-explore | 第一區探索：末世都市，崩塌高樓之間仍亮著的霓虹，反應爐青光 |
| `endless_war_cover49_z1-combat.png` | z1-combat | 第一區戰鬥：衛焰在斷高架上對異化兵出拳，衝擊格 |
| `endless_war_cover50_z2-explore.png` | z2-explore | 第二區探索：沉沒港區，水下神殿的青銅門，光柱 |
| `endless_war_cover51_z2-combat.png` | z2-combat | 第二區戰鬥：海瀾在浪頭上揮水刃，相柳的影子 |
| `endless_war_cover52_z3-explore.png` | z3-explore | 第三區探索：雷暴中的浮空城，連續箱梁軌道 |
| `endless_war_cover53_z3-combat.png` | z3-combat | 第三區戰鬥：沈霆藍白雷槍突刺，閃電滿天 |
| `endless_war_cover54_z4-explore.png` | z4-explore | 第四區探索：荒原礦場，地心熔爐的紅光從裂縫透出 |
| `endless_war_cover55_z4-combat.png` | z4-combat | 第四區戰鬥：石破外骨骼重拳砸地，熔岩飛濺 |
| `endless_war_cover56_z5-explore.png` | z5-explore | 第五區探索：崑崙核心，晝夜分割的天空，懸浮的山 |
| `endless_war_cover57_z5-combat.png` | z5-combat | 第五區戰鬥：六人小隊同框衝鋒，最終決戰的氣勢 |
| `endless_war_cover58_z6-explore.png` | z6-explore | 隱藏章探索：鏡淵，倒映的城市，巨大的青銅之鐘（不用畫，沿用原封面） |
| `endless_war_cover59_z6-combat.png` | z6-combat | 隱藏章戰鬥：衛焰和鏡中的自己對打，鏡面碎裂 |
| `endless_war_cover60_elite.png` | elite | 菁英：獵獸部隊菁英剪影，身後各自的精靈靈相 |
| `endless_war_cover61_b0-miniboss.png` | b0-miniboss | 1-1 小型巨獸：車站大廳裡被異化藤包住的巢核和小型巨獸 |
| `endless_war_cover62_b1-zhuyan.png` | b1-zhuyan | 朱厭：白首赤足的巨猿在反應爐中庭咆哮 |
| `endless_war_cover63_b2-xiangliu.png` | b2-xiangliu | 相柳：九首人面的蛇在深海神殿盤繞 |
| `endless_war_cover64_b3-kui.png` | b3-kui | 夔：一足雷獸，眼神裡還認得衛焰（悲壯） |
| `endless_war_cover65_b4-paoxiao.png` | b4-paoxiao | 狍鴞：人面羊身、腋下有眼的饕餮，在熔爐張口 |
| `endless_war_cover66_b5-zhulong.png` | b5-zhulong | 燭龍：人面蛇身的燭龍，一半白晝一半黑夜 |
| `endless_war_cover67_b6-dijiang.png` | b6-dijiang | 帝江：照 cover34 的丹火混沌囊體、四翼六足、青銅編鐘（隱藏章，可以劇透，因為只在破關後出現）（不用畫，沿用原封面） |
| `endless_war_cover68_boss-intro.png` | boss-intro | 首領登場：巨大的獸眼在黑暗中睜開，鑼與裂痕 |
| `endless_war_cover69_s-humanity.png` | s-humanity | 喚醒人性：巨獸身上浮出原本的人影，衛焰伸手 |
| `endless_war_cover70_s-reveal.png` | s-reveal | 真相揭露：碎裂的鏡子映出不同的臉（不用畫，沿用原封面） |
| `endless_war_cover71_s-bond.png` | s-bond | 羈絆：小隊在屋頂看日出，背影 |
| `endless_war_cover72_s-sacrifice.png` | s-sacrifice | 白崇的犧牲：白崇背影走進光裡，白芷伸手 |
| `endless_war_cover73_op.png` | op | 片頭：全員主視覺，衛焰在前，巨獸群在後，logo 留白 |
| `endless_war_cover74_ed.png` | ed | 片尾：戰後的城市重建，小隊和喚醒的巨獸們並肩 |

## 檢查方式（Claude 收檔後執行）
- 規格檢查，並排確認系列一致。
- 遊戲總監審核，再請使用者驗收。

## 交付紀錄
（GPT 填寫）
