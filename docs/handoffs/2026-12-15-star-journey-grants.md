# 《星之旅途》星石派發後台規格

**交付包含互動樣板、本機可執行的即時派發服務，以及正式營運規格。** 遊戲內稱這項貨幣為「星石」。營運人員可指定一位玩家或上傳一批玩家代碼，預覽總額、設定派發時間並追蹤每位玩家的入帳與收件狀態。正式方案採**派達即入帳**：玩家離線也能收到；打開信件只標記已讀。

## 01　目前遊戲與上線條件

GitHub Pages 提供靜態遊戲。一般模式在瀏覽器的 `idle_party.save.v1` 保存 `stones`；開啟舊檔時缺少星石欄位會補零。模擬儲值實扣 NT$0，常駐與精選等星石招募按單抽 160 石、十連 1,600 石處理。遊戲目前在本機扣石、擲出結果並更新保底。評測與預覽各有獨立存檔。瀏覽器分頁寫入鎖只能協調該裝置的存檔。[存檔](../../04_idle_party/js/session.js) · [商店](../../04_idle_party/js/shop.js) · [常駐招募](../../04_idle_party/js/model.js) · [精選及武器招募](../../04_idle_party/js/arsenal.js)

| 階段 | 可執行內容 | 資料與畫面標示 |
|---|---|---|
| Pages 互動樣板 | 用虛構玩家演練名單、送出、排程、查詢 | 後台常駐「設計預覽／模擬資料」，只讀寫樣板自有命名空間。按下確認後顯示「模擬派發」，遊戲存檔無交易 |
| 本機 SQLite 服務（已實作） | 本機配發兩種員工權限與玩家憑證；單人／批次立即實際寫入服務錢包，可查帳、查信、已讀 | 只綁定 loopback、獨立資料庫，同源提供後台。服務帳本不連 Pages 玩家存檔，執行方式見第 09 節 |
| 受管測試服務（規劃） | 兩個測試帳號跨裝置收件、斷線重試、帳本對帳 | 獨立身分租戶、API、資料庫與金鑰；測試資料匯出含環境標記 |
| 正式服務 | 已綁定玩家收石、消費、查詢及已讀同步 | 管理站完成 SSO 與授權，遊戲完成帳戶錢包切換，測試環境通過第 08 節後，才開放正式派發 |

## 02　服務、身分與授權

Pages 的遊戲可繼續提供靜態資源。正式服務另外配置受管身分供應商、管理站／玩家 API、排程工作程序與具交易能力的關聯式資料庫。管理站放在獨立來源，例如 `ops.example`；範例網域與下列所有玩家代碼均為虛構。資料庫只接受服務端連線。測試與正式專案各自管理部署身分、密鑰和網路存取。

| 身分 | 從哪裡認證 | 允許的動作 |
|---|---|---|
| 玩家 | 受管登入；玩家 API 驗證 issuer、audience、簽章及有效期 | 讀自己的代碼、餘額、收件、招募結果，將自己的信件標已讀 |
| 查詢員 | 員工 SSO、MFA | 限授權遊戲及環境查派發與收件，匯出需另授權 |
| 派發員 | 員工 SSO、MFA、派發角色 | 建立草稿、檢查名單、提交及取消尚未執行的派發 |
| 覆核員 | 員工 SSO、MFA、覆核角色 | 審核批次及超過環境設定上限的單人派發，伺服器檢查覆核者與建立者不同 |
| 排程執行身分 | 受管工作負載身分 | 取到期工作、呼叫限定的入帳交易、寫狀態。沒有互動式管理登入 |

管理 API 逐請求檢查角色、遊戲／環境與物件範圍；超限金額、人數及每日額度由伺服器設定並在提交時計入並行批次。針對批次或達門檻派發採雙人覆核，門檻在正式環境配置。撤銷角色後再提交、覆核或手動重試時重新檢查。員工工作階段採短效時限，管理站使用 HttpOnly、Secure Cookie 與 CSRF 防護。玩家憑證和管理憑證使用不同受眾。公開 OAuth client ID、可以複製的 UID、查詢字串、前端角色欄位與畫面按鈕均無法單獨授權；服務憑證由受管密鑰服務提供。

玩家首次完成登入時，服務建立內部 `player_id` 與可分享的隨機玩家代碼 `public_uid`。驗證後的身分供應商 `(issuer, subject)` 對應同一名玩家，玩家在設定中可複製代碼。重新安裝或換裝置後用同一身分登入即可回到同一玩家；綁定第二種登入方式需先驗證現有帳戶再驗證新身分。訪客進入本機模式可繼續遊玩，遊戲提示「登入並綁定後可收取官方星石」。公開代碼查詢僅供具權限的管理站精確比對；玩家 API 從憑證取得本人身分。

## 03　工作流程與狀態

1. **建單。** 選指定玩家或匯入 UTF-8 CSV，欄位為 `public_uid`。一張單設定同一正整數星石額、玩家看得到的信件標題／內文、營運原因代碼、立即或排程時間。金額不同的組別分單。管理頁輸入與查詢顯示台北時間，API 要求 RFC 3339 含時區，資料庫使用 UTC。
2. **預覽。** 伺服器解析並去除代碼前後空白，列出原始列數、重複列、未知或停用玩家與行號。相同 UID 在同單只保留一次。無法送達者需修正或明確移出再預覽。畫面顯示「有效唯一玩家數 × 每人星石 ＝ 總額」、環境及到期時間；空名單、非整數、未配置的限額或數值溢位不准提交。
3. **提交。** 預覽產生固定名單與 `revision`。核對後立即派發或鎖定排程。任何金額、名單、時間或玩家文案變更，都使舊版預覽與覆核失效。進入處理後各收件人獨立交易，查詢頁可從派發編號、玩家代碼、狀態及日期範圍找到原派發。
4. **查收。** 玩家下次上線後，錢包刷新服務餘額，收件匣顯示「營運贈禮／＋160 星石／已入帳」。開信記下首次已讀時間。管理頁可分辨「已入帳、尚未讀信」與「尚未入帳」，不要求玩家在線或點領取。

| 層級 | 狀態與轉移 | 取消及處置 |
|---|---|---|
| 派發單 | 草稿 → 待覆核（適用時）→ 已排程／排隊 → 處理中 → 完成／部分失敗／失敗 | 草稿、待覆核、已排程、排隊可在交易中取消；工作者已鎖單並改為處理中後回 409。已入帳更正須另建可稽核調整單 |
| 收件人 | 等待 → 處理中 → 已入帳；暫時錯誤 → 待重試 → 處理中；永久錯誤或重試耗盡 → 失敗 | 工作租約逾期重取。以同一派發與收件人識別重試。已入帳不重派；「已讀」為獨立時間欄 |
| 進度計數 | 未處理、處理中、待重試、已入帳及終止失敗合計等於鎖定人數；已讀是已入帳的子集合 | 全數入帳才「完成」，有未結束重試仍是「處理中」。全部失敗標「失敗」，部分成功標「部分失敗」 |

工作者用資料庫時間取到期派發，再用限時租約領取名單。網路中斷、資料庫暫時不可用等情況可退避重試，例如 1、5、15、60 分鐘並抖動，上限可設。玩家停用或資料錯誤寫入可查的錯誤碼，由營運處理。人工只重試指定且可恢復的失敗列，保留原原因、歷次執行、操作者與同一交易鍵。排程期間帳戶停用，入帳前重查資格。

## 04　資料表與同交易入帳

以下各表屬同一環境。餘額及異動金額採整數，貨幣代碼固定為 `star_stone`；任何對瀏覽器回傳的數值均須在雙方約定的安全整數範圍內。範例主鍵可用 UUID。

| 表 | 主要欄位 | 約束與用途 |
|---|---|---|
| `players`、`player_identities` | `player_id, public_uid, status`；`issuer, subject, player_id` | UID 唯一；身分供應商與 subject 複合唯一；UID 不承擔認證 |
| `wallets` | `player_id, currency, balance, version` | 每玩家每貨幣一列；餘額非負；每次已提交的異動增加版本 |
| `grants` | `grant_id, revision, amount, reason_code, title, body, scheduled_at, state, created_by, approved_by` | 鎖定版名單及活動條件；建立者與必要覆核者分離 |
| `grant_recipients` | `grant_id, player_id, state, ledger_id, lease_until, attempts, next_retry_at, error_code, credited_at` | 主鍵 `(grant_id, player_id)`；索引狀態及下次執行時間；對應唯一帳本列 |
| `wallet_ledger` | `entry_id, player_id, currency, delta, balance_after, wallet_version, kind, source_id, created_at` | 僅追加；`UNIQUE(player_id, currency, kind, source_id)`、`UNIQUE(player_id, currency, wallet_version)`。派發入帳使用 `kind=grant_credit, source_id=grant_id` |
| `inbox` | `message_id, grant_id, player_id, ledger_id, delivered_at, first_read_at` | 每個派發／玩家一封；唯一 `ledger_id`；信件指向已提交帳本與鎖定版文案 |
| `api_requests`、`admin_audit` | `actor, operation, idempotency_key, request_hash, resource_id, response`；`actor, action, grant_id, revision, time, outcome` | 請求鍵在身分／操作範圍唯一，命令與回應結果同交易；稽核紀錄可追建立、名單變更、覆核、取消、匯出、重試及調整 |

每個收件人各開一筆資料庫交易。依一致順序鎖定收件列與該玩家錢包，檢查環境、派發狀態、玩家資格及餘額界限。若已入帳，直接回原帳本編號。否則寫入唯一帳本列、增加錢包餘額與版本、將收件列標成已入帳、建立信件，**四項變更一起提交**。若撞到唯一鍵，結束該次交易後讀回已提交紀錄。工作程序只有在交易提交後才確認佇列訊息。工作者在提交前中斷會整筆回滾；在提交後、確認訊息前中斷，重送可取得同一筆交易。發現帳本與收件狀態不一致時停止該列並列入對帳，不另外補加餘額。

## 05　API 合約

下列為擬定的服務路由。管理命令含 `Idempotency-Key`；更動現有派發另帶預期 `revision` 或 `If-Match`。同一鍵與相同內容重送回原編號／回應；同鍵不同內容或過期版本回 `409`。伺服器依授權營運人員指定的每人額度計算入帳金額與總額，產生派發編號、已讀時間及帳本編號。

| 路由 | 用途 |
|---|---|
| `POST /ops/v1/grants`、`PATCH /ops/v1/grants/{id}` | 建立或更新草稿。帶人員可見原因及玩家信件文案，回傳 `grant_id, revision, state` |
| `PUT /ops/v1/grants/{id}/recipients`、`POST /ops/v1/grants/{id}/preview` | 設定單人／批次名單，回應輸入列數、有效唯一數、重複列、無效列、名單摘要、總額與版號 |
| `POST /ops/v1/grants/{id}/submit`、`/approve`、`/cancel`、`/retry` | 送審、覆核、取消或重試；重試可指定待處理收件列，伺服器依資格過濾 |
| `GET /ops/v1/grants`、`GET /ops/v1/grants/{id}`、`GET /ops/v1/grants/{id}/recipients` | 依日期、編號、UID、狀態查派發與收件。游標分頁顯示入帳時間、信件已讀時間、錯誤碼、嘗試次數，授權範圍下提供對帳編號 |
| `GET /player/v1/me`、`GET /player/v1/me/wallet` | 回本人公開代碼、可用星石、錢包版本與更新時間 |
| `GET /player/v1/me/inbox?cursor=…`、`PUT /player/v1/me/inbox/{message_id}/read` | 只查本人收件。重複已讀回第一次時間；跨帳戶查詢同樣回找不到 |
| `POST /player/v1/me/simulated-topups`、`POST /player/v1/me/recruits` | 後續帳戶模式的模擬儲值與招募命令；帶命令鍵及商品／卡池識別，金額、餘額、抽獎結果由伺服器計算 |

**範例。** 客服為兩名玩家各補 160 石，原始三列中一列重複。預覽鎖定唯一兩人，排在台北 12 月 16 日晚上 8 點。以下省略授權標頭，字串均為示意。

```json
{
  "grant_id": "gr_example_001",
  "revision": 3,
  "currency": "star_stone",
  "amount_per_player": 160,
  "reason_code": "maintenance",
  "title": "遠征維護補給",
  "body": "謝謝你的等待，160 星石已存入錢包。",
  "scheduled_at": "2026-12-16T20:00:00+08:00",
  "preview": {
    "input_rows": 3,
    "eligible_players": 2,
    "duplicate_rows": [3],
    "invalid_rows": [],
    "total_stones": 320
  }
}
```

一位原有 400 石的玩家查信會得到下例；另一位玩家另有自己的帳本與信件。玩家若稍後消費，首頁使用錢包最新版本，此信仍保存派發當下的 560 石。

```json
{
  "message_id": "msg_example_006",
  "grant_id": "gr_example_001",
  "entry_id": "tx_example_018",
  "credited_stones": 160,
  "balance_after": 560,
  "wallet_version": 18,
  "delivered_at": "2026-12-16T12:00:03Z",
  "first_read_at": null
}
```

API 對未登入、遊戲／角色越權、資料格式不合、版本衝突、速率限制、暫時性服務錯誤分別回 `401 / 403 / 422 / 409 / 429 / 503`，包含穩定的 `error_code` 和供客服查詢的 `request_id`。暫時錯誤使用同一命令鍵重送。

## 06　與舊存檔、模擬儲值及招募銜接

- **舊檔繼續本機遊玩。** `idle_party.save.v1` 保留原有隊伍、星石、模擬商城與抽卡；缺少 `stones` 的 v1 由現有程式補零。開啟新後台、瀏覽設計稿或登入綁定都不直接改寫既有餘額。預覽與評測存檔只留在各自環境。
- **玩家主動切換帳戶模式。** 在遊戲列出「本機存檔」與「帳戶錢包」兩種來源，提示本機存石與伺服器錢包各自計算。未有可驗證收據的本機金額可繼續在原存檔使用；帳戶錢包初始為零或既有伺服器餘額。若營運決定補償，用有明確資格與額度的獨立派發單，每個可驗證玩家一次。複製本機存檔無法作為兌換證明。
- **帳戶模式所有經濟動作走服務端。** 如保留模擬儲值，服務端按產品目錄、適用條件與命令鍵計算額度，通道標示「模擬／NT$0」。帳本以 `simulated_topup` 區別來源。星石或共用保底的里程券抽卡同樣由服務端驗證餘額／券、抽序、保底、重複補償及突破；扣款、結果、保底與命令回執同交易。切換前要有可驗證的帳戶招募起始資料，資料來源與贈角規則須鎖定；無可信紀錄的舊招募進度延續在本機模式。
- **同步與復原。** 帳戶用戶端快取帶 `player_id`、伺服器 `wallet_version` 與最後同步時間；先落帳後更新畫面。失去連線可看上次同步時間及本機遊戲，帳戶儲值、招募在取得服務回執前不增加或扣除任何星石。回線重查原命令與最新錢包，不把本機差額上傳相加。切換帳號時清除前一帳號的快取／待辦，保留其原本獨立的本機存檔。
- **上線順序。** 先啟用測試身分及只讀收件接口，再在測試環境驗證錢包讀寫、模擬購買與兩類招募的共用經濟。正式入口在服務健康且帳戶交易驗收完成後切換。服務中斷時可暫停新派發和帳戶消費，再依帳本恢復，既有本機模式仍可用。

## 07　個資與營運查詢

匯入名單只收玩家代碼；管理介面不用姓名、電子郵件、電話、住址與付款資料。身分供應商負責保存登入憑據，遊戲資料庫只保留必要的身分對應與工作人員稽核識別。公開欄位是信件標題／內文；原因代碼、稽核紀錄與個別失敗原因只給有權限的營運人員。名單檔成功解析後移除暫存，保留版本化的收件人鍵、摘要與匯入統計。查詢依最小權限和範圍分頁，匯出記錄操作者、時間、理由與範圍。保留期限、刪除／去識別化流程及稽核留存由營運依適用地區定案，正式服務上線前需完成設定。

## 08　驗收情境

| 編號 | 操作 | 預期證據 |
|---|---|---|
| GR-01 | 載入樣板、送出與重整 | 只有樣板命名空間改動，三個遊戲存檔不變，沒有正式服務請求 |
| GR-02 | 玩家使用跨裝置同一登入；用甲帳戶查乙的收件；一般玩家呼叫管理路由 | 重接相同 UID 與餘額，跨帳戶收件回找不到，管理呼叫遭拒 |
| GR-03 | 單人 160 石，派達時玩家離線；玩家重開信兩次 | 400 → 560、帳本一筆、信一封、首次已讀時間不變，兩次開信餘額相同 |
| GR-04 | 一批輸入兩位有效玩家、一列重複、一列未知；另測 0、負值、小數與超限額 | 預覽列出行號；未知列須修正或移除；兩人各 160 石共 320；無效金額和超額均被拒 |
| GR-05 | 同一提交鍵連按／斷線後重送，再用相同鍵改內容；兩工作者同時取同一收件人 | 僅一單一筆入帳，內容變更回 409。於交易提交前、後分別中止工作者再啟動，最終餘額一致 |
| GR-06 | 台北 20:00 排程、提前查詢、覆核後改版、臨界時同時請求取消與開工 | UTC 12:00 到期，提前不執行；舊覆核失效；取消或工作啟動只有一方成功 |
| GR-07 | 三人批次，一人成功、一人暫時失敗、一人停用；重試並查派發編號和 UID | 回復者只入帳一次，停用列記錄失敗，最後為部分失敗；已讀數、已入帳總額可分別對帳 |
| GR-08 | v1 舊檔、評測檔、手改本機餘額、兩部裝置同時消費同一帳戶最後 160 石 | 本機資料可讀；未驗證額度不進正式錢包；兩次帳戶單抽最多成功一次，錢包、保底及抽卡獎勵一致 |
| GR-09 | 模擬儲值重送、星石十連重送、里程券與星石跨池、暫停服務再恢復 | NT$0、模擬入帳一次，十連扣 1,600 石且只有十張原結果；常駐券／石共用保底，精選與武器按各池規則；恢復能對回原回執 |
| GR-10 | 查詢員嘗試派發、建立者覆核自己的大量派發、撤權後重試、正式角色使用測試憑證 | 各項均被阻擋，稽核可見拒絕原因。抽查所有已入帳的收件列均有一筆帳本及一封信，餘額等於已提交異動加總 |

GR-01 至 GR-10 是受管正式版的驗收情境。本機服務已測項目與可直接呼叫的接口列於下節。

## 09　可執行的本機派發服務

本機服務使用 Python 3.10 以上的標準庫與 SQLite。以 `http://127.0.0.1` 提供同源管理介面、管理 API 與玩家 API。具 `issuer` 角色的員工可當場入帳，`viewer` 可查詢，玩家只能收看自己的錢包及信件。登入碼由營運在本機明確簽發，每把使用 32 個隨機位元組，SQLite 保存 SHA-256 摘要與期限。員工憑證預設 8 小時，玩家憑證 30 天。相同員工代碼或既有 UID 再簽發會輪換憑證，亦可單獨撤銷。[HTTP 服務與發碼工具](../../04_idle_party/server/grant_service.py) · [帳本及交易](../../04_idle_party/server/ledger.py) · [測試](../../04_idle_party/server/test_grant_service.py)

**本機啟動。** 以下從專案根目錄執行。選擇私有資料夾，妥善保存路徑；重啟服務時使用相同資料庫。工具建立新的憑證檔時使用私有權限。玩家代碼會印出，憑證只存入指定新檔。介面的「營運登入」接受員工憑證，關閉分頁即離開該次前端登入。憑證屬於這個本機服務。

```bash
grant_dir=$(mktemp -d)
python3 04_idle_party/server/grant_service.py --db "$grant_dir/wallet.sqlite" issue --role issuer --staff-id operator01 --token-out "$grant_dir/operator.token"
python3 04_idle_party/server/grant_service.py --db "$grant_dir/wallet.sqlite" issue --role viewer --staff-id audit01 --token-out "$grant_dir/observer.token"
python3 04_idle_party/server/grant_service.py --db "$grant_dir/wallet.sqlite" issue --role player --token-out "$grant_dir/player.token"
python3 04_idle_party/server/grant_service.py --db "$grant_dir/wallet.sqlite" serve --port 8765
```

開啟服務印出的同源網址 `http://127.0.0.1:8765/04_idle_party/admin/`。以員工憑證進入，貼上剛簽發的玩家代碼查詢、核對、送出，然後用玩家憑證查收。營運核實玩家身分後可用 `issue --role player --uid <原公開代碼> --token-out <新私有檔>` 恢復原帳戶。撤銷範例為 `revoke staff/operator01`；執行時一樣先指定 `--db`。服務的憑證與資料庫應在版本庫外；關掉服務後資料保留於該資料夾。教程使用測試用的私有暫存區，長期在本機保留資料時把 `grant_dir` 設為持久私有目錄。

**可用 API。** 請求帶 `Authorization: Bearer <該角色憑證>`。派發命令另帶 `Content-Type: application/json` 與 `Idempotency-Key`（8–128 個英數或 `._:-` 字元）。下表是已實作的切片。第 05 節的草稿、提交、排程、覆核與帳戶招募屬後續受管版本。

| 方法及路徑 | 實際行為 |
|---|---|
| `GET /ops/v1/session` | 受權員工得到 `mode=service`、`actor`、`role`。缺憑證回 401 |
| `GET /ops/v1/players?public_uid=…` | 精確查詢公開玩家代碼，回 `players` 陣列，含 `public_uid,balance,version` |
| `POST /ops/v1/grants` | 輸入下例 JSON。成功新單回 201，原單重播回 200。回應含 `grant_id,actor,amount,state,recipient_count,total_stones,reason_code,title,body,created_at,duplicate,recipients`。每一明細附 `entry_id,message_id,balance_after,wallet_version,delivered_at,first_read_at` |
| `GET /ops/v1/grants?offset=0&public_uid=…` | 列出近期批次及筆數、實派總額。UID 篩選選填，每頁最多 100 筆，回 `grants,offset,limit` |
| `GET /ops/v1/grants/{grant_id}` | 查原批明細及已讀狀態 |
| `GET /player/v1/me`、`GET /player/v1/me/wallet` | 玩家憑證取得 `public_uid,balance,version,currency` |
| `GET /player/v1/me/inbox?offset=0`、`PUT /player/v1/me/inbox/{message_id}/read` | 取得本人最近 100 封或分頁收件，開信記下首次閱讀時間 |

```json
{
  "public_uids": ["SJ-00AB00CD00EF0012"],
  "amount": 160,
  "reason_code": "maintenance",
  "title": "遠征維護補給",
  "body": "160 星石已存入帳戶錢包。"
}
```

此處的公開代碼只示範格式，操作時換成實際簽發的代碼。服務接受每人 1–10,000 石，每單最多 200 個輸入代碼、去重後總額最多 100,000 石。事由可選 `activity / maintenance / compensation / other`，標題 1–80 字，內文可空、上限 240 字。批號由服務產生；同一員工及同一冪等鍵會重用原批號。金額或名單更改後沿用原鍵會回 409。SQLite 的同步模式在同一交易內提交**整批**錢包、明細及信件；任何一位失敗便整批回滾，修復後可用原命令重送。樣板與本機均遵循「派達即入帳」。

測試指令為 `python3 -m unittest discover -s 04_idle_party/server -p 'test_*.py' -v`。五組測試使用臨時資料庫與真 HTTP 請求，涵蓋六個併發請求同鍵只入帳一次、同鍵改額回 409、錯角色與到期憑證、跨玩家開信、單人與批次額度、金額超界、玩家憑證輪換、新憑證恢復原餘額、讀信冪等。另在第二名玩家信件寫入時注入資料庫錯誤，驗證兩個餘額、帳本及派發單一起回滾，解除錯誤後同鍵重送成功。

正式服務仍待接入受管 SSO 與 MFA、員工／玩家不同認證受眾、限流、排程與覆核、營運稽核留存、備份及玩家遊戲錢包遷移。此本機服務未連上 GitHub Pages 遊戲錢包，玩家資料與正式憑證均未建立。

## 10　R3 開局裝置登記與 GM 收件

本節為 R3 開局規則，取代第 06 節原規劃的本機遷移方式。R2 正式版保留 v1；R3 第一次登記成功才建立全新的本季進度，以後同一裝置續玩。[R3 發布狀態](2026-12-15-star-journey-tasks.md)

工程在玩家按「登記此裝置」時以 Web Crypto 建立 32 個隨機位元組，無填充 Base64URL 編碼的 43 字元 `device_key` 僅留在此裝置 IndexedDB。遊玩編號是 `SJ-` 加上 `SHA256("star-journey:device:v1:" + device_key)` 前 16 個大寫十六進位字元。UID 可以給 GM 查詢，UID 本身不能登入服務。裝置登記涵蓋目前瀏覽器及網站資料；相同裝置若換瀏覽器、清除網站資料或遺失私密憑證，UID 本身無法恢復錢包存取權。

| 通道 | 已實作的接點與行為 |
|---|---|
| 同源受保護服務 | 公開 `GET /player/v1/status` 回 `{"service":"star-journey-player","version":1}`。確認服務後使用 `POST /player/v1/device/register`，JSON 為 `{public_uid,device_key}`。服務端驗算 UID、驗證 32-byte 規格、以獨立交易建立裝置和玩家錢包，只保存憑證摘要。初次回 201，同裝置連續／並行重送回 200 與原錢包；不同秘密無法認領相同 UID。撤銷後重新登記同秘密也無法復活 |
| 錢包、明細與查信 | 玩家以私有 Bearer 查 `GET /player/v1/me/wallet`、`GET /player/v1/me/credits?after_version=N` 及原收件匣。明細依本人帳本版本遞增，每頁 100 筆，`has_more` 用以續頁。GM 仍須以員工權限指定 UID 實派，玩家憑證不能派石 |
| GitHub Pages 收件 | 正式 Pages 完全略過同源私密註冊。玩家程式只匿名讀管理者維護的 `star-journey-gm` 分支 R3 索引，以 `SHA256("star-journey:recipient:v1:" + public_uid)` 的小寫十六進位摘要比對收件人。不在請求中附 UID、裝置秘密、Cookie 或授權標頭。索引只需 `schema,season,recipients` 及明細 `id,amount`。[固定索引位置](https://raw.githubusercontent.com/littlebow11549/games/refs/heads/star-journey-gm/04_idle_party/ops/grants-v1.json) |
| 遊戲入帳 | 只允許本季正式存檔的裝置 UID 與目前登入一致，並由取得分頁寫入權的一方執行。來源是經服務確認的 `gr_/tx_` 明細，或 GitHub 發行的 `gh_` 批號；兩者各自去重。套用服務游標或公開派送 ID、更新總額及可用星石，在一次本機存檔內完成。每次讀取依序接續游標，重開、斷線重試與重複收同一批不會重複加石。靜態 GM 發行與服務 GM 帳本各自派送，營運應為同一事件選用一條通道 |
| 本機與公開邊界 | 本機 SQLite UI 在 `/04_idle_party/admin/`，同一啟動命令也提供可實測登記的遊戲 `/04_idle_party/`。Pages 公開索引獨立於受保護錢包，靜態存檔保留本機可修改性。跨裝置共享帳戶、伺服器全權驗證消費與受管員工 SSO，屬後續正式服務範圍 |

**受管跨域服務建議。** 選用獨立 HTTPS 玩家 API，例如受管容器配交易式資料庫；只在確定供應商及預算後建立。GitHub Pages 與 API 使用不同網域，可將正式玩家 origin `https://littlebow11549.github.io` 加入玩家路由的精確 CORS 白名單。瀏覽器的站點路徑並非 origin 隔離邊界；若與其他非信任應用共用該 GitHub Pages origin，應先以遊戲專用網域隔離。管理路由維持獨立同源、MFA 與權限檢查。外層需啟用 TLS、註冊限流、請求／憑證遮蔽及監控。本機的 `--player-origin https://…` 可驗證玩家路由的 CORS 合約，服務仍只監聽回環介面；遊戲中的 `trustedPlayerOrigin` 預設留白。接線時將正式 URL 寫入已審查的配置，避免把機密傳給使用者輸入或 URL 參數指定的站點。公開登記冊僅用於 GM 查號，不能授予玩家／員工授權。

**執行驗證。** 原本的 5 組服務案例另加 2 組裝置／CORS 測試。真 HTTP 驗證 5 個並行登記僅建立 1 個錢包、冒用 UID 或傳入不同秘密遭拒、GM 派發 2 筆共 250 石、游標續讀、撤銷後禁止讀取及重註冊，CORS 只套用准許的玩家來源。執行 `python3 04_idle_party/server/device_wallet_gui.py` 可在臨時資料庫進行 Chromium 端到端測試。測試使用真本機 GM 交易與隔離的 Pages 索引樣本，公開測試資料及私密憑證均不會發往正式環境。[裝置服務](../../04_idle_party/js/device-service.js) · [同一存檔入帳及去重](../../04_idle_party/js/device-credits.js) · [裝置 API](../../04_idle_party/server/grant_service.py) · [瀏覽器測試](../../04_idle_party/server/device_wallet_gui.py)

中央於本次交接確認獨立公網裝置登記冊已啟用，實測新登記回 201、同裝置重送回 200、公開查號回 `exists: true`，以及跨域預檢回 204。GM 派發索引亦已獨立公開。遊戲 R3 的整體發布狀態及正式玩家收件驗證另見[任務總表](2026-12-15-star-journey-tasks.md)。

### 正式服派發驗收

2026 年 12 月 15 日透過正式 GitHub Actions 向一個隔離測試裝置派 1 星石。該裝置在驛站收到 1 筆，再按更新及整頁重開後仍為 1 星石。另一個已登記的隔離裝置維持 0 星石、0 筆。同場驗證 R2 舊測試進度於第一次登記時重置、同季重開保留新進度。[GM 執行紀錄](https://github.com/littlebow11549/games/actions/runs/49468484385) · [正式派發](https://littlebow11549.github.io/games/04_idle_party/admin/github.html)
