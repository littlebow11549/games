# AR-075 runtime 銜接（不變更碰撞／機制）
場景模組 `scene-atmosphere-v2.js` 只掛在原有 root。相同場地沿用原始 floor Mesh/材質；投光遮罩由世界 XZ 座標取樣、直接作用於原材質 shader（不鋪一整張參考畫面、不變化 walkExtents）。使用既有 light/markFloor shader hook，AR075 接在之後。4-1 使用靠近 Boss 中心的裂光、室內窗光從右側牆向內淡出；3-6 財務部無窗，僅靠近金庫的低強度金光，無新增窗束。

- 4×4 地面 atlas：真透明，批成一個 mesh；沿既有 ring 內緣採樣，所有腳點/角落驗證 solid，不進戰鬥場地中心，不增加碰撞。
- 4×4 牆面/懸掛：沿實際側牆五點 raycast 驗證完整平整面（不覆蓋窗洞、突出的壁畫、柱、家具）；跟隨牆面 visibility。戶外牆痕另對 Boundary wall / Campus wall 既有 instanced mesh raycast 驗證。
- 場地徽記：保留現有 marker，低透明度（32%）原世界平面疊合，圓圈必須在 walk 範圍，避免紅橘警示；4-1 綠色 glow 另層低亮，裂光與 alpha atlas 同 cell。
- 雙軸對齊 gloss：使用同一個 floor map 的 UV 變換、flipY、repeat/offset，灰階 linear，roughnessMap 以 shader 反轉亮度意義（白=滑），限制 roughness 0.22–0.95，無鏡面濫光。
- 長條 grime：8 row atlas，靠既有路緣，小尺寸低反差。花/室內盆栽 3×3 atlas，限阻擋的 raised surround/綠地，避開道具和戰鬥中心；透明裁切的交叉平面共一 mesh。
- 1-1 校園沿用已批准的靜態日照、3D 場景、落花動畫；原路面 ShaderMaterial 加低強度光斑，路沿加窄痕、花床小量點綴；既有 cloister 側面 2 張高掛布旗，非走道。
- 空氣粒子只用一個 GPU Points，沿路緣上方、距離鏡頭淡出，小顆粒 3–10px、少量、非預警；低畫質不顯示。森林／4-1 外圍低霧與暗霧、窗/森林高光束最多 2–3 張，低畫質不顯示；不覆蓋主角和戰鬥視線。降動態模式時間固定。
- 2-2 已有專用 dressNight（原燈池、夜村地痕、煙霧、已有月相石）整套保留，新的 layer 不重複；僅使用 AR075 aligned gloss。
- SceneSlots 對應額外共用素材 D07/D08/D11/D17/D18/D19，L07/L11/L12。已核准的其它貼圖：原先 1-2/2-2 floor_v2、2-2 sky_v2 保持；3-6 無窗仍保留。D15 配齊室內七關。
- 掛接點：eye-stage 在既有 dressNight 後 scene.add(root) 前建立 atmosphere，update(clock) 同場景 update；campus-stage 在 static sun map 建好後、renderer.compile 前建立 campus atmosphere。map 所有權由原 stage keep；本模組將自己的 geometry、material、gloss clone 加入 keep 供原流程 dispose。
- Node JavaScript syntax check 通過；未在本機 Three 執行實機。必須 Chrome 全 16 關驗證 shader 無 error、畫面遮罩與警示、相機/走道/碰撞未動，通過再正式發布。
