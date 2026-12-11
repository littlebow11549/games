# AR-051 C 敵方攻擊特效

本線接手 C 段。四組無字動畫已接到中央車站的遊戲內審稿入口，美術驗收待定。用手機直握開啟，三種敵人會在首次進場時出現並自行發動招式。閃開吐息可以看到地面殘留。玩家可照常移動、攻擊、暫停。[戰鬥審稿入口](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1&enemyFx=review) · [四組預覽](../../03_endless_war/assets/records/ar051_enemy_fx/overview.png)

| 敵人／用途 | 圖集 | 格位與播放 |
|---|---|---|
| 腐蝕吐息 enemy02_spit | spit，8 格 | 鏽綠彈頭與丹紅尾焰，16 格／秒循環。彈頭隨飛行方向轉動。 |
| 吐息落地 | spit_pool，8 格 | 碰地形或飛到射程末端時出現，地表循環後淡出。命中與持續傷害沿用原招式資料。 |
| 士兵點射 enemy07_burst | tracer，16 格 | 0–7 為飛行彈道，8–15 為起點火光。每次實際出彈觸發一個槍口。 |
| 爆核獸 enemy04_burst、enemy04_deathburst | selfdestruct，12 格 | 0–3 隨實際蓄力時間播放，打斷時清除。4–11 為爆開、碎片與殘火。範圍由招式半徑決定。 |

每格 256 × 256，透明 PNG，每列四格，由左至右、由上至下。遊戲在審稿模式按需載入四張無損 WebP，合計 1,582,834 bytes。腐蝕池的繪製順序低於地面預警。選擇「減少動態」可減少圖格切換。載入失敗時沿用原本的攻擊表現，再次進關可重試。[尺寸、來源與遊戲檔案及 SHA-256](../../03_endless_war/assets/records/ar051_enemy_fx/manifest.json)

原生透明關鍵格由 ImageGen 生成，方形四列四欄，依序為吐息、腐蝕池、金色點射與爆核。原檔 1254 × 1254，採少年漫畫的硬邊與異化丹紅／鏽綠。打包工具對關鍵格補間、分離並縮放槍口、安排爆炸節拍。重建需 Node 與 sharp。[原生關鍵格](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar051_enemy_fx/keyframes.png) · [圖集打包工具](../../03_endless_war/tools/art/pack-enemy-fx.cjs)

四張來源圖與實際載入檔的透明度及全部可見像素一致，44 格逐格核對。Chromium 手機模擬以直式 390 × 844 觀察三種敵人自然出招，另以受控落點驗證腐蝕池、暫停、橫式 844 × 390 與清場。自動測試涵蓋中斷、吸收、命中次數、我方投射物與單圖缺失。普通模式維持原招式外觀，美術通過後可改用同一組播放接點。
