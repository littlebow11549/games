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
