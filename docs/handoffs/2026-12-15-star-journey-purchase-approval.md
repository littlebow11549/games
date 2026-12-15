# 38　登記編號購石與核准派發

玩家從正常 H5 商城選擇八款星石包之一，確認後看到送審狀態。待審期間保留原餘額。GM 經既有三道驗證進入出納處或派發頁，開啟「購石申請」，核對遊玩編號、方案及數量後按「允許派發」。玩家下次登入、回到前景或在線同步即收到「購買成功」，顯示該方案與入帳星石。此為遊戲內模擬購物。試玩及開發存檔維持獨立模擬。

[玩家成功通知，隔離測試帳號](../../04_idle_party/assets/records/purchase-approval/player-approved.png) · [GM 待審清單，隔離測試帳號](../../04_idle_party/assets/records/purchase-approval/gm-pending.png)

| 工作 | 負責與狀態 |
|---|---|
| 商城、登入與存檔 | 商城及遊戲工程完成。送單前持久保存 UUID，重送會取得原單。核准序號、錢包與待讀通知在同一次存檔更新。確認閱讀後才清除提醒。 |
| 管理介面 | GM 介面部完成。待審最舊優先，每頁 50 筆，核准可檢查回執。重複核准回原單。 |
| 服務 | 現有本機 HTTP／SQLite 已接四條路由。另備託管 Worker 的 D1 路由及建表腳本。金額由服務上的八款方案計算，與一般 GM 贈禮分流。 |
| QA | 本機真購石 HTTP 與 SQLite、獨立玩家與 GM Chromium 視窗驗通。測試中的三鎖外框及外部登記回函為隔離資料。額外驗斷線重送、重複核准、未讀重開、背景回來、反序核准、預覽隔離，以及 112 筆的 GM 清單。 |
| 正式發布 | Git 候選已備妥。目前 Sites 的自有及可編輯清單皆未列原有登記服務，未取得正式 Workers 原始碼、現有體驗未切換。 |

## 託管接線

目標是既有的 star-journey-device-registry。沿用這個專案已設的來源白名單、預檢與回應標頭、已登記裝置驗證、第三鎖 GM 會話和 D1 綁定。現有服務專案可編輯時，在該 D1 套用 [purchase-schema.sql](../../04_idle_party/server/registry/purchase-schema.sql)，把四項請求交給 [routePurchase](../../04_idle_party/server/registry/purchase-routes.mjs)。掛載時傳入 D1 以及服務端驗證函式。玩家驗證必須核對私有裝置憑證與登記狀態，再回傳 public_uid。GM 驗證須查現有登入會話，回傳 actor 及 issuer／viewer 權限。兩函式驗證失敗回傳 null。其他路由會回傳 null 交回原處理器。購石密鑰及 GM 憑證只去原登記服務。

| 請求 | 用途 |
|---|---|
| POST /player/v1/me/purchases | 同一裝置與 request_id 對應一筆訂單，服務依 pack_id 決定數量。 |
| GET /v1/gm/purchases?limit=50&offset=0 | 查詢待審與已准單，has_more 表示可繼續下一頁。 |
| POST /v1/gm/purchases/approve | 只有 issuer 可操作。一次原子更新配發每個 UID 的下一個核准序號，再回傳已核准的單。 |
| GET /player/v1/me/purchases/approved?after=0 | 讀取本人的已核准訂單。每頁最多 50 筆，按核准順序同步。 |

只在託管服務部署、核准與收件以隔離裝置驗通後，才把遊戲前端切到同一版本。

## 重跑

從倉庫根目錄執行下列檢查。瀏覽器測試以合成身分與臨時資料庫執行。

```sh
python3 -m unittest discover -s 04_idle_party/server -q
node --test 04_idle_party/server/registry/test-purchase-routes.mjs
node 04_idle_party/tools/purchase-session-test.mjs
python3 04_idle_party/tools/purchase-approval-test.py
python3 04_idle_party/tools/gm-purchases-gui-test.py
python3 04_idle_party/tools/shop-return-test.py
```

## 獨立收單服務的託管驗收

已依玩家授權建立 [購石收單服務](https://star-journey-purchase-orders.creamycloth16.chatgpt.site/health)。此版限擁有者存取。部署 `appgdep_6b20f823d3688191b8839c30b8b208fc` 成功，來源提交 `6347a2334cdbcea946f77960f92bdaf55b11d9cd`。託管 D1 綁定 DB，資料表 star_purchases 已核對。

隔離身分在託管網址申請 1,600 星石，重送取得同一筆訂單；待核准時收件為空。管理員查看申請、核准兩次後仍只有序號 1。玩家查到一筆 1,600 星石的核准紀錄，使用序號 1 續讀為空。這次以短效、限定用途的驗收票據執行，測試簽署程序已關閉。玩家登入彈窗另有本機端到端驗收。

原有的裝置登記與三鎖登入位於不同的 Sites 租戶，無既有跨服務購石授權可用。現行公開商城尚未切換。下一步可選原服務簽發購石專用短效票據，或由使用者同意首次配對後建立獨立購石身分。管理員登入資訊及原裝置私鑰始終留在既有信任範圍。
