# 勇氣超人 AR-072／AR-075 全16關整批接入

熊隊長 2026-12-28 20:48 核准「一次完成所有場景物件貼圖，一次上」。版本 `20261228sceneart2`。無新3D建模、音樂或音效生成，0外部付費點。

## 原稿與規格
- AR-072 82/82 核心槽：此前 3 張 V2 保留，新制 79 張；另牆裂光、3-6黃銅深色梁、1-2夕陽天幕 3補充圖，共85張運行版貼圖。源目錄 `02_brave_guy/assets/source/pic/eye-view/`，分批原生圖、提示詞、拼接QA在 `AR072-full-20261228/`。對應來源每張尺寸、SHA、真透明和接縫在各批 manifest。
- AR-075 32/32 目標圖（6此前通過、26新增）；36/36氛圍槽（18此前、18新增）與3裂光，39張運行版。有原生圖及 941×1672 PNG 目標；它們是對照設計，非遊戲實機影像。`02_brave_guy/assets/source/pic/atmosphere/`，新檔 QA 與提示詞在 `AR075-full-20261228/`。
- 新 runtime `02_brave_guy/assets/runtime/stage-art/scene-art-v2/{textures,atmo}/`，所有舊檔保留。121 新圖 lossless alpha/灰階遮罩或高質量 WebP；原始運行稿 96.73MB→32.00MB，min RGB PSNR 34.24dB，alpha 完全一致。3 既有V2再利用，不重新生成。全124槽按關卡需求載入，離場釋放。

## 接入與保護
- `scene-art-v2.js` 每關明確槽位；`scene-atmosphere-v2.js` 世界座標投光、邊緣/牆面貼花、地徽、光澤、懸掛及空氣粒子。原1-1校園獨立 renderer 保留，2-2已驗收夜村不重複疊氛圍。3-6無窗、金色燈盤與深墨綠牆、黃銅路緣；3-1雙電梯與街景沿用最新Claude。窗景保持連續世界方向，避免每窗重複完整太陽。只依語義替換 legacy shared 模型材質，不覆蓋批准的 Tripo／自有模型貼圖。
- 所有16關玩法/碰撞/走道/鏡頭/角色/存檔程式未改；原AR071道具、AR115/116 GUI與V7對話保留。`?sceneArt=old` 回退新場景材質及裝飾，其他獨立開關不變。

## 驗證
- [16關進場 Chrome 實畫](brave-allscene-20261228/chrome-entry-overview.jpg)／[14個實際 Boss Chrome 實畫](brave-allscene-20261228/chrome-boss-overview.jpg)，另[逐關報告](brave-allscene-20261228/chrome-16-stages.json)。1-0、3-0 沒有 Boss，未偽造。390×844 手機 viewport、APHASEN Chrome 評測存檔，全部 16/16 pass、124/124 材質載入，0 JavaScript／HTTP error。
- [3-6最後微調復測](brave-allscene-20261228/chrome-finance-final.json)，[1-1、3-6、4-1舊版回退](brave-allscene-20261228/chrome-rollback.json) 3/3 pass、無新材質請求。候選測試使用本機新檔及公開未變更資源；未使用真實手機硬體。評測圖有 dev HUD；參考概念圖光感與3D實畫仍有差異，不能稱為完全像素一致。未以假圖代替實機。
- 圖像來源 ImageGen、精確遮罩程序與 Pillow QA；未扣 Tripo/Suno 點。Git 在指定APHASEN，取得最新Claude開發線後更新。
