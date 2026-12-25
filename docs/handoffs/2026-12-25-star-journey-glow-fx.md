# 星之旅途｜戰鬥發光特效

正式預設；網址加 `?fx=old` 可開回舊特效。只改畫面，戰鬥數值、冷卻、掉落、存檔都沒有動。

## 檔案
- `04_idle_party/js/glow-fx.js`：招式、級距、畫面反饋。`04_idle_party/js/glow-art.js`：發光貼圖，每色只產生一次。
- `js/scene.js`：讀戰鬥事件與站位後呼叫上面兩支；主場景與副本共用。
- `assets/runtime/pic/glow-fx/idle_party_fx_glow_hits_6x5.webp`：橘紅爆擊連續圖，與勇氣超人 `brave_guy_fx02_glow_hits_6x5.webp` 同圖。

## 規則
- 光效全部加色疊加。唯一例外是特效後方的柔暗底，用來避免白天場景把顏色洗白。
- 四級 `TIERS`：普攻、主技能、副技能、大招；壓暗、震動、拉近、速度線、邊緣閃光逐級加大。普攻只有極小震動。
- 依技能 `effect` 決定造型，依角色 `LOOK` 決定主色、副色、碎光形狀。新增角色時補一筆 `LOOK`，沒補會用金色。
- 同屏爆光過多會自動降亮；閃光間隔至少 0.34 秒。
- 致命一擊與勝利同批到達時仍會播完；離開 0.5 秒以上才回來的舊事件不補播。
- 減少動態：沿用舊的簡單線條並改為加色，沒有震動、閃光、速度線、粒子。
- 新模式不畫 `aftercast-fx.js` 的印章與副本的放射星芒，`?fx=old` 仍會畫。

## 驗證
- 36 位角色各 3 招共 108 招，加上「擊殺同時勝利」情境，沒有錯誤。
- 規則測試：hero-skills、model、dungeon-impact、dungeons、monster-roster、formation、recruits、roster-expansion-catalog、roster-expansion-combat 通過。`training-plans` 在改動前就失敗（Node 沒有 indexedDB）。
- 這台機器沒有 Python 版 Playwright，`field-roster`、`frostbear-scene`、`monster-scene`、`expedition-landscape` 四項改用 Node 版執行相同頁面腳本與主要斷言，通過；`expedition-landscape` 的缺圖 404 情境沒有跑。
- 實際進遊戲打贏首領：390 一般、320 減少動態、390 舊特效。
- 未驗證：實體手機幀率、`roster-expansion-ui-test`。
