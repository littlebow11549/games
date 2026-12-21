# 《星之旅途》第四季帳號與獎勵交接

| 工單 | 主責 | 本版交付 |
| --- | --- | --- |
| 29d 跨裝置帳號 | 帳號服務、遊戲程式與介面；獨立 QA 複核 | 手機首次註冊取得永久遊玩編號。原裝置在驛站取五分鐘有效的一次性配對碼，新裝置用原編號和配對碼接手雲存檔。兩台裝置各自持有登入憑證，後接手者可以寫入。 |
| 29e 全服重置與首十名額 | 帳號服務與中央發行 | 新季須重新登記。資料庫按成功註冊順序核給前十個不同帳號各 1,000,000 星石。其後開局為 0。相同帳號重送、重新登入與換機均不會多領。 |

## 驗收與資產

- 手機尺寸的瀏覽器流程使用兩個隔離的 Chromium 設定檔、本機 Worker 與暫存 SQLite。A 裝置領每日獎、花 160 星石、換隊形並推過第一小關；B 配對後取得相同編號、999,840 星石、隊伍、進度與已領日獎。重整仍是 999,840。測試程式在 `04_idle_party/tools/r4-account-e2e.py` 與 `r4-test-worker.mjs`。
- 帳號 Worker 位於 Sites 的「星之旅途｜裝置登記服務」獨立來源。22 項自動測試包含舊憑證退役、雙機配對、寫入權、重送與並行名額。舊 GM 存取資料與既有記憶封存到期日沿用原紀錄。
- 玩家端程式位於 `04_idle_party/js/device-registration.js`、`r4-station.js`、`cloud-save.js`、`session.js`；使用既有驛站與登記視覺。GM 的 R4 星石派發使用獨立的 `ops/grants-r4.json` 信箱。
- 發行次序為帳號服務 V7（預備、未開季）、前端 R4、帳號服務 V8（執行一次性重置並開季）。正式查驗只讀取季況與入口，不消耗玩家名額。[遊戲入口](https://littlebow11549.github.io/games/04_idle_party/) · [公開季況](https://star-journey-device-registry.inwarddrive32.chatgpt.site/player/v1/season)

## 貼到新對話

請接手 games 的第四款遊戲《星之旅途》。先讀 AGENTS.md、docs/HANDOFF.md、本交接與工單總表。29d 是跨裝置登入，29e 是全服重置與首十個帳號各 100 萬星石。正式分支為 claude/fervent-ride-4h0vjm，工作分支為 codex/star-journey-account-season。先唯讀核對正式版與 /player/v1/season，保留既有玩家的帳號、已領順位與進度；測試請在隔離資料庫進行。其他需求沿用原工單與排程。
