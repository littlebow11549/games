# AR-038｜載入畫面

沿用已定案繁中 Logo。直式原生插畫另存，展示真實資源就緒進度、錯誤與重試；設定冊收錄實際畫面。

## 交付與複驗

預覽入口為 `03_endless_war/proto/?ui=field`，可加 `&dev=all` 進入既有戰鬥評測模式。兩單均沿用置中繁中金字畢方主標。

新繪原畫以衛焰與畢方作為焦點，保留上方天空供置中主標。執行期採 WebP。六張圖解碼完畢、圖示資源回應成功、戰鬥程式就緒共八項，各佔八分之一。失敗畫面提供重新載入。

- [endless_war_loading01_weiyan.png](../../03_endless_war/assets/source/pic/branding/endless_war_loading01_weiyan.png)，941 × 1672。
- [endless_war_ui04_loading.png](../../03_endless_war/assets/source/pic/ui/endless_war_ui04_loading.png)，780 × 1688。

瀏覽器模擬直橫式與觸控。真機手感、正式 3D 美術與使用者驗收待後續。

[兩單合併交付包（含可玩程式與原圖）](../../03_endless_war/artbook/downloads/field-interface-loading.zip) · [108 頁設定冊手機版](../../03_endless_war/artbook/downloads/artbook-mobile.pdf)

## 原版讀取畫面核對

使用者確認出擊選關圖為遊戲的視覺基準，並指出 AR-044 綠色管狀進度條的風格不符。讀取畫面另以此前指定的第二張圖為準。上方置中金色標誌，衛焰與畢方保留在主畫面，底部漸暗承接白字區域名、右側百分比與平直細金線。[讀取定案原圖](../../03_endless_war/assets/source/pic/reference/loading-approved/02-loading-screen-approved-reference.png) · [遊戲原版 390×844 截圖](../../03_endless_war/assets/records/ar038_loading_review/loading-390x844.png)

以遊戲版本 `20261211j1` 從一般入口按「開始行動」，經劇情進入讀取，再到 1-1 出擊簡報。截圖取自實際 88% 畫面。正式入口由程式以 6 CSS px、#F4D486 畫出進度填色，主標相對畫寬比定案圖大。正式入口的百分比按 0、18、88、100 四個節點更新；上段的八項資源計數與失敗重試屬於原型入口。這次檢閱保留原版遊戲畫面。

### 正式入口接入

已對回定案標誌比例，正式入口改用背景、標誌與關卡簡報就緒度推進細金線，並提供載入失敗重試。上段四個固定百分比為調整前的版本紀錄。[實際畫面、兩關驗證與規格](../handoffs/2026-12-11-endless-war-loading-runtime.md)
