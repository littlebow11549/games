# 勇氣超人發光特效樣本（2026-12-25）

狀態：**樣本，待使用者確認**。正式預設沒有改，網址加 `?fx=new` 才看得到。對應 AR-074 代表樣第 2 項的 Claude 部分（勇氣衝拳、超勇氣波）。

| 檔案（`02_brave_guy/js/glow/`） | 用途 |
|---|---|
| `glow-fx.js` | 發光引擎，與無盡之戰 `ink-fx.js` 同源，多了 `courage`、`ki` 色盤與直立面向 `WALL` |
| `courage-beam.js` | 立體光束：芯、流絲外鞘、螺旋細絲、地面氣流 |
| `courage-arts.js` | 兩招的編排、`glowOn()` 開關 |

- 傷害、範圍、時間都沒改，只換畫法。接點在 `main.js` 的 `startSkill`、`skill1`、`ult`、`enemyImpact`。
- 減少動態：不壓暗、不閃；光束靜止顯示，落點只留一圈範圍光。
- 測試：`node --test tools/courage-glow.test.mjs`。

通過後：改成預設，再依序做氣功彈、氣功震地、普攻與變身，之後是小天使、惡夢超人。GPT 的 `fx_courage_fist`、`fx_courage_beam` 貼圖到貨後可疊在拳壓與光束表面。

未驗證：實體手機幀率與發熱。

## 第二版（版本鍵 20261225ez，仍為 `?fx=new` 樣本）
- 打擊改用巨靈戰橘紅爆擊貼圖（`brave_guy_fx02_glow_hits_6x5.webp`，`tools/build-glow-hits.py` 可重建）。
- 所有共用光效改加色：`js/glow/glow-dress.js` 覆寫 `Fx` 的斬擊、環、波、光柱、軌跡、命中；`js/glow/blend.js` 處理其餘透明光效。地面預警維持原混合。
- 級距集中在 `courage-arts.js` 的 `TIERS`（畫面）與 `impact-feel.js` 的 `LEVELS`（震動、頂動、拉近、邊緣閃光、手機震動），由普攻到大招遞增，有單元測試把關。
- 閃光限每秒最多 3 次；減少動態時震動、速度線、閃光、粒子全部關閉。
- 只改畫面與命中頓格長度（衝拳 .075、氣功彈 .1、震地 .13、大招 .2 秒），傷害與範圍不變。
- 未驗證：實體手機幀率、發燙、手機震動；iPhone 瀏覽器不支援網頁震動。
