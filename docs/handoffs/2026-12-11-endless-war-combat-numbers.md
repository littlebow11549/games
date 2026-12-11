# AR-051 F 戰鬥數字與巨獸決戰轉向提示

兩件已接入遊戲內審稿，待美術驗收。

| 位置 | 怎麼看 |
|---|---|
| [1-1 中央車站](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&combatUi=numbers) | 進站前廣場自動普攻附近敵人，可繼續走位、出招、切換角色。暴擊帶語系字樣，我方受傷帶紅色減號，出場角色實際回血時出現綠色加號。 |
| [巨獸決戰](https://littlebow11549.github.io/games/03_endless_war/?dev=all&combatUi=rotate) | 手機直拿可看轉向圖。轉橫後繼續戰鬥，再轉回直式會再次暫停。 |

![戰鬥數字與轉向提示](../../03_endless_war/assets/records/ar051_combat_ui/overview.png)

## 素材與接法

- [數字 PNG](../../03_endless_war/assets/source/pic/ui/endless_war_ui_dmgnum_atlas_v1.png) 為 704 × 400。每格 64 × 80，前四列各有 0 至 9，依序用於命中、暴擊、治療與我方受傷。末欄另放正負號。第五列的「暴擊」「CRIT」「会心」各佔兩格。遊戲平常顯示高 24 px，暴擊 31 px。數字用原創向量路徑，三語暴擊字樣取自 Noto Sans CJK Bold。[向量原稿](../../03_endless_war/assets/records/ar051_combat_ui/combat-numbers.svg) · [字型授權](../../03_endless_war/assets/records/ar051_combat_ui/Noto-OFL.txt)
- [無字轉向圖 PNG](../../03_endless_war/assets/source/pic/ui/endless_war_ui_rotate_hint_v1.png) 為 240 × 240，直式提示顯示 120 × 120，提示文字沿用遊戲語系檔。[透明原圖](../../03_endless_war/assets/records/ar051_combat_ui/rotate-native.png)
- 兩張遊戲圖採無損 WebP，圖集缺圖時沿用文字數字，轉向圖缺圖時仍顯示操作提示。[校驗值、尺寸與圖格對照](../../03_endless_war/assets/records/ar051_combat_ui/manifest.json)

## 驗證

以 Chromium 手機模擬 390 × 844 和 844 × 390 測試。一般命中從開場普攻觸發，三語暴擊透過敵人的實際受擊方法指定暴擊，玩家受傷和回血走遊戲事件。短時間多次回血以 0.45 秒合計，只顯示實際補到的整數。已核對滿血、後排、離場、減少動態與橫豎切換；一般遊戲網址不請求這兩張待審的圖片。遊戲測試共 156 項通過。
