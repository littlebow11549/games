# Shark Rush 巨鯊狂襲｜胖鯊與快艇 3D V2 交接
2026-12-29；造型首輪已由熊隊長認可。第二輪按認可修正，不扣額外點數。這是純模型交件，正式遊戲尚未整合、尚未發布。

## 直接接入候選
- 胖鯊：`game-library/records/sharkrush-fatshark-v2/asset.glb`，接入時另存 `shark_runtime.glb`。29,640 triangles；1 個 SkinnedMesh、18 骨節點（含 root）、16,787 權重頂點、最多 4 骨影響、3 張 2048×2048 PBR 內嵌貼圖。
- 快艇：`game-library/records/sharkrush-speedboat-v2/asset.glb`，接入時另存 `boat_runtime.glb`。50,444 triangles（主船身 49,986 + 引擎蓋 458）；3 張 2048×2048 PBR 內嵌貼圖＋引擎蓋獨立材質。兩具封閉網格，附艙蓋層級，整體可直接旋轉／騰空。原始座艙額外後排改成配色匹配的引擎蓋，保留雙座、雙白條、深藍弧形擋風、雙噴射口、V 型船底。
- 兩者 glTF Y-up、+Z 正面（Blender Z-up、-Y 正面），模型幾何中心原點。鼻至尾 8.50 m／船首至尾 5.00 m，靜止整體 1.70:1。保留等比，不以 bbox 高度再次對齊。遊戲水線與碰撞由開發端定義，不存在已定案水線。
- 胖鯊 GLB 6,219,564 bytes SHA256 0e92d8fffe5d42919b96232db253058a8488bc742c2be097594320a18855d524。
- 快艇 GLB 4,182,360 bytes SHA256 29d5c62f8fcceec879f5bacadde5ecf7ae120247edc4ccc8378749dbfadbaa0b。
- 三段動作由 GLB 真實蒙皮網格播放，Three.js AnimationMixer 按固定名稱取出，不需要自行重做動畫：

| Action | 時長 | 播放建議 |
| --- | ---: | --- |
| chase_swim | 2.00 秒 | LoopRepeat，追游。 |
| lunge_bite | 1.50 秒 | LoopOnce，蓄力、張嘴前撲、收合。 |
| miss_recover | 1.75 秒 | LoopOnce，向後仰縮、晃動、回追游。 |

本體根骨不帶永久位移，遊戲負責世界位置與速度。以原地骨架為基準混合動作，不能重複套治療或敵人碰撞。咬合／命中時機由開發端按 clip 時鐘及實際機制確認，這批沒有改碰撞、獎勵、UI、海面、浪花或玩法。

## 驗證與限制
- 實際 Blender 重新匯入 GLB，三段固定名、時長、蒙皮權重與樣本根位置驗證。三道鰓（V1 四道）已完成幾何與 UV 局部修補。嘴部代表點垂直間距：追游 1.019 m、前撲 1.886 m、咬合 0.537 m、復位 1.019 m；未宣稱完全閉嘴或任意極端角可用。
- 眼與眉是可編輯的局部蒙皮控制，不是獨立眼球、完整眼瞼重拓撲；如需真正閉眼/轉動眼球，另列精修。不能把本版宣稱為完整眼瞼系統。
- 快艇 22,492 面試作的 UV 白條鋸齒退件；以保護 UV 接縫重做 50,444 面版本，兩閉合網格重新匯入後位置焊接，零開邊、非流形。保留品質而非盲目減面。手機效能尚未驗證。
- 審稿影片只在棚拍模型背景中驗證兩個實際 GLB 動勢，非遊戲畫面；實裝後請按同鏡位與手機逐項驗證。

## 原始與可編輯工程
`game-library/records/sharkrush-3d-source-v2/asset.zip` 內含 V1 兩個未修改 Tripo 4K GLB、輸入三視圖、V2 兩個獨立模型及 packed Blender 工程、2K PBR、README、QA、V1/V2 審稿和真實渲染。原始與衍生各自保留，不覆蓋。Tripo H3.5 Ultra/private/4K/PBR/De-light，胖鯊 4840e610-0124-4515-85dc-9f2ecb090803、快艇 e5a17761-0204-41d0-8676-f1ba996a1877；各 70 點，2340→2270→2200；精修、綁骨、三動作 0 點。

## 設計調用紀錄
已查共用技能庫 README、projects/games.md、遊戲收件庫 GUIDE、E14、E50、E51、E53；沿用四視角（對稱側圖鏡像）、核准母模零點局部修改、幾何與 UV 驗證、獨立實際 GLB 重新匯入與逐姿勢量測、固定同框比例。海面、鏡頭、介面、遊戲程式由原開發端負責。純 2D 與既有他作角色不移植。既有 E50／E51 已有可沿用原理；本輪局部鰓槽幾何／色圖同步修正、真實口距量測及硬表面 UV 接縫保護取捨已記在上述本作交接。獨立 skill-library repo 的補註尚待另行核准，本提交不宣稱已同步。

## 貼到新對話
接手《巨鯊狂襲 Shark Rush》模型已交付。Repository littlebow11549/games，branch claude/fervent-ride-4h0vjm。先讀 AGENTS.md、game-library/README.md、docs/handoffs/2026-12-29-sharkrush-models-v2.md。直接取兩個 V2 GLB（上述 asset.glb 路徑），另存 shark_runtime.glb 與 boat_runtime.glb 到本作 runtime/models，保留原稿壓縮包。GLTF +Z 往前、Y up、中心原點、胖鯊8.5m／快艇5m（1.7倍）；胖鯊動作 chase_swim 2s 循環、lunge_bite 1.5s 單次、miss_recover 1.75s 單次，根骨原地。遊戲端負責海面、浪花、相機、水線、UI、世界位移、碰撞與觸發；先做獨立預覽、用 Chrome 320/390/桌面測模型尺度、動作與過場，實體手機未測或待驗請明列，不直接推正式、不重生、不扣點、不 force push。

## 追逐預演影片
`game-library/records/sharkrush-chase-preview-v2/asset.mp4`：9.000 秒，864×486，18 fps，162 實際 GLB 渲染格，H.264，無聲。0～4s 兩圈 chase_swim，4～5.5s lunge_bite，5.5～7.25s miss_recover，7.25～9s 恢復追游；全片解碼無錯誤。SHA256 ce8c32bc6c2f1ecfe767e665c2af3c2109310bc81b274e96bdd03cad47a42258。不是正式遊戲鏡頭、海面或實機 FPS 取證。
