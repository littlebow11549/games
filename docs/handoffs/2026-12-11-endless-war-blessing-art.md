# 《無盡之戰》AR-040 精靈祝福

八張卡面與八款圖示已交付待驗收，對應遊戲資料中的 `bless01～08` 與設定圖 `spirit19～26`。圖示與卡面共用編號，依序是鹿蜀、夫諸、精衛、耳鼠、乘黃、當康、鯥與鸞鳥。[遊戲資料](../../03_endless_war/data/combat/blessings.json) · [檔案及 SHA-256](../../03_endless_war/assets/records/ar040_blessing_review/manifest.csv)

卡面為 600×840 無字透明 PNG。三種稀有度沿用已交的獨立卡框，設計上可疊在同一隻精靈卡面上。圖示母檔為 256×256，介面版為 88×88，以 44 CSS px 顯示。[交付目錄](../../03_endless_war/assets/source/pic/ui/ar040_v2/) · [原生插圖 ZIP](../../03_endless_war/assets/source/pic/ui/ar040_v2/endless_war_ui_blessing_illustrations_native.zip) · [各張製作參照](../../03_endless_war/assets/records/ar040_blessing_review/art-direction.json)

總覽逐隻並排卡面與實際尺寸圖示。390×844 示意取自現行祝福面板截圖，選用截圖裡的鹿蜀、當康與鸞鳥，保留各選項說明與第三列互動文字。兩圖記錄美術交件時的靜態試排。[八款總覽](https://raw.githubusercontent.com/littlebow11549/games/403d4814adc3b07923b53ca62f2493ad450641ac/03_endless_war/assets/records/ar040_blessing_review/blessing-overview.png) · [手機三選一示意](../../03_endless_war/assets/records/ar040_blessing_review/blessing-390x844.png)

## 公開遊戲接入核對

工程已在 [389a1d0](https://github.com/littlebow11549/games/commit/389a1d0) 接入八張 400 × 560 WebP 卡面、八個 88 × 88 PNG 圖示及三種稀有度卡框。從 1-1 站前廣場清場後出現「精靈祝福　三選一」，點卡即可取得祝福並返回戰鬥。[中央車站](https://littlebow11549.github.io/games/03_endless_war/?dev=all&stage=1-1)

已用公開版 Chromium 手機模擬檢查八隻精靈。第一組用站前廣場原有的清場回呼，其餘以指定精靈池觸發相同選卡流程。逐一確認卡面與圖示載入、點選後寫入關卡及角色祝福紀錄，遊戲恢復計時。直式顯示三列，橫式顯示三欄。[390 × 844 直式截圖](../../03_endless_war/assets/records/ar040_blessing_review/blessing-game-portrait.png) · [844 × 390 橫式截圖](../../03_endless_war/assets/records/ar040_blessing_review/blessing-game-landscape.png)
