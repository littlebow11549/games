# AR-069 第 2 項 — 狗狗波特的驚喜，挖寶提示光

交付 Games 的 `assets/source/event-fixes/porters_surprise_dig_glint.png`，分支 `claude/fervent-ride-4h0vjm`。
只提供美術原稿；未更動 CMS、遊戲程式或正式活動，未部署、不扣付費點數。

## 核對需求及實際來源

- Games `docs/art-requests/2026-12-25_event-games-fixes.md`：4×3 共12格、每格 256×256、真透明，首尾相接；暖金光從土裡透出，兩三顆小星，不使用十字星芒、整片白光。
- CMS `event/20261222_porters_surprise/index.html`（blob d0c373fb7a4a2a827ff0ef769049fe186961f1fb）實際 `createJourney`：現有 glint 由兩個交叉八面體 (`OctahedronGeometry`) 組成，材質金色 0xffbd35 / 淡金 0xfff7c6，世界落點 y=.09，兩件縮放 (.035,.118,.035) 與 (.09,.032,.045)；動態縮放 .92+.32×sin(elapsed×4+i×2)。原本視覺較像十字星芒。保留 `gardenPoints` 十個落點、顯示條件及 .235 到達事件，不改玩法判定。
- 已查看 `docs/DESIGN_SYSTEM.md`及最新 Games GUI 參考圖 `docs/art-requests/gui-2026/refs/porters-surprise/03.webp`（390 CSS px 畫面、原稿780×1688、blob 5aaaa08bdf7b92bc6fc26059497b49bb8de65ef4）。暖色庭園、深色夜幕及黃金鑲邊的藍色石板地面；提示圖必須小而清楚，避免蓋住波特。

## 原稿與動效工具
- `porters_surprise_dig_glint.png`：**1024×768 真 RGBA PNG**；4欄×3列，12 格由左至右、由上至下；每格 256×256，0-based 取格 `col=i%4,row=floor(i/4)`。
- `make_glint.py`：原創 Numpy/Pillow 手工設計光場；在 3×解析度算暖色接觸光、細小有機裂隙、上升柔和曲紋與三顆五芒金色多面小星，再無損縮至256；未使用影集素材、生圖工具、付費工具或既有退回十字星。星星金色立體切面呼應正式泡泡的金星圖記，柔光採暖金、琥珀，不做白色閃屏。
- 建議原速 10fps，12 格=1200ms，播放依時間取格、每格100ms。各星起伏與透光亮度錯相，始終維持可見的兩三顆小星；位置是三角函數封閉路徑。0 到 1 週期時間相接，12 個取樣不重複存放尾格。
- `metrics.json`：逐格 alpha、範圍、SHA256、接縫差異；`porters_surprise_dig_glint_preview.mp4` / GIF 是原速循環展示（軟體合成靜態庭園參考，不是遊戲接入或真機影片）。
- `contact_sheet.jpg`、`garden_mock_390.png` 為 QA 預覽，不是 runtime，不要替換正式底圖。

**等價設計提示詞（非 AI 生圖）**：小而靈動的庭園隱藏寶物提示，地面微小裂隙透出金橙光，兩三條纖柔向上暖光曲紋，三顆迷你金色五芒切面星錯時微彈、呼吸；暖金而非白光、自然融進地面，不要大圈、十字、鏡頭耀光、字樣；真透明四邊留白，一個1200ms循環，12格獨立取樣。

## Claude 接手錨點
像素原點左上，地面光始終固定中心 **(128,174)**；若用 Three.Sprite，`sprite.center.set(.5,1-174/256)`（左下 UV, v=0.3203125）。建議起始世界寬高 .46–.50，390px 參考畫面約51–56px billboard（明亮星僅約5–7px，地面暖金明亮區約20px；實際透視依落點變化）。舊 glint 群組 y=.09 可保留，實測地面交接若浮空則調垂直偏移至適當位置。材質建議透明、保留 gamma/alpha、depthTest=true/depthWrite=false，使提示藏在真實遮擋後，避免將圖層過度 Screen 至白色。實際縮放和可見範圍依遊戲測試決定。reduced-motion 使用固定清楚的第4格，任何替換都不改原本尋寶路點、進度、資格、到達事件及獎品。

## 自檢
- 12 個獨立 RGBA SHA256，且可從圖集逐格反向擷取比對原像素完全相同；圖集 1024×768、真透明、每格外緣 alpha=0。
- 所有 frame 的 alpha≥64 可見區不含 RGB 三通道皆≥245 的白色像素。五芒星用小型金色多面幾何，無十字或白屏。
- 完整循環 t=1 與 t=0 原生渲染逐像素完全一致；實際第12→第1格 premultiplied RGBA 平均像素差 0.00787 / 1.0，同組平均 0.00656 / 1.0，無跳回重設。
- 已查看 256px 全格與 56px 庭園背景合成，亮星和土光能辨識，暖金對深色石板。版面截圖原狀態「No hidden bubbles yet」，只暫放候選光於地板作比例示意，**不是已解鎖、更不是正式遊戲接入**。待 Claude 實際掛接、在手機390px中從不同遠近及遮擋角度確認不消失、不過亮、與地面貼合。

設計查詢：共用 skill-library README/projects/cms_system、event-workflow、threejs-aaa-vfx-builder（輪廓/明度先於光暈、確定性循環、深度遮擋與省效能），N01 沿用定案、N03 以實際尺寸與取樣驗。這次只交材質序列，不改動畫程式或 shader。

歸檔方式：主圖放上述 `assets/source/event-fixes/` 根層，其餘檔案集中 `porters_surprise_dig_glint_source/`（不覆蓋 AR-069 第1項 README 或 metadata）。在原始目錄或該子資料夾執行 `python make_glint.py` 可獨立重現母稿，程式若找得到同 repo AR-087 既有參考圖會同時重現比例示意；沒有參考圖時改用中性背景，不影響 atlas 原稿。
