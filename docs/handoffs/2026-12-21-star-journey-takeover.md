# 星之旅途｜29d-2 與 29d-3 跨裝置遊玩

[前版 R6.4](https://littlebow11549.github.io/games/04_idle_party/?v=20261221-R6.4) 仍使用左上「驛站」→「跨裝置登入」→「在此裝置接手存檔」。此處記錄最初的候選階段。R6.5 已納入本兩項，見[六項發行紀錄](2026-12-21-star-journey-elite.md)。遊戲分支 codex/star-journey-17c-starter-roster，帳號服務 /workspace/scratch/sj-r6-worker 本機提交 cca13ae。

## 行為與實作

- 29d-2，總監 director08_10 指派介面與存檔部／遠征接續，中央承辦。index.html、css/expedition-input.css、js/app.js、entry.js、session.js 在標題或遠征頁按「繼續遠征」就接手並恢復行軍。重整與切換分頁不搶權。保留驛站接手入口。斷線可重試，同瀏覽器分頁另用原有鎖。js/cloud-save.js、r4-account-api.js 離開前嘗試補送存檔，仍以伺服器已確認的最新進度為準。離線尚未上傳的變化不保證能跨機接續。
- 29d-3，總監指派帳號服務與存檔部／裝置上限，中央承辦。帳號服務 drizzle/0011_device_limit.sql 及 migrations/0012_device_limit.sql 為同一變更的兩套編號。按成功加入的順序保留兩台。配對交易內撤銷最早登入者，接手或重整不改順序。舊表無完整時間，轉換時超過兩台者優先保留寫入端及可查的最近配對，再按可用資料決定，無法還原所有歷史先後。accounts-r6.mjs 送回登出狀態並在移交操作中核對成員資格。js/device-registration.js 顯示限制與重配入口。每個瀏覽器資料環境算一台。伺服器即刻拒絕失效登入，原畫面在下次連線核對後更新，前景一般每 8 秒同步。
- 無新增媒體，未調整角色、金額或獎勵。更新模組快取標記 20261221-29d2。正式發版時先發布支援登出提示的前端再套用帳號服務含新遷移的版本。既有 R6 資料庫只增量套用 0011_device_limit，勿重置進度或重新啟用 R6。

## 驗收

採 game-workflow 的隔離帳號流程和 threejs-game-ui-designer 的 ui-patterns。總監功能複核通過。local_check 重跑三裝置與多分頁測試，中央檢查 320×568、390×844 斷行與可點範圍，實拍 /workspace/shared/downloads/星之旅途-29d-2-遠征接手.png。僅 Chromium 模擬，未用實體手機。

- 帳號服務執行 python build.py、node --test *.test.mjs 共 24 項通過，含舊表轉換、配對競爭、失敗回滾與失效登入無法再讀寫、配對、接手、記錄造訪或封存。
- 04_idle_party 執行 node --test tools/r4-{cloud-save,session-wallet}-test.mjs 共 7 項通過。python tools/r4-account-e2e.py /workspace/scratch/sj-r6-worker 原流程及加 --takeover 均通過。A、B、A 順序切換後 C 加入，A 登出。A 重新配對後 B 登出。維持同一帳號及一個贈石名額。python tools/offline-return-test.py 三尺寸確認第二分頁唯讀與離線收益不重發。

## R6.5 發行

更新前端模組快取為 20261221-R6.5。帳號服務版本 13 由 cca13ae 建置。24 項帳號服務測試及隔離的三裝置接手測試均通過。既有資料表未保存所有歷史登入時間，保留順序見上文。未新增角色或改動派發規則。

## 貼到新對話

接手《星之旅途》04_idle_party，先讀 docs/HANDOFF.md 及 2026-12-21-star-journey-elite.md。遊戲分支 codex/star-journey-17c-starter-roster，R6.5 含 29d-2、29d-3 等六項。確認遊戲與帳號服務第 13 版同步。保留帳號及進度，除玩家指定插隊外，累積十項再發。交接附新對話提示詞。
