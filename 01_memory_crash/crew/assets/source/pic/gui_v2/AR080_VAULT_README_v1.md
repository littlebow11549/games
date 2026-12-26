# AR-080｜寶庫星 第3章代表樣 v1
本次 僅25–36關，12座獨立地標＋獨立無字背景。冰霜星、七道具、共用數字（含逗號）已由使用者認可並套用正式版；第4、5章未開始。不改程式、不覆蓋正式素材、無 Tripo/Suno 點數。

- 背景：pug-crew_vault_planet_background_v1.png，780×1688 RGB，琥珀金環星、金庫鎖孔遺跡、下半留暗。原生母圖 ar080-native-vault-v1/pug-crew_vault_native_bg_v1.png；背景提示詞與 QA 見 AR080_VAULT_BG_README_v1.md 及 AR080_VAULT_BG_QA_v1.json。
- 12 張地標：components/stations/pug-crew_vault_station_25_key_observatory_v1.png 至 36_cosmic_vault_fortress_v1.png，512×512 真透明 RGBA，內容最長邊 460，底座 bbox exclusive y=480，四角 alpha=0。25/28/31/34記憶紫、26/29/32/35點擊青藍、27/30/33/36滑動桃紅。每座輪廓、鎖具與金庫造型獨立，只有模式圖示，沒有數字、文字。母圖、提示詞及透明 QA：ar080-native-vault-v1/、AR080_VAULT_STATIONS_PROMPTS_v1.json、AR080_VAULT_STATIONS_QA_v1.json。
- pug-crew_vault_stations_review_v1.png 實際 32/44px 預覽；pug-crew_vault_map_review_v1.png 含第三章數字、三星、蛇形路線位置疊圖，僅靜態審稿，非 runtime。不把審稿板當整頁背景。
- 由 Claude 依原 runtime 接入第三章，既有程式安排數字、星級、路徑、顯示狀態與點擊區。保留本章上鎖寶物機制和原數值；上鎖、冰封、限時炸彈等按原邏輯，不因美術另增功能。320/390/844px 三語實際驗收，使用者認可才正式上線。
