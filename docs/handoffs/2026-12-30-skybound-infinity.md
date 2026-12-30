# 天際行者 SR-20.1、20.4 與 19.5 先行版

[遊戲中心](https://littlebow11549.github.io/games/?game=skybound-riders&lang=zh-Hant&v=r54-infinity) · [直接進入](https://littlebow11549.github.io/games/05_skybound_riders/?map=streets&from=game-center&v=r54-infinity&lang=zh-Hant) · [工作清單](../../05_skybound_riders/PLAN.md) · [上一版](2026-12-30-skybound-world.md)

2026-12-30，0.5.4.1。[4663516](https://github.com/littlebow11549/games/commit/4663516) 已發布，[Pages 52763210569](https://github.com/littlebow11549/games/actions/runs/52763210569) 成功。公開站逐一回讀 245／245 個檔案符合提交雜湊，含 15 個 GLB 和 27 張地圖。由三語遊戲中心兩個入口驗證後，從主視覺進入正式頁，無開發參數。按住衝刺顯示 ∞ 與 1,098 km/h，關閉後能量降至 89%，當局結算仍標為密技飛行。後續見 [0.5.5](2026-12-30-skybound-flight.md)。遊戲中心圖和遊戲內插畫完全沿用。沒有花費生成點數。

- SR-20.1 在遊戲主畫面長按標誌或空白處、暫停卡空白處、飛行時天空，單指按住五秒。倒數出現後仍要等確認視窗，選「開啟密技」。衝刺顯示 ∞，按住持續，放開停推，維持原角色速度上限、煞車、碰撞、技能冷卻和拾取。再長按五秒關閉，不換頁時沿用。重新載入重設。暫停卡可安全操作。以《勇氣超人》目前 secret-toggle.js 的單指、五秒、16 px 移動容差、取消和確認規則為準。使用後當局顯示「密技飛行」，分數結算、徽章照常，這局不進一般排行榜，途中關閉仍不寫入排名。
- SR-20.4 拾取沿飛行線段量距，一般 25 m、磁鐵 72 m、念力 200 m，含相切。新增 15～25 m 部分查地形及障礙，原本 15 m 內、磁鐵和念力沿用舊有規則。修正 72 m 斜切剛好相等時的浮點漏判。
- SR-19.5、19.6 手機主入口改善不整除的刷新率、從 30 Hz 恢復 60／120 Hz 時的過度繪製、多指和離開頁面。支援原生 gzip 的瀏覽器不載入備援。欠缺解壓 API 時才啟動同站 worker，載入 vendor/fflate/ 內的 0.8.4 MIT 解壓程式，對應上限、長度與校驗，取消時立即終止。保留四城資料。iPhone Safari 沒有 navigator.vibrate，仍走撞擊畫面、聲效與碰撞減速。
- 驗證使用 tests/boost-secret.mjs、boost-hold.cjs、pickups.mjs、physics.mjs、abilities.mjs、contacts.mjs、formations.mjs、presentation.mjs、pacing.mjs、pacing-flight.mjs、refresh-change.mjs、survey-gzip.mjs、survey-browser.cjs、hub.cjs。主開發 100 組飛行規則及 660 組拾取，獨立 game-qa 1,080 組距離相切和外側 1 mm，正常操作 27,000 步與 c7e40ef 一致、80 次排行及五角任務。WebKit 三語四尺寸與 Chromium 高像素密度測試，劍仙和裝甲實際渲染，持續施力 11 模擬秒後能量 100。沒有連接 iPhone 真機，這些測試不判斷整機幀率、熱降頻或震動。
- SR-19 場景、效能持續測試，SR-20.2、20.3、20.5 雙技能、空中事件、五人持續衝刺姿勢尚在下一批。LIB-01 於本輪整合收件，與這一版的路徑分開保留。依 AGENTS、game-library/README、最新交接及第 22 條完成任務入口、角色前查與工具決定。中央、game-engineering、game-combat、game-ui、game-qa 名單與技能見 PLAN。

## 貼到新對話

請接手 littlebow11549/games《天際行者》主開發。先 fetch 預設分支 claude/fervent-ride-4h0vjm，勿強推。讀共用技能與 LIB-01、AGENTS.md、game-library/README.md、docs/HANDOFF.md 及最新交接。0.5.4.1 長按五秒開關無限衝刺與 25 公尺拾取已通過本機雙引擎和獨立 QA。核對公開站及後續 SR-19／20 最新進度，保留原插畫，優先驗 iPhone Safari 直式、轉向、雙招、事件、衝刺動作與長時穩定度。全部新範例、影片和技能要歸檔並同步 GitHub。
