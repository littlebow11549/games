# R5 全服開季操作紀錄

R4 上次以「帳號服務 V7 預備 → 玩家端 R4 → V8 開季」發布。既有 Site 的專案識別為 `appgprj_6b20c67a6f9081918d945779779ba295`，正式帳號來源在 `/workspace/sites/star-journey-accounts`，本次隔離開發起點為 `3ef17eecf63dfa7897ab497927cfbb2ddabaca8d`。玩家 API 使用同一 Site 的 `DB` 綁定。遊戲正式收件另用 GitHub 公開派發信箱。

## 兩個候選版

| 用途 | 完整可封裝來源 | 最高 Drizzle 遷移 |
| --- | --- | --- |
| 凍結 R4 並等待新版前端 | `/workspace/scratch/star-journey-r5-builds/stage` | `0007_r5_prepare` |
| 開放新季與首十補給 | `/workspace/scratch/star-journey-r5-builds/active` | `0008_activate_r5` |

兩版的 Worker 程式完全相同。新季資料有獨立的帳號、裝置關聯、配對碼與雲存檔表。預備遷移先凍結舊 Worker 的註冊與寫檔，舊 UID 在新季 GM 名簿即刻消失。開季遷移用一個 SQLite UPDATE 觸發單一交易，撤回舊裝置、清除舊帳戶與雲存檔、配對與造訪資料、撤銷舊 GM 工作階段及未完成的驗證，然後才開放全新的首十順位。重送同一遷移會保留已註冊的新玩家和新存檔。

退役的舊 UID、註冊裝置與配對裝置的單向摘要只用於封鎖重用。既有 GM 登入設定繼續有效，管理者須重新通過驗證。已依玩家要求封存的私人記憶快照依原到期日清除。R5 玩家與 GM 均無法查閱或匯回舊季快照。最後一份逾期快照被清除時，也會移除其失效登記索引。

## 正式發布次序

1. 在 Sites 以 `get_site` 核對既有專案、正式網址、目前部署與受眾。若現行來源已超過本次起點，先比對新增的資料表、路由和應用程式功能再合併。另以 GitHub 核對派發 workflow、可接受的申請季、角色及裝置查詢來源。暫停舊季審批通路。
2. 使用同一 Site 的來源寫入憑證及 source helper，將 stage 封裝到新的來源提交與獨立 archive。保持現有 D1 綁定和 audience，以 `save_site_version` 使用 helper 傳回的 `project_id`、`commit_sha`、`archive` 儲存，將存版回覆的 `id` 傳為 `deploy_site_version({project_id,version_id:id})`。部署進行中查 `get_deployment_status` 至終態。檢查公開季況回 R5、active=false、rewards_claimed=0。
3. 發行 R5 玩家端。已登入的舊裝置須看到重新登記入口；R5 使用新資格槽、雲存鍵、遊戲版本與各自獨立的 GM 通知／申請鍵。當季發幣指令僅接受 R5 申請，檢查 UID 存在於 R5 名簿，再寫入 `grants-r5.json`。舊季已核准或等待中的資料不可帶入新的信箱。正式帳號 Worker V8 並無購買訂單表，磁碟中封存的 R4 雲存快照、靜態信箱與其他通路的舊申請各由該來源作隔離。
4. 以相同程序獨立保存、部署 active。公開季況回 R5、active=true、rewards_total=10。首批玩家可能已登記，因此觀測到已佔用順位屬正常。公開驗證使用唯讀季況及舊版空白請求，避免測試消耗名額。
5. 如部署回應中斷，先查目前部署狀態和唯讀季況。若已開季，繼續使用同一 active 成品。遇部署故障採向前修補；R4 凍結後，重新發布舊 Worker 無法安全還原已退役帳號。

公開唯讀入口為 [遊戲季況](https://star-journey-device-registry.inwarddrive32.chatgpt.site/player/v1/season)。其餘 `/player/v1/accounts/*`、`/player/v1/me/*` 都須帶 `X-Journey-Season: r5`。新註冊另需 `body.season=r5`，存檔與封存快照需有當季 UID 與 `season=r5`。

## 讀回計數

先用 Sites 的 `read_database_overview({project_id,binding_name:"DB"})` 核對同專案存在的表名。要確認舊表為空，可對回覆的四個舊表逐一呼叫 `read_database_table_rows`，使用 `offset=0,limit=1`，檢查 `rows` 為空且 `has_more=false`，僅記錄布林結果。開季後的 `r4_accounts`、`r4_members`、`r4_save_chunks`、`r4_pair_codes` 均為零。R5 有新玩家後，`r5_accounts` 和 `r5_members` 開始增加；一人配對第二台裝置只增加成員。若取得受控的資料庫讀取介面，以下 SQL 可比對公開季況與名額，不會列出玩家資料。

```sql
SELECT active FROM r5_season WHERE singleton=1;
SELECT COUNT(*) AS accounts, COUNT(reward_rank) AS founder_rewards,
       MIN(reward_rank) AS first_rank, MAX(reward_rank) AS last_rank
FROM r5_accounts;
SELECT (SELECT COUNT(*) FROM r4_accounts) AS old_accounts,
       (SELECT COUNT(*) FROM r4_members) AS old_members,
       (SELECT COUNT(*) FROM r4_save_chunks) AS old_save_chunks,
       (SELECT COUNT(*) FROM r4_pair_codes) AS old_codes;
```

每個非空 `reward_rank` 都有資料庫唯一約束，範圍為 1 到 10。已登記玩家首次存檔須符合核定的 100 萬或 0 星石。重登與更換裝置沿用該帳戶已保存的餘額和隊伍。

## 本機驗收

在隔離來源執行 `node --test *.test.mjs`。22 項涵蓋 V8 既有帳戶與配對裝置、舊資產、切換中斷回滾、重送開季、舊季路由拒絕、舊 GM 工作階段退役、私密封存自然到期、並行首十、幣額、存檔版本及同源配對。正式發佈者應以當次 Sites 部署結果另行記錄實際版號與生效時間。
