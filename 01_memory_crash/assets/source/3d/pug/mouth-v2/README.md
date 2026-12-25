# AR-066 小巴隊長嘴部修正 V2
2026-12-25 19:53 使用者：「嘴巴也要能動 請參考波特」「然後繼續完成美術需求」。

## 參考與實作
先讀共用技能庫 character-design / character-rig / character-clips / character-factory、CMS character-motion-rabbit。參考 CMS 波特現行 event/20261222_porters_surprise/index.html 的 porterJaw shader：實際下吻部與舌頭 rest-space 頂點位移，上嘴唇、眼、鼻及兩頰輪廓保持，並依聲音包絡控制張合。porter-details.js 的 barkOpening 是播放時間對應的幅度函式。本案保留原核准的高模、UV、裝備、骨架及 13 動作，不使用貼圖換嘴。不同角色不可直接套同一座標遮罩：量測小巴原嘴部正投影，依唇線、距離、寬度與前後位置做局部 morph，移除 V1 sad 遮片。mouthOpen 0～1 為接近閉嘴至大張嘴；下吻部收合與舌頭向內縮，近版249、遠版61頂點受影響。基於生成原本單一連續網格、不是新拓撲獨立牙齒/口腔；閉到最低時仍能看到一點原舌尖，近拍口角與遠版原貼圖瑕疵可見，未冒稱完全閉合或已驗收。已在 13 個既有 clip 製作不同張合節奏，首末皆 0.05。原 jaw 骨保留，額外可透過 mouthOpen 控制；接入方可仿 Porter 以獨立事件的聲音包絡調整，但本次沒有語音、遊戲程式或部署變更。

## 實際 runtime
- pug-mouth-v2.glb：1,576,656 B、23,126 三角面、25骨、10 mesh
- pug-far-mouth-v2.glb：470,528 B、5,620 三角面、25骨、10 mesh
- 完整 13 clip 名稱、秒數及 mouthOpen 首末／最大權重驗證見 runtime-qa.jsonl；兩版皆以 Three.js 軟體 WebGL 實際載入、播放各段中段／接回待機，喜悅 clip 正側近遠各72幀（24fps）合輯。未做實體手機或所有幀嘴部交叉碰撞檢查。
- 保留 V1 正式名稱，V2 候選檔名獨立。在使用者認可後接手方切到 V2；MeshoptDecoder 同 V1。
- 來源近、遠 BLEND 與未壓 GLB、實際製作腳本及證據同行；無額外 Tripo 點數。
