# 無盡之戰　EW-TEX-01-R2　對齊三張場景目標圖

2026-12-26。玩家指出升級後應該和美術圖一致。前一輪 36bb6fb 只做了材質覆蓋，中央星盤過深、賽璐璐晶體不透、天幕和目標差異大。這次採 [AR-103](../art-requests/2026-12-26_endless-war_5-1-5-2.md) 的原始目標為準。版本 20261226u5，工作分支 release/ew-terrain，發布分支 claude/fervent-ride-4h0vjm。完成候選製作、接入及初審，待玩家驗收。內含劇透，限內部驗收。

### 可操作入口

- [5-1 山海核中樞](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-1&show=skills&terrain=art&vista=core)
- [5-1 影廊](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-1&show=skills&terrain=art&vista=night)
- [5-2 燭龍戰](https://littlebow11549.github.io/games/03_endless_war/?lang=zh-Hant&quickpass=1&stage=5-2&show=skills&terrain=art&vista=boss)

評測捷徑只在 quickpass=1、show=skills 及 terrain=art 同時成立並指定對應關卡時執行。採遊戲內首領跳關或傳送到影廊並切夜。評測與正式存檔分離。見 [main.js](../../03_endless_war/js/main.js)。不帶 terrain 參數保持原預設，terrain=new 保留 36bb6fb 候選外觀。保留碰撞、相機參數、房間配置、按鍵與遊戲數值。

### 交付內容

中央 Codex 依 terrain_director 派工，game-scene 與 game-engineering 由中央承辦，terrain_qa 獨立複核，中央修正單獨缺柱身時的陶瓷備援。原註冊技能 S05、E45、threejs-materials-lighting，新增 [E46](https://github.com/littlebow11549/skill-library/blob/9d2323913fe1e63db937260921f6f37f2efd9908/notes/games/handoffs/2026-12-26-scene-match.md)。LIB-01 原創天幕在 game-library/records/scene-match 及 03_endless_war/assets/source/pic/terrain-v2，無新外部素材。1254 × 1254 的三段圖集，執行檔 WebP 品質 96，433,926 bytes。新增工作圖約 6 MiB，另計 GPU 和解碼。只在新版第 5 區準備共用天幕，預覽背景預下載按區排序。

- [kunlun-finish.js](../../03_endless_war/js/world/kunlun-finish.js) 和 eye-art.js 依同一場景與晝夜時計繪製天幕、晶體、金屬、淺玉、雲紋、銘線、石座、柱飾和影廊反射。光橋保持原有範圍與警告切換。目標圖沒放在鏡頭前，晶體、祭壇仍為場景內的立體物件。
- [terrace-detail.js](../../03_endless_war/js/world/terrace-detail.js) 在前版地面做局部補強，含雷城轉盤、雷鼓銅釘與錘痕、礦區斷層、鍛造刮痕和鏡淵銀釉。[AR-107](../art-requests/2026-12-26_endless-war_3-2_4-1_4-2.md) 的三張目標稿另案。未生成或替換角色、首領模型、動畫及音效。

### 複測與差距

- 比對使用開發模式 Three.js WebGL 渲染，390 × 693 獨立擷取畫布，暫停遊戲時計及固定相機，並非一般遊玩截圖。前後版採相同座標和相機。中樞 (28,14.3)，夜間影廊 (32,106.6)，首領 (104,83.2) 使用首領鏡頭、焦點 z 減 8。原美術圖為相近構圖，影廊階梯可見高度、月光、晶體細紋、金飾、角色位置仍有差異，未宣稱逐像素相符。
- 另以 390 × 844 Chromium 手機模擬從本機網站走三條入口，含預載與 Service Worker。進入時有遭遇提示、敵人與介面。5-2 實戰包含燭龍，原圖刻意不畫首領。未驗實體手機長玩及低階 GPU。若前景發白，先查單張材質載入和色彩空間。
- 房間繪製器測試 66／66。預載、評測與材質 17 項通過。遊戲目錄執行 node --import ./tools/tests/register.mjs --test tools/tests/*.test.mjs，548 項通過，23 項失敗，與上一版失敗名稱相同。另測天幕取不到的原版回退及切區釋放。
- 總監同意提交候選。正式切換仍待使用者決定，請先在實體手機確認戰鬥可讀性與反射穩定度。舊版鏡淵繁中 obj.61.study 為既有待辦。

### 貼到新對話

請以中央製作人接手 littlebow11549/games 預設分支 claude/fervent-ride-4h0vjm 的 EW-TEX-01-R2。依 LIB-01 先查共用技能庫、AGENTS.md、game-library/README.md、最新交接與 E45、E46。20261226u5 的 terrain=art 為新版評測，對照 AR-103 三張目標與實戰，未認可前保留正式預設及 terrain=new。
