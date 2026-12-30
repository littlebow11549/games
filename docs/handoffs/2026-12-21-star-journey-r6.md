# 星之旅途 R6

[正式入口](https://littlebow11549.github.io/games/04_idle_party/) · [工作清單](2026-12-15-star-journey-tasks.md) · [帳號服務狀態](https://star-journey-device-registry.inwarddrive32.chatgpt.site/player/v1/season)

玩家要求將已就緒的內容提前發布。對外以版本號 R6 記錄。遊戲識別為 20261221-R6。未來一般更新沿用既有帳號，只有玩家明確指定重置時才切換帳號資料。

| 編號 | 本版交付與驗收 |
|---|---|
| 25-1、25-2 | 十部主線各 50 關，三種難度全通後顯示夢魘，切換進度分開保存。 |
| 25-3、25-4 | 四名彩虹角色 300 級七星滿突、各持一件四象星儀，隔離配置通過四種難度 2,000 場及 21 組副本路線。最後一關出現「已經環繞世界一週」。本期可招募的限定為瑟菲菈與霜垣。 |
| 10a-1、10a-2 | 角色上限 300，角色詳情和養成皆可升一級或一鍵升級。 |
| 34d-1 | 遠征地圖的「世界地圖」按鈕開啟三界。啪普樂顯示當前關卡與玩家通關狀態。時代熱與 Aphason 可看傳聞。遊戲使用與母稿同尺寸、逐像素相同的 1024×1536 WebP，入口在 realm-atlas.js。 |
| 29g | 玩家明確指定全服重置。R6 前十個不同新帳號各 5,000,000 星石，配對共用進度。第十一組起開局零星石。舊配對與帳號失效，GM 信箱按版本歸零，管理員重新登入。原先由玩家要求私密封存的舊快照按原期限到期。 |

開發分支為 codex/star-journey-17c-starter-roster，發行分支為 claude/fervent-ride-4h0vjm。中央使用 Sites 更新同一帳號服務。預備版 V11 關閉舊登記，新前端與空白 grants-r6.json 就位後以 V12 原子切換。r6 為內部帳號命名空間。查驗時僅讀取公開版號與服務狀態，避免消耗正式名額。測試含 32 組 Node、7 組 GM、帳號預備與啟用版各 22 組及隔離瀏覽器真實登記、跨裝置、地圖與獎勵邊界。

**貼到新對話**

> 接手 littlebow11549/games 的 04_idle_party《星之旅途》。先核對公開遊戲版本 R6 及帳號狀態 active，再讀 docs/handoffs/2026-12-21-star-journey-r6.md 與 2026-12-15-star-journey-tasks.md。R6 已按指示提前發行，後續工單重新累積。用版本號紀錄，保留玩家進度及前十組既有獎勵。時代熱與 Aphason 等待玩家決定正式開放時間。

## 29g-1

2026-12-30 R6.7。沿用 R6 首十組的登記名次。進入遠征後在非操作區按住 5 秒，確認「補充星石」才加 500,000，重新長按可再次補充。第 11 組起、評測、唯讀與舊裝置無法使用。標題的舊評測手勢保留。無重置，未代玩家領取。

- stones_director 指派並審核。中央承辦工程部與介面部，stones_qa 獨立複核。分支 codex/star-journey-29g1，前端 2640e129。共用技能庫 15a9971，採 T07、T08、T12，重用既有[勇氣超人長按](../../02_brave_guy/js/secret-toggle.js)、[交易確認](../../04_idle_party/js/transaction-confirm.js)、[雲存檔](../../04_idle_party/js/cloud-save.js)及[手勢入口](../../04_idle_party/js/pioneer-hold.js)。本次無新增外部原件。
- 帳號服務獨立工作樹 sj-refill-worker，codex/test-stone-refill 172f5bb，基於 cca13ae。私有備份在工作區 outputs/29g-1-worker.bundle。已核對服務基準並發布 V14。保留現有資料庫及版本。沿用 PUT /me/save 送 pioneer_refill 動作，服務從儲存的名次、目前寫入權與存檔版本判斷，從雲存檔加固定額。通用存檔仍沿用原設計，未改為整個錢包逐筆由伺服器核帳。
- 服務測試 25/25，前端 Node 10/10。[隔離 Chromium 與 SQLite 驗收](../../04_idle_party/tools/pioneer-refill-test.py)用 python3 04_idle_party/tools/pioneer-refill-test.py ../sj-refill-worker。測完長按、誤觸、觸控、取消、確認、拒寫、收據中斷、重新登入與第 11 組。r4-account-e2e.py --takeover 驗換機及第三台登入。320×568、390×844、1280×800 畫面檢查，已修首次按住失焦與星石單位折行。尚未在實體手機或正式帳號試領。

### 29g-1a　長按防放大與候選版核對

總監 stones_director，介面部及工程部由中央承辦，stones_qa 獨立驗收。沿用 T07、T12、mobile-viewport。前端 0ca256fa 更新 [portrait-lock.css](../../04_idle_party/css/portrait-lock.css) 和 [viewport-lock.js](../../04_idle_party/js/viewport-lock.js)，僅遠征畫布限制觸控平移。保留表單、遊玩編號、配對碼選取。原單修正，仍為 1／10。

- 正式入口核對為 20261226-R6.6.2-gui7p1，入口載入 app.js?v=20261225-glow1，當時沒有掛載補石密技。此為發行前基準。
- [瀏覽器檢查](../../04_idle_party/tools/hold-lock-test.py) 執行 python3 04_idle_party/tools/hold-lock-test.py ../sj-refill-worker，可加 --webkit。在 WebKit 26.5 及 Chromium 的 iPhone 13 模擬環境確認選字規則、滑鼠長按、遊玩編號選取及開啟立繪。WebKit 另驗標題長按仍為評測，進遠征長按後確認只加一次。Chromium 的 pioneer-refill-test.py 另跑觸控序列。實體 iPhone 的 Safari 原生放大鏡及系統剪貼簿尚待實機驗證。

### R6.7 提前發布

玩家指定直接發行。帳號服務 V14 已發布 172f5bb，沿用原資料庫和既有登記名次。前端由 2b821306 更新入口及模組快取到 [20261230-R6.7](https://littlebow11549.github.io/games/04_idle_party/?v=20261230-R6.7)。遊戲只在進入遠征後啟用補充手勢，標題保留評測。確認後每次補 500,000 星石，僅限有寫入權的首十組帳號。下一批 0／10。

**貼到新對話**

> 接手《星之旅途》R6.7，先讀 littlebow11549/games 預設分支 AGENTS、game-library/README、docs/HANDOFF 及 docs/handoffs/2026-12-21-star-journey-r6.md。延用 T07、T08、T12，核對 29g-1／1a 的 V14 與 R6.7，保留玩家進度。手機 WebKit 模擬已驗，實體 iPhone 尚待確認。下一批從 0／10 起算。
