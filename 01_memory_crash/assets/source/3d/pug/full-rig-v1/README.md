# AR-066 小巴隊長完整動作與手機 LOD（交付候選）

使用者 2026-12-25 18:20 指示繼續；未再使用 Tripo 點數，完整原本體已由 APHASEN 先前提交 282b7896。由已認可原模直接減面，保持短腿大頭、胸星、金藍套裝、獨立頭罩與背包。

## 交付
- near/、far/ 各包含可編輯 .blend、未壓縮 GLB、骨點與逐幀 QA。25 骨含 Root、2 個配件 socket 和光劍 socket；每頂點最多 4 影響。原 4K basecolor/normal/RM 原始位元組另外在 textures/。
- 正式檔候選（尚無遊戲程式引用／不代表上線）：01_memory_crash/assets/runtime/models/pug.glb 1,581,812 bytes / 23,238 tris；pug-far.glb 472,980 bytes / 5,652 tris；兩版 11 個 mesh、13 段動作，near 真 transmission；far BLEND 透明低負擔外殼。near 貼圖 2048 base + 1024 normal/RM；far 1024 base + 512 normal/RM。兩版均使用 EXT_meshopt_compression + KHR_mesh_quantization。
- Pug_EnergyBlade.glb/.blend 是獨立虛構水晶光劍，runtime pug-energy-blade.glb，只在 slash 期間掛於 Sword_Socket.R；GLTFLoader 可能將點號移除，使用名稱包含 Sword_Socket 的 Bone 並以其 local matrix 掛載。劍 local +Y 沿能量刃的方向，原點為握把，其他動作不載入／隱藏。tap 接觸第 6 幀 0.25 秒，slash 第 11 幀 .45833 秒（與 .45 秒容許差一幀內）。沒有修改遊戲或音效程式。

## 動作與驗收
13 段名稱依原單，idle、idle_look、anticipate、joy_small、joy_big、sad、wave、point、think、tap、slash、panic、hit。源動畫 24fps，tick 名義時間見 GLB metadata；tap 與 hit 最末時間對齊 0.60/0.80 秒。所有起末 pose 與 idle start 的實際 reimport bounds 一致。手與頭罩近似體積逐格檢查手 0；joy_big 單一頭部頂點略超出近似體積界線（兩版各最高 1），非逐三角完整碰撞證明。每版 622 幀，最低腳底 near 0.031mm、far 0.467mm；動畫接觸與腳點逐格測過。肩、短腿、袖口某些邊仍保留變形拉伸，詳細數字見 QA。新眼瞼實際覆蓋眼睛；閉眼／悲傷近拍仍有少許貼圖邊緣、悲傷舌頭頂端可能露一線，不能宣稱無瑕疵；遊戲約180px與近拍分別檢視。think 因既定密閉頭罩和短臂，採靠近帽緣的思索手勢而非穿頭搔抓。point 是巴哥掌爪伸向盤面，非另造人類五指。

## 技能與程式
已查 skill-library main aa4c7d8；character-rig / character-clips / character-factory + E44 + LIB-02～10。獨立美術驗收 a35bb903 建議實際眼瞼、悲傷與嘴型、局部接縫、動作節奏、配件 draw calls；保留核准母圖並改善，不重新使用 Tripo。實際 Blender 4.3.2、gltf-transform 4.5.1、meshoptimizer 1.3.0、sharp。lods.mjs 以原高模分別 ratio .0036/.0008 對應 error .026/.045；將本目錄置於 Pug 原稿根目錄 sibling full_rig，將 Pug_Captain_Accessories.blend 放在 sibling model_sample/，原始 GLB 依 parent body-h35-4k manifest 還原，輸出 pug_near_base.glb、pug_far_base.glb。blender -b --python build_full.py -- near 或 -- far、node pack_runtime.mjs near/Pug_Captain_Full.glb pug.glb near；source 保留不壓縮。正式程式接手需用 GLTFLoader.setMeshoptDecoder(MeshoptDecoder)，每個角色獨立 AnimationMixer；以 Helmet_Detachable、Backpack_Detachable 控制顯示／拆分，先試 390×844 及遊戲實機，再整合畫面。禁止未經認可部署。無新增點數。
