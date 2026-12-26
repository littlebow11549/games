# 無盡之戰　EW-TEX-01　七關貼圖候選

2026-12-26。玩家希望一次提升新增關卡的貼圖。基準為 0e5f292，遊戲內容含 1047bfa。版本 20261226u4。開發分支 release/ew-terrain，併入 claude/fervent-ride-4h0vjm 後以 Pages 實測為準。**製作及預覽接線完成，待使用者驗收。正式預設保留原畫。** 內部驗收含劇透，勿作宣傳。

- [5-1 直入評測](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-1&show=skills&terrain=new) · [同關原版](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-1&show=skills) · [預覽入口](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&terrain=new)
- 評測直入可換 3-1、3-2、4-1、4-2、5-1、5-2，鏡淵從評測地圖進入。移除 terrain 參數並重載即回原版。未動尺寸、按鈕、模型幾何、碰撞、數值、鏡頭與存檔格式。
- 依 [需求單](../art-requests/2026-12-26_endless-war_terrain.md) 及 [每日清單](../../03_endless_war/PLAN.md)，中央 Codex，總監 terrain_director，game-scene 及 game-engineering 由 Codex 承辦，game-qa 由 terrain_qa 獨立複核第一版。工作範圍限 03 的世界材質、生成器、預載、評測網址、版本與測試及配套文件。

## 圖稿與範圍

盤點 11 關。前兩區四關沿用已專製的舊圖。3-1 鋼板、玻璃暗紋與木棧，3-2 青玉鼓場及木板，4-1 片岩和礦軌下鋼板，4-2 熔爐鋼面，5-1 與 5-2 白玉、舊石、靛石、星圖、雲雷青銅、雕柱、飾帶及 5-2 紅鱗，6-1 深藍琺瑯。5 區調整了晶面與雲海著色。AR-103 其他待審項目未代為核准。

- [生成程式](../../03_endless_war/tools/art/terrain-v1.cjs) 用固定種子生成。於遊戲目錄安裝開發依賴 @napi-rs/canvas 和 sharp 後執行 `node tools/art/terrain-v1.cjs`，再執行 `node tools/art/asset-list.mjs`。新增 14 組 PNG 和無損 WebP，其中 13 張 2048 × 2048，圍欄飾帶 2048 × 512。執行檔合計 15,324,824 bytes。未用外部作品或生成點數。
- [場景載入](../../03_endless_war/js/world/terrain-art.js) 在預覽模式優先預下載該區。每次準備關卡最多兩路解碼，工作圖寬 1024，依裝置及原有地面畫布採樣，實際畫面不等於原稿解析度。5-2 最大工作圖約 29 MiB，另有解碼、場景、GPU 和瀏覽器快取開銷。切關淘汰舊圖，單張失敗保留原繪製並於下次進場重試。

## 複核與待辦

- 首輪 6225812 的 Pages 31 檔逐項核對一致。第二輪改善紅鱗上下收邊及青銅、飾帶的金線過渡。以接邊兩側各一列 RGB 絕對差均值四捨五入，紅鱗 57 降至 0，青銅左右 22 降至 13，圍欄左右 27 降至 18。柱身邊界為等距金線，與內部線條對照。

- S05 同鏡位、E22 週期取樣、N08／10／22 材質與繪製檢查。新方法 [E45 分層與回退](https://github.com/littlebow11549/skill-library/blob/15b1f184f2491bba0f5fc47b5db2054340543405/notes/games/handoffs/2026-12-26-layered-terrain.md) 已同步共用庫。無新外部範例、影片或第三方技能。
- 獨立 QA 查出 8 間特殊地板未覆蓋，已新增杉木與混合層。中央以 Chromium 攔截房間實際繪圖，從 58 間提升到 66／66，依序 11、10、11、11、12、11。6-1 另驗共用琺瑯與鐘樓。驗證 PNG 與 WebP 解碼相同，單張小於 2 MiB。預覽關閉無貼圖請求，模擬白玉失敗下次重試成功。
- 總監初審七關可提候選，指出過場遮擋。已另拍峰頂觸發線前、共鳴台與燭龍戰。390 × 844 Chromium 行動模擬，定點截圖用開發傳送、停用背景清單及快取，鏡淵預先載入隱藏章節。另以未攔截的 5-1 評測網址驗原始載入及 Service Worker。未實測 iOS、Android 長玩、低記憶體切換及遠景閃爍。鏡淵舊翻譯鍵 obj.61.study 另案。
- 於遊戲目錄跑 `node --import ./tools/tests/register.mjs --test tools/tests/*.test.mjs`。原版 545 過、23 敗，候選 547 過、23 敗，失敗名稱相同，含既有 cg20.webp 超限、音效規格等。兩項新測試通過。資源目錄檢查限 03。未主張全套綠燈。
- 下一步由玩家比較，真機重驗，認可後才另案切預設。手動複測首領請從評測進入關卡，越過劇情後觀察地坪、刻線、紅鱗與攻擊範圍。不要把測試用跳關寫回主程式。

## 貼到新對話

請以中央製作人接手 littlebow11549/games 預設分支 claude/fervent-ride-4h0vjm 的無盡之戰 EW-TEX-01。先查共用技能庫、AGENTS.md、game-library/README.md、最新交接及本交接，遵守 LIB-01，複用 S05、E22、E45。七關 14 張貼圖已接 terrain=new 預覽。先核實部署與玩家驗收，續驗手機效能，未認可前保留原預設。
