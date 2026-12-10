# AR-037｜遊戲介面

沿用現有戰鬥迴圈及角色技能。直式選單、隊員血量、目標、冷卻、合力與按鈕框在真實 HUD 接入，收錄直橫向畫面。

## 交付與複驗

預覽入口為 `03_endless_war/proto/?ui=field`，可加 `&dev=all` 進入既有戰鬥評測模式。兩單均沿用置中繁中金字畢方主標。

編成與技能取自既有 HEROES。繁中選單、快捷鍵、生命、技能冷卻、合力量表、切人與暫停沿用戰鬥資料。八個動作圖形收在 [actions.svg](../../03_endless_war/proto/assets/field/actions.svg)，介面樣式與資源就緒流程見 [field.css](../../03_endless_war/proto/css/field.css) 及 [field-ui.js](../../03_endless_war/proto/js/field-ui.js)。本次出擊選單採用既有都市主選單原畫，隊員頭像裁自設定集。

- [endless_war_ui01_dispatch.png](../../03_endless_war/assets/source/pic/ui/endless_war_ui01_dispatch.png)，780 × 1688。
- [endless_war_ui02_hud-portrait.png](../../03_endless_war/assets/source/pic/ui/endless_war_ui02_hud-portrait.png)，780 × 1688。
- [endless_war_ui03_hud-landscape.png](../../03_endless_war/assets/source/pic/ui/endless_war_ui03_hud-landscape.png)，1688 × 780。
- [endless_war_ui05_controls.png](../../03_endless_war/assets/source/pic/ui/endless_war_ui05_controls.png)，780 × 1688。

瀏覽器模擬直橫式與觸控。真機手感、正式 3D 美術與使用者驗收待後續。

[兩單合併交付包（含可玩程式與原圖）](../../03_endless_war/artbook/downloads/field-interface-loading.zip) · [108 頁設定冊手機版](../../03_endless_war/artbook/downloads/artbook-mobile.pdf)
