# AR-111 B｜第五章六件機關道具

## 原稿與規格

六張各 1536×1024 RGB PNG，保留 ImageGen 原始像素，不裁切、不縮放，三視為正面／90°側面／55°俯視遊戲角度。碑石另附五獸紋版。圖上無字、UI、效果光圈。

依原單順序：
1. ew5_prop_armillary.png
2. ew5_prop_mirror-crystal.png
3. ew5_prop_winch.png
4. ew5_prop_monorail-car.png
5. ew5_prop_resonance-dais.png
6. ew5_prop_beast-stele.png

## 製作工具與參考

GPT ImageGen、Chrome 實機隔離預覽、遊戲既有程式幾何查核、Python/Pillow 產生審稿總覽與 SHA-256 清單。所有生成提示詞見 AR111_B_root_prompts.md；參考圖為 AR111_B_live_refs/ 六張正式遊戲 Chrome 擷取（390×693），未修改正式程式或存檔。

保持核准場景的石材、金屬、低調玉色與統一造型；僅提升質感，不增加用途。渾天儀兩環；鏡水晶六角錐晶；轉盤四操作臂；單軌車三側窗；共鳴台三層、六錐晶、中心八面體；守護獸碑同一碑體五獸紋獨立方案。

## 檢查與限制

- 六張 PNG 完整解碼、原生尺寸 1536×1024、RGB、原始 SHA-256 已記錄於 AR111_B_dimensions.json。
- AR111_B_overview.png 為全六張美術比較板。
- 三視圖用於材質與形體設計，並非正交測量圖或 GLB；重建時仍以既有遊戲實際尺寸、位置、碰撞為準，驗證各視角的細小錐晶及操作臂位置。
- 守護獸碑五個獸紋僅為視覺設計，不新增遊戲顏色/獸種機制綁定；現有五碑共用同一碑體。
- 不修改 runtime、程式、正式版及既有原稿；沒有送件 Tripo、扣點或音訊變更。
- 等熊隊長認可概念原稿後，再由 Claude 接入預覽並依實機確認。
